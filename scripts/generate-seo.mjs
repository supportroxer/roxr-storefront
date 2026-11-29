import { readFileSync, writeFileSync } from 'node:fs';

// Set SITE_URL to the deployed origin before building for production.
const site = (process.env.SITE_URL || 'http://localhost:4173').replace(/\/$/, '');
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${site}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>
</urlset>
`;
writeFileSync(new URL('../public/sitemap.xml', import.meta.url), xml);
writeFileSync(
  new URL('../public/robots.txt', import.meta.url),
  `User-agent: *\nAllow: /\nDisallow: /admin.html\nSitemap: ${site}/sitemap.xml\n`
);
const indexPath = new URL('../index.html', import.meta.url);
const html = readFileSync(indexPath, 'utf8').replace(
  /(<link rel="canonical" href=")[^"]+(")/,
  (_, open, close) => `${open}${site}/${close}`
);
writeFileSync(indexPath, html);
console.log(`Wrote SEO files for ${site}${process.env.SITE_URL ? '' : ' (set SITE_URL for production)'}`);
