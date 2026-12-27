// Prepares one car: builds it, works out how much light reaches every point (gaps, wheel arches,
// under the car, the cabin), drops the triangles nobody can see, and packs it small.
// Runs in a browser, started by tool/bake_cars.mjs.
import * as THREE from 'three';
import { gzipSync } from 'three/examples/jsm/libs/fflate.module.js';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import { MODELS } from './models.js';
import { buildCar } from './shape.js';
import { pack } from './pack.js';

const GLASS = new Set(['tint', 'tintDark', 'shine', 'mark']), OWN = new Set(['tyre', 'screen', 'gauge', 'mark']); // these have real texture places
const ROOM = new Set(['trim', 'dash', 'screen', 'gauge', 'glow', 'lining']);
const BOTH = new Set(['paint', 'gloss', 'rim', 'dark']); // open sheets, seen from either side
const DIRS = 256, MAP = 1024, renderer = new THREE.WebGLRenderer(), GY = 0;

// All triangles of a group, sorted by material
function soup(root, skip) {
  root.updateMatrixWorld(true); const by = {}, inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const walk = (o) => { if (skip?.has(o)) return; if (o.isMesh) { const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)), b = by[o.material.name] ??= { pos: [], nor: [], uv: [] }; for (const [k, a] of [['pos', 'position'], ['nor', 'normal'], ['uv', 'uv']]) b[k].push(g.attributes[a] ? g.attributes[a].array : new Float32Array(g.attributes.position.count * 2)); } o.children.forEach(walk); };
  walk(root); const join = (l) => { const r = new Float32Array(l.reduce((a, b) => a + b.length, 0)); let o = 0; for (const b of l) { r.set(b, o); o += b.length; } return r; };
  for (const k in by) for (const a in by[k]) by[k][a] = join(by[k][a]); return by;
}
// Points that are the same become one
function weld(name, s) {
  const n = s.pos.length / 3, own = OWN.has(name), map = new Map(), pos = [], nor = [], uv = [], axis = [], idx = [];
  for (let t = 0; t < n; t += 3) {
    const a = [0, 1, 2].map((k) => Math.abs(s.nor[t * 3 + k])), ax = a[1] > a[2] && a[1] > a[0] ? 1 : a[2] >= a[0] || a[1] >= a[0] ? 2 : 0, tri = [];
    for (let i = t; i < t + 3; i++) { const p = [0, 1, 2].map((k) => Math.round(s.pos[i * 3 + k] * 20000)), q = [0, 1, 2].map((k) => Math.round(s.nor[i * 3 + k] * 200)), key = `${p},${q},${own ? [Math.round(s.uv[i * 2] * 8000), Math.round(s.uv[i * 2 + 1] * 8000)] : ax}`; let v = map.get(key); if (v == null) { v = map.size; map.set(key, v); for (let k = 0; k < 3; k++) { pos.push(s.pos[i * 3 + k]); nor.push(s.nor[i * 3 + k]); } if (own) uv.push(s.uv[i * 2], s.uv[i * 2 + 1]); else axis.push(ax); } tri.push(v); }
    if (tri[0] !== tri[1] && tri[1] !== tri[2] && tri[0] !== tri[2]) idx.push(...tri);
  }
  return { name, pos: Float32Array.from(pos), nor: Float32Array.from(nor), uv: own ? Float32Array.from(uv) : null, axis: own ? null : Uint8Array.from(axis), idx: Uint32Array.from(idx) };
}
const ball = (n) => Array.from({ length: n }, (_, i) => { const y = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - y * y), a = i * 2.399963; return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); });

// A point that is buried inside another part takes the light of the points around it, or it would throw a dark smear.
function spreadOut(s) {
  const dark = s.name === 'paint' ? 0.26 : 0.09;
  const n = s.ao.length, same = new Map(), id = new Int32Array(n); for (let i = 0; i < n; i++) { const k = [0, 1, 2].map((a) => Math.round(s.pos[i * 3 + a] * 5000)).join(); let v = same.get(k); if (v == null) same.set(k, v = same.size); id[i] = v; }
  for (let round = 0; round < 6; round++) { const sum = new Float32Array(same.size), num = new Float32Array(same.size); for (let t = 0; t < s.idx.length; t += 3) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const i = s.idx[t + a], j = s.idx[t + b]; if (s.ao[j] > dark) { sum[id[i]] += s.ao[j]; num[id[i]]++; } } let left = 0; for (let i = 0; i < n; i++) if (s.ao[i] <= dark && num[id[i]]) { s.ao[i] = Math.max(dark + 0.01, sum[id[i]] / num[id[i]] * 0.85); left++; } if (!left) break; }
}
// Looks at the car from many sides. A point that a side cannot see gets no light from there.
function light(world, sets, m) {
  const size = 3.1, mid = new THREE.Vector3(0, 0.9, 0), cam = new THREE.OrthographicCamera(-size, size, size, -size, 0, size * 2), rt = new THREE.WebGLRenderTarget(MAP, MAP, { type: THREE.FloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const depth = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(gl_FragCoord.z);}' }), scene = new THREE.Scene(); scene.overrideMaterial = depth; scene.background = new THREE.Color(1, 1, 1); scene.add(world); renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const buf = new Float32Array(MAP * MAP), look = (d) => { cam.position.copy(mid).addScaledVector(d, size); cam.up.set(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0); cam.lookAt(mid); cam.updateMatrixWorld(); renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, MAP, MAP, buf); const e = cam.matrixWorld.elements; return [e[0], e[1], e[2], e[4], e[5], e[6]]; };
  const open = (x, y, z, d, e) => { const X = x - mid.x, Y = y - mid.y, Z = z - mid.z, u = Math.floor(((X * e[0] + Y * e[1] + Z * e[2]) / size * 0.5 + 0.5) * MAP), v = Math.floor(((X * e[3] + Y * e[4] + Z * e[5]) / size * 0.5 + 0.5) * MAP); if (u < 0 || v < 0 || u >= MAP || v >= MAP) return true; return buf[v * MAP + u] >= 0.5 - (X * d.x + Y * d.y + Z * d.z) / size / 2 - 0.0008; };
  for (const s of sets) { s.sum = new Float32Array(s.pos.length / 3); s.all = new Float32Array(s.pos.length / 3); if (BOTH.has(s.name)) { s.sum2 = new Float32Array(s.sum.length); s.all2 = new Float32Array(s.sum.length); } }
  const W = m.L + 2.4, D = m.W + 2.4, gw = 256, gh = 128, ground = new Float32Array(gw * gh); let gAll = 0;
  for (const d of ball(DIRS)) {
    const e = look(d);
    for (const s of sets) for (let i = 0; i < s.sum.length; i++) { const nx = s.nor[i * 3], ny = s.nor[i * 3 + 1], nz = s.nor[i * 3 + 2]; let c = nx * d.x + ny * d.y + nz * d.z, off = 0.008, sum = s.sum, all = s.all; if (c <= 0) { if (!s.sum2) continue; c = -c; off = -off; sum = s.sum2; all = s.all2; } const x = s.pos[i * 3] + nx * off, y = s.pos[i * 3 + 1] + ny * off, z = s.pos[i * 3 + 2] + nz * off; all[i] += c; if (!open(x, y, z, d, e)) continue; if (d.y < 0) { const k = (y - GY) / -d.y, gx = Math.abs(x + d.x * k) / (m.L / 2), gz = Math.abs(z + d.z * k) / (m.W / 2); if (gx < 1 && gz < 1) c *= 0.12; else if (gx < 1.15 && gz < 1.3) c *= 0.6; } sum[i] += c; }
    if (d.y > 0) { gAll += d.y; for (let v = 0; v < gh; v++) for (let u = 0; u < gw; u++) if (open(((u + 0.5) / gw - 0.5) * W, 0.002, ((v + 0.5) / gh - 0.5) * D, d, e)) ground[v * gw + u] += d.y; }
  }
  // the soft shadow of the main lamp, from a lamp with a real size
  const lamp = new Float32Array(gw * gh), base = new THREE.Vector3(1.6, 8, 2.2), N = 40; for (let i = 0; i < N; i++) { const a = i * 2.4, r = Math.sqrt((i + 0.5) / N) * 2.4, d = base.clone().add(new THREE.Vector3(Math.cos(a) * r * 1.5, 0, Math.sin(a) * r)).normalize(), e = look(d); for (let v = 0; v < gh; v++) for (let u = 0; u < gw; u++) if (open(((u + 0.5) / gw - 0.5) * W, 0.002, ((v + 0.5) / gh - 0.5) * D, d, e)) lamp[v * gw + u] += 1 / N; }
  renderer.setRenderTarget(null); rt.dispose(); scene.remove(world);
  for (const s of sets) { s.ao = new Float32Array(s.sum.length); for (let i = 0; i < s.ao.length; i++) s.ao[i] = Math.max(s.all[i] ? s.sum[i] / s.all[i] : 0, s.sum2 && s.all2[i] ? s.sum2[i] / s.all2[i] : 0); spreadOut(s); }
  const data = new Uint8Array(gw * gh); for (let i = 0; i < data.length; i++) data[i] = 255 * (1 - (ground[i] / gAll * 0.6 + lamp[i] * 0.4)); return { w: gw, h: gh, W, D, data };
}
// Fewer triangles where the surface is flat, with the shape and the light kept
function thin(s, err) {
  const n = s.pos.length / 3, at = new Float32Array(n * 6); for (let i = 0; i < n; i++) { at[i * 6] = s.nor[i * 3]; at[i * 6 + 1] = s.nor[i * 3 + 1]; at[i * 6 + 2] = s.nor[i * 3 + 2]; at[i * 6 + 3] = s.ao[i]; at[i * 6 + 4] = s.uv ? s.uv[i * 2] : 0; at[i * 6 + 5] = s.uv ? s.uv[i * 2 + 1] : 0; }
  const nw = s.name === 'paint' ? 0.35 : s.name === 'shine' ? 0.1 : 0.02, [idx] = MeshoptSimplifier.simplifyWithAttributes(s.idx, s.pos, 3, at, 6, [nw, nw, nw, s.name === 'paint' ? 0.04 : 0.02, 0.5, 0.5], null, 0, err, ['ErrorAbsolute']);
  // next to each other in the file as they are used, which packs small and draws fast
  const c = [], P = (i, k) => s.pos[i * 3 + k]; for (let t = 0; t < idx.length; t += 3) c.push([t, 0]); const cell = (v) => Math.floor((v + 4) * 8), spread = (v) => { let r = 0; for (let b = 0; b < 7; b++) r |= ((v >> b) & 1) << (b * 3); return r; };
  for (const q of c) q[1] = spread(cell(P(idx[q[0]], 0))) | (spread(cell(P(idx[q[0]], 1))) << 1) | (spread(cell(P(idx[q[0]], 2))) << 2); c.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const at2 = new Map(), use = [], out = new Uint32Array(idx.length); let o = 0; for (const [t] of c) for (let k = 0; k < 3; k++) { let v = at2.get(idx[t + k]); if (v == null) { v = use.length; at2.set(idx[t + k], v); use.push(idx[t + k]); } out[o++] = v; }
  const take = (a, k) => a && a.constructor.from({ length: use.length * k }, (_, i) => a[use[Math.floor(i / k)] * k + (i % k)]);
  return { name: s.name, pos: take(s.pos, 3), nor: take(s.nor, 3), ao: take(s.ao, 1), uv: take(s.uv, 2), axis: take(s.axis, 1), idx: out };
}
window.bake = async (id) => {
  await MeshoptSimplifier.ready; const m = MODELS[id], car = buildCar(m), wheelHolders = car.children.filter((o) => o.isGroup), wheel = wheelHolders[0].children[0];
  const body = Object.entries(soup(car, new Set(wheelHolders))).map(([k, s]) => weld(k, s)), rim = Object.entries(soup(wheel)).map(([k, s]) => weld(k, s));
  // the wheel is lit in its place, front left. Its own turn is taken out, so the light fits any wheel
  const put = wheelHolders.find((h) => h.position.z > 0 && h.position.x > 0), wp = put.position, moved = rim.map((s) => ({ ...s, pos: s.pos.map((v, i) => v + wp.getComponent(i % 3)) }));
  const world = new THREE.Group(); { const c = car; c.traverse((o) => { if (o.isMesh && GLASS.has(o.material.name)) o.visible = false; }); world.add(c); }
  const before = [...body, ...rim, ...rim, ...rim, ...rim].reduce((a, s) => a + s.idx.length / 3, 0), shadow = light(world, [...body, ...moved], m); moved.forEach((s, i) => { rim[i].ao = s.ao; });
  const eye = car.userData.eye, head = { id, eye: eye[0].toArray(), dash: eye[1], shadow }, small = [...body.map((s) => ({ ...thin(s, s.name === 'paint' || s.name === 'shine' ? 0.0007 : ROOM.has(s.name) ? 0.0016 : 0.0009) })), ...rim.map((s) => ({ ...thin(s, 0.0009), name: 'wheel_' + s.name }))];
  const raw = pack(head, small), gz = gzipSync(raw, { level: 9 }); let bin = ''; for (let i = 0; i < gz.length; i += 8192) bin += String.fromCharCode(...gz.subarray(i, i + 8192));
  return { file: btoa(bin), before, after: small.reduce((a, s) => a + s.idx.length / 3 * (s.name.startsWith('wheel_') ? 4 : 1), 0), kb: Math.round(gz.length / 1024), parts: small.map((s) => `${s.name} ${s.idx.length / 3}`).join(', ') };
};
window.cars = Object.keys(MODELS);
