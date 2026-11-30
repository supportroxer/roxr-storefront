const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function validateImageFile(file) {
  if (!file || !TYPES.includes(file.type)) throw new Error('Choose a JPG, PNG or WebP image.');
  if (file.size > MAX_BYTES) throw new Error('Images must be 5 MB or smaller.');
  return file;
}

export async function compressToWebP(file, maxDimension = 1600) {
  validateImageFile(file);
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();

  let quality = 0.82;
  let blob;
  do {
    blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', quality));
    quality -= 0.12;
  } while (blob && blob.size > MAX_BYTES && quality > 0.4);
  if (!blob || blob.size > MAX_BYTES) throw new Error('Image could not be compressed below 5 MB.');
  const name = file.name.replace(/\.[^.]+$/, '') + '.webp';
  return new File([blob], name, { type: 'image/webp' });
}
