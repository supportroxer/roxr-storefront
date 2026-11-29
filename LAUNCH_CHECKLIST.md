# ROXR Launch Checklist

Branch: `complete-app`. Nothing is pushed or deployed. Items marked `UNTESTED` need credentials, business data, or a live host before launch sign-off.

## Local verification — PASSED

- [x] `npm ci` succeeds with 191 packages and 0 vulnerabilities.
- [x] `npm run lint` passes with no errors or warnings.
- [x] `npm test` passes 7/7 unit tests (sanitisation, settings, image resolution).
- [x] `npm run test:e2e` passes 4/4 browser tests (shareable product drawer, admin shell, focus trap/restore, 44px touch targets).
- [x] `npm run build` succeeds with `SITE_URL` set to the deployment origin.
- [x] `npm audit` reports 0 high and 0 critical vulnerabilities.
- [x] Worktree and full git history contain no real secrets, tokens, JWTs or service-role keys; no rotation required.
- [x] `dist/` contains no secret-like values; stale demo/placeholder files and unused CSS were removed.
- [x] SEO files are generated from `SITE_URL`: absolute canonical, absolute sitemap URL, robots.txt sitemap entry.
- [x] Security headers configured in both `vercel.json` and `public/_headers`; CSP simulation produced 0 violations, all fonts and local/cross-origin images loaded, and the Razorpay script loaded.
- [x] Runtime XSS injection into a product name was rendered as text in the product card, product drawer and cart; no scripts, event handlers or dialogs executed.
- [x] 320–1536px responsive sweep across Chromium, Firefox and WebKit: 0/48 horizontal overflow, 0/48 undersized controls, 0/48 load failures.
- [x] Keyboard pass: visible 2px red focus rings, logical header order, focus trapped inside cart/search/account/product drawers, Escape closes and restores focus, closed drawers are `inert`.
- [x] Lighthouse mobile: Performance 91, Accessibility 100, Best Practices 93, SEO 100.
- [x] Lighthouse desktop: Performance 97, Accessibility 100, Best Practices 96, SEO 100.

## Supabase — UNTESTED

- [ ] Supply `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for the test project.
- [ ] Apply all SQL migrations, including `product_variants` per-size stock, RLS policies and admin role checks.
- [ ] Confirm home page loads real `products` rows with no console errors. Current fallback cards and “Account service is not configured yet” errors are expected without `.env`.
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

## Hosting and launch — UNTESTED

- [ ] Choose the hosting target; Vercel and Netlify SPA/security-header configs are written but neither is deployed.
- [ ] Set `SITE_URL` to the final production origin for the build so canonical, sitemap and robots URLs are correct.
- [ ] Deploy and verify production headers, canonical, robots.txt, sitemap and SPA fallbacks.
- [ ] Re-run the full browser, security and Lighthouse checks against the deployed origin.
- [ ] Push the local commits only after the checks above pass.

## Known non-blocking Lighthouse findings

- Best Practices deductions are `font-size` (mobile) and expected Supabase-missing console errors. Neither affects Accessibility, SEO or the ≥90 target.
- Performance diagnostics still flag oversized third-party/category JPEGs and DOM size, but measured Lighthouse scores are above 90 on both mobile and desktop.
