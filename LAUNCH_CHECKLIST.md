# ROXR Launch Checklist

Branch: `admin-panel`. Live site: `https://roxr-storefront.supportroxer.workers.dev`; live admin: `/admin`. Cloudflare builds from `admin-panel` against Supabase project `ojupdhosoxjyhtfgothh`. Items marked `UNTESTED` need credentials or business data before launch sign-off.

## Local verification — PASSED

- [x] `npm ci` succeeds with 191 packages and 0 vulnerabilities.
- [x] `npm run lint` passes with no errors or warnings.
- [x] `npm test` passes 13/13 unit tests (sanitisation, settings, image resolution).
- [x] Playwright passes 44/44 browser tests at 390, 820, 1280 and 1920px with 4 workers.
- [x] `npm run build` succeeds; Cloudflare builds with `SITE_URL` set to the live origin.
- [x] `npm audit` reports 0 high and 0 critical vulnerabilities.
- [x] Worktree and full git history contain no real secrets, tokens, JWTs or service-role keys; no rotation required.
- [x] `dist/` contains no secret-like values; stale demo/placeholder files and unused CSS were removed.
- [x] SEO files are generated from `SITE_URL`: absolute canonical, absolute sitemap URL, robots.txt sitemap entry.
- [x] Security headers configured in `public/_headers` and served by Cloudflare; CSP simulation produced 0 violations, all fonts and local/cross-origin images loaded, and the Razorpay script loaded.
- [x] Runtime XSS injection into a product name was rendered as text in the product card, product drawer and cart; no scripts, event handlers or dialogs executed.
- [x] 320–1536px responsive sweep across Chromium, Firefox and WebKit: 0/48 horizontal overflow, 0/48 undersized controls, 0/48 load failures.
- [x] Keyboard pass: visible 2px red focus rings, logical header order, focus trapped inside cart/search/account/product drawers, Escape closes and restores focus, closed drawers are `inert`.
- [x] Lighthouse mobile: Performance 91, Accessibility 100, Best Practices 93, SEO 100.
- [x] Lighthouse desktop: Performance 97, Accessibility 100, Best Practices 96, SEO 100.

## Home control fixes — PASSED

- [x] Support bubble sits above `.mobile-bottom-nav` using `bottom: calc(var(--roxr-bottom-nav-height) + 12px + env(safe-area-inset-bottom))`, z-index 95, and is hidden under overlays/open menu; verified at 390/820/1280/1920px.
- [x] Hamburger Men/Women each expand one submenu with synced `aria-expanded`; duplicate toggle handlers removed; submenu links filter products and close the menu.
- [x] Header heart opens a Saved items drawer with persisted `roxr-saved` products, add-to-bag, remove and empty state.
- [x] Cart has quantity `+/-`, line totals, quantity-based subtotal/badges and per-size stock limits without mutating product stock.
- [x] Bottom nav Home/Shop/Categories handlers wired with active state synced; Account/Cart remained wired.
- [x] Every visible home control click test passes: 160 controls at 390px, 159 at 820px, 158 at 1280px, 158 at 1920px; each click has a visible effect.
- [x] ShopCategories and FullLook rail arrows disable at scroll boundaries, removing dead controls at large widths.
- [x] Missing-env errors name `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_ID`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` where relevant.

| Area | Result |
| --- | --- |
| Lint, unit tests, build, audit, secret scan | PASSED |
| Browser suites at 390/820/1280/1920px | PASSED — 44/44 |
| Every home control produces a visible effect | PASSED — 160/159/158/158 |
| Broken controls fixed | hamburger submenus, support bubble overlap, saved drawer, cart quantity, rail arrows |
| Failed local checks | none remaining |
| Open / UNTESTED | Real admin auth/RLS, Edge Functions/payments, business data, product images, reference image |

## Supabase — LIVE DATA APPLIED, AUTH/RLS UNTESTED

- [x] Supabase URL and publishable key set in Cloudflare build variables and the local gitignored `.env`.
- [x] Applied migrations `0001`–`0011`, including `product_variants` per-size stock, RLS policies and admin role checks; `seed.sql` loaded 42 products.
- [x] Confirmed live home page loads real `products` rows with no console errors; Supabase Auth site URL and `/admin` redirect URLs configured.
- [ ] Verify signup, login, logout, password reset, session persistence and checkout-requires-login.
- [ ] Verify anonymous and authenticated RLS attempts: cross-user cart/wishlist/order reads and writes must be denied; admin-only writes must be denied to normal users.
- [ ] Verify coupons, wishlists, newsletter signup, contact messages and live storage reads/writes.
- [ ] Confirm Storage bucket `product-images` policies and `storage:product-images/<file>` image resolution.
- [ ] Keep the service-role key server-side only; never put it in client env vars or the bundle.

## Payments — UNTESTED

- [ ] Supply Razorpay TEST key ID, TEST key secret and webhook secret.
- [ ] Verify payment success, failure, cancellation, webhook signature, idempotent webhook handling and refund flow.
- [ ] Verify server-side price/stock recalculation rejects tampered client totals, quantities and sizes.
- [ ] Repeat critical payment checks with LIVE keys only after business sign-off.

## Content and business data — UNTESTED

- [ ] Provide `docs/reference/mobile-home.jpg` for the 390px visual comparison.
- [ ] Provide real product photography/imagery to replace fallback campaign shots.
- [ ] Confirm verified WhatsApp number, support email, GST/seller/grievance details, policy and FAQ copy, and shipping/tax rules.
- [ ] Review final legal/policy pages and footer links on mobile and desktop.

## Hosting and launch — CLOUDFLARE LIVE, SIGN-OFF PENDING

- [x] Cloudflare Workers project `roxr-storefront` builds from `admin-panel`; live origin is `https://roxr-storefront.supportroxer.workers.dev`.
- [x] `SITE_URL`, `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` set as Cloudflare build variables; canonical/sitemap/robots use the live origin.
- [x] Production headers/CSP served from `public/_headers`; `/admin` renders the sign-in screen without a redirect loop.
- [x] Live storefront and admin URLs checked in a browser with no console errors.
- [ ] Re-run Lighthouse and a full keyboard/accessibility audit against the deployed origin.
- [x] Pushed `admin-panel` to GitHub; launch sign-off remains blocked by the UNTESTED items above.

## Known non-blocking Lighthouse findings

- Best Practices deductions are `font-size` (mobile) and expected Supabase-missing console errors. Neither affects Accessibility, SEO or the ≥90 target.
- Performance diagnostics still flag oversized third-party/category JPEGs and DOM size, but measured Lighthouse scores are above 90 on both mobile and desktop.
