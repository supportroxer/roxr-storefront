# ROXR accounts setup

1. Create a separate Supabase project for ROXR. Enable email/password sign-in and email confirmation. Set the site URL and allowed redirect URLs to the ROXR site and the local development URL.
2. Run `supabase/admin_roles.sql` in the Supabase SQL editor.
3. Copy `.env.example` to `.env` and set the project URL and publishable/anon key. For deployment, set the same Vite environment variables in the build environment. Never use a secret or service-role key in the browser or commit it to Git.
4. Create the administrator in Supabase Authentication, then grant their user ID access by running this in the SQL editor (replace the UUID with the user's actual ID):

   `insert into public.admin_users (user_id) values ('00000000-0000-0000-0000-000000000000');`

5. Customers may sign up from My Account and confirm their email. Signup does not grant admin rights. Further administrator grants are made by a trusted project owner in Supabase.

Supabase Auth stores passwords as hashes and manages sessions. The browser stores session tokens, not the password. Protect the Supabase owner account and configure production email delivery.

The shared catalog starts empty. Administrators can add products using HTTPS image URLs; published products appear on the storefront. Database policies allow public reads of published products and only administrators to change products and storefront content. Signed-in customers can submit support requests and administrators can close them. Live orders, customer management, checkout and payments are not connected. Test account and database permissions against the configured project before using real data.
