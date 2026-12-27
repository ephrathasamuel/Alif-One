// Prepares the 3D cars: node tool/bake_cars.mjs [car ...]   Writes web/showroom/cars/<car>.bin
// Only needed after a change in showroom_src/models.js, shape.js, bake.js or pack.js.
// Needs esbuild and three (folder in ALIF_NPM) and playwright (folder in ALIF_PLAY) from outside this project.
import { createRequire } from 'module'; import { mkdirSync, writeFileSync, cpSync } from 'fs'; import { join, resolve } from 'path'; import { tmpdir } from 'os';
const NPM = resolve(process.env.ALIF_NPM || 'node_modules/..'), PLAY = resolve(process.env.ALIF_PLAY || NPM), src = resolve('showroom_src'), out = resolve('web/showroom/cars');
const { buildSync } = createRequire(join(NPM, 'x.js'))('esbuild'), { chromium } = createRequire(join(PLAY, 'x.js'))('playwright');
const js = buildSync({ entryPoints: [join(src, 'bake.js')], bundle: true, write: false, format: 'iife', nodePaths: [join(NPM, 'node_modules')] }).outputFiles[0].text;
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', (e) => console.log('error', e.message)); await p.setContent('<canvas></canvas>'); await p.addScriptTag({ content: js });
mkdirSync(out, { recursive: true }); const want = process.argv.slice(2);
for (const id of await p.evaluate(() => window.cars)) { if (want.length && !want.includes(id)) continue; const t = Date.now(), r = await p.evaluate((id) => window.bake(id), id); writeFileSync(join(out, id + '.bin'), Buffer.from(r.file, 'base64')); console.log(id, `${Math.round(r.before / 1000)}k to ${Math.round(r.after / 1000)}k triangles, ${r.kb} KB, ${((Date.now() - t) / 1000).toFixed(0)} s`, process.env.MORE ? r.parts : ''); }
setTimeout(() => process.exit(0), 2000); b.close();
