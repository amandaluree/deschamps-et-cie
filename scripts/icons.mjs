// Makes the app icon and splash sources in assets/ from resources/icon.png, then: npm run assets
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
const src = 'resources/icon.png';
const { data } = await sharp(src).extract({ left: 8, top: 8, width: 8, height: 8 }).raw().toBuffer({ resolveWithObject: true });
const bg = { r: data[0], g: data[1], b: data[2], alpha: 1 };
const hex = '#' + [bg.r, bg.g, bg.b].map(v => v.toString(16).padStart(2, '0')).join('');
await mkdir('assets', { recursive: true });
await sharp(src).resize(1024, 1024).toFile('assets/icon-only.png');                     // iOS, full bleed
const inner = await sharp(src).resize(660, 660).toBuffer();                              // Android: inside the safe zone
await sharp({ create: { width: 1024, height: 1024, channels: 4, background: { ...bg, alpha: 0 } } }).composite([{ input: inner }]).png().toFile('assets/icon-foreground.png');
await sharp({ create: { width: 1024, height: 1024, channels: 4, background: bg } }).png().toFile('assets/icon-background.png');
const mid = await sharp(src).resize(800, 800).toBuffer();
for (const f of ['splash.png', 'splash-dark.png'])
  await sharp({ create: { width: 2732, height: 2732, channels: 4, background: bg } }).composite([{ input: mid }]).png().toFile('assets/' + f);
console.log('assets made; plum is', hex);
