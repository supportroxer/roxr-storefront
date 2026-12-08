# ROXR image guide

All storefront imagery is local. Do not hotlink Unsplash or any other stock host.

## Source photos

- Keep originals in `assets-src/` (not `src/assets/`, which is no longer deployed).
- Product photos: 4:5 portrait, subject centred near the top (`object-position: center 20%`), 1600px long edge, neutral background, no text baked in.
- Category tiles: square 1:1, 1200px+, single garment on a plain background.
- Campaign/hero: 16:9 wide (1600–2000px) plus a 4:5 mobile crop (`hero-mobile.png` and `hero-desktop.png` in `assets-src/campaign/`).
- Accept JPG, PNG or WebP. Prefer JPG/WebP originals under 2 MB; PNG only when transparency is required.
- Audit any source over 300 KB or 2000px before adding it.

Current audit: 55 source/bundled images, 23.88 MB total. Nine originals exceed 300 KB (largest: `campaign/fabric-detail.png`, 3191 KB, 1536×1024). None exceed 2000px. The deployable optimised set is generated from `assets-src/` only.

## Optimise

```powershell
npm run images        # or npm run prebuild, which also generates SEO files
```

`scripts/optimize-images.mjs` uses sharp to write AVIF (q72), WebP (q78) and JPEG (q80, mozjpeg) at 320/480/640/960/1280/1600px into `public/images/`. It never upscales, strips metadata, and regenerates `src/lib/image-manifest.js` with 24px blur placeholders. Generated files are committed with the branch; `assets-src/` stays out of the deployed bundle.

## Use an image

Use the shared helper; do not hand-write `<img src>` or raw URL blocks:

```jsx
import Picture from './components/Picture.jsx';
<Picture name="categories/men-core-tee" alt="Black ROXR tee" sizes="(max-width: 767px) 50vw, 220px" />
```

Templates use placeholder refs (`campaign:fabric`, legacy Unsplash photo IDs, or bare filenames) which `HtmlFragment` converts through `resolvePictureMarkup()`. Legacy JS uses `imageUrl(ref, width)` for dynamic swaps and `resolvePictureMarkup()` for generated HTML. The hero uses `artPictureHtml()` for separate 4:5 mobile and 16:9 desktop crops.

Every rendered image has AVIF → WebP → JPEG `srcset`, `sizes`, intrinsic width/height, `decoding="async"`, lazy loading below the fold, and a blur-up fade. Errors fall back to `/images/neutral-640.webp`. The hero is eager, high priority and preloaded in `index.html`.

## Admin uploads

`src/lib/image-compress.js` validates JPG/PNG/WebP up to 8 MB, resizes without upscaling and converts to WebP q78 at the same six widths. Uploads are stored as `storage:product-images/<hash>` with `<hash>-<width>.webp` objects; `imageUrl()` picks the closest width. Cache rules in `public/_headers` give Vite-hashed `/assets/*` immutable caching and long-lived revalidation for `/images/*` and `/fonts/*`.

## Supabase Storage (optional)

The storefront ships the optimized set in `/images`, and legacy
`storage:product-images/<name>.jpg` references resolve to those local files, so
an empty bucket no longer 404s the catalog. To serve new uploads from Storage
instead:

1. Create a public bucket named `product-images` (public read, admin-only
   write). Supabase Dashboard → Storage → New bucket.
2. In the shell only (never in `.env`, never committed):

   ```powershell
   $env:SUPABASE_URL = "https://<project>.supabase.co"
   $env:SUPABASE_SERVICE_ROLE_KEY = "<service-role-key>"
   node supabase/scripts/upload-images.mjs
   ```

3. New admin uploads write `storage:product-images/<hash>-<width>.webp` and
   need no manifest entry; legacy square filenames are uploaded as-is.

