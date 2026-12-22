import { escapeHtml } from './sanitize.js';
import { imageManifest } from './image-manifest.js';
import { imageUrl } from './images.js';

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
  // Remote admin uploads (http or storage: refs with no local match) must use
  // their real URL; resolving them to the local neutral entry would show the
  // placeholder forever even though the photo exists in Storage.
  const rawValue = String(value ?? '').trim();
  if (/^https?:\/\//i.test(rawValue) || rawValue.startsWith('storage:')) {
    const remoteUrl = imageUrl(rawValue, options.width || 640);
    if (remoteUrl && /^https?:\/\//i.test(remoteUrl)) {
      const attrs = [
        `class="roxr-image${options.eager ? ' is-loaded' : ''}${options.className ? ` ${escapeHtml(options.className)}` : ''}"`,
        `src="${escapeHtml(remoteUrl)}"`,
        `alt="${escapeHtml(options.alt || '')}"`,
        `loading="${options.eager ? 'eager' : 'lazy'}"`,
        'decoding="async"',
        options.eager ? 'fetchpriority="high"' : '',
        options.extra || '',
        options.context ? `data-img-context="${escapeHtml(options.context)}"` : '',
        options.productId ? `data-product-id="${escapeHtml(String(options.productId))}"` : '',
        'data-neutral-image'
      ].filter(Boolean).join(' ');
      return `<img ${attrs} />`;
    }
  }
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
    options.context ? `data-img-context="${escapeHtml(options.context)}"` : '',
    options.productId ? `data-product-id="${escapeHtml(String(options.productId))}"` : '',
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
    <img class="roxr-image" src="${escapeHtml(desktop.fallback)}" sizes="100vw" width="${desktop.width}" height="${desktop.height}" alt="${escapeHtml(options.alt || '')}" loading="${options.eager ? 'eager' : 'lazy'}" decoding="async" ${options.eager ? 'fetchpriority="high"' : ''}${options.context ? ` data-img-context="${escapeHtml(options.context)}"` : ''}${options.productId ? ` data-product-id="${escapeHtml(String(options.productId))}"` : ''} data-neutral-image />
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

// --- Reliable image loading: retry transient failures, then branded fallback.
// Every <img> rendered through pictureHtml/resolvePictureMarkup carries
// data-neutral-image (plus context via data-img-context / data-product-id
// when the caller provides it). Remote admin uploads get the same treatment
// via resolvePictureMarkup. Admin previews opt in explicitly.
const FALLBACK_IMAGE = '/images/neutral-640.webp';
const IMG_RETRY_DELAYS_MS = [350, 1200];
const imgState = new WeakMap();

export function logImageFailure(image, category, extra = {}) {
  const entry = {
    t: new Date().toISOString(),
    category,
    src: String(image?.currentSrc || image?.getAttribute?.('src') || '').slice(0, 220),
    context: image?.dataset?.imgContext || '',
    productId: image?.dataset?.productId || image?.closest?.('[data-product]')?.dataset?.product || '',
    attempt: Number(image?.dataset?.imgRetry || 0),
    ...extra,
  };
  try {
    const key = 'roxr-image-failures';
    const list = JSON.parse(localStorage.getItem(key) || '[]');
    list.push(entry);
    localStorage.setItem(key, JSON.stringify(list.slice(-50)));
  } catch { /* diagnostics must never break rendering */ }
  console.warn('[roxr-image]', entry.category, entry.src, entry.context || '');
  return entry;
}

function stateFor(image) {
  let state = imgState.get(image);
  if (!state) {
    state = { retries: 0, fallbackTried: false, timer: null, stepped: new Set() };
    imgState.set(image, state);
  }
  return state;
}

function scheduleRetry(image, state) {
  const delay = IMG_RETRY_DELAYS_MS[state.retries];
  state.retries += 1;
  image.dataset.imgRetry = String(state.retries);
  clearTimeout(state.timer);
  state.timer = setTimeout(() => {
    // Re-request the same URL (cache-busting query defeats a poisoned cache
    // entry without changing the asset). Source elements must go too, or the
    // browser keeps picking the failed srcset candidate.
    const base = image.dataset.imgOriginalSrc || image.getAttribute('src') || '';
    if (!base) return;
    image.closest('picture')?.querySelectorAll('source')?.forEach(s => s.remove());
    image.removeAttribute('srcset');
    try {
      const url = new URL(base, location.origin);
      url.searchParams.set('roxr-retry', String(state.retries));
      image.src = url.toString();
    } catch {
      image.src = base;
    }
    logImageFailure(image, 'retry-' + state.retries, { delayMs: delay });
  }, delay);
}

const STORAGE_VARIANT_WIDTHS = [1600, 1280, 960, 640, 480, 320];

// Partial admin uploads may only have generated smaller variants (e.g. up to
// 640w while the storefront asks for 1280w). Probe descending variants of the
// same storage object before giving up to the branded fallback.
export function stepDownCandidate(image, state) {
  const src = image.dataset?.imgOriginalSrc || image.getAttribute?.('src') || image.currentSrc || '';
  const match = String(src).match(/-(\d+)\.webp(?:\?.*)?$/);
  if (!match) return null;
  const current = Number(match[1]);
  const width = STORAGE_VARIANT_WIDTHS.find(w => w < current && !state.stepped.has(w));
  if (!width) return null;
  return { width, url: String(src).replace(/-\d+\.webp(?:\?.*)?$/, `-${width}.webp`) };
}

function tryStepDown(image, state) {
  const candidate = stepDownCandidate(image, state);
  if (!candidate) return false;
  state.stepped.add(candidate.width);
  logImageFailure(image, 'stepdown-' + candidate.width, {});
  const probe = new Image();
  probe.onload = () => {
    if (!image.isConnected) return;
    state.fallbackTried = false;
    state.retries = 0;
    delete image.dataset.imgRetry;
    image.dataset.imgOriginalSrc = candidate.url;
    image.closest('picture')?.querySelectorAll('source')?.forEach(s => s.remove());
    image.removeAttribute('srcset');
    image.src = candidate.url;
  };
  probe.onerror = () => tryStepDown(image, state);
  probe.src = candidate.url;
  return true;
}

function applyFallback(image, state) {
  if (state.fallbackTried) { image.classList.add('is-loaded'); return; }
  if (tryStepDown(image, state)) return;
  state.fallbackTried = true;
  logImageFailure(image, 'fallback', { retries: state.retries });
  image.closest('picture')?.querySelectorAll('source')?.forEach(s => s.remove());
  image.removeAttribute('srcset');
  if (!image.src.endsWith(FALLBACK_IMAGE)) image.src = FALLBACK_IMAGE;
  image.classList.add('is-loaded');
  // One deferred last chance after 8s: networks that were down during the
  // retry window may have recovered. The branded fallback stays visible
  // until the original actually loads again.
  const original = image.dataset.imgOriginalSrc || '';
  if (original && !original.endsWith(FALLBACK_IMAGE)) {
    clearTimeout(state.timer);
    state.timer = setTimeout(() => {
      if (!image.isConnected || !image.currentSrc.endsWith(FALLBACK_IMAGE)) return;
      logImageFailure(image, 'late-retry', {});
      const probe = new Image();
      probe.onload = () => {
        if (!image.isConnected) return;
        image.closest('picture')?.querySelectorAll('source')?.forEach(s => s.remove());
        image.removeAttribute('srcset');
        image.src = original;
      };
      probe.onerror = () => {};
      try {
        const url = new URL(original, location.origin);
        url.searchParams.set('roxr-retry', 'late');
        probe.src = url.toString();
      } catch { probe.src = original; }
    }, 8000);
  }
}

export function handleImageError(image) {
  const state = stateFor(image);
  const currentSrc = image.currentSrc || '';
  if (currentSrc.endsWith(FALLBACK_IMAGE)) { image.classList.add('is-loaded'); return; }
  if (!image.dataset.imgOriginalSrc) image.dataset.imgOriginalSrc = image.getAttribute('src') || currentSrc;
  // A missing storage variant (e.g. only <=640w was uploaded) always 404s at
  // the requested width — skip same-URL retries and step down immediately.
  if (/product-images\/[^\s"']*-\d+\.webp/i.test(currentSrc)) { applyFallback(image, state); return; }
  if (state.retries < IMG_RETRY_DELAYS_MS.length) { scheduleRetry(image, state); return; }
  applyFallback(image, state);
}

export function handleImageLoad(image) {
  const state = imgState.get(image);
  const isFallbackLoad = (image.currentSrc || '').endsWith(FALLBACK_IMAGE);
  if (state) {
    // A fallback load must not cancel its own deferred late-retry timer.
    if (!isFallbackLoad) clearTimeout(state.timer);
    if (state.retries > 0) logImageFailure(image, isFallbackLoad ? 'fallback-loaded' : 'recovered', { retries: state.retries });
    if (!isFallbackLoad) {
      state.retries = 0;
      delete image.dataset.imgRetry;
    }
  }
  image.classList.add('is-loaded');
}

// Images started while the tab was hidden/backgrounded can stay incomplete.
export function retryStuckImages(root = document) {
  for (const image of root.querySelectorAll?.('img[data-neutral-image]') || []) {
    if (image.complete && image.naturalWidth > 0) { handleImageLoad(image); continue; }
    if (image.complete && image.naturalWidth === 0) { handleImageError(image); }
  }
}

if (typeof document !== 'undefined' && !window.__roxrPictureListeners) {
  window.__roxrPictureListeners = true;
  revealLoadedImages();
  let revealQueued = false;
  const queueReveal = () => {
    if (revealQueued) return;
    revealQueued = true;
    requestAnimationFrame(() => { revealQueued = false; revealLoadedImages(); retryStuckImages(); });
  };
  new MutationObserver(queueReveal).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('load', event => {
    const image = event.target;
    if (image instanceof HTMLImageElement && image.hasAttribute('data-neutral-image')) handleImageLoad(image);
  }, true);
  document.addEventListener('error', event => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || !image.hasAttribute('data-neutral-image')) return;
    handleImageError(image);
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) queueReveal();
  });
  window.addEventListener('online', queueReveal);
}
