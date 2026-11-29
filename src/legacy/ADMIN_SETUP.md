# ROXR accounts setup

1. Create a dedicated Supabase project for ROXR. Enable email/password sign-in and email confirmation. Set the site URL and allowed redirect URLs to the storefront origin and the local development URL.
2. Apply the SQL files in `supabase/` in filename order in the Supabase SQL editor.
3. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. For deployment, set the same Vite variables in the build environment. Never use a secret key or service-role key in the browser or commit it to Git.
4. Create the administrator in Supabase Authentication, then grant that user ID access by running this in the SQL editor (replace the UUID with the user's actual ID):

   ```sql
   insert into public.admin_users (user_id) values ('00000000-0000-0000-0000-000000000000');
   ```

5. There is no local-preview bypass. The admin workspace appears only after a valid Supabase session **and** a matching row in `admin_users`. Signing in without that row shows an "administrator access" message.
6. Customers may sign up from My Account and confirm their email. Signup never grants admin rights; further administrator grants are made by a trusted project owner in Supabase.

Supabase Auth stores password hashes and manages sessions; the browser stores session tokens, not passwords. Protect the Supabase owner account and configure production email delivery.

Catalog products and storefront content are read from Supabase by both the storefront and the admin console. Row Level Security allows public reads of published products and restricts writes to administrators. Private credentials used by payment and email integrations belong in Supabase Edge Function secrets, never in `.env` or browser code.
