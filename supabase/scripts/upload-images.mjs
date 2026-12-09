// Server-side only. Requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the
// shell environment; never put a service-role key in .env or browser code.
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before running this script.');
  process.exit(1);
}

const files = [
  'men-core-tee.jpg', 'men-urban-tee.jpg', 'men-black-hoodie.jpg', 'men-polo.jpg',
  'men-graphic-tee.jpg', 'men-street-fit.jpg', 'men-green-hoodie.jpg', 'men-hoodie.jpg',
  'women-crop-top.jpg', 'women-oversized-tee.jpg', 'women-yellow-tie.jpg',
  'women-ruffle-blouse.jpg', 'women-check-vest.jpg', 'women-polka-halter.jpg',
  'women-classic-tee.jpg', 'women-hero-ai.jpg', 'men-cargo-joggers-ai.png',
];

const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
let failed = false;
for (const file of files) {
  const path = resolve('assets-src/categories', file);
  const body = await readFile(path);
  const contentType = file.endsWith('.png') ? 'image/png' : 'image/jpeg';
  const { error } = await db.storage.from('product-images').upload(file, body, { contentType, upsert: true });
  if (error) { console.error(`${file}: ${error.message}`); failed = true; }
  else console.log(`uploaded ${file}`);
}
process.exitCode = failed ? 1 : 0;
