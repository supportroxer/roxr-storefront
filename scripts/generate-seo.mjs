import { writeFileSync } from 'node:fs';

// Set SITE_URL to the deployed origin before building for production.
const site = (process.env.SITE_URL || 'http://localhost:4173').replace(/\/$/, '');
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${site}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>
</urlset>
`;
writeFileSync(new URL('../public/sitemap.xml', import.meta.url), xml);
console.log(`Wrote public/sitemap.xml for ${site}${process.env.SITE_URL ? '' : ' (set SITE_URL for production)'}`);
