# ROXR store admin — final report (Phases 0–2)

Branch: `admin-panel`. Base: `complete-app`.
Live site: `https://roxr-storefront.supportroxer.workers.dev` (Cloudflare Workers build from `admin-panel`).
Live admin sign-in: `https://roxr-storefront.supportroxer.workers.dev/admin`.
Live Supabase project: `ojupdhosoxjyhtfgothh`; migrations `0001`–`0011` and `seed.sql` applied; 42 products seeded.

## DONE

- Phase 0 baseline: `npm ci` (191 packages, 0 vulnerabilities), lint/build/audit, and a full-history secret scan. No real secret, JWT, service-role key, payment secret or webhook secret was found; no rotation is needed.
- Phase 1 foundation: `0010_admin_roles_mfa.sql`, owner/manager/support roles, AAL2/TOTP requirement, enrollment gate, 30-minute activity and idle gates, `admin_ping()`, role-aware 14-section nav, mobile drawer, and `noindex` on `admin.html`.
- Phase 2 core operations: product editor (SKU, SEO, compare-at, publish/archive), WebP upload with validation/reorder/cover/delete, bulk publish/unpublish/archive/price, CSV import/export, atomic inline inventory edits with rollback, order filters/pagination/detail/timeline/tracking/COD/print/refund, dashboard RPC rendering, support inbox status/note/assignee/phone/reply links.
- Phase 2 SQL: `0011_admin_core_operations.sql`. Every privileged RPC re-checks role, AAL2 and the 30-minute activity gate through `admin_has_role()`.
- Every action has a loading state, success toast and error message. Destructive actions confirm first. DB values are escaped; no raw `innerHTML` with unescaped DB values.
- Hyperlinks: admin has no `href="#"` or missing-`href` anchors; the storefront click sweep verifies every visible link produces an observable effect. Admin `mailto:` links keep `@` intact.
- Live Supabase SQL fixes applied: named RPC arguments, record-loop syntax and `conrelid` in `0011`; the Razorpay webhook call now uses `p_order`.
- Cloudflare build variables set for the live origin, Supabase URL and publishable key; production branch set to `admin-panel`; Supabase Auth site URL and three redirect URLs set to the live origin/admin paths.
- Live storefront and `/admin` sign-in render with no browser console errors.

### Verification

| Check | Result |
| --- | --- |
| `npm run lint` | PASS — no errors or warnings |
| `npm test` | PASS — 3 files, 13 tests |
| `npm run build` | PASS — 191 modules, `admin.html` emitted |
| `npm audit` | PASS — 0 vulnerabilities (Phase 0; no dependencies changed since) |
| Playwright full suite | PASS — 44/44 at 390, 820, 1280 and 1920px (4 workers) |
| Every-home-control sweep | PASS — 160/159/158/158 controls at 390/820/1280/1920px |
| Uncaught page errors in admin E2E | None |
| Live storefront `/` | PASS — real Supabase data, no console errors |
| Live admin `/admin` and `/admin.html` | PASS — sign-in screen, no console errors |
| Live Supabase migrations and seed | PASS — 42 products visible in `public.products` |
| Secret scan | PASS — worktree and full history clean |

## PARTIAL / UNTESTED

- No admin user exists in Supabase Auth yet and no `admin_users` membership was inserted. Real login, TOTP/AAL2, role fetch, RLS, Storage policies, RPC writes and 30-minute expiry remain **UNTESTED**.
- Supabase Edge Functions are not deployed and no edge secrets were set; checkout, webhook and refund E2E are **UNTESTED**.
- Product images from `storage:product-images/...` were not uploaded; live image resolution is **UNTESTED**.
- CSV import against a real authenticated admin session, and real Storage upload/reorder/delete, are **UNTESTED**.
- Razorpay TEST key ID, secret and webhook secret are missing, so no live payment or refund was started.
- Business content is missing: support email/phone, WhatsApp, legal name, GST, address, grievance officer, policies, shipping/COD rules and serviceable PIN codes.
- The append-only `admin_audit_log` guard can block deletion of auth users referenced in audit rows. Confirm this behaviour is acceptable before inviting/removing admins.
- `docs/reference/mobile-home.jpg` is still absent; the 390px reference comparison is **UNTESTED**.
- Admin Lighthouse and a full keyboard/accessibility audit were not run. Only responsive rendering, touch-target checks and the admin click test were run.
- Product save still uses two writes (product upsert, then stock RPC). A network drop between them can leave a product saved without its size rows. Decide whether to replace them with one RPC before heavy use.

## NOT DONE

Phase 3+ was deliberately stopped after Phase 2, as requested:

- Customers: search, detail view and CSV export.
- Settings: shipping/COD rules, serviceable PIN codes and legal details (form is present but inert).
- Newsletter: subscriber list, search, export and unsubscribe.
- Admin users: invite/remove handler (form is present but inert).
- Reviews moderation (no reviews table exists).
- Expanded RLS attack tests, full live-data admin E2E, CI, accessibility audit and Lighthouse.

## ISSUES FOUND

Fixed during Phase 2 and live deployment work:

1. Carousel arrows scroll smoothly; the click sweep snapshotted before the scroll started, causing an intermittent 1920px failure. The test now waits for `gridScroll` to change.
2. `fromRow()` omitted `sku`, so editing a saved product wiped its SKU. SKU is now read, searched, shown in inventory and round-trips through CSV.
3. Admin `mailto:` links encoded `@` as `%40`, which can fail in mail clients. They now keep `@` and `.` while still encoding other characters.
4. Cancel and × buttons in the product dialog submitted the form. They are now `type="button"` with explicit close handlers.
5. The image-reference regex rejected real HTTPS URLs. It now accepts `https://…` references.
6. The support status dropdown marked every option `selected`. It now selects exactly the item's status.
7. Image drag-reorder was missing; cards now reorder and update the image references.
8. At 820px the filter bar pushed RESET off-screen. The bar now wraps.
9. `admin_set_inbox_item()` used `FOUND` after `EXECUTE`, which is never set. It now uses `GET DIAGNOSTICS row_count`.
10. Paid orders could be double-reserved on cancellation, and a cancelled COD order could still be marked paid. Cancellation now restocks paid orders, and eligibility checks lock the order row.
11. Concurrent COD marking or stock restoration could double-deduct/double-add inventory. Both RPCs now lock the order row.
12. Inventory edits below reserved units would violate the variant constraint. `set_product_variants()` clamps stock to at least reserved.
13. The Edge Function helper imported Supabase from `esm.sh`; it now uses the pinned npm package.
14. Live SQL migrations had invalid named arguments, `FOR … IN SELECT` syntax and a missing `conrelid`; all were fixed and applied.
15. Cloudflare rejected the catch-all `_redirects` rule as an infinite loop. It was removed; the SPA fallback comes from the Workers static asset host.
16. `/admin.html` redirected to `/admin`, but the router only recognised `/admin.html`, so the admin URL showed a 404. The router now treats `/admin` as the admin page; no `_redirects` rewrite is used.
17. Local E2E became flaky when `.env` held live Supabase values because the admin session probe hid the test workspace. Playwright now starts its test server with empty Supabase vars and runs 4 workers.

Remaining issue: the two-write product save described under **PARTIAL / UNTESTED** is not atomic.

## NEEDS FROM ME

- Create test owner/manager/support users in Supabase Auth, add `admin_users` rows, enable TOTP MFA and verify real AAL2 admin flows.
- Razorpay TEST key ID, secret and webhook secret.
- Business content: support email/phone, WhatsApp number, legal name, GST, address, grievance officer, policies, shipping/COD rules and serviceable PIN codes.
- Product photography to replace fallback campaign images.
- `docs/reference/mobile-home.jpg`.
- Decision on the non-atomic product save, and on whether cancelled/refunded orders should count as dashboard revenue.

## LAUNCH CHECKLIST

- [x] Local lint, unit tests, build and audit pass.
- [x] 44/44 Playwright tests pass at 390/820/1280/1920px.
- [x] All visible home controls and links produce an observable effect.
- [x] Admin sections, editor, filters, exports and hyperlink wiring respond at all four widths.
- [x] Branch `admin-panel` committed and pushed; Cloudflare build from `admin-panel` is active.
- [x] Migrations `0001`–`0011` and `seed.sql` applied to the live Supabase project.
- [x] Live Cloudflare build variables, production branch and Supabase Auth URL configuration set.
- [ ] Invite three test admins and verify owner/manager/support access with real AAL2 sessions.
- [ ] Verify RLS deny cases, Storage upload/reorder/delete, CSV import/export and the audit log.
- [ ] Deploy Edge Functions and secrets; verify Razorpay TEST checkout, webhook and refund with stock restore.
- [ ] Supply business content, product imagery and reference image; review legal/policy pages.
- [ ] Decide on atomic product save and dashboard revenue rules.
