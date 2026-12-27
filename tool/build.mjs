// Puts the website and the app together in dist/: the site at /, the app at /app/.
// Run after: flutter build web --release --no-web-resources-cdn --base-href /app/ --output build/web_site
// With --site only the website part is refreshed.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const arg = process.argv.indexOf('--out'), R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), at = (...p) => path.join(R, ...p), OUT = at(arg > 0 ? process.argv[arg + 1] : 'dist'), cp = (a, b) => fs.cpSync(at(a), path.join(OUT, b), { recursive: true });

const src = fs.readFileSync(at('lib/data/cars.dart'), 'utf8'), store = fs.readFileSync(at('lib/store.dart'), 'utf8'), map = fs.readFileSync(at('lib/route_map.dart'), 'utf8');
const pick = (s, re) => s.match(re)?.[1], nums = (s, k) => (pick(s, new RegExp(`${k}: \\[([^\\]]*)\\]`)) || '').split(',').filter((x) => x.trim()).map(Number), str = (s, k) => pick(s, new RegExp(`\\b${k}: '([^']*)'`)) || '';
const words = (s, re) => { const m = pick(s, re); return m && [...m.matchAll(/'([^']+)'/g)].map((x) => x[1]); };
const film = (s) => [...s.matchAll(/Film\('([^']+)', '([^']+)', (\d+)\)/g)].map((m) => [m[1], m[2], +m[3]]);
const cars = src.slice(src.indexOf('const cars = <Car>[')).split(/\n];/)[0].split(/\n  Car\(/).slice(1).map((s) => ({ id: str(s, 'id'), brand: str(s, 'brand'), name: str(s, 'name'), year: +pick(s, /year: (\d+)/), type: str(s, 'type'), seats: str(s, 'seats'), line: str(s, 'line'), walk: nums(s, 'walk'), more: nums(s, 'more'), inside: nums(s, 'inside'), cover: +pick(s, /cover: (\d+)/), model3d: /model3d: true/.test(s), specs: Object.fromEntries([...(pick(s, /specs: \{([^}]*)\}/) || '').matchAll(/'([^']+)': '([^']+)'/g)].map((m) => [m[1], m[2]])), clips: film(s), trims: words(s, /trims: \[([^\]]*)\]/) || ['Standard, Alif advises'], tags: words(s, /tags: \{([^}]*)\}/) || [] }));
const paints = [...src.matchAll(/Paint3d\('([^']+)', Color\(0xFF(\w{6})\)(, matte: true)?\)/g)].map((m) => ({ name: m[1], hex: '#' + m[2], matte: !!m[3] }));
const list = (name) => [...store.slice(store.indexOf(`const ${name} = [`)).split('];')[0].matchAll(/'([^']+)'/g)].map((m) => m[1]), notes = list('milestoneNotes');
const route = [...map.match(/static const pts = \[(.*?)\];/s)[1].matchAll(/\(([\d.]+), ([\d.]+)\)/g)].map((m) => [+m[1], +m[2]]);
const needs = Object.fromEntries([...src.slice(src.indexOf('const _needs')).split('\n};')[0].matchAll(/'(\w+)': \(\[([^\]]*)\], '([^']+)'\)/g)].map((m) => [m[1], [[...m[2].matchAll(/'([^']+)'/g)].map((x) => x[1]), m[3]]]));
const data = { needs, interiors: words(src, /const interiors = \[([^\]]*)\]/), cars, paints, other: film(src.slice(src.indexOf('const otherFilms'))), miles: list('milestones').map((m, i) => [m, notes[i]]), route, land: fs.readFileSync(at('assets/map/land.txt'), 'utf8').trim().split(/\r?\n/) };
if (cars.length < 10 || paints.length !== 6 || data.miles.length !== 7 || Object.keys(needs).length !== 8 || route.length < 10) throw new Error('Could not read the app data, check lib/data/cars.dart');
for (const c of cars) for (const n of [...c.walk, ...c.more, ...c.inside]) if (!fs.existsSync(at(`assets/cars/${c.id}_${n}.webp`))) throw new Error(`Missing photo ${c.id}_${n}`);
fs.mkdirSync(OUT, { recursive: true }); cp('site', '.'); fs.writeFileSync(path.join(OUT, 'cars.js'), 'window.ALIF=' + JSON.stringify(data));
cp('assets/cars', 'img/cars'); cp('assets/clips', 'img/clips'); cp('assets/brand', 'img/brand'); cp('assets/fonts', 'fonts'); cp('web/favicon.png', 'img/favicon.png'); cp('web/showroom/showroom.js', 'stage.js'); for (const f of ['media.html', 'media.js', 'draco', 'cars']) cp('web/showroom/' + f, f);
for (const c of cars) { if (!fs.existsSync(at(`web/showroom/cars/${c.id}.bin`))) throw new Error(`No 3D file for ${c.id}, run tool/bake_cars.mjs`); for (const t of ['dark', 'light']) if (!fs.existsSync(at(`site/img/poster/${c.id}_${t}.webp`))) throw new Error(`No 3D picture for ${c.id}, run tool/posters.mjs`); }
if (!process.argv.includes('--site')) { fs.rmSync(path.join(OUT, 'app'), { recursive: true, force: true });
  // Only the drawing engine this build uses, without the debug files: about 30 MB less to upload.
  fs.cpSync(at('build/web_site'), path.join(OUT, 'app'), { recursive: true, filter: (f) => !/\.symbols$|[\\/]canvaskit[\\/](skwasm|wimp|experimental)/.test(f) }); }
// The advisor on the server knows the same cars.
fs.writeFileSync(at('api/_cars.js'), '// Made by tool/build.mjs from lib/data/cars.dart, do not edit.\nexport default ' + JSON.stringify(cars.map(({ id, brand, name, year, type, seats, line, specs, trims, tags }) => ({ id, name: `${brand} ${name}`, year, type, seats, line, specs, trims, good_for: tags })), null, 1) + ';\n');
// vercel/ is the folder to upload. What the owner published before (content.js, media/) stays in it.
if (arg < 0 && fs.existsSync(path.join(OUT, 'app'))) { const V = (...p) => at('vercel', ...p); fs.rmSync(V('public/app'), { recursive: true, force: true }); const had = fs.existsSync(V('public/content.js'));
  fs.cpSync(OUT, V('public'), { recursive: true, filter: (f) => !(had && path.relative(OUT, f) === 'content.js') && path.relative(OUT, f) !== 'vercel.json' }); fs.cpSync(at('api'), V('api'), { recursive: true }); fs.copyFileSync(at('site/vercel.json'), V('vercel.json')); fs.rmSync(path.join(OUT, 'vercel.json'), { force: true });
  fs.writeFileSync(V('package.json'), JSON.stringify({ name: 'alif-one', private: true, type: 'module', engines: { node: '24.x' }, dependencies: { '@anthropic-ai/sdk': '1.25.0' } }, null, 2) + '\n'); }
console.log(`${cars.length} cars, ${cars.reduce((n, c) => n + c.inside.length, 0)} cabin photos`);
