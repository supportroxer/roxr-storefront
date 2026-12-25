import { imageSrc } from './picture.js';

export const IMAGE_WIDTHS = [320, 480, 640, 960, 1280, 1600];

// Stored product references resolve to local optimized WebP when a matching
// source photo exists. New admin uploads use a base ref with width variants.
export function imageUrl(value, width = 1200) {
  const id = String(value ?? '');
  if (/^https?:\/\//i.test(id)) return id;
  if (id.startsWith('storage:product-images/')) {
    const base = import.meta.env?.VITE_SUPABASE_URL;
    const object = id.slice('storage:product-images/'.length);
    if (!base) return '';
    // Legacy uploads are single files (keep the filename); new uploads are
    // extension-less bases that have been resized into width variants.
    if (/\.[a-z0-9]+$/i.test(object)) return `${base}/storage/v1/object/public/product-images/${object}`;
    const chosen = IMAGE_WIDTHS.find(size => size >= width) || IMAGE_WIDTHS.at(-1);
    return `${base}/storage/v1/object/public/product-images/${object}-${chosen}.webp`;
  }
  if (/^https?:\/\/[^/]*supabase\.co\//i.test(id)) return id;
  return imageSrc(id, width, 'webp');
}
