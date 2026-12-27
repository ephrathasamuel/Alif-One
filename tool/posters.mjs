// Pictures of every 3D car for the moment before the live 3D is ready: node tool/posters.mjs [car ...]
// Writes site/img/poster/<car>_<dark|light>.webp. Run it after tool/bake_cars.mjs or a change of the studio light.
// Needs playwright and sharp from outside this project (folders in ALIF_PLAY and ALIF_SHARP) and the showroom served at ALIF_URL.
import { createRequire } from 'module'; import { mkdirSync, readdirSync } from 'fs'; import { join, resolve } from 'path';
const PLAY = resolve(process.env.ALIF_PLAY || '.'), { chromium } = createRequire(join(PLAY, 'x.js'))('playwright'), sharp = createRequire(join(resolve(process.env.ALIF_SHARP || PLAY), 'x.js'))('sharp');
const url = process.env.ALIF_URL || 'http://127.0.0.1:4820/app/showroom/', out = resolve('site/img/poster'), want = process.argv.slice(2), all = readdirSync('web/showroom/cars').map((f) => f.replace('.bin', '')).filter((c) => !want.length || want.includes(c));
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
for (const theme of ['dark', 'light']) {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); await p.goto(`${url}index.html?model=${all[0]}&theme=${theme}&auto=0`);
  if (!(await p.evaluate(() => window.alifWarm))) throw new Error('The 3D did not start'); await p.addStyleTag({ content: 'html,html[data-stage],html[data-stage] body,body{background:transparent!important}' });
  for (const id of all) { await p.evaluate(async (id) => { window.alif({ model: id, ring: false, view: 'hero' }); }, id); await p.waitForTimeout(1500); await sharp(await p.screenshot({ omitBackground: true })).webp({ quality: 82, alphaQuality: 80 }).toFile(join(out, `${id}_${theme}.webp`)); }
  await p.close();
}
console.log(all.length, 'cars'); setTimeout(() => process.exit(0), 1500); b.close();
