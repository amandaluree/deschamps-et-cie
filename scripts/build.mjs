// Builds www/, the copy of the game that goes inside the phone apps: node scripts/build.mjs
// Same files as the web version, but with the fonts bundled so it works with no signal.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(fileURLToPath(new URL('.', import.meta.url)), '..'), www = join(root, 'www');
await rm(www, { recursive: true, force: true });
await mkdir(join(www, 'fonts'), { recursive: true });
for (const f of ['style.css', 'native.js', 'sfx.js', 'music.js', 'craft.js', 'data.js', 'game.js']) await cp(join(root, f), join(www, f));
await cp(join(root, 'art'), join(www, 'art'), { recursive: true });

// the two typefaces, in the weights the game uses (latin and latin-ext cover French)
const faces = [
  ['Cormorant Garamond', 'cormorant-garamond', [[500, 'normal'], [600, 'normal'], [700, 'normal'], [600, 'italic']]],
  ['Source Serif 4', 'source-serif-4', [[400, 'normal'], [600, 'normal'], [700, 'normal'], [400, 'italic']]],
];
let css = '';
for (const [family, pkg, styles] of faces) for (const [w, s] of styles) for (const sub of ['latin', 'latin-ext']) {
  const file = `${pkg}-${sub}-${w}-${s}.woff2`;
  await cp(join(root, 'node_modules/@fontsource', pkg, 'files', file), join(www, 'fonts', file));
  css += `@font-face{font-family:'${family}';font-style:${s};font-weight:${w};font-display:swap;src:url(fonts/${file}) format('woff2');}\n`;
}
await writeFile(join(www, 'fonts.css'), css);

let html = await readFile(join(root, 'index.html'), 'utf8');
html = html.replace(/<link rel="preconnect"[^>]*>\n/, '').replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/, '<link rel="stylesheet" href="fonts.css">');
if (/googleapis/.test(html)) throw new Error('index.html still loads Google Fonts');
await writeFile(join(www, 'index.html'), html);
// every file the page loads must be in www/, or the app breaks while the web version works
const { access } = await import('node:fs/promises');
for (const [, f] of html.matchAll(/(?:src|href)="([^"?#:]+)(?:\?[^"]*)?"/g)) await access(join(www, f)).catch(() => { throw new Error('index.html loads ' + f + ' but it is not in www/: add it to the list in build.mjs'); });
console.log('www/ built');
