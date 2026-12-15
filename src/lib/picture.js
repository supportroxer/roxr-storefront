import { escapeHtml } from './sanitize.js';
import { imageManifest } from './image-manifest.js';

const aliases = {
  neutral: 'neutral',
  hero: 'campaign/hero-desktop',
  'campaign:hero': 'campaign/hero-desktop',
  'campaign/roxr-hero-streetwear': 'roxr-hero-streetwear',
  'campaign:hero-mobile': 'campaign/hero-mobile',
  'campaign:hero-desktop': 'campaign/hero-desktop',
  'campaign:men': 'campaign/look-men',
  'campaign:women': 'campaign/look-women',
  'campaign:hoodie': 'campaign/look-hoodie',
  'campaign:fabric': 'campaign/fabric-detail',
  'campaign:off-duty': 'categories/men-street-fit',
  'categories:round-neck': 'categories/men-core-tee',
  'categories:oversized': 'categories/mens-streetwear-hero',
  'categories:french-terry': 'categories/men-black-hoodie',
  'categories:crop-top': 'categories/women-crop-top',
  'categories:polo': 'categories/men-polo',
  'photo-1521572163474-6864f9cf17ab': 'categories/men-core-tee',
  'photo-1523398002811-999ca8dec234': 'roxr-hero-streetwear',
  'photo-1556821840-3a63f95609a7': 'categories/men-black-hoodie',
  'photo-1503342217505-b0a15ec3261c': 'categories/women-hero-ai',
  'photo-1529139574466-a303027c1d8b': 'roxr-hero-streetwear',
  'photo-1539109136881-3be0616acf4b': 'categories/women-hero-ai',
  'photo-1625910513413-5fc45e1a40b5': 'categories/men-polo'
};

const byFilename = new Map();
for (const key of Object.keys(imageManifest)) {
  if (key === 'neutral') continue;
  byFilename.set(key.split('/').pop(), key);
}

export function resolveImageKey(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return 'neutral';
  if (aliases[raw]) return aliases[raw];
  const photo = raw.match(/photo-[a-z0-9-]+/i)?.[0];
  if (photo && aliases[photo]) return aliases[photo];
  const file = raw
    .split(/[/?#]/)
    .pop()
    .replace(/\.[^.]+$/, '')
    .replace(/-\d+$/, '');
  // Try the real basename first; a trailing 8-char build hash is only a fallback
  // (words like "core-tee" and "crop-top" are exactly 8 chars and must survive).
  return byFilename.get(file) || byFilename.get(file.replace(/-[A-Za-z0-9_-]{8}$/, '')) || 'neutral';
}

export function imageSrc(value, width = 640, format = 'webp') {
  const entry = imageManifest[resolveImageKey(value)] || imageManifest.neutral;
  const widths = Object.keys(entry.files)
    .filter(size => entry.files[size]?.[format])
    .map(Number)
    .sort((a, b) => a - b);
  const chosen = widths.find(size => size >= width) || widths.at(-1);
  return entry.files[String(chosen)]?.[format] || entry.files[String(chosen)]?.webp || '/images/neutral-640.webp';
}

export function pictureHtml(value, options = {}) {
  const key = resolveImageKey(value);
  const entry = imageManifest[key] || imageManifest.neutral;
  const widths = Object.keys(entry.files)
    .filter(size => entry.files[size]?.webp)
    .map(Number)
    .sort((a, b) => a - b);
  const srcset = format => widths.map(size => `${entry.files[String(size)][format] || entry.files[String(size)].webp} ${size}w`).join(', ');
  const sizes = escapeHtml(options.sizes || '(max-width: 767px) 100vw, 50vw');
  const fallback = widths.find(size => size >= (options.width || 640)) || widths.at(-1);
  const attrs = [
    // The eager hero is the LCP element; paint it without the fade-in delay.
    `class="roxr-image${options.eager ? ' is-loaded' : ''}${options.className ? ` ${escapeHtml(options.className)}` : ''}"`,
    `src="${escapeHtml(entry.files[String(fallback)]?.jpeg || entry.files[String(fallback)]?.webp || '/images/neutral-640.webp')}"`,
    `srcset="${escapeHtml(srcset('jpeg'))}"`,
    `sizes="${sizes}"`,
    `width="${entry.width}"`,
    `height="${entry.height}"`,
    `alt="${escapeHtml(options.alt || '')}"`,
    `loading="${options.eager ? 'eager' : 'lazy'}"`,
    'decoding="async"',
    options.eager ? 'fetchpriority="high"' : '',
    options.extra || '',
    'data-neutral-image'
  ].filter(Boolean).join(' ');
  const media = options.media ? ` media="${escapeHtml(options.media)}"` : '';
  return `<picture class="roxr-picture${options.className ? ` ${escapeHtml(options.className)}` : ''}" style="--blur:url('${entry.blur}')">
    <source type="image/avif" srcset="${escapeHtml(srcset('avif'))}" sizes="${sizes}"${media} />
    <source type="image/webp" srcset="${escapeHtml(srcset('webp'))}" sizes="${sizes}"${media} />
    <img ${attrs} />
  </picture>`;
}

export function artPictureHtml(mobileValue, desktopValue, options = {}) {
  const build = (value, media) => {
    const entry = imageManifest[resolveImageKey(value)] || imageManifest.neutral;
    const widths = Object.keys(entry.files).filter(size => entry.files[size]?.webp).map(Number).sort((a, b) => a - b);
    const srcset = format => widths.map(size => `${entry.files[String(size)][format] || entry.files[String(size)].webp} ${size}w`).join(', ');
    const sizes = escapeHtml(options.sizes || '100vw');
    const fallback = widths.find(size => size >= (options.width || 1280)) || widths.at(-1);
    return {
      sources: ['avif', 'webp'].map(format => `<source type="image/${format}" srcset="${escapeHtml(srcset(format))}" sizes="${sizes}" media="${media}" />`).join(''),
      fallback: entry.files[String(fallback)]?.jpeg || entry.files[String(fallback)]?.webp,
      width: entry.width,
      height: entry.height,
      blur: entry.blur
    };
  };
  const mobile = build(mobileValue, '(max-width: 767px)');
  const desktop = build(desktopValue, '(min-width: 768px)');
  return `<picture class="roxr-picture ${options.className || ''}" style="--blur:url('${desktop.blur}')">
    ${mobile.sources}${desktop.sources}
    <img class="roxr-image" src="${escapeHtml(desktop.fallback)}" sizes="100vw" width="${desktop.width}" height="${desktop.height}" alt="${escapeHtml(options.alt || '')}" loading="${options.eager ? 'eager' : 'lazy'}" decoding="async" ${options.eager ? 'fetchpriority="high"' : ''} data-neutral-image />
  </picture>`;
}

// Replace legacy <img src="photo-id|campaign:alias"> tags with the shared picture markup.
export function resolvePictureMarkup(markup) {
  return String(markup ?? '').replace(
    /<img\b([^>]*?)\/?>/gi,
    (tag, attributes) => {
      const src = /\bsrc\s*=\s*["']([^"']+)["']/i.exec(attributes)?.[1];
      if (!src) return tag;
      // Admin uploads are valid remote URLs; keep them intact but add the shared error fallback.
      if (/^https?:\/\//i.test(src)) {
        if (/\bdata-neutral-image\b/.test(attributes)) return tag;
        return tag.replace(/(\/?)>$/, (_, slash) => ` data-neutral-image${slash ? ' /' : ''}>`);
      }
      const alt = /\balt\s*=\s*["']([^"']*)["']/i.exec(attributes)?.[1] || '';
      const sizes = /\bsizes\s*=\s*["']([^"']+)["']/i.exec(attributes)?.[1];
      const className = /\bclass\s*=\s*["']([^"']+)["']/i.exec(attributes)?.[1] || '';
      const eager = /\bloading\s*=\s*["']eager["']/i.test(attributes) || /\bfetchpriority\s*=\s*["']high["']/i.test(attributes);
      const extra = attributes.replace(/\b(src|srcset|sizes|alt|class|loading|decoding|fetchpriority|width|height)\s*=\s*(["']).*?\2/gi, '').trim();
      return pictureHtml(src, { alt, sizes, className, eager, extra });
    }
  );
}

// Reveal pass: images that complete before the load listener attaches (or are
// inserted by lazy React chunks / route changes) would otherwise stay blurred.
export function revealLoadedImages(root = document) {
  for (const image of root.querySelectorAll?.('img[data-neutral-image]:not(.is-loaded)') || []) {
    if (image.complete && image.naturalWidth > 0) image.classList.add('is-loaded');
  }
}

if (typeof document !== 'undefined' && !window.__roxrPictureListeners) {
  window.__roxrPictureListeners = true;
  revealLoadedImages();
  let revealQueued = false;
  const queueReveal = () => {
    if (revealQueued) return;
    revealQueued = true;
    requestAnimationFrame(() => { revealQueued = false; revealLoadedImages(); });
  };
  new MutationObserver(queueReveal).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('load', event => {
    const image = event.target;
    if (image instanceof HTMLImageElement && image.hasAttribute('data-neutral-image')) image.classList.add('is-loaded');
  }, true);
  document.addEventListener('error', event => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || !image.hasAttribute('data-neutral-image')) return;
    if (image.src.endsWith('/images/neutral-640.webp')) { image.classList.add('is-loaded'); return; }
    image.src = '/images/neutral-640.webp';
    image.classList.add('is-loaded');
  }, true);
}
