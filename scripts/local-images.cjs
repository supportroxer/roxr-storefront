const fs = require('node:fs');
const path = require('node:path');
const process = require('node:process');
const sharp = require('sharp');
const source = path.join(process.cwd(), 'src/assets');
const target = path.join(process.cwd(), 'public/images');
const audit = [];
async function visit(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) { await visit(full); continue; }
    if (!/\.(png|jpe?g|webp)$/i.test(entry.name)) continue;
    const relative = path.relative(source, full).replace(/\\/g, '/');
    const image = sharp(full); const metadata = await image.metadata();
    const size = fs.statSync(full).size;
    audit.push({ file: relative, bytes: size, width: metadata.width, height: metadata.height, flagged: size > 300000 || metadata.width > 2000 });
    const output = path.join(target, relative.replace(/\.(png|jpe?g|webp)$/i, '.webp'));
    fs.mkdirSync(path.dirname(output), { recursive: true });
    await image.resize({ width: relative.includes('hero') ? 1600 : 960, withoutEnlargement: true }).webp({ quality: 78 }).toFile(output);
  }
}
visit(source).then(() => fs.writeFileSync('IMAGE_AUDIT.json', JSON.stringify(audit, null, 2) + '\n'));
