import { adminService } from '../services/adminService';

export function toSeoFilename(filename = 'aura-gym-image') {
  const base = String(filename || 'aura-gym-image')
    .replace(/\.[^.]+$/, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const prefixed = base.startsWith('aura-gym-') ? base : `aura-gym-${base || 'photo'}`;
  return prefixed.slice(0, 80);
}

/**
 * Returns a delivery-optimized URL (adds Cloudinary f_auto,q_auto transformations when hosted on Cloudinary).
 */
export function getOptimizedImageUrl(url = '', { width = 0 } = {}) {
  const clean = String(url || '').trim();
  if (!clean) return '';
  if (!clean.includes('res.cloudinary.com/') || !clean.includes('/upload/')) {
    return clean;
  }
  const transforms = ['f_auto', 'q_auto'];
  if (width > 0) transforms.push(`w_${width}`, 'c_limit');
  return clean.replace('/upload/', `/upload/${transforms.join(',')}/`);
}

/**
 * Signs and uploads a browser File to Cloudinary via server signature using a clean SEO publicId.
 */
export async function uploadFileToCloudinary(file, folder = 'auragym/gallery') {
  if (!file) throw new Error('No file selected.');
  if (!String(file.type || '').startsWith('image/')) {
    throw new Error(`"${file.name}" is not a valid image file.`);
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error(`"${file.name}" exceeds the 10 MB upload limit.`);
  }

  const cleanSlug = `${toSeoFilename(file.name)}-${Date.now().toString(36).slice(-4)}`;
  const sigRes = await adminService.getCloudinarySignature(folder, cleanSlug);
  const { uploadUrl, apiKey, timestamp, signature, folder: signedFolder, publicId } = sigRes.data || {};
  if (!uploadUrl || !apiKey || !signature) {
    throw new Error('Cloudinary upload signature is incomplete.');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', apiKey);
  formData.append('timestamp', String(timestamp));
  formData.append('signature', signature);
  formData.append('folder', signedFolder || folder);
  if (publicId) formData.append('public_id', publicId);

  const response = await fetch(uploadUrl, { method: 'POST', body: formData });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || !body.secure_url) {
    throw new Error(body?.error?.message || `Failed uploading "${file.name}" to Cloudinary.`);
  }

  return {
    imageUrl: getOptimizedImageUrl(body.secure_url),
    thumbnailUrl: getOptimizedImageUrl(body.secure_url, { width: 640 }),
    cloudinaryPublicId: body.public_id || '',
    seoFilename: `${cleanSlug}.${body.format || 'webp'}`,
    width: body.width || 0,
    height: body.height || 0,
  };
}

export function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
