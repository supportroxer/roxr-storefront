# ROXR admin access setup

The admin sign-in page is prepared for Supabase Auth, using a separate ROXR project. It is not connected until you configure the project.

1. Create a new Supabase project for ROXR. Do not use the hostel project.
2. In Supabase Authentication, create an administrator account and turn off public sign-ups.
3. Copy `supabase-config.example.js` to `supabase-config.js` in this folder.
4. Put the new project URL, its browser-safe publishable/anon key, and the administrator email in `supabase-config.js`.
5. Never put a service-role key in website files. It bypasses database security.

The configured email list currently controls the sign-in page UI. It does not protect shared database data by itself. Catalog edits and content are still kept in this browser's local storage; there is no shared database, order processing, or payment integration in this static prototype. Before storing shared/live business data, create the Supabase tables and row-level security policies and connect the admin operations to them.

When opened as a local file or on localhost, `OPEN LOCAL PREVIEW ONLY` is available so you can continue reviewing the panel without signing in. That preview is not secure and must not be used with real data.
