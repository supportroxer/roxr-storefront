import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import sharp from 'sharp';

const root = new URL('../src/assets/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const walk = dir =>
  readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });

const images = walk(root).filter(path => path.toLowerCase().endsWith('.png'));
for (const source of images) {
  const image = sharp(source);
  const webp = source.replace(/\.png$/i, '.webp');
  const avif = source.replace(/\.png$/i, '.avif');
  await image.webp({ quality: 82, effort: 4 }).toFile(webp);
  await sharp(source).avif({ quality: 55, effort: 4 }).toFile(avif);
  console.log(`${relative(root, source)} -> webp + avif`);
}
