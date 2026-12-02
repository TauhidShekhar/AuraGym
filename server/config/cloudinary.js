import crypto from 'crypto';
import env from './env.js';

export const isCloudinaryConfigured = () =>
  Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);

export const cloudinaryConfig = {
  cloudName: env.CLOUDINARY_CLOUD_NAME,
  apiKey: env.CLOUDINARY_API_KEY,
  apiSecret: env.CLOUDINARY_API_SECRET,
};

function signCloudinaryParams(params) {
  const sortedQuery = Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== null && params[key] !== '')
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');

  return crypto
    .createHash('sha1')
    .update(`${sortedQuery}${env.CLOUDINARY_API_SECRET}`)
    .digest('hex');
}

export function generateCloudinaryUploadSignature({ folder = 'auragym/gallery', publicId = '' } = {}) {
  if (!isCloudinaryConfigured()) {
    return null;
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const cleanPublicId = String(publicId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
  const signParams = cleanPublicId
    ? { folder, public_id: cleanPublicId, timestamp }
    : { folder, timestamp };
  const signature = signCloudinaryParams(signParams);

  return {
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    apiKey: env.CLOUDINARY_API_KEY,
    folder,
    publicId: cleanPublicId || undefined,
    timestamp,
    signature,
    uploadUrl: `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/upload`,
  };
}

export async function destroyCloudinaryAsset(publicId) {
  const trimmedId = String(publicId || '').trim();
  if (!trimmedId || !isCloudinaryConfigured()) {
    return { attempted: false, destroyed: false };
  }

  try {
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signCloudinaryParams({
      invalidate: 'true',
      public_id: trimmedId,
      timestamp,
    });

    const formBody = new URLSearchParams({
      public_id: trimmedId,
      timestamp: String(timestamp),
      api_key: env.CLOUDINARY_API_KEY,
      invalidate: 'true',
      signature,
    });

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/destroy`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formBody.toString(),
      }
    );

    const payload = await response.json().catch(() => ({}));
    return {
      attempted: true,
      destroyed: payload?.result === 'ok' || payload?.result === 'not found',
      result: payload?.result || (response.ok ? 'ok' : 'error'),
    };
  } catch (err) {
    console.error('Cloudinary asset cleanup failed:', err.message);
    return { attempted: true, destroyed: false, error: err.message };
  }
}
