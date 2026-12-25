import { describe, expect, it } from 'vitest';
import { imageSrc, pictureHtml, resolveImageKey, stepDownCandidate } from '../../src/lib/picture.js';
import { imageUrl } from '../../src/lib/images.js';

describe('shared picture helper', () => {
  it('maps legacy refs to local optimized assets', () => {
    expect(resolveImageKey('photo-1521572163474-6864f9cf17ab')).toBe('categories/men-core-tee');
    expect(imageSrc('campaign:fabric', 640)).toMatch(/^\/images\/campaign\/fabric-detail-\d+\.webp$/);
    expect(imageUrl('photo-1521572163474-6864f9cf17ab')).toMatch(/^\/images\/categories\/men-core-tee-\d+\.webp$/);
    // storage: refs are real bucket objects and must resolve to Storage URLs,
    // even when the basename collides with a local manifest entry.
    expect(imageUrl('storage:product-images/men-core-tee.jpg')).toMatch(/\/storage\/v1\/object\/public\/product-images\/men-core-tee\.jpg$/);
    expect(resolveImageKey('storage:product-images/women-crop-top.jpg')).toBe('categories/women-crop-top');
    expect(imageUrl('https://example.com/a.jpg')).toBe('https://example.com/a.jpg');
  });

  it('uses the real remote URL for http and storage refs instead of the neutral placeholder', () => {
    const remote = pictureHtml('https://example.com/uploaded/tee.jpg', { alt: 'Tee' });
    expect(remote).toContain('src="https://example.com/uploaded/tee.jpg"');
    expect(remote).not.toContain('neutral-640');
    expect(remote).toContain('data-neutral-image');
  });

  it('emits AVIF, WebP and JPEG sources with reserved dimensions', () => {
    const html = pictureHtml('categories/men-core-tee', { alt: 'Tee', sizes: '50vw', eager: true });
    expect(html).toContain('type="image/avif"');
    expect(html).toContain('type="image/webp"');
    expect(html).toContain('srcset=');
    expect(html).toContain('width=');
    expect(html).toContain('height=');
    expect(html).toContain('decoding="async"');
    expect(html).toContain('fetchpriority="high"');
    expect(html).toContain('alt="Tee"');
  });

  it('steps down missing storage variants to the largest smaller width', () => {
    const image = { dataset: { imgOriginalSrc: 'https://x.supabase.co/storage/v1/object/public/product-images/abc123-1280.webp' }, getAttribute: () => null, currentSrc: '' };
    expect(stepDownCandidate(image, { stepped: new Set() })).toEqual({ width: 960, url: 'https://x.supabase.co/storage/v1/object/public/product-images/abc123-960.webp' });
    expect(stepDownCandidate(image, { stepped: new Set([960]) }).width).toBe(640);
    expect(stepDownCandidate(image, { stepped: new Set([960, 640, 480, 320]) })).toBeNull();
    const local = { dataset: {}, getAttribute: () => '/images/categories/men-core-tee-480.avif', currentSrc: '' };
    expect(stepDownCandidate(local, { stepped: new Set() })).toBeNull();
  });
});
