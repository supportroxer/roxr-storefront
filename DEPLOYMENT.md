# ROXR deployment

## 1. Supabase

1. Create a Supabase project. Enable email/password sign-in and email confirmation; set the site URL and redirect URLs to the deployed storefront origin (live project: `ojupdhosoxjyhtfgothh`).
2. In the SQL editor, apply `supabase/migrations/0001_initial_schema.sql` through `0017_audit_hardening.sql` in filename order. (0014 grants service-role execute on stock/coupon RPCs, 0015 adds the size-chart category, 0016 is the security hardening, 0017 is the audit hardening: atomic order creation, rate limiter, reservation expiry, scoped idempotency, dashboard revenue fix.)
3. Run `supabase/seed.sql`, then `supabase/tests/rls_tests.sql`. Every RLS check must pass; the test script rolls back its changes.
4. Product photos ship with the build: `npm run images` generates `public/images/` from `assets-src/`. The bucket is optional and only needed for admin uploads. To enable it, create a public `product-images` bucket, then set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` **in the shell only** and run `node supabase/scripts/upload-images.mjs`. Never put the service-role key in `.env` or Git. Legacy `storage:product-images/...` rows resolve to the bundled images until then.
5. Create the first administrator in Supabase Authentication and insert their user ID into `public.admin_users` as described in `src/legacy/ADMIN_SETUP.md`. Enable TOTP MFA and set it up from the admin Security page. Admin sessions end after 30 minutes of inactivity.

## 2. Edge Functions

Deploy `create-order`, `cod-order`, `razorpay-webhook`, `cancel-order`, `refund-order`, `admin-users`. `_shared/` is bundled automatically; it is not a separate Edge Function.

### Exact Supabase CLI commands

```sh
npx supabase login
npx supabase link --project-ref ojupdhosoxjyhtfgothh
npx supabase db push
npx supabase functions deploy create-order cod-order razorpay-webhook cancel-order refund-order admin-users

npx supabase secrets set \
  RAZORPAY_KEY_ID='rzp_test_YOUR_KEY_ID' \
  RAZORPAY_KEY_SECRET='YOUR_TEST_SECRET' \
  RAZORPAY_WEBHOOK_SECRET='YOUR_WEBHOOK_SECRET' \
  SUPABASE_SERVICE_ROLE_KEY='YOUR_SERVICE_ROLE_KEY' \
  SUPABASE_ANON_KEY='YOUR_ANON_OR_PUBLISHABLE_KEY'
```

`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` are Supabase-provided/reserved where applicable; if you set `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_ANON_KEY`, use only the server-side secret store. Never put a service-role/secret key in `VITE_*`, `.env` committed to Git, browser code, `dist/`, logs, screenshots or issue text. Do not invent keys; stop that item until the values are supplied.

Required secrets for payment functions: **`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`**. `SUPABASE_ANON_KEY` supports session verification; `SUPABASE_URL` is provided. Optional `SHIPPING_PAISE`, `TAX_RATE_BASIS_POINTS`; shipping/free-shipping in `store_settings.data` takes precedence for `shippingPaise` / `freeShippingThresholdPaise`. `codEnabled`, `codLimitPaise`, `serviceablePins`, `couponCode`, `heroOffer`, `heroVoucher`, `supportEmail`, `supportPhone`, `supportWhatsapp`, `sellerLegalName`, `sellerAddress`, `sellerGst`, `grievanceOfficer`, `categoryChips`, `policies`, `faq`, and `hero*` values are storefront JSON settings, not secrets.

Razorpay webhook URL: `https://<project>.supabase.co/functions/v1/razorpay-webhook`. Subscribe to `payment.captured`, `order.paid`, `payment.failed`, `refund.processed`, and verify signature + replay/idempotency + disposable-order tests. Prices, stock, discounts and totals are always recalculated server-side; browser-submitted amounts are never accepted.

Confirmation email is **not implemented**; a Resend/SMTP key alone is not enough without an email-sending integration.

## 3. Build

```sh
npm ci
SITE_URL=https://your-store.example npm run build
```

Set these browser variables in the build environment:

| Variable                        | Purpose                    |
| ------------------------------- | -------------------------- |
| `VITE_SUPABASE_URL`             | Supabase project URL       |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Publishable/anon key       |
| `VITE_RAZORPAY_KEY_ID`          | Razorpay **public** key id |

`SITE_URL` writes the absolute URLs in `public/sitemap.xml`. The build still succeeds without it but emits a localhost sitemap, so set it for production.

## 4. Hosting

The live site is a Cloudflare Workers static-asset project built from the `admin-panel` branch. Set `SITE_URL`, `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` as Cloudflare build variables; use `npm run build` and `npx wrangler deploy`. `public/_headers` supplies the security headers. Do not add a catch-all `public/_redirects` rule: Cloudflare rejects it as a loop. `/admin` and `/admin.html` both resolve to the admin entry point through `src/router.jsx`.

## 5. Verification

```sh
npm run lint
npm test
npm run build
npx playwright install --with-deps chromium
npm run test:e2e
```

Without Supabase and Razorpay credentials, the automated checks cover rendering, sanitisation helpers and product URL behaviour only. Live auth, SQL/RLS, Storage uploads, coupon redemption, payments, webhooks and refunds must be exercised against a configured project before launch.
