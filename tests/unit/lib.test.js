import { describe, expect, it } from 'vitest';
import { escapeHtml, safeColor, safeImageUrl } from '../../src/lib/sanitize.js';
import { defaultSettings, formatPairs, parsePairs, whatsappLink } from '../../src/lib/settings.js';
import { imageUrl } from '../../src/lib/images.js';

describe('sanitisation at the HTML boundary', () => {
  it('escapes markup and quotes', () => {
    expect(escapeHtml('<img src="x" onerror=\'y\'>')).toBe('&lt;img src=&quot;x&quot; onerror=&#39;y&#39;&gt;');
  });
  it('accepts only whole hex colours', () => {
    expect(safeColor('#171715')).toBe('#171715');
    expect(safeColor('red; background:url(x)')).toBe('#171715');
  });
  it('blocks script and data URLs', () => {
    expect(safeImageUrl('javascript:alert(1)')).toBe('');
    expect(safeImageUrl('data:text/html,x')).toBe('');
    expect(safeImageUrl('https://example.com/a.jpg')).toBe('https://example.com/a.jpg');
  });
});

describe('settings helpers', () => {
  it('parses and formats question/answer lines', () => {
    const pairs = parsePairs('Size | Choose your usual fit\nBroken line', []);
    expect(pairs).toEqual([{ q: 'Size', a: 'Choose your usual fit' }]);
    expect(formatPairs(pairs)).toBe('Size | Choose your usual fit');
  });
  it('keeps a cleared section empty but falls back on invalid text', () => {
    expect(parsePairs('', defaultSettings.faq)).toEqual([]);
    expect(parsePairs('Broken line', defaultSettings.faq)).toEqual(defaultSettings.faq);
  });
  it('builds a WhatsApp link only from real digits', () => {
    expect(whatsappLink('+91 98765 43210')).toBe('https://wa.me/919876543210');
    expect(whatsappLink('123')).toBe('');
  });
});

describe('image resolver', () => {
  it('keeps absolute URLs and maps photo ids', () => {
    expect(imageUrl('https://example.com/a.jpg')).toBe('https://example.com/a.jpg');
    expect(imageUrl('photo-1521572163474-6864f9cf17ab')).toBe('/images/categories/men-core-tee.webp');
    expect(imageUrl('storage:product-images/men-core-tee.jpg')).toBe('/images/categories/men-core-tee.webp');
    expect(imageUrl('photo-unrecognized')).toBe('/images/placeholder.svg');
  });
});
