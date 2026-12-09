# Admin panel — Phase 0 audit

Branch: `admin-panel` (created from `complete-app` at `9e6d716`).

## Command results

| Command | Result |
| --- | --- |
| `npm ci` | PASS — 191 packages added, 192 audited, 0 vulnerabilities |
| `npm run lint` | PASS — no errors or warnings |
| `npm run build` | PASS — 187 modules, `admin.html` emitted, default `SITE_URL=http://localhost:4173/` |
| `npm audit --audit-level=low` | PASS — 0 vulnerabilities |

`npm test` was not in the Phase 0 command list. Inherited results from `complete-app` were 7/7 unit and 36/36 Playwright, but those are not re-verified on this branch yet.

## What works

- `admin.html` + React router mount the admin shell; Vite emits a second HTML entry (`admin.html:15`, `src/router.jsx:6`).
- Supabase client comes from npm, not CDN (`src/lib/auth.js:1`, `package.json:19`). No browser `esm.sh` import.
- Email/password login, TOTP challenge/verify, `admin_users` membership check, logout, auth listener, 15-minute idle logout (`src/legacy/admin-auth.js:48,63–104,170–179`).
- Sections render: overview stats, products/stock, orders, coupons, content, support requests, message inbox, audit log, security/MFA (`src/templates/admin-sidebar.html:4–12`).
- Product list/search/filter, upsert/delete, atomic stock RPC, Storage upload, CSV export, order status RPC, refund Edge Function, coupon/content/support/audit/MFA flows are wired (`src/legacy/admin.js:38–72,75–121,154–160,211–260,272–318,342–355,409–438`).
- DB values in admin HTML are escaped (`src/lib/sanitize.js:2–6`, `src/legacy/admin.js:134–160,186–190`).
- RLS exists on all 13 public tables; Storage bucket policies exist; checkout/refund use service role only server-side (`supabase/migrations/0001–0009`, `supabase/functions/refund-order/index.ts:6–15`).

## Broken or unsafe

- MFA is optional client-side; an aal1 admin token can still call APIs. Idle timeout is browser-only (`admin-auth.js:23–35,102–104`).
- No `role` column or owner/manager/support enforcement; every `admin_users` row is a full admin (`0001_initial_schema.sql:16–19`).
- Destructive refund, cancel order, close request/message and stock decrement lack confirmation (`admin.js:270–272,272–291,319–339,344–355`).
- Audit failures are `console.warn` only; catalog load failures have no retry UI (`admin.js:33–36,68–71`).
- Coupon flat value is stored as raw paise but displayed as ₹ value; entering `100` can create ₹1 (`admin.js:160,298,362,373–377`).
- Unbounded `select()` calls rely on PostgREST row caps; no explicit pagination (`admin.js:41–60`).
- No audit triggers; logging is opt-in and `admin_audit_log` is not immutable (`0009_admin_operations.sql:4–25`).
- `esm.sh/@supabase/supabase-js@2` is used server-side in `_shared/server.ts:1`; supply-chain risk, not a browser secret leak.
- Current `dist/` and `public/` ship localhost canonical/sitemap URLs and a 43-product starter catalog fallback (`src/legacy/app.js:30–82`, `dist/index.html:14`).

## Secrets and leftovers

- No real secret, JWT, service-role key, payment secret or webhook secret in worktree or full git history. No rotation needed.
- Placeholders only in `.env.example`, old `supabase-config.example.js` and docs.
- Historical leftovers removed from HEAD: `OPEN LOCAL PREVIEW`, `roxr-products` localStorage catalog, browser `esm.sh` import.
- Current leftovers needing cleanup: localhost SEO defaults, starter product fallback, server-side `esm.sh`, stale `admin_roles.sql` reference in `0001_initial_schema.sql:1`.

## Feature status

| Feature | Status | Fix needed |
| --- | --- | --- |
| Login + TOTP MFA + 30m idle | Partial | Enforce AAL2 in RLS/Edge Functions; 30m idle; server-side activity check where possible |
| Roles owner/manager/support | Missing | Role column, helpers, RLS policies, Edge checks, role-aware menu |
| Responsive admin layout | Partial | Add missing sections; mobile drawer/bottom menu; fix dialog overflow and 320px cramping |
| Supabase npm client | Working | Keep; no CDN in browser |
| `noindex` on admin | Missing | Add meta tag |
| Products list/filter/sort/pagination | Partial | Sort, pagination, published/low-stock filters, complete fields |
| Product create/edit/duplicate/archive | Partial | Duplicate/archive, description/slug/SEO/badge fields, constraints |
| Image upload/reorder/delete/WebP | Partial | Client WebP compression, reorder, cover, delete, type/size validation |
| Bulk product actions + CSV import | Missing | Publish/unpublish, delete, % price update, CSV import/export |
| Inventory inline atomic edit | Partial | Threshold, out-of-stock list, optimistic/rollback inline edit |
| Orders search/filter/pagination | Partial | Date range, payment filter, pagination |
| Order detail + timeline | Missing | Snapshot items/address/payment/history view |
| Status flow + events | Partial | Enforce valid transitions in RPC; write `order_events` with actor/time |
| Tracking/invoice/CSV/COD mark-paid | Missing | Fields/actions and printable invoice/packing slip |
| Refund via Edge Function | Partial | Confirmation, role+MFA gate, stock restore option |
| Dashboard RPC ranges/charts | Partial | SQL RPC and simple charts |
| Support inbox status/note/assignee | Partial | Phone, assignee, internal note, mailto/WhatsApp |
| Coupons | Partial | Fix paise bug, DB constraints, Edge/RPC validation, usage limits |
| Content/settings editor | Partial | Cover all promises and policy pages |
| Customers/newsletter/admin users | Missing | Add sections, search/export/invite/remove |
| Audit log triggers + filters | Partial | DB triggers, immutable log, filters |
| Reviews moderation | Missing/N/A | Only if reviews exist; none found |
| RLS attack tests | Partial | Expand script; live run UNTESTED without Supabase project |
| Admin E2E click-test at 4 widths | Missing | Add tests |

## Plan

1. Phase 1: roles + MFA/AAL migration, login hardening, 30m idle, role-aware menu/layout, `noindex`. Verify and commit.
2. Phase 2: products, inventory, orders, dashboard, support inbox. Add migrations/RPCs, UI actions, confirmations, loading/success/error states, tests at 390/820/1280/1920. Verify and commit.
3. Stop before Phase 3 until Phase 1/2 are green.
4. Phase 4/5/6 only after Phase 2 verification.

## NEEDS FROM ME

- Supabase test project URL + publishable key, test admin users with owner/manager/support roles, permission to apply migrations.
- Razorpay TEST key/secret/webhook secret for payment/refund E2E.
- GitHub push access for `Ajit-Yd` (currently 403).
- Business settings/content: legal name, GST, address, support email/phone, WhatsApp, policies, shipping/COD rules.
- Hosting target and final `SITE_URL`.
