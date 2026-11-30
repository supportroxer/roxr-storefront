# ROXR Storefront

Responsive clothing storefront and admin console built with React 19, Vite 6, Tailwind CSS v4 and Supabase. Page markup lives in `src/templates/`; behaviour is split between React components (`src/components/`) and the DOM scripts in `src/legacy/` that are being migrated.

## Requirements

- Node.js 20 or later
- A Supabase project (URL and publishable key)

## Run locally

```sh
npm install
cp .env.example .env
npm run dev
```

Set these in `.env` before signing in or loading catalog data:

| Variable                        | Purpose                                               |
| ------------------------------- | ----------------------------------------------------- |
| `VITE_SUPABASE_URL`             | Supabase project URL                                  |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable/anon key                         |
| `VITE_RAZORPAY_KEY_ID`          | Razorpay **public** key id (only needed for checkout) |

Only public values belong in `.env`. A service-role key, Razorpay secret or any other private credential must never be committed or shipped to the browser — those go in Supabase Edge Function secrets: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and optional `SHIPPING_PAISE` / `TAX_RATE_BASIS_POINTS` (both default to `0`). Deploy the functions in `supabase/functions/` and point the Razorpay webhook at `razorpay-webhook`.

Apply the migrations in `supabase/migrations/` in filename order (`0001` … `0011`) in the Supabase SQL editor, then run `supabase/seed.sql` and `supabase/tests/rls_tests.sql`. Migration `0008` adds atomic coupon redemption and per-customer wishlists; `0009` adds atomic stock changes, admin status history and the audit log; `0010`/`0011` add admin roles, MFA and core admin operations. The seeded `ROXR25` code gives 25% off the server-priced item subtotal and is validated again when an order is created. To upload the seeded product photos, set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in the shell (never in `.env`) and run `node supabase/scripts/upload-images.mjs`. See [`src/legacy/ADMIN_SETUP.md`](src/legacy/ADMIN_SETUP.md) for administrator access.

Vite prints a local URL. Open it on the computer, or use the computer's LAN IP on a phone connected to the same Wi-Fi.

## Production build

```sh
npm run build
npm run preview
```

The deployable static site is generated in `dist/` and includes both the storefront (`/`) and admin page (`/admin`, also `/admin.html`). Production is a Cloudflare Workers static-asset build from the `admin-panel` branch; `public/_headers` supplies the security headers. Do not add a catch-all `public/_redirects` rule — Cloudflare treats it as a loop.

## Project layout

- `src/components/` — React components for storefront and admin sections
- `src/pages/` — storefront and admin page composition
- `src/legacy/` — DOM behaviour and styling retained from the static version
- `src/templates/` — page markup split into reusable templates
- `src/lib/` — shared Supabase client and sanitisation helpers
- `src/store.jsx`, `src/router.jsx` — app configuration and page routing
- `supabase/` — versioned migrations, seed data and Edge Functions
