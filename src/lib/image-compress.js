const MAX_BYTES = 8 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const IMAGE_WIDTHS = [320, 480, 640, 960, 1280, 1600];

export function validateImageFile(file) {
  if (!file || !TYPES.includes(file.type)) throw new Error('Choose a JPG, PNG or WebP image.');
  if (file.size > MAX_BYTES) throw new Error('Images must be 8 MB or smaller.');
  return file;
}

function draw(bitmap, width) {
  const scale = Math.min(1, width / bitmap.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas;
}

const toWebP = canvas => new Promise(resolve => canvas.toBlob(resolve, 'image/webp', 0.78));

export async function compressToWebP(file, maxDimension = 1600) {
  validateImageFile(file);
  const bitmap = await createImageBitmap(file);
  const blob = await toWebP(draw(bitmap, maxDimension));
  bitmap.close?.();
  if (!blob) throw new Error('Image could not be converted to WebP.');
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' });
}

// Client-side equivalent of npm run images: no upscaling, WebP quality 78.
export async function createImageSizes(file) {
  validateImageFile(file);
  const bitmap = await createImageBitmap(file);
  const sizes = [];
  for (const width of IMAGE_WIDTHS) {
    if (width > bitmap.width && bitmap.width !== width) continue;
    const blob = await toWebP(draw(bitmap, width));
    if (blob) sizes.push({ width, blob });
  }
  bitmap.close?.();
  if (!sizes.length) throw new Error('Image could not be converted to WebP.');
  return sizes;
}
