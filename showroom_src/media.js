// Real scans and 360 photos of one car. The same page is shown inside the website and inside the app.
// ?car=ID&show=scan|spin to look, ?car=ID&edit=1 for staff. Files stay in this browser (IndexedDB) until the owner publishes them,
// published files are read from /media/<car>.glb and /media/<car>/01.jpg.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const q = new URLSearchParams(location.search), id = (q.get('car') || '').replace(/[^a-z0-9]/g, ''), edit = q.get('edit') === '1', $ = (s) => document.querySelector(s), SHOP = 'flutter.alif_shop_v1';
const LENGTH = { leopard5: 4.89, leopard8: 5.195, leopard7: 4.999, leopard3: 4.605, tangl: 5.04, tang: 4.87, sealion05: 4.71, songplus: 4.785, yuanup: 4.31, seagull: 3.78, bz3x: 4.6, q05: 4.435 }[id] || 4.81;
const theme = (t) => { document.documentElement.dataset.theme = t === 'light' ? 'light' : 'dark'; }; theme(q.get('theme'));
addEventListener('message', (e) => { if (e.origin !== location.origin) return; let d = e.data; if (typeof d === 'string') { try { d = JSON.parse(d); } catch { return; } } if (d?.alif?.theme) { theme(d.alif.theme); draw3d(); } });

// ---- the files, and the small note about them in the shared record
const db = () => new Promise((yes, no) => { const r = indexedDB.open('alif_media', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); });
async function files(mode, run) { const d = await db(); try { return await new Promise((yes, no) => { const t = d.transaction('files', mode), r = run(t.objectStore('files')); t.oncomplete = () => yes(r?.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } }
const kept = (k) => files('readonly', (s) => s.get(`${id}/${k}`)).catch(() => null);
function shopRead() { try { return JSON.parse(JSON.parse(localStorage.getItem(SHOP))); } catch { return null; } }
// Until this browser has saved the newest published update, the published list counts.
const facts = () => { const s = shopRead(), c = window.ALIF_CONTENT; if (c?.stamp && !((s?.stamp || '') >= c.stamp)) return c.media[id] ? { ...c.media[id], published: true } : {}; return s?.media?.[id] || {}; };
// Read the newest record, change only this car, save. The page around this frame hears it by itself.
function remember(change) { const s = shopRead(); if (!s) throw new Error('record'); s.media ||= {}; const m = { ...s.media[id], ...change }; for (const k in m) if (m[k] == null) delete m[k]; if (m.scan || m.spin) s.media[id] = m; else delete s.media[id]; localStorage.setItem(SHOP, JSON.stringify(JSON.stringify(s))); }

// ---- 3D scan
let R = null;
function studio() {
  if (R) return R; const canvas = $('#c'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture; pm.dispose();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 200), orbit = new OrbitControls(camera, canvas); orbit.enablePan = false; orbit.enableDamping = false; orbit.maxPolarAngle = Math.PI / 2 - 0.02; orbit.minDistance = 2; orbit.maxDistance = 24; orbit.addEventListener('change', draw3d);
  const g = document.createElement('canvas'); g.width = g.height = 128; const c = g.getContext('2d'), l = c.createRadialGradient(64, 64, 6, 64, 64, 62); l.addColorStop(0, 'rgba(0,0,0,.55)'); l.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = l; c.fillRect(0, 0, 128, 128);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(g), transparent: true, depthWrite: false })); shade.rotation.x = -Math.PI / 2; shade.position.y = 0.002; scene.add(shade);
  canvas.addEventListener('keydown', (e) => { const k = { ArrowLeft: 0.2, ArrowRight: -0.2 }[e.key]; if (!k) return; e.preventDefault(); camera.position.sub(orbit.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), k).add(orbit.target); orbit.update(); draw3d(); });
  R = { canvas, renderer, scene, camera, orbit, shade, model: null, box: null }; new ResizeObserver(() => { size(); draw3d(); }).observe(canvas); return R;
}
function size() { const w = R.canvas.clientWidth, h = R.canvas.clientHeight; if (!w || !h) return; R.renderer.setSize(w, h, false); R.camera.aspect = w / h; R.camera.updateProjectionMatrix(); }
let asked = 0; function draw3d() { if (R?.model && !asked) asked = requestAnimationFrame(() => { asked = 0; R.renderer.render(R.scene, R.camera); }); }
const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('draco/')).setMeshoptDecoder(MeshoptDecoder);
const parse = (buf) => new Promise((yes, no) => loader.parse(buf, '', (g) => yes(g.scene), no));
// Scans come in any size and place. The longest side becomes the real length of the car, the wheels stand on the floor.
function stand(model, up) {
  const s = studio(), holder = new THREE.Group(), inner = new THREE.Group(); inner.add(model); inner.rotation.x = -(up || 0) * Math.PI / 2; holder.add(inner); holder.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(holder), d = b.getSize(new THREE.Vector3()), long = Math.max(d.x, d.z); if (!(long > 0) || !Number.isFinite(long)) throw new Error('empty'); const k = LENGTH / long, mid = b.getCenter(new THREE.Vector3()); inner.scale.setScalar(k); inner.position.set(-mid.x * k, -b.min.y * k, -mid.z * k);
  if (s.model) { s.scene.remove(s.model); s.model.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { for (const v of Object.values(m)) v?.isTexture && v.dispose(); m.dispose(); } }); } s.model = holder; s.scene.add(holder); s.shade.scale.set(d.x * k * 1.35, d.z * k * 1.35, 1);
  size(); const tall = d.y * k, vf = Math.tan((15 * Math.PI) / 180), far = Math.max((LENGTH * 0.56) / (vf * s.camera.aspect), (tall * 0.75) / vf); s.orbit.target.set(0, tall * 0.45, 0); s.camera.position.setFromSpherical(new THREE.Spherical(far, 1.32, d.x >= d.z ? 0.8 : 2.2)).add(s.orbit.target); s.orbit.maxDistance = far * 1.5; s.orbit.minDistance = far * 0.35; s.orbit.update(); draw3d();
}
async function scanFile() { const b = await kept('scan'); if (b) return b.arrayBuffer(); if (!facts().published) return null; const r = await fetch(`/media/${id}.glb`); return r.ok ? r.arrayBuffer() : null; }

// ---- 360 photos: drag to turn
let frames = [], at = 0, urls = [];
async function spinFiles() { const b = await kept('spin'); if (b) return b.map((x) => { const u = URL.createObjectURL(x); urls.push(u); return u; }); const f = facts(); return f.published && f.spin ? Array.from({ length: f.spin }, (_, i) => `/media/${id}/${String(i + 1).padStart(2, '0')}.jpg`) : []; }
function turn(n) { if (!frames.length) return; at = ((n % frames.length) + frames.length) % frames.length; $('#photo').src = frames[at].src; $('#spin').setAttribute('aria-valuenow', at + 1); }
{ const box = $('#spin'); let from = null, start = 0; const step = () => Math.max(6, box.clientWidth / Math.max(12, frames.length) / 1.2);
  box.addEventListener('pointerdown', (e) => { from = e.clientX; start = at; box.setPointerCapture(e.pointerId); }); box.addEventListener('pointermove', (e) => { if (from != null) turn(start + Math.round((from - e.clientX) / step()) * (facts().back ? -1 : 1)); }); for (const n of ['pointerup', 'pointercancel']) box.addEventListener(n, () => { from = null; });
  box.addEventListener('keydown', (e) => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); turn(at + k); } }); }
const ready = (u) => new Promise((yes, no) => { const i = new Image(); i.onload = () => yes(i); i.onerror = no; i.src = u; });

// ---- showing
const cap = (t) => { $('#cap').textContent = t; }, busy = (on) => { document.body.classList.toggle('busy', on); }, only = (w) => { $('#c').hidden = w !== 'scan'; $('#spin').hidden = w !== 'spin'; $('#none').hidden = w !== 'none'; };
let turnNo = 0;
async function show(what) {
  const no = ++turnNo; busy(true); cap('');
  try {
    if (what === 'scan') { const buf = await scanFile(); if (!buf) throw 0; const m = await parse(buf); if (no !== turnNo) return; only('scan'); stand(m, facts().up); cap('Real 3D scan by Alif. Drag to turn, pinch or scroll to come closer.'); }
    else { urls.splice(0).forEach((u) => URL.revokeObjectURL(u)); const list = await spinFiles(); if (!list.length) throw 0; const l = await Promise.all(list.map(ready)); if (no !== turnNo) return; frames = l; only('spin'); $('#spin').setAttribute('aria-valuemax', l.length); turn(0); cap(`${l.length} real photos around the car. Drag to turn it.`); }
  } catch { if (no === turnNo) { only('none'); $('#none').textContent = edit ? 'Nothing here yet. Add a scan or a set of photos below.' : 'This view cannot be shown here. Look at the 3D model or the real photos instead.'; } }
  if (no === turnNo) busy(false);
}

// ---- staff: add, turn upright, remove
const say = (t, bad) => { $('#say').textContent = t; $('#say').classList.toggle('bad', !!bad); }, MB = (n) => `${(n / 1048576).toFixed(1)} MB`;
function drawEdit() { const f = facts(); $('#scanText').textContent = f.scan ? `Scan added, ${MB(f.scan)}.` : 'One GLB file, up to 80 MB. Under 20 MB opens faster on a phone.'; $('#spinText').textContent = f.spin ? `${f.spin} photos added.` : '8 to 72 photos, taken while walking once around the car. They are put in order by file name.'; for (const b of document.querySelectorAll('[data-need]')) b.hidden = !f[b.dataset.need]; }
const problem = (e) => (e?.name === 'QuotaExceededError' ? 'This browser has no room left for the file.' : 'Could not save. Close this window, press Save on any car once, and try again.');
async function work(run) { if (document.body.classList.contains('busy')) return; busy(true); try { await run(); } catch (e) { say(typeof e === 'string' ? e : problem(e), true); } busy(false); drawEdit(); }
if (edit) {
  document.body.classList.add('edit');
  const scan = $('#scanIn'), spin = $('#spinIn'); $('#scanAdd').onclick = () => scan.click(); $('#spinAdd').onclick = () => spin.click();
  scan.onchange = () => { const f = scan.files[0]; scan.value = ''; if (f) work(async () => {
    if (f.size > 80 * 1048576) throw 'This file is over 80 MB. Ask the scan company for a smaller GLB.'; const buf = await f.arrayBuffer(); if (new DataView(buf).byteLength < 20 || new DataView(buf).getUint32(0, true) !== 0x46546c67) throw 'This is not a GLB file. Ask for the scan as GLB (binary glTF).';
    let m; try { m = await parse(buf); only('scan'); stand(m, 0); } catch { throw 'This GLB cannot be opened. Ask for a plain GLB with JPG or PNG textures.'; }
    await files('readwrite', (s) => s.put(new Blob([buf], { type: 'model/gltf-binary' }), `${id}/scan`)); remember({ scan: f.size, up: null, at: new Date().toISOString() }); cap('Drag to turn it.'); say('Scan saved. Is the car lying on its side? Use Turn upright.'); }); };
  spin.onchange = () => { const l = [...spin.files].sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true })); spin.value = ''; if (l.length) work(async () => {
    if (l.length < 8) throw `Only ${l.length} photos. Choose at least 8, so the car turns smoothly.`; if (l.length > 72) throw 'Choose 72 photos or fewer.'; const out = [];
    for (const [i, f] of l.entries()) { say(`Getting photo ${i + 1} of ${l.length} ready`); let b; try { b = await createImageBitmap(f); } catch { throw `${f.name} is not a photo this browser can open.`; } const k = Math.min(1, 1400 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close(); out.push(await new Promise((yes, no) => c.toBlob((x) => (x ? yes(x) : no(new Error('photo'))), 'image/jpeg', 0.8))); }
    await files('readwrite', (s) => s.put(out, `${id}/spin`)); remember({ spin: out.length, back: null, at: new Date().toISOString() }); say('Photos saved. Does it turn against your finger? Use Turn the other way.'); setTimeout(() => show('spin')); }); };
  $('#upright').onclick = () => work(async () => { remember({ up: ((facts().up || 0) + 1) % 4 || null }); setTimeout(() => show('scan')); }); $('#other').onclick = () => work(async () => { remember({ back: facts().back ? null : true }); say('Turned the other way. Try it.'); setTimeout(() => show('spin')); });
  $('#seeScan').onclick = () => show('scan'); $('#seeSpin').onclick = () => show('spin');
  $('#scanDrop').onclick = () => work(async () => { await files('readwrite', (s) => s.delete(`${id}/scan`)); remember({ scan: null, up: null }); only('none'); $('#none').textContent = 'The scan is removed.'; say('Scan removed.'); }); $('#spinDrop').onclick = () => work(async () => { await files('readwrite', (s) => s.delete(`${id}/spin`)); remember({ spin: null, back: null }); only('none'); $('#none').textContent = 'The photos are removed.'; say('Photos removed.'); });
  drawEdit(); const f = facts(); if (f.scan) show('scan'); else if (f.spin) show('spin'); else { only('none'); $('#none').textContent = 'Nothing here yet. Add a scan or a set of photos below.'; busy(false); }
} else show(q.get('show') === 'spin' ? 'spin' : 'scan');
