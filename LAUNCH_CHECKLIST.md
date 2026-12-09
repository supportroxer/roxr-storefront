# ROXR Launch Checklist

Branch: `release`. Live site: `https://roxr-storefront.supportroxer.workers.dev`; live admin: `/admin`. Cloudflare currently builds from `admin-panel`; `release` has a pull request to `main`, but Cloudflare's production branch has not been changed. Supabase project `ojupdhosoxjyhtfgothh`. UNTESTED means it needs live credentials, deployed access, real accounts or business data.

## Local verification — actually run on `release`

- [x] `npm run lint` — no errors.
- [x] `npm test` — 25/25 unit tests, 5 files.
- [x] `npm run build` with `SITE_URL=https://roxr-storefront.supportroxer.workers.dev`.
- [x] Playwright `npx playwright test --trace=off --workers=1` — 44 passed, 4 skipped (responsive variants); Men/Women hamburger tests run below 1024px and desktop mega-menu tests at 1024px+; viewports 390/820/1280/1920. Every visible home-control sweep passed at those widths. Full suite also run; default 4-worker runs on this machine were slower/flaky under load.
- [x] Separate production-preview sweep at 320/390/820/1280/1920: no horizontal overflow, no broken rendered images, no failed image responses; all 296 rendered local image references + all rendered `srcset` variants checked; page weights on this checkout ~0.68–1.04 MB per width after scrolling (see Phase 1; not deployed-origin transfer size).
- [x] Local Lighthouse mobile run: Performance 95, Accessibility 100, Best Practices 100, SEO 100. An earlier mobile run scored 89; local runs are not deployed-origin verification.
- [x] Local Lighthouse desktop run: Performance 100, Accessibility 100, Best Practices 100, SEO 100. An earlier run scored 79; local runs are not deployed-origin verification.
- [x] `npm audit --audit-level=high` — 0 high, 0 critical. `npm audit` currently reports one low `minimatch` advisory.
- [x] Secret scan of tracked source, generated `dist`, and environment ignore rules: no real secrets or secret-key values found. Browser code uses only `VITE_SUPABASE_URL` + `VITE_SUPABASE_PUBLISHABLE_KEY`.
- [x] Security headers + CSP present in `public/_headers`; CSP allows only Supabase + Razorpay extras. No external Google fonts; self-hosted fonts. Keyboard/accessibility coverage in existing Playwright + automated Lighthouse checks run.
- [x] Images: shared responsive picture output, local AVIF/WebP/JPEG at 320/480/640/960/1280/1600, blur placeholders, no hotlinks; `product-images` Storage remains optional.
- [ ] Apply migrations `0001`–`0013`, especially `0012_admin_phase4.sql` + `0013_admin_users_last_owner_guard.sql`.
- [ ] Re-run Playwright + keyboard/accessibility + Lighthouse against the deployed `release` origin; verify production CSP headers.
- [ ] Deploy `admin-users`, `create-order`, `cod-order`, `razorpay-webhook`, `cancel-order`, `refund-order`; set secrets.
- [ ] Open/push PR `release`→`main`, then make `main` the Cloudflare production branch; confirm Cloudflare uses `release`/`main` source correctly and a single source of truth.
- [ ] Remove replaced `admin-panel` builds/branches after `main` is verified.

## Supabase + payments — UNTESTED

- [ ] Owner/manager/support real accounts; TOTP, AAL2, role restrictions, 30-minute activity + idle session gates.
- [ ] Admin Settings, Content, Customers CSV/detail, Newsletter CSV/unsubscribe, Coupons, atomic product+variants, audit log, dashboard cancelled/refunded rule.
- [ ] Owner invites, role changes, removal; last-owner protection; no cross-user reads/writes; no admin-only writes for customer/anonymous; RLS attack script `supabase/tests/rls_attack_tests.sql`.
- [ ] Razorpay TEST success, failure, cancellation, replayed + tampered webhooks, amount/quantity/coupon tampering, stock reservation/release, COD on/off + limit, serviceable PIN, refund with stock restore.
- [ ] Razorpay TEST keys + webhook secret; order confirmation email only if a provider key is supplied (not implemented).
- [ ] Storage bucket policies, upload/reorder/delete, CSV import; live `product-images` upload (bundled local images already verified).
- [ ] Serviceable PINs, shipping/free-shipping, COD, shipping/tax, offer, hero, legal, support, GST, grievance, policies + FAQ against real business data.
- [ ] Real tracking + `order_events` + cancel pending against a real order; verify no fake tracking.

## Business/reference — NEEDS FROM ME

- Verified WhatsApp, support email/phone, seller legal name/address/GST, grievance officer, business policies + FAQ.
- Real product photography if bundled product shots are not acceptable.
- `docs/reference/mobile-home.jpg` if visual reference comparison is required.
- Razorpay TEST keys + webhook secret; Supabase owner test accounts + Cloudflare/GitHub access.
- Confirmation email key/provider if email is required.
- Confirm dashboard rule (currently cancelled + refunded excluded) and shipping/tax/COD/PIN rules.
- Optional service-role key **shell only** if bundled images need Storage upload; never in `.env`, Git, `dist`, or browser.
