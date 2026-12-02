import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import env from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import Gallery from '../models/Gallery.js';
import WebsiteSettings from '../models/WebsiteSettings.js';
import TrainingProgram from '../models/TrainingProgram.js';
import User from '../models/User.js';
import { bumpWebsiteSettingsVersion } from '../utils/csvHelper.js';

const MANIFEST_PATH = path.resolve(
  'e:\\All My Website 2027\\AuraGym\\server\\scripts\\image-manifest.json'
);

export async function seedGalleryAndWebsiteImages({ connect = false } = {}) {
  if (connect) {
    if (!env.MONGODB_URI) {
      throw new Error('MONGODB_URI is required.');
    }
    await connectDB();
  }

  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const adminUser = await User.findOne({ role: { $in: ['super_admin', 'admin'] } })
    .select('_id')
    .lean();

  let galleryInserted = 0;
  let gallerySkipped = 0;

  for (const item of manifest) {
    const exists = await Gallery.findOne({
      $or: [{ seoFilename: item.seoFilename }, { imageUrl: item.localUrl }],
    }).lean();

    if (exists) {
      gallerySkipped += 1;
      continue;
    }

    await Gallery.create({
      title: item.title,
      seoFilename: item.seoFilename,
      imageUrl: item.localUrl,
      thumbnailUrl: item.localThumbUrl,
      cloudinaryPublicId: '',
      category: item.category,
      usageSection: item.usageSection,
      caption: item.caption,
      description: item.description,
      altText: item.altText,
      width: item.width,
      height: item.height,
      tags: item.tags,
      featured: item.featured,
      displayOrder: item.displayOrder,
      isPublished: item.isPublished,
      uploadedBy: adminUser?._id || null,
    });
    galleryInserted += 1;
  }

  // Ensure WebsiteSettings heroImages & aboutImages use authentic renamed WebP assets when empty
  const settings = await WebsiteSettings.findOne({ singletonKey: 'default' });
  let settingsUpdated = false;
  if (settings) {
    if (!Array.isArray(settings.heroImages) || settings.heroImages.length === 0) {
      settings.heroImages = [
        '/images/website/aura-gym-luxury-strength-studio-interior.webp',
        '/images/gallery/aura-gym-hero-strength-floor.webp',
      ];
      settingsUpdated = true;
    }
    if (!Array.isArray(settings.aboutImages) || settings.aboutImages.length === 0) {
      settings.aboutImages = [
        '/images/website/aura-gym-free-weights-dumbbell-zone.webp',
        '/images/website/aura-gym-cardio-corridor-interior.webp',
      ];
      settingsUpdated = true;
    }
    if (settingsUpdated) {
      await settings.save();
    }
  }

  // Assign authentic matching images to existing TrainingPrograms
  const programImageMap = {
    'strength-and-powerlifting-mastery': '/images/website/aura-gym-power-rack-platforms.webp',
    '90-day-lean-transformation': '/images/website/aura-gym-personal-training-functional-session.webp',
    'functional-athletic-and-hiit-lab': '/images/website/aura-gym-group-hiit-workout.webp',
    'mobility-and-posture-restoration': '/images/website/aura-gym-personal-trainer-squat-coaching.webp',
  };

  let programsUpdated = 0;
  for (const [slug, imgUrl] of Object.entries(programImageMap)) {
    const res = await TrainingProgram.updateOne(
      { slug, image: { $nin: [imgUrl], $not: /res\.cloudinary\.com/ } },
      { $set: { image: imgUrl } }
    );
    if (res.modifiedCount) programsUpdated += 1;
  }

  // Ensure Kabir Malhotra does not reuse a generic cardio facility photo as a trainer portrait
  const { default: Trainer } = await import('../models/Trainer.js');
  await Trainer.updateOne(
    { slug: 'kabir-malhotra', image: '/images/trainers/program-conditioning.jpg' },
    { $set: { image: '' } }
  );

  await bumpWebsiteSettingsVersion();

  return {
    database: mongoose.connection.name || null,
    galleryInserted,
    gallerySkipped,
    settingsUpdated,
    programsUpdated,
  };
}

const isDirectRun =
  process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());

if (isDirectRun) {
  seedGalleryAndWebsiteImages({ connect: true })
    .then(async (summary) => {
      console.log('GALLERY_SEED_SUMMARY:', JSON.stringify(summary, null, 2));
      await disconnectDB();
    })
    .catch(async (err) => {
      console.error('Gallery seed failed:', err.message);
      await disconnectDB().catch(() => {});
      process.exit(1);
    });
}
