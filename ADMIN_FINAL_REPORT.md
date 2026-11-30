# ROXR store admin — final report (Phases 0–2)

Branch: `admin-panel`. Base: `complete-app`. Nothing is deployed.
The admin UI was opened locally at `http://127.0.0.1:5173/admin.html` and the workspace renders all 14 sections. Live data is absent because no Supabase credentials were supplied.

## DONE

- Phase 0 baseline: `npm ci` (191 packages, 0 vulnerabilities), lint/build/audit, and a full-history secret scan. No real secret, JWT, service-role key, payment secret or webhook secret was found; no rotation is needed.
- Phase 1 foundation: `0010_admin_roles_mfa.sql`, owner/manager/support roles, AAL2/TOTP requirement, enrollment gate, 30-minute activity and idle gates, `admin_ping()`, role-aware 14-section nav, mobile drawer, and `noindex` on `admin.html`.
- Phase 2 core operations: product editor (SKU, SEO, compare-at, publish/archive), WebP upload with validation/reorder/cover/delete, bulk publish/unpublish/archive/price, CSV import/export, atomic inline inventory edits with rollback, order filters/pagination/detail/timeline/tracking/COD/print/refund, dashboard RPC rendering, support inbox status/note/assignee/phone/reply links.
- Phase 2 SQL: `0011_admin_core_operations.sql`. Every privileged RPC re-checks role, AAL2 and the 30-minute activity gate through `admin_has_role()`.
- Every action has a loading state, success toast and error message. Destructive actions confirm first. DB values are escaped; no raw `innerHTML` with unescaped DB values.
- Hyperlinks: admin has no `href="#"` or missing-`href` anchors; the storefront click sweep verifies every visible link produces an observable effect. Admin `mailto:` links now keep `@` intact.

### Verification

| Check | Result |
| --- | --- |
| `npm run lint` | PASS — no errors or warnings |
| `npm test` | PASS — 3 files, 13 tests |
| `npm run build` | PASS — 191 modules, `admin.html` emitted |
| `npm audit` | PASS — 0 vulnerabilities (Phase 0; no dependencies changed since) |
| Playwright full suite | PASS — 40/40 at 390, 820, 1280 and 1920px |
| Every-home-control sweep | PASS — 160/159/158/158 controls at 390/820/1280/1920px |
| Isolated 1920px sweep after carousel fix | PASS — 3/3 consecutive runs |
| Uncaught page errors in admin E2E | None |
| Secret scan | PASS — worktree and full history clean |

## PARTIAL / UNTESTED

- All live Supabase behaviour is **UNTESTED**: migrations were not applied, so RLS, AAL2 enforcement, roles, Storage policies, RPCs and real reads/writes remain static only.
- The admin Playwright test reveals the shell locally because no Supabase credentials exist. No real login, TOTP challenge, AAL2 session, role fetch or 30-minute expiry was exercised.
- Razorpay TEST payments and refunds are **UNTESTED**. Refund authorization is code-reviewed but no live refund was started.
- CSV import against a real database and image upload to real Storage are **UNTESTED**; only parsing, validation and UI wiring were checked.
- The append-only `admin_audit_log` guard can block deletion of auth users referenced in audit rows. Confirm this behaviour is acceptable before inviting/removing admins.
- `docs/reference/mobile-home.jpg` is still absent; the 390px visual comparison is **UNTESTED**.
- Production hosting, final `SITE_URL`, security headers and CSP for `admin.html` are **UNTESTED**.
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
- Deployment, production headers/CSP and final SEO URLs.

## ISSUES FOUND

Fixed during Phase 2 verification:

1. Carousel arrows scroll smoothly; the click sweep snapshotted before the scroll started, causing an intermittent 1920px failure. The test now waits for `gridScroll` to change.
2. `fromRow()` omitted `sku`, so editing a saved product wiped its SKU. SKU is now read, searched, shown in inventory and round-trips through CSV.
3. Admin `mailto:` links encoded `@` as `%40`, which can fail in mail clients. They now keep `@` and `.` while still encoding other characters.
4. Cancel and × buttons in the product dialog submitted the form. They are now `type="button"` with explicit close handlers.
5. The image-reference regex rejected real HTTPS URLs. It now accepts `https://…` references.
6. The support status dropdown marked every option `selected`. It now selects exactly the item's status.
7. Image drag-reorder was missing; cards now reorder and update the image references.
8. At 820px the filter bar pushed RESET off-screen. The bar now wraps.
9. `admin_set_inbox_item()` used `FOUND` after `EXECUTE`, which is never set; every inbox save would have failed. It now uses `GET DIAGNOSTICS row_count`.
10. Paid orders could be double-reserved on cancellation, and a cancelled COD order could still be marked paid. Cancellation now restocks paid orders, and eligibility checks lock the order row.
11. Concurrent COD marking or stock restoration could double-deduct/double-add inventory. Both RPCs now lock the order row.
12. Inventory edits below reserved units would violate the variant constraint. `set_product_variants()` clamps stock to at least reserved.
13. The Edge Function helper imported Supabase from `esm.sh`; it now uses the pinned npm package.

Remaining issue: the two-write product save described under **PARTIAL / UNTESTED** is not atomic.

## NEEDS FROM ME

- Supabase test project URL + publishable key, test owner/manager/support users, and permission to apply migrations.
- Razorpay TEST key ID, secret and webhook secret.
- Business content: support email/phone, WhatsApp number, legal name, GST, address, grievance officer, policies, shipping/COD rules and serviceable PIN codes.
- Hosting target and final `SITE_URL`.
- `docs/reference/mobile-home.jpg`.
- Decision on the non-atomic product save, and on whether cancelled/refunded orders should count as dashboard revenue.

## LAUNCH CHECKLIST

- [x] Local lint, unit tests, build and audit pass.
- [x] 40/40 Playwright tests pass at 390/820/1280/1920px.
- [x] All visible home controls and links produce an observable effect.
- [x] Admin sections, editor, filters, exports and hyperlink wiring respond at all four widths.
- [x] Branch `admin-panel` committed and pushed.
- [ ] Apply migrations `0001`–`0011` to a Supabase project.
- [ ] Invite three test admins and verify owner/manager/support access with real AAL2 sessions.
- [ ] Verify RLS deny cases, Storage upload/reorder/delete, CSV import/export and the audit log.
- [ ] Verify Razorpay TEST checkout, webhook and refund with stock restore.
- [ ] Supply business content and reference image; review legal/policy pages.
- [ ] Choose hosting, set final `SITE_URL`, deploy and verify headers/CSP/SEO.
- [ ] Decide on atomic product save and dashboard revenue rules.
