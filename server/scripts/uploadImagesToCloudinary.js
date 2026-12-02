import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import env from '../config/env.js';
import {
  cloudinaryConfig,
  generateCloudinaryUploadSignature,
  isCloudinaryConfigured,
} from '../config/cloudinary.js';
import { connectDB, disconnectDB } from '../config/db.js';
import Gallery from '../models/Gallery.js';
import WebsiteSettings from '../models/WebsiteSettings.js';
import TrainingProgram from '../models/TrainingProgram.js';

const MANIFEST_PATH = path.resolve(
  'e:\\All My Website 2027\\AuraGym\\server\\scripts\\image-manifest.json'
);

export async function uploadManifestToCloudinary({ connect = true } = {}) {
  const missing = [];
  if (!cloudinaryConfig.cloudName) missing.push('CLOUDINARY_CLOUD_NAME');
  if (!cloudinaryConfig.apiKey) missing.push('CLOUDINARY_API_KEY');
  if (!cloudinaryConfig.apiSecret) missing.push('CLOUDINARY_API_SECRET');

  if (!isCloudinaryConfigured() || missing.length > 0) {
    const err = new Error(
      `Cloudinary credentials are missing in server/.env (${missing.join(', ')}). Upload stopped cleanly without creating fake URLs.`
    );
    err.missingEnvVars = missing;
    throw err;
  }

  if (!fs.existsSync(MANIFEST_PATH)) {
    throw new Error(`Image manifest not found at ${MANIFEST_PATH}. Run prepareOptimizedImages.mjs first.`);
  }

  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));

  if (connect) {
    await connectDB();
  }

  const uploadedSummary = [];
  const urlReplacements = new Map();

  for (const item of manifest) {
    const publicIdSlug = item.seoFilename.replace(/\.[^.]+$/, '');
    const folder = item.cloudinaryFolder || 'auragym/gallery';
    const expectedPublicId = `${folder}/${publicIdSlug}`;

    // Skip already uploaded matching records
    const existing = await Gallery.findOne({ cloudinaryPublicId: expectedPublicId }).lean();
    if (existing?.imageUrl?.startsWith('https://res.cloudinary.com/')) {
      urlReplacements.set(item.localUrl, existing.imageUrl);
      uploadedSummary.push({
        seoFilename: item.seoFilename,
        status: 'skipped-existing',
        secureUrl: existing.imageUrl,
        publicId: expectedPublicId,
      });
      continue;
    }

    const sig = generateCloudinaryUploadSignature({ folder, publicId: publicIdSlug });
    if (!sig) throw new Error('Failed to sign Cloudinary upload parameters.');

    const fileBuf = fs.readFileSync(item.localWebpAbsPath);
    const blob = new Blob([fileBuf], { type: 'image/webp' });
    const formData = new FormData();
    formData.append('file', blob, item.seoFilename);
    formData.append('api_key', sig.apiKey);
    formData.append('timestamp', String(sig.timestamp));
    formData.append('signature', sig.signature);
    formData.append('folder', sig.folder);
    formData.append('public_id', publicIdSlug);

    const response = await fetch(sig.uploadUrl, { method: 'POST', body: formData });
    const body = await response.json().catch(() => ({}));
    if (!response.ok || !body.secure_url) {
      throw new Error(
        `Cloudinary upload failed for ${item.seoFilename}: ${body?.error?.message || response.statusText}`
      );
    }

    const optimizedUrl = body.secure_url.replace('/upload/', '/upload/f_auto,q_auto/');
    const thumbUrl = body.secure_url.replace('/upload/', '/upload/f_auto,q_auto,w_640,c_limit/');

    await Gallery.updateOne(
      { $or: [{ seoFilename: item.seoFilename }, { imageUrl: item.localUrl }] },
      {
        $set: {
          imageUrl: optimizedUrl,
          thumbnailUrl: thumbUrl,
          cloudinaryPublicId: body.public_id || expectedPublicId,
          width: body.width || item.width,
          height: body.height || item.height,
        },
      }
    );

    urlReplacements.set(item.localUrl, optimizedUrl);
    uploadedSummary.push({
      seoFilename: item.seoFilename,
      status: 'uploaded',
      secureUrl: optimizedUrl,
      publicId: body.public_id,
    });
  }

  // Propagate Cloudinary URLs to WebsiteSettings & TrainingProgram where matching local paths exist
  const settings = await WebsiteSettings.findOne({ singletonKey: 'default' });
  if (settings) {
    const swap = (u) => urlReplacements.get(u) || u;
    settings.heroImages = (settings.heroImages || []).map(swap);
    settings.aboutImages = (settings.aboutImages || []).map(swap);
    await settings.save();
  }

  for (const [oldUrl, newUrl] of urlReplacements.entries()) {
    await TrainingProgram.updateMany({ image: oldUrl }, { $set: { image: newUrl } });
  }

  return {
    database: mongoose.connection.name || null,
    totalProcessed: uploadedSummary.length,
    items: uploadedSummary,
  };
}

const isDirectRun =
  process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());

if (isDirectRun) {
  uploadManifestToCloudinary({ connect: true })
    .then(async (res) => {
      console.log(JSON.stringify(res, null, 2));
      await disconnectDB();
    })
    .catch(async (err) => {
      console.error('CLOUDINARY_UPLOAD_STOPPED:', err.message);
      await disconnectDB().catch(() => {});
      process.exit(1);
    });
}
