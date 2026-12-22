#!/usr/bin/env node
/**
 * Converts generated 4:3 storybook colouring illustrations into crisp 1000×750
 * RGBA transparent-background solid #141B3D ink PNGs suitable for dual-layer
 * flood-fill colouring, and writes a 4×2 cream-paper review contact sheet.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ARTIFACT_DIR =
  '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/5f5bd2d2-73c6-4d88-b9c0-8f9b06fc1b90';
const OUT_DIR = path.join(ROOT, 'public', 'assets', 'colouring');
const SHEET_PATH = '/tmp/colouring_review_sheet.png';

const W = 1000;
const H = 750;
const PAD = 20;
const INK_R = 0x14;
const INK_G = 0x1b;
const INK_B = 0x3d;

const PAGES = [
  { id: 'astronaut-dog', file: 'colouring_astronaut_dog_1797944470725.jpg', cropPct: 0 },
  { id: 'space-cat', file: 'colouring_space_cat_1797944489429.jpg', cropPct: 0 },
  { id: 'rocket', file: 'colouring_rocket_1797944470310.jpg', cropPct: 0 },
  { id: 'dinosaur', file: 'colouring_dinosaur_1797944466543.jpg', cropPct: 0 },
  { id: 'unicorn', file: 'colouring_unicorn_1797944466752.jpg', cropPct: 0 },
  { id: 'butterfly', file: 'colouring_butterfly_1797944496061.jpg', cropPct: 0 },
  { id: 'turtle', file: 'colouring_turtle_1797944490455.jpg', cropPct: 0.055 }, // strip outer frame border
  { id: 'train', file: 'colouring_train_1797944491299.jpg', cropPct: 0 },
];

async function processOne(page) {
  const srcPath = path.join(ARTIFACT_DIR, page.file);
  let img = sharp(srcPath).removeAlpha();
  if (page.cropPct > 0) {
    const meta = await img.metadata();
    const dx = Math.round(meta.width * page.cropPct);
    const dy = Math.round(meta.height * page.cropPct);
    img = img.extract({
      left: dx,
      top: dy,
      width: meta.width - dx * 2,
      height: meta.height - dy * 2,
    });
  }

  const inner = await img
    .resize(W - PAD * 2, H - PAD * 2, { fit: 'contain', background: { r: 255, g: 255, b: 255 } })
    .extend({ top: PAD, bottom: PAD, left: PAD, right: PAD, background: { r: 255, g: 255, b: 255 } })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { data, info } = inner;
  const rgba = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0; i < info.width * info.height; i++) {
    const r = data[i * info.channels];
    const g = data[i * info.channels + 1];
    const b = data[i * info.channels + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    let alpha;
    if (lum >= 218) {
      alpha = 0;
    } else if (lum <= 135) {
      alpha = 255;
    } else {
      alpha = Math.round(((218 - lum) / (218 - 135)) * 255);
    }
    const o = i * 4;
    rgba[o] = INK_R;
    rgba[o + 1] = INK_G;
    rgba[o + 2] = INK_B;
    rgba[o + 3] = alpha;
  }

  const outPath = path.join(OUT_DIR, `${page.id}.png`);
  await sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(outPath);

  const st = await fs.stat(outPath);
  console.log(`Processed ${page.id}.png (${Math.round(st.size / 1024)} KB)`);
  return outPath;
}

await fs.mkdir(OUT_DIR, { recursive: true });
const outPaths = [];
for (const page of PAGES) {
  outPaths.push(await processOne(page));
}

// Build 4×2 contact sheet over cream paper (#FFFDF6)
const tw = 400;
const th = 300;
const gap = 16;
const cols = 4;
const rows = 2;
const sheetW = cols * tw + (cols + 1) * gap;
const sheetH = rows * th + (rows + 1) * gap;

const composites = [];
for (let i = 0; i < outPaths.length; i++) {
  const col = i % cols;
  const row = Math.floor(i / cols);
  const left = gap + col * (tw + gap);
  const top = gap + row * (th + gap);
  const thumb = await sharp(outPaths[i]).resize(tw, th, { fit: 'contain' }).toBuffer();
  composites.push({ input: Buffer.from(`<svg width="${tw}" height="${th}"><rect width="${tw}" height="${th}" rx="18" fill="#FFFDF6" stroke="#141B3D" stroke-width="4"/></svg>`), left, top });
  composites.push({ input: thumb, left, top });
}

await sharp({
  create: { width: sheetW, height: sheetH, channels: 4, background: '#141B3D' },
})
  .composite(composites)
  .png()
  .toFile(SHEET_PATH);

console.log(`Contact sheet saved to ${SHEET_PATH}`);
