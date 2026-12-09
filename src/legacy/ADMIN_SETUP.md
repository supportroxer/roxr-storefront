# ROXR accounts setup

1. Create a dedicated Supabase project for ROXR. Enable email/password sign-in and email confirmation. Set the site URL and allowed redirect URLs to the storefront origin and the local development URL.
2. Apply `supabase/migrations/0001_initial_schema.sql` through `0009_admin_operations.sql` in filename order, then `supabase/seed.sql`. Run `supabase/tests/rls_tests.sql` and confirm every check passes; it only prints notices and rolls back its changes. Upload product photos with `node supabase/scripts/upload-images.mjs` after setting `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in the shell only (never in `.env` or Git).
3. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. For deployment, set the same Vite variables in the build environment. Never use a secret key or service-role key in the browser or commit it to Git.
4. Create the administrator in Supabase Authentication, then grant that user ID access by running this in the SQL editor (replace the UUID with the user's actual ID):

   ```sql
   insert into public.admin_users (user_id) values ('00000000-0000-0000-0000-000000000000');
   ```

5. There is no local-preview bypass. The admin workspace appears only after a valid Supabase session **and** a matching row in `admin_users`. Signing in without that row shows an "administrator access" message. Enable Supabase MFA (TOTP) and set up an authenticator under Security; admin sessions close after 15 minutes of inactivity.
6. Customers may sign up from My Account and confirm their email. Signup never grants admin rights; further administrator grants are made by a trusted project owner in Supabase.

Supabase Auth stores password hashes and manages sessions; the browser stores session tokens, not passwords. Protect the Supabase owner account and configure production email delivery.

Catalog products and storefront content are read from Supabase by both the storefront and the admin console. Row Level Security allows public reads of published products and restricts writes to administrators. Private credentials used by payment and email integrations belong in Supabase Edge Function secrets, never in `.env` or browser code.
