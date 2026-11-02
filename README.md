# ROXR Storefront

Responsive ROXR clothing storefront and admin preview, built with React, JSX, JavaScript ES modules, CSS, and Tailwind CSS. The existing storefront design and its legacy interactions are retained during the React migration.

## Run locally

Requirements: Node.js 20 or later.

```sh
npm install
npm run dev
```

Vite prints a local URL. Open it on the computer, or use the computer's LAN IP on a phone connected to the same Wi-Fi.

## Production build

```sh
npm run build
npm run preview
```

The deployable static site is generated in `dist/` and includes both the storefront (`/`) and admin page (`/admin.html`).

## Admin configuration

See [`src/legacy/ADMIN_SETUP.md`](src/legacy/ADMIN_SETUP.md). Use a separate Supabase project for ROXR. Never commit private credentials or a service-role key. The admin page is a prototype until its database and authorization policies are configured.

## Project layout

- `src/components/` — JSX components for storefront and admin sections
- `src/pages/` — storefront and admin page composition
- `src/legacy/` — existing behavior and styling retained from the static version
- `src/templates/` — existing page markup split into reusable component templates
- `src/store.jsx`, `src/router.jsx` — app configuration and page routing
