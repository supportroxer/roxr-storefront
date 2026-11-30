# ROXR photo guide

Use photos at least 1600 pixels on the long side. For products, use a 4:5 portrait crop, consistent backgrounds and lighting, and front, back and detail views. Add the model's height and the size worn when available. Check that faces and clothing remain visible in the crop.

`IMAGE_AUDIT.json` lists the existing originals, their dimensions and file sizes. Images over 300 KB or wider than 2000 pixels are flagged. Optimized WebP copies are currently in `public/images`.

The full multi-format responsive image optimizer is not yet configured. `scripts/local-images.cjs` generated these WebP copies using Sharp, but installing Sharp and completing the requested AVIF/JPEG variants requires dependency installation.
