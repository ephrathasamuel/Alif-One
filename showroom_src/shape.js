// The shape of every car, built in code: published dimensions, and proportions measured
// from Alif's own photos. It is not a scan. bake.js runs this once and saves the result
// as small files, so a visitor's phone never has to build a car.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Only names here. The real materials are in main.js.
const named = (name) => Object.assign(new THREE.MeshBasicMaterial(), { name });
const paint = named('paint');
const M = Object.fromEntries('tint tintDark shine clad gloss mesh silver chrome rim rimFace disc caliper tyre head lamp amber tail plate seam dark trim dash screen gauge glow lining mark engine'.split(' ').map((n) => [n, named(n)]));
const drawMark = () => {};
let wheels = [];

const roundedPoly = (pts, r, open = false) => {
  const s = open ? new THREE.Path() : new THREE.Shape(); const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = new THREE.Vector2(pts[i][0], pts[i][1]);
    if (open && (i === 0 || i === n - 1)) { i ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y); continue; }
    const a = new THREE.Vector2(...pts[(i + n - 1) % n].slice(0, 2)), b = new THREE.Vector2(...pts[(i + 1) % n].slice(0, 2));
    const da = a.sub(p), db = b.sub(p), k = Math.min(pts[i][2] ?? r, da.length() / 2.1, db.length() / 2.1);
    const s1 = p.clone().add(da.setLength(k)), s2 = p.clone().add(db.setLength(k));
    i ? s.lineTo(s1.x, s1.y) : s.moveTo(s1.x, s1.y);
    s.quadraticCurveTo(p.x, p.y, s2.x, s2.y);
  }
  if (!open) s.closePath(); return s;
};
const boxGeo = (w, h, d, r) => { const k = Math.min(r, w / 2.01, h / 2.01, d / 2.01); return new RoundedBoxGeometry(w, h, d, k < 0.009 ? 1 : k < 0.026 ? 2 : 3, k); };
const rbox = (w, h, d, r, mat, x, y, z) => { const m = new THREE.Mesh(boxGeo(w, h, d, r), mat); m.position.set(x, y, z); m.castShadow = true; return m; };
const mirrorZ = (g) => { const o = g.clone(), p = o.attributes.position.array, n = o.attributes.normal.array; for (let i = 2; i < p.length; i += 3) { p[i] *= -1; n[i] *= -1; } for (const a of Object.values(o.attributes)) { const s = a.itemSize, r = a.array; for (let t = 0; t < a.count; t += 3) for (let k = 0; k < s; k++) { const v = r[t * s + k]; r[t * s + k] = r[(t + 2) * s + k]; r[(t + 2) * s + k] = v; } } return o; };
const sm = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

// Cuts triangles along a regular grid, so a bent panel shades smoothly.
function slice(geo, steps) {
  let tri = []; const p = geo.attributes.position.array, n = geo.attributes.normal.array;
  for (let i = 0; i < p.length; i += 9) { const t = []; for (let k = 0; k < 9; k += 3) t.push([p[i + k], p[i + k + 1], p[i + k + 2], n[i + k], n[i + k + 1], n[i + k + 2]]); tri.push(t); }
  for (let ax = 0; ax < 3; ax++) {
    const st = steps[ax], out = [];
    for (const t of tri) {
      const lo = Math.min(t[0][ax], t[1][ax], t[2][ax]), hi = Math.max(t[0][ax], t[1][ax], t[2][ax]); let poly = t;
      for (let c = Math.floor(lo / st) + 1; c * st < hi - 1e-6; c++) {
        const v = c * st; if (v - lo < 1e-6) continue; const A = [], B = [];
        for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], da = a[ax] - v, db = b[ax] - v; (da <= 0 ? A : B).push(a); if (da * db < 0) { const f = da / (da - db), m = a.map((w, k) => w + (b[k] - w) * f); m[ax] = v; A.push(m); B.push(m); } else if (da === 0 && db > 0) B.push(a); }
        for (let i = 2; i < A.length; i++) out.push([A[0], A[i - 1], A[i]]); poly = B; if (poly.length < 3) break;
      }
      for (let i = 2; i < poly.length; i++) out.push([poly[0], poly[i - 1], poly[i]]);
    }
    tri = out;
  }
  const P = new Float32Array(tri.length * 9), N = new Float32Array(tri.length * 9); let o = 0;
  for (const t of tri) for (const v of t) { P[o] = v[0]; P[o + 1] = v[1]; P[o + 2] = v[2]; N[o] = v[3]; N[o + 1] = v[4]; N[o + 2] = v[5]; o += 3; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g;
}

function tyreGeo(R, w) {
  const h = w / 2, rim = R * 0.655;
  const prof = [[rim, -h * 0.8], [rim + 0.012, -h * 0.93], [R * 0.78, -h * 1.03], [R * 0.88, -h * 1.02], [R * 0.95, -h * 0.94], [R * 0.985, -h * 0.8], [R, -h * 0.55], [R * 1.003, 0], [R, h * 0.55], [R * 0.985, h * 0.8], [R * 0.95, h * 0.94], [R * 0.88, h * 1.02], [R * 0.78, h * 1.03], [rim + 0.012, h * 0.93], [rim, h * 0.8]];
  const curve = new THREE.SplineCurve(prof.map((p) => new THREE.Vector2(...p)));
  return new THREE.LatheGeometry(curve.getPoints(48), 96).rotateX(Math.PI / 2);
}

export function buildWheel(R, o) {
  const g = new THREE.Group(), w = 0.265, r = R * 0.655, zf = w / 2 - 0.012;
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); return m; };
  add(tyreGeo(R, w), M.tyre);
  const rimMat = o.col === 'black' ? M.gloss : M.rim;
  add(new THREE.LatheGeometry([[r * 0.9, -w * 0.42], [r * 0.88, 0], [r * 0.93, zf - 0.03], [r * 0.985, zf - 0.012], [r + 0.004, zf], [r + 0.006, zf - 0.01]].map((p) => new THREE.Vector2(...p)), 96).rotateX(Math.PI / 2), Object.assign(rimMat, { side: THREE.DoubleSide }));
  add(new THREE.CylinderGeometry(r * 0.76, r * 0.76, 0.026, 64).rotateX(Math.PI / 2), M.disc).position.z = 0.01;
  add(new THREE.CylinderGeometry(r * 0.4, r * 0.42, 0.05, 40).rotateX(Math.PI / 2), M.caliper).position.z = 0.02;
  const back = add(new THREE.CircleGeometry(r * 0.9, 48), M.seam); back.position.z = -0.03;
  // Spokes: one tapered blade, dished towards the hub
  const blade = (w0, w1, r0, r1, dep, mat, z) => {
    const s = roundedPoly([[r0, -w0 / 2], [r1, -w1 / 2], [r1, w1 / 2], [r0, w0 / 2]], 0.008);
    const e = toCreasedNormals(new THREE.ExtrudeGeometry(s, { depth: dep, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.007, bevelSegments: 3, curveSegments: 5 }), 0.7);
    const p = e.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getX(i) - r0) / (r1 - r0); p.setZ(i, p.getZ(i) + z - 0.045 * (1 - t) * (1 - t)); }
    return [e, mat];
  };
  const list = [];
  for (let i = 0; i < o.n; i++) {
    const a = (i / o.n) * Math.PI * 2 + 0.1, put = ([e, m], da = 0) => list.push([e.clone().rotateZ(a + da), m]);
    if (o.col === 'dark') put(blade(o.w * 0.62, o.w, r * 0.16, r * 0.95, 0.03, rimMat, zf - 0.05));
    else if (o.col === 'two') { const d = Math.PI / o.n; put(blade(0.07, o.w * 0.9, r * 0.16, r * 0.95, 0.03, M.gloss, zf - 0.056)); for (const s of [-1, 1]) put(blade(0.012, 0.03, r * 0.42, r * 0.95, 0.012, M.rimFace, zf - 0.024), s * 0.17); put(blade(0.09, 0.13, r * 0.8, r * 0.95, 0.012, M.rimFace, zf - 0.024), d); }
    else { put(blade(0.075, o.w, r * 0.16, r * 0.95, 0.034, rimMat, zf - 0.055)); put(blade(0.02, 0.03, r * 0.3, r * 0.94, 0.012, M.rim, zf - 0.02), 0.13); }
  }
  for (const mat of new Set(list.map((l) => l[1]))) add(mergeGeometries(list.filter((l) => l[1] === mat).map((l) => l[0])), mat);
  add(new THREE.CylinderGeometry(r * 0.17, r * 0.22, 0.04, 40).rotateX(Math.PI / 2), rimMat).position.z = zf - 0.045;
  add(new THREE.CylinderGeometry(r * 0.115, r * 0.125, 0.02, 40).rotateX(Math.PI / 2), M.gloss).position.z = zf - 0.02;
  const nut = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; nut.push(new THREE.CylinderGeometry(0.0095, 0.0095, 0.02, 10).rotateX(Math.PI / 2).translate(Math.cos(a) * r * 0.165, Math.sin(a) * r * 0.165, zf - 0.026)); } add(mergeGeometries(nut), M.disc);
  return g;
}

export function buildCar(m) {
  const g = new THREE.Group(); wheels = [];
  const { L, W, H, wb, R, belt, hoodF, hoodB, roof } = m;
  const F = L / 2, fx = F - m.fo, rx = fx - wb, X = (a) => fx - a, B = X(m.rear), hb = W / 2 - 0.045, xm = X((m.wst + m.rear) / 2);
  const X0 = !!m.cross, sill = X0 ? 0.31 : 0.41, archR = R + (X0 ? 0.05 : 0.07), waist = X0 ? belt - 0.3 : 0.86;
  M.trim.color.set(m.trim);

  // Everything is drawn square first, then bent by this one function: rounded nose and tail
  // seen from above, bodyside swell, windows leaning in, crowned bonnet and roof.
  const warp = (x, y, z, o) => {
    const u = Math.min(1.1, Math.abs(z) / hb);
    const nose = Math.max(0, (x - (F - 0.75)) / 0.75), tail = Math.max(0, (B + 0.6 - x) / 0.6);
    const up = Math.max(0, (y - belt) / (roof - belt));
    const low = Math.max(0, (waist - y) / 0.5), mid = Math.max(0, (y - waist) / (belt - waist));
    let k = 1 - 0.03 * low * low - 0.03 * Math.min(1, mid) ** 2 - 0.115 * up - 0.03 * up * up;
    k -= X0 ? 0.075 * nose * nose + 0.07 * tail * tail + 0.03 * up : 0.055 * nose * nose + 0.035 * tail * tail;
    // hard shoulder line under the windows, soft hollow in the doors
    const door = sm((X(0.35) - x) / 0.3) * sm((x - rx - 0.35) / 0.3); k -= 0.013 * door * Math.exp(-(((y - (X0 ? 0.6 : 0.72)) / 0.14) ** 2));
    k += 0.009 * Math.exp(-(((y - (belt - 0.12)) / 0.075) ** 2));
    o.x = x - ((X0 ? 0.25 : 0.17) * u ** 2.8 + (X0 ? 0.05 : 0.02) * u * u) * Math.min(1, nose * 1.4) + (X0 ? 0.17 : 0.075) * u ** 3 * Math.min(1, tail);
    const top = sm((y - (hoodF - 0.16)) / 0.14);
    o.y = y + top * ((up > 0.5 ? 0.03 : 0.028) * (1 - u * u) - 0.012) - 0.018 * sm(up) * ((x - xm) / 1.4) ** 2 - (X0 && x < xm ? m.drop * sm(up) * ((xm - x) / 1.1) ** 2 : 0);
    o.z = z * k; return o;
  };
  const parts = new Map(), P = {}, Q = {}, e = 0.002;
  const bend = (geo) => {
    const p = geo.attributes.position, n = geo.attributes.normal, v = p.array, nn = n.array;
    for (let i = 0; i < v.length; i += 3) {
      const [x, y, z] = [v[i], v[i + 1], v[i + 2]], J = [];
      warp(x, y, z, P);
      for (const d of [[e, 0, 0], [0, e, 0], [0, 0, e]]) { warp(x + d[0], y + d[1], z + d[2], Q); J.push([(Q.x - P.x) / e, (Q.y - P.y) / e, (Q.z - P.z) / e]); }
      const [a, b, c] = J, cr = (s, t) => [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]];
      const A = cr(b, c), Bb = cr(c, a), C = cr(a, b), [n0, n1, n2] = [nn[i], nn[i + 1], nn[i + 2]];
      const N = [0, 1, 2].map((k) => A[k] * n0 + Bb[k] * n1 + C[k] * n2), len = Math.hypot(...N) || 1;
      v[i] = P.x; v[i + 1] = P.y; v[i + 2] = P.z; nn[i] = N[0] / len; nn[i + 1] = N[1] / len; nn[i + 2] = N[2] / len;
    }
  };
  // Adds a piece. at: position, rot: turn about z, both: copy it to the other side.
  const put = (geo, mat, { at, rot, rotX, rotY, both = false, flat = false } = {}) => {
    let o = geo.index ? geo.toNonIndexed() : geo; o.deleteAttribute('uv');
    if (rotX) o.rotateX(rotX); if (rot) o.rotateZ(rot); if (rotY) o.rotateY(rotY); if (at) o.translate(...at);
    if (!flat) { o = slice(o, mat === paint ? [0.06, 0.045, 0.06] : [0.12, mat === M.shine ? 0.045 : 0.09, 0.12]); bend(o); }
    for (const s of both ? [o, mirrorZ(o)] : [o]) {
      const p = s.attributes.position, n = s.attributes.normal, uv = new Float32Array(p.count * 2);
      for (let t = 0; t < p.count; t += 3) { const ax = Math.abs(n.getX(t)), ay = Math.abs(n.getY(t)), az = Math.abs(n.getZ(t)); for (let k = t; k < t + 3; k++) { uv[k * 2] = az >= ax || ay >= ax ? p.getX(k) : p.getZ(k); uv[k * 2 + 1] = ay > az && ay > ax ? p.getZ(k) : p.getY(k); } }
      s.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      if (!parts.has(mat)) parts.set(mat, []); parts.get(mat).push(s);
    }
  };
  const bx = (w, h, d, r, mat, x, y, z, o = {}) => put(boxGeo(w, h, d, r), mat, { at: [x, y, z], ...o });
  const plate = (shape, depth, bevel, mat, z, o = {}) => { const s = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.0005, depth - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 5, curveSegments: 22 }).translate(0, 0, z - depth + bevel); put(toCreasedNormals(s, 0.75), mat, { both: true, ...o }); };
  const ribbon = (pts, half, mat, lift = 0, nz = 18) => {
    const v = [], n = [], idx = []; const N = pts.map((_, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; return new THREE.Vector2(b.y - a.y, -(b.x - a.x)).normalize(); });
    pts.forEach((p, i) => { for (let k = 0; k <= nz; k++) { const z = (k / nz * 2 - 1) * half; v.push(p.x + N[i].x * lift, p.y + N[i].y * lift, z); n.push(N[i].x, N[i].y, 0); } });
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < nz; k++) { const a = i * (nz + 1) + k, b = a + 1, c = a + nz + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); geo.setIndex(idx);
    // make sure the faces look the same way as the normals
    const A = new THREE.Vector3(...v.slice(0, 3)), Bq = new THREE.Vector3(...v.slice(3, 6)), Cq = new THREE.Vector3(...v.slice((nz + 1) * 3, (nz + 1) * 3 + 3)); if (Bq.sub(A).cross(Cq.sub(A)).dot(new THREE.Vector3(n[0], n[1], 0)) < 0) for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
    geo.setIndex(idx); put(geo, mat);
  };

  // Outline of the car from the side, nose to tail
  const outline = X0 ? [[F - 0.07, 0.36], [F - 0.005, 0.5, 0.08], [F - 0.02, hoodF - 0.12, 0.14], [F - 0.16, hoodF, 0.16], [X(m.cowl), hoodB, 0.3], [X(m.wst), roof, 0.24], [B + m.lean + 0.04, roof - 0.01, 0.2], [B + 0.05, belt - 0.02, 0.09], [B, belt - 0.16, 0.08], [B + 0.03, 0.4]] : [[F - 0.05, 0.56], [F - 0.045, hoodF - 0.1, 0.1], [F - 0.1, hoodF, 0.09], [X(m.cowl), hoodB, 0.12], [X(m.wst), roof, 0.17], [B + m.lean + 0.05, roof - 0.015, 0.11], [B + 0.01, belt - 0.05, 0.16], [B, 0.56]];
  const curve = roundedPoly(outline, 0.1, true), side = roundedPoly(outline, 0.1, true);
  const body = new THREE.Shape(side.getPoints(14));
  const arch = (cx) => { const a = Math.asin((R - sill) / archR); body.lineTo(cx - Math.cos(a) * archR, sill); body.absarc(cx, R, archR, Math.PI + a, -a, true); };
  body.lineTo(B + 0.1, sill); arch(rx); arch(fx); body.lineTo(F - 0.14, sill); body.closePath();
  // Side windows as one opening, like the real cars
  const y0 = belt + 0.02, y1 = roof - (X0 ? 0.1 : 0.115), [wa, wb2, p1, p2, we] = m.win;
  const slope = X0 ? m.qs : m.lean * 0.9;
  const day = [[X(wa), y0, 0.05], [X(wb2), y1, 0.09], [X(we) + slope, y1, 0.07], [X(we), y0, 0.07]];
  const inset = (k) => roundedPoly([[day[0][0] - k * 2, y0 + k, 0.04], [day[1][0] - k * 0.8, y1 - k, 0.08], [day[2][0] + k, y1 - k, 0.06], [day[3][0] + k, y0 + k, 0.06]], 0.05);
  body.holes.push(roundedPoly(day, 0.05));
  plate(body, 0.1, 0.045, paint, hb);
  put(new THREE.ShapeGeometry(body, 16), M.dark, { at: [0, 0, hb - 0.105], both: true });

  // Rubber frame, pillars and glass
  const frame = roundedPoly(day, 0.05); frame.holes.push(inset(0.022)); plate(frame, 0.02, m.bright ? 0 : 0.004, m.bright ? M.silver : M.gloss, hb - 0.012);
  const gl = (shape, mat, z) => put(new THREE.ShapeGeometry(shape, 14), mat, { at: [0, 0, z], both: true });
  const clipX = (a, b) => { // part of the window opening between two x values
    const top = (x) => { const f = (x - day[0][0]) / (day[1][0] - day[0][0]); const r = (x - day[3][0]) / (day[2][0] - day[3][0] || 1e-6); return y0 + (y1 - y0) * Math.min(1, x > day[1][0] ? f : 1, slope > 0.02 && x < day[2][0] ? r : 1); };
    const pts = [[b, y0 + 0.012]]; if (b > day[1][0]) { if (top(b) > y0 + 0.03) pts.push([b, top(b) - 0.012]); if (a < day[1][0]) pts.push([day[1][0], y1 - 0.012]); } else pts.push([b, y1 - 0.012]);
    if (a < day[2][0]) pts.push([day[2][0], y1 - 0.012]); pts.push([a, Math.max(y0 + 0.02, top(a) - 0.012)], [a, y0 + 0.012]); return roundedPoly(pts, 0.03);
  };
  const front = clipX(X(p1), day[0][0] - 0.03), mid = clipX(X(p2), X(p1)), last = clipX(day[3][0] + 0.02, X(p2));
  for (const [s, t] of [[front, M.tint], [mid, M.tintDark], [last, M.tintDark]]) { gl(s, t, hb - 0.026); gl(s, M.shine, hb - 0.024); }
  for (const a of [p1, p2]) bx(a === p1 ? 0.085 : 0.06, y1 - y0, 0.014, 0.004, a === p2 && m.pods === 3 ? paint : M.gloss, X(a), (y0 + y1) / 2, hb - 0.014, { both: true });
  bx(0.022, y1 - y0 - 0.03, 0.01, 0.003, M.gloss, day[1][0] + 0.02, (y0 + y1) / 2 - 0.01, hb - 0.018, { both: true });

  // Skin across the car: nose, bonnet, windscreen, roof, tailgate
  const raw = curve.getPoints(14), pts = [raw[0]];
  for (let i = 1; i < raw.length; i++) { const a = raw[i - 1], b = raw[i], n = Math.max(1, Math.ceil(a.distanceTo(b) / 0.07)); for (let k = 1; k <= n; k++) pts.push(a.clone().lerp(b, k / n)); }
  const cut = (y, front) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; if ((front ? a.x > X(m.wst) - 0.05 && a.x < X(m.cowl) + 0.1 : a.x < B + m.lean + 0.2) && (a.y - y) * (b.y - y) < 0) { pts.splice(i, 0, a.clone().lerp(b, (y - a.y) / (b.y - a.y))); return i; } } };
  const w0 = cut(hoodB + 0.045, true), w1 = cut(roof - 0.075, true), r0 = cut(roof - 0.1, false), r1 = cut(belt + 0.03, false), half = hb - 0.05;
  const lap = half + (X0 ? 0.018 : 0.006); ribbon(pts.slice(0, w0 + 1), lap, paint); ribbon(pts.slice(w1, r0 + 1), lap, paint); ribbon(pts.slice(r1), lap, paint);
  const ws = pts.slice(w0, w1 + 1), rw = pts.slice(r0, r1 + 1);
  ribbon(ws, half + 0.01, M.tint, -0.008); ribbon(ws, half + 0.01, M.shine, -0.006); ribbon(rw, half + 0.01, M.tintDark, -0.008); ribbon(rw, half + 0.01, M.shine, -0.006);
  const band = (p, a, b, z0, z1) => { const A = p[a], Bp = p[b], len = A.distanceTo(Bp); put(boxGeo(len, 0.006, z1 - z0, 0.002), M.gloss, { rot: Math.atan2(Bp.y - A.y, Bp.x - A.x), at: [(A.x + Bp.x) / 2, (A.y + Bp.y) / 2, (z0 + z1) / 2], both: true }); };
  band(ws, 0, ws.length - 1, half - 0.035, half + 0.012); band(rw, 0, rw.length - 1, half - 0.05, half + 0.012);
  bx(0.13, 0.03, W * 0.8, 0.012, M.clad, X(m.cowl) + 0.0, hoodB + 0.012, 0);
  for (const z of [-0.34, 0.3]) { const a = ws[0], b = ws[1]; put(boxGeo(0.02, 0.018, 0.58, 0.007), M.clad, { rotY: 0.09, at: [a.x - 0.035, a.y + 0.045, z] }); }
  bx(0.1, 0.05, 0.16, 0.02, M.dash, X(m.wst) + 0.02, roof - 0.13, 0); // camera housing and mirror
  bx(0.02, 0.06, 0.22, 0.01, M.dash, X(m.wst) + 0.09, roof - 0.2, 0);

  // Bonnet lines and power bulges, shut lines, handles
  const line = (a, b, mat = M.seam, w = 0.0055) => { const dx = b[0] - a[0], dy = b[1] - a[1]; put(boxGeo(Math.hypot(dx, dy), w, 0.004, 0.001), mat, { rot: Math.atan2(dy, dx), at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, hb], both: true }); };
  const path = (...p) => { for (let i = 1; i < p.length; i++) line(p[i - 1], p[i]); };
  const d0 = X(0.62), dB = X(p1), dC = X(p2), low = sill + 0.02;
  path([d0 + 0.0, belt - 0.03], [d0 - 0.01, 0.8], [d0 - 0.0, low]); path([dB, belt], [dB, low]);
  path([dC, belt], [dC, 0.98], [rx + archR + 0.13, 0.86], [rx + archR + 0.1, low]); path([d0, low], [rx + archR + 0.1, low]);
  path([F - (X0 ? 0.42 : 0.2), hoodF - (X0 ? 0.05 : 0.085)], [d0 + 0.02, hoodB - 0.085]);
  { const c = new THREE.Shape(); const fc = [X(m.win[4] - 0.3), belt - 0.22]; const sq = (r) => roundedPoly([[fc[0] - r, fc[1] - r], [fc[0] + r, fc[1] - r], [fc[0] + r, fc[1] + r], [fc[0] - r, fc[1] + r]], 0.035); const o = sq(0.088); o.holes.push(sq(0.083)); put(new THREE.ShapeGeometry(o, 8), M.seam, { at: [0, 0, hb + 0.0012], both: true }); }
  for (const x of [dB - 0.17, dC - 0.15]) { bx(0.2, 0.05, 0.012, 0.005, M.seam, x, belt - 0.19, hb - 0.003, { both: true }); bx(0.205, 0.028, 0.03, 0.012, m.face === 'plain' ? paint : M.gloss, x, belt - 0.185, hb + 0.014, { both: true }); }
  if (X0) for (const z of [0.5]) bx(m.fo + m.cowl - 0.42, 0.012, 0.05, 0.006, paint, (F + X(m.cowl)) / 2 - 0.06, (hoodF + hoodB) / 2 + 0.001, z, { both: true, rot: -Math.atan2(hoodB - hoodF, m.fo + m.cowl - 0.16), rotY: 0 });
  if (!X0) for (const z of [0.42]) bx(0.86, 0.02, 0.17, 0.01, paint, F - 0.72, (hoodF + hoodB) / 2 + 0.004, z, { both: true, rot: -Math.atan2(hoodB - hoodF, m.fo + m.cowl - 0.1) });

  // Sills, side trim, arches
  const sx0 = rx + archR + 0.05, sx1 = fx - archR - 0.05, sc = (sx0 + sx1) / 2, sl = sx1 - sx0;
  bx(sl + 0.04, 0.12, 0.09, 0.03, m.flare === 'clad' ? M.clad : paint, sc, sill + 0.05, hb - 0.025, { both: true });
  bx(sl + 0.12, 0.075, 0.13, 0.025, M.clad, sc, sill - 0.055, hb - 0.03, { both: true });
  if (m.side) bx(sl - 0.1, 0.022, 0.02, 0.008, M.silver, sc, sill + 0.15, hb + 0.004, { both: true });
  if (!X0) plate(roundedPoly([[sx0 + 0.02, sill + 0.09], [sx1 - 0.02, sill + 0.09], [sx1 - 0.06, sill + 0.155], [sc + 0.2, sill + 0.155], [sc + 0.12, sill + 0.19], [sx0 + 0.1, sill + 0.19]], 0.015), 0.035, 0.009, M.silver, hb + 0.012);
  const flare = m.flare === 'paint' ? paint : M.clad;
  for (const x of [fx, rx]) {
    const f = new THREE.Shape(), a = 0.03, o = archR + 0.062; // squared off arch, as on the real cars
    f.moveTo(x + o + 0.035, sill - 0.01); f.lineTo(x + o + 0.012, R + 0.16); f.quadraticCurveTo(x + o * 0.86, R + o * 0.86, x + o * 0.56, R + o + 0.004); f.lineTo(x - o * 0.56, R + o + 0.004); f.quadraticCurveTo(x - o * 0.86, R + o * 0.86, x - o - 0.012, R + 0.16); f.lineTo(x - o - 0.035, sill - 0.01);
    f.lineTo(x - archR, sill - 0.01); f.absarc(x, R, archR - 0.004, Math.PI - a, a, true); f.lineTo(x + archR, sill - 0.01); f.closePath();
    if (X0) { // a slim round lip that follows the wheel
      const l = new THREE.Shape(), q = archR + (m.flare === 'clad' ? 0.05 : 0.022), b0 = Math.asin((R - sill) / archR), b1 = Math.asin((R - sill) / q);
      l.absarc(x, R, q, -b1, Math.PI + b1, false); l.absarc(x, R, archR - 0.004, Math.PI + b0, -b0, true); l.closePath(); plate(l, 0.05, 0.009, flare, hb + 0.014); const e = new THREE.Shape(); e.absarc(x, R, archR + 0.004, -b0, Math.PI + b0, false); e.absarc(x, R, archR - 0.014, Math.PI + b0, -b0, true); e.closePath(); plate(e, 0.13, 0, M.dark, hb + 0.002);
    } else plate(f, 0.11, 0.018, flare, W / 2 + 0.004);
    const well = new THREE.CylinderGeometry(archR + 0.01, archR + 0.01, 0.44, 40, 1, true, 0, Math.PI).rotateX(-Math.PI / 2).rotateZ(Math.PI / 2); put(well, M.dark, { at: [x, R, hb - (X0 ? 0.33 : 0.24)], both: true, flat: true });
    put(new THREE.CircleGeometry(archR + 0.01, 40, 0, Math.PI), M.dark, { at: [x, R, hb - 0.44], both: true, flat: true });
  }
  if (!X0) bx(0.13, 0.075, 0.014, 0.012, M.gloss, X(0.44), belt - 0.2, hb + 0.004, { both: true });
  // Underside and floor
  bx(L - 0.75, 0.2, W * 0.62, 0.05, M.dark, (F + B) / 2, X0 ? 0.34 : 0.42, 0, { flat: true });

  // Mirrors
  if (X0) { // mirrors on slim arms from the door
    const mx = X(wa) - 0.04, my = belt + 0.075, mz = hb + 0.06; bx(0.06, 0.03, 0.16, 0.012, M.gloss, mx, belt + 0.012, hb - 0.0, { both: true, flat: true });
    bx(0.15, 0.125, 0.2, 0.05, paint, mx, my, mz, { both: true, flat: true }); bx(0.14, 0.035, 0.195, 0.015, M.gloss, mx, my - 0.055, mz, { both: true, flat: true }); bx(0.008, 0.095, 0.165, 0.003, M.chrome, mx - 0.072, my + 0.004, mz, { both: true, flat: true });
  } else {
  const mx = X(wa) - 0.03; bx(0.07, 0.035, 0.16, 0.014, M.gloss, mx, belt + 0.06, hb + 0.03, { both: true, flat: true });
  bx(0.13, 0.16, 0.235, 0.05, paint, mx + 0.01, belt + 0.155, hb + 0.125, { both: true, flat: true }); bx(0.125, 0.05, 0.24, 0.02, M.gloss, mx + 0.01, belt + 0.085, hb + 0.125, { both: true, flat: true });
  bx(0.008, 0.125, 0.195, 0.003, M.chrome, mx - 0.057, belt + 0.155, hb + 0.125, { both: true, flat: true });
  }

  // Roof: rails, glass, light pods, spoiler
  const ra = X(m.wst + 0.28), rb = B + m.lean + 0.22, rz = hb - 0.1;
  if (!m.norails) bx(ra - rb, 0.026, 0.04, 0.012, X0 ? M.silver : M.gloss, (ra + rb) / 2, H - 0.012, rz, { both: true });
  if (!m.norails) for (const x of [ra - 0.04, (ra + rb) / 2, rb + 0.04]) bx(0.13, H - roof, 0.045, 0.014, M.gloss, x, (H + roof) / 2 - 0.012, rz, { both: true });
  bx((ra - rb) * 0.78, 0.006, W * 0.62, 0.002, M.gloss, (ra + rb) / 2 + 0.12, roof + 0.002, 0);
  const pod = (z) => { bx(0.22, 0.055, 0.19, 0.022, M.gloss, X(m.wst) - 0.1, roof + 0.022, z); bx(0.008, 0.024, 0.13, 0.003, M.amber, X(m.wst) + 0.012, roof + 0.024, z); };
  if (m.pods === 3) [-0.52, 0, 0.52].forEach(pod); else if (m.pods) pod(0);
  if (X0) bx(0.3, 0.03, W * 0.7, 0.013, M.gloss, B + m.lean - 0.07, roof - 0.045, 0, { rot: 0.1 }); else bx(0.17, 0.035, W * 0.74, 0.014, paint, B + m.lean + 0.02, roof - 0.03, 0); bx(0.02, 0.016, 0.3, 0.005, M.tail, B + m.lean - (X0 ? 0.222 : 0.066), roof - (X0 ? 0.058 : 0.032), 0);

  const fw = hb * 2 - 0.02;
  if (X0) crossEnds(); else ruggedEnds();
  function crossEnds() {
    drawMark(m.mark);
    const f = m.face, both = { both: true }, at = (y, end) => { let x = end > 0 ? -9 : 9; for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i]; if ((end > 0 ? p.x > 0.6 : p.x < -0.6) && (p.y - y) * (q.y - y) <= 0 && p.y !== q.y) x = end > 0 ? Math.max(x, p.x + (q.x - p.x) * (y - p.y) / (q.y - p.y)) : Math.min(x, p.x + (q.x - p.x) * (y - p.y) / (q.y - p.y)); } return Math.abs(x) === 9 ? (end > 0 ? F - 0.06 : B + 0.03) : x; };
    const n = (y) => at(y, 1), t = (y) => at(y, -1);
    const mark = (x, y, w, back) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.375), M.mark); const sl = back ? 0 : Math.atan2(n(y - 0.04) - n(y + 0.04), 0.08); p.rotation.order = 'YXZ'; p.position.set(x + (back ? 0 : 0.026), y, 0); p.rotation.set(-sl, back ? -Math.PI / 2 : Math.PI / 2, 0); p.renderOrder = 2.6; g.add(p); };
    // Lamps: a dark glass housing that slants up towards the outside, with the light line on top
    const { ly, lh, lw, tilt } = f, lz = fw / 2 - lw / 2 + 0.005, lx = n(ly);
    const lamp = (h, w, mat, dy, dz, out, d = 0.03) => bx(d, h, w, Math.min(0.02, h / 2.2), mat, lx + out, ly + dy, lz + dz, { both: true, rotX: -tilt });
    lamp(lh, lw, M.lamp, 0, 0, 0, 0.036);
    lamp(0.016, lw - 0.03, M.head, lh / 2 - 0.006, 0, 0.022, 0.02);
    for (const k of [-0.1, 0.0, 0.1]) { bx(0.02, Math.min(0.04, lh * 0.55), 0.06, 0.01, M.chrome, lx + 0.018, ly + k * tilt - lh * 0.08, lz + k, both); bx(0.012, Math.min(0.024, lh * 0.35), 0.04, 0.005, M.head, lx + 0.028, ly + k * tilt - lh * 0.08, lz + k, both); }
    const s0 = Math.min(ly + tilt * lw / 2, hoodF - lh * 0.5); // the lamp carries on round the corner
    plate(roundedPoly([[F - 0.02, s0 - lh * 0.45], [F - 0.02, s0 + lh * 0.5], [F - 0.44, s0 + lh * 0.5 + 0.045], [F - 0.3, s0 - lh * 0.1]], 0.012), 0.02, 0.004, M.lamp, hb + 0.006);
    const inner = fw - lw * 2, by = ly - tilt * lw / 2;
    if (f.bar) { bx(0.03, f.bar === 'light' ? 0.03 : Math.max(0.05, lh * 0.8), inner + 0.06, 0.01, f.bar === 'silver' ? M.silver : f.bar === 'mesh' ? M.mesh : M.gloss, n(by) + 0.004, by, 0); if (f.bar === 'light') bx(0.014, 0.011, inner + 0.08, 0.004, M.head, n(by) + 0.02, by + 0.004, 0); if (f.bar === 'silver') bx(0.014, 0.01, inner + 0.08, 0.004, M.head, n(by) + 0.018, by + 0.034, 0); }
    mark(n(by + (f.bar && f.bar !== 'light' ? 0 : 0.055)) + (f.bar && f.bar !== 'light' ? 0.028 : 0.012), by + (f.bar && f.bar !== 'light' ? 0 : 0.055), m.mark ? 0.26 : 0.25);
    // Air openings
    const [my, mh, mw] = f.mouth;
    const vent = (h, w, mat, y, z, rx = 0, out = 0) => bx(0.03, h, w, 0.012, mat, n(y) + out, y, z, { both: true, rotX: rx });
    if (f.vent === 'slash') { vent(0.2, 0.075, M.gloss, 0.66, fw / 2 - 0.13, 0.42); vent(0.15, 0.03, M.mesh, 0.66, fw / 2 - 0.13, 0.42, 0.012); }
    if (f.vent === 'big') { vent(0.13, 0.3, M.gloss, 0.77, fw / 2 - 0.17, -0.3); vent(0.24, 0.07, M.gloss, 0.64, fw / 2 - 0.08, 0.35); vent(0.05, 0.2, M.lamp, 0.785, fw / 2 - 0.19, -0.3, 0.014); }
    if (f.vent === 'slot') { vent(0.055, 0.24, M.gloss, 0.72, fw / 2 - 0.12, -0.08); if (f.grille) vent(0.2, 0.1, M.gloss, 0.56, fw / 2 - 0.1, 0.12); }
    if (f.vent === 'pod') { vent(0.17, 0.25, M.gloss, 0.6, fw / 2 - 0.15, 0.12); vent(0.05, 0.09, M.lamp, 0.62, fw / 2 - 0.15, 0, 0.014); vent(0.02, 0.05, M.head, 0.62, fw / 2 - 0.15, 0, 0.022); }
    if (f.vent === 'fins') for (const k of [0, 1, 2]) vent(0.013, 0.22 - k * 0.03, M.silver, 0.68 - k * 0.048, fw / 2 - 0.12, -0.05, 0.006);
    // Mouth, grille and lower lip
    bx(0.045, mh, mw, 0.03, f.grille ? M.gloss : M.mesh, n(my) + 0.002, my, 0);
    if (f.grille === 'bars') for (let i = 0; i < 6; i++) bx(0.022, 0.016, mw - 0.06 - i * 0.03, 0.006, M.chrome, n(my) + 0.022, my + mh / 2 - 0.03 - i * (mh - 0.05) / 5, 0);
    else if (f.grille === 'scales') for (let i = 0; i < 7; i++) for (let k = 0; k < 13; k++) { const z = (k - 6 + (i % 2) / 2) * (mw - 0.14) / 13; if (Math.abs(z) < mw / 2 - 0.05 - Math.abs(i - 2) * 0.02) bx(0.016, 0.013, 0.068, 0.005, M.silver, n(my) + 0.024, my + mh / 2 - 0.035 - i * (mh - 0.06) / 6, z); }
    else for (const k of [-0.25, 0.25]) bx(0.014, 0.012, mw - 0.08, 0.004, M.clad, n(my) + 0.022, my + mh * k, 0);
    if (f.vent === 'fang') bx(0.04, 0.15, 0.075, 0.015, paint, n(my) - 0.002, my, mw / 2 - 0.1, { both: true, rotX: 0.5 });
    bx(0.2, 0.09, fw - 0.12, 0.035, M.clad, F - 0.13, 0.33, 0);
    if (f.lip) bx(0.03, 0.02, mw - 0.1, 0.008, M.silver, n(my) + 0.012, my - mh / 2 - 0.012, 0);
    const py = f.grille ? my - 0.01 : Math.max(0.6, my + mh / 2 + 0.05); bx(0.014, 0.115, 0.45, 0.006, M.gloss, n(py) + 0.03, py, 0); bx(0.012, 0.1, 0.435, 0.004, M.plate, n(py) + 0.036, py, 0); // red plate, no text
    // Tail: one light band across the car
    const ty = belt - 0.13, th = m.tail === 'arrow' ? 0.09 : 0.1;
    bx(0.05, th, fw - 0.02, 0.018, M.gloss, t(ty) + 0.004, ty, 0);
    bx(0.02, m.tail === 'arrow' ? 0.013 : 0.03, fw - 0.06, 0.006, M.tail, t(ty) - 0.022, ty + 0.012, 0);
    for (const [dy, h, w] of m.tail === 'arrow' ? [[-0.02, 0.014, 0.3], [0.034, 0.012, 0.36]] : [[-0.022, 0.026, 0.36], [0.034, 0.014, 0.4]]) bx(0.02, h, w, 0.006, M.tail, t(ty) - 0.022, ty + dy, fw / 2 - w / 2 - 0.03, both);
    plate(roundedPoly([[B + 0.03, ty - th * 0.5], [B + 0.03, ty + th * 0.5], [B + 0.34, ty + th * 0.32], [B + 0.24, ty - th * 0.3]], 0.012), 0.02, 0.004, M.tail, hb + 0.006);
    mark(t(ty - 0.13) - 0.012, ty - 0.13, m.mark ? 0.22 : 0.24, true);
    bx(0.012, 0.13, 0.52, 0.02, M.gloss, t(0.64) - 0.001, 0.64, 0); bx(0.012, 0.1, 0.435, 0.004, M.plate, t(0.64) - 0.012, 0.64, 0);
    bx(0.2, 0.17, fw + 0.055, 0.03, M.clad, B + 0.1, 0.41, 0); bx(0.02, 0.03, 0.24, 0.01, M.tail, B + 0.006, 0.45, fw / 2 - 0.2, both);
    if (f.lip) bx(0.02, 0.018, W * 0.5, 0.007, M.silver, B + 0.004, 0.39, 0);
    put(boxGeo(0.004, 0.44, 0.005, 0.001), M.seam, { at: [B - 0.002, 0.72, hb - 0.2], both: true });
    line([B + 0.06, 0.52], [rx - archR - 0.02, 0.52]); line([F - 0.1, 0.5], [fx + archR + 0.02, 0.5]);
  }
  function ruggedEnds() {
  const top = hoodF - 0.07, gh = 0.235, gy = top - gh / 2, lw = 0.4, gw = fw - lw * 2, N = F - 0.03;
  const badge = (x, y, s = 1) => { for (let i = 0; i < 4; i++) { const d = new THREE.OctahedronGeometry(0.036 * s).scale(0.35, i === 1 || i === 2 ? 1.05 : 0.75, 1.05); put(d, M.chrome, { at: [x, y, (i - 1.5) * 0.058 * s], flat: true }); } };
  bx(0.05, gh, fw, 0.022, M.gloss, N, gy, 0);
  if (m.face === 'bars') { for (let i = 0; i < 5; i++) bx(0.03, 0.016, gw - 0.06, 0.005, i % 2 ? M.mesh : M.clad, N + 0.026, gy - 0.085 + i * 0.0425, 0); bx(0.035, 0.05, gw, 0.012, M.clad, N + 0.024, gy, 0); bx(0.02, 0.012, fw - 0.03, 0.004, M.clad, N + 0.024, top - 0.012, 0); }
  else if (m.face === 'slats') { for (let i = 0; i < 9; i++) bx(0.03, 0.15, 0.022, 0.007, M.clad, N + 0.026, gy - 0.02, (i - 4) * (gw / 9.4)); bx(0.035, 0.035, gw, 0.012, M.gloss, N + 0.028, gy + 0.06, 0); }
  else bx(0.03, m.face === 'mask' ? 0.46 : 0.2, m.face === 'mask' ? gw * 0.86 : gw, 0.02, M.gloss, N + 0.016, m.face === 'mask' ? gy - 0.12 : gy, 0);
  badge(N + 0.052, gy + 0.012, 1.15);
  for (const s of [1]) { // lamps: housing, projectors, light signature
    const z = fw / 2 - lw / 2, o = { both: true };
    bx(0.05, gh - 0.02, lw - 0.03, 0.02, M.lamp, N + 0.008, gy, z, o);
    for (const k of [-0.1, -0.015, 0.07]) { bx(0.02, 0.05, 0.07, 0.012, M.chrome, N + 0.03, gy + (m.face === 'plain' ? -0.045 : 0), z + k, o); bx(0.012, 0.03, 0.045, 0.006, M.head, N + 0.04, gy + (m.face === 'plain' ? -0.045 : 0), z + k, o); }
    if (m.face === 'bars' || m.face === 'slats') { bx(0.022, 0.02, lw - 0.05, 0.007, M.head, N + 0.032, gy + gh / 2 - 0.026, z, o); bx(0.022, 0.02, lw - 0.05, 0.007, M.head, N + 0.032, gy - gh / 2 + 0.026, z, o); for (const k of [0, 1, 2]) bx(0.024, gh - 0.075, 0.014, 0.005, M.head, N + 0.026, gy, fw / 2 - 0.045 - k * 0.028, o); }
    else { bx(0.022, 0.022, lw - 0.05, 0.007, M.head, N + 0.032, gy + gh / 2 - 0.028, z, o); bx(0.022, 0.018, lw - 0.05, 0.007, M.head, N + 0.032, gy + gh / 2 - 0.066, z, o); }
    bx(0.012, 0.02, 0.07, 0.006, M.amber, N + 0.012, gy - gh / 2 - 0.02, fw / 2 - 0.05, o);
  }
  // Bumper: painted beam, lower grille, silver guard, black chin
  const by = 0.68, sil = m.face === 'bars' ? paint : m.face === 'mask' ? M.clad : M.silver;
  bx(0.05, 0.1, gw + 0.14, 0.018, M.mesh, N + 0.0, gy - gh / 2 - 0.075, 0); for (const k of [-0.022, 0.022]) bx(0.02, 0.012, gw + 0.1, 0.004, M.clad, N + 0.026, gy - gh / 2 - 0.075 + k, 0);
  bx(0.24, 0.25, fw + 0.06, 0.05, sil, F - 0.115, by, 0);
  bx(0.02, 0.12, W * 0.52, 0.02, M.mesh, F + 0.0, by + 0.02, 0); for (let i = 0; i < 4; i++) bx(0.012, 0.011, W * 0.5, 0.003, M.clad, F + 0.011, by - 0.022 + i * 0.028, 0);
  bx(0.03, 0.105, 0.17, 0.025, M.gloss, F + 0.0, by + 0.025, fw / 2 - 0.2, { both: true }); bx(0.012, 0.04, 0.075, 0.01, M.head, F + 0.015, by + 0.025, fw / 2 - 0.2, { both: true });
  plate(roundedPoly([[F - 0.2, 0.42], [F - 0.02, 0.55], [F - 0.1, 0.6], [F - 0.3, 0.56]], 0.02), 0.3, 0.02, M.clad, hb - 0.01);
  bx(0.05, 0.1, W * 0.62, 0.02, M.silver, F - 0.012, 0.555, 0, { rot: -0.28 }); bx(0.02, 0.034, W * 0.36, 0.01, M.mesh, F + 0.006, 0.55, 0, { rot: -0.28 });
  bx(0.24, 0.12, fw - 0.24, 0.04, M.clad, F - 0.17, 0.475, 0);
  bx(0.014, 0.115, 0.45, 0.006, M.gloss, F + 0.02, by + 0.018, 0); bx(0.012, 0.1, 0.435, 0.004, M.plate, F + 0.026, by + 0.018, 0); // red plate, no text

  // Tail
  const tz = hb - 0.115, tall = m.back === 'spare';
  if (tall) { bx(0.07, 0.42, 0.18, 0.03, M.gloss, B + 0.012, belt - 0.27, tz, { both: true }); bx(0.05, 0.38, 0.15, 0.024, M.tail, B - 0.006, belt - 0.27, tz, { both: true }); bx(0.012, 0.012, 0.155, 0.003, M.seam, B - 0.031, belt - 0.27, tz, { both: true }); for (const k of [-0.1, 0.1]) bx(0.012, 0.14, 0.03, 0.006, M.head, B - 0.028, belt - 0.27 + k, tz - 0.03, { both: true }); }
  else { bx(0.07, 0.15, 0.3, 0.025, M.gloss, B + 0.012, belt - 0.15, tz - 0.05, { both: true }); for (const k of [-0.036, 0.006, 0.048]) bx(0.02, 0.02, 0.26, 0.007, M.tail, B - 0.026, belt - 0.15 + k, tz - 0.05, { both: true }); }
  bx(0.22, 0.24, fw + 0.06, 0.05, m.face === 'mask' ? M.clad : m.face === 'bars' ? paint : M.clad, B + 0.05, 0.63, 0); bx(0.06, 0.12, W * 0.6, 0.025, M.silver, B - 0.045, 0.62, 0); bx(0.02, 0.035, 0.2, 0.01, M.tail, B - 0.058, 0.575, tz - 0.05, { both: true }); bx(0.2, 0.12, fw - 0.2, 0.04, M.clad, B + 0.09, 0.47, 0);
  { const zc = 0.42; put(boxGeo(0.004, 0.62, 0.005, 0.001), M.seam, { at: [B - 0.003, 0.94, hb - 0.22], both: true }); void zc; }
  const by2 = belt - 0.24, dep = B - (-L / 2);
  if (tall) {
    const R2 = R * 0.93, tw = Math.min(0.25, dep + 0.02), cx = -L / 2 + tw / 2;
    const ty = new THREE.Mesh(tyreGeo(R2, tw), M.tyre); ty.rotation.y = -Math.PI / 2; ty.position.set(cx, by2, 0); ty.castShadow = true; g.add(ty);
    const cap = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.04], [R2 * 0.5, 0.036], [R2 * 0.62, 0.02], [R2 * 0.665, -0.03]].map((p) => new THREE.Vector2(...p)), 72).rotateZ(Math.PI / 2), paint); cap.position.set(-L / 2 + 0.018, by2, 0); paint.side = THREE.DoubleSide; g.add(cap);
    bx(0.02, 0.13, R2 * 1.0, 0.02, M.gloss, -L / 2 - 0.018, by2 + 0.01, 0, { flat: true }); badge(-L / 2 - 0.032, by2 + 0.02, 1.1); bx(dep, 0.2, 0.2, 0.03, M.clad, B - dep / 2 + 0.02, by2, 0, { flat: true });
  } else { bx(dep + 0.06, 0.56, 0.86, 0.09, paint, B - dep / 2 + 0.03, by2 - 0.02, 0, { flat: true }); bx(0.012, 0.2, 0.42, 0.03, M.gloss, -L / 2 - 0.004, by2 + 0.05, 0, { flat: true }); badge(-L / 2 - 0.016, by2 + 0.05, 1.1); }
  if (!tall) bx(0.012, 0.1, 0.435, 0.004, M.plate, B - 0.078, 0.62, 0);
  put(boxGeo(0.014, 0.014, 0.42, 0.005), M.clad, { at: [rw[rw.length - 1].x - 0.02, belt + 0.075, 0.12] });
  }

  // Cabin: seats, doors, dashboard, console. Seen through the glass, and from the inside.
  const cab = (w, h, d, r, mat, x, y, z, o = {}) => put(boxGeo(w, h, d, r), mat, { at: [x, y, z], flat: true, ...(typeof o === 'number' ? { rot: o } : o) });
  const fl = belt - (X0 ? 0.64 : 0.74), zs = W * 0.205, dx = X(X0 ? 0.74 : 0.8), xf = X(X0 ? Math.min(1.66, wb - 1.05) : 1.72), xr = X(X0 ? wb - 0.2 : 2.62);
  const seat = (x, z, w) => { const n = w > 0.7 ? 3 : 1, one = w / n; for (let i = 0; i < n; i++) { const c = z + (i - (n - 1) / 2) * one;
    cab(0.5, 0.15, one - 0.012, 0.055, M.trim, x + 0.2, fl + 0.3, c, 0.07); cab(0.13, 0.58, one - 0.012, 0.055, M.trim, x - 0.1, fl + 0.62, c, 0.2); // cushion and back
    if (n === 1) for (const s of [-1, 1]) { cab(0.46, 0.12, 0.085, 0.04, M.trim, x + 0.2, fl + 0.37, c + s * (one / 2 - 0.04), 0.07); cab(0.13, 0.5, 0.085, 0.04, M.trim, x - 0.055, fl + 0.62, c + s * (one / 2 - 0.04), 0.2); }
    for (let k = 0; k < 4; k++) cab(0.004, 0.006, one * 0.6, 0.002, M.seam, x - 0.022 - k * 0.022, fl + 0.5 + k * 0.105, c, 0.2); // stitching
    cab(0.095, 0.17, n === 1 ? 0.27 : 0.2, 0.045, M.trim, x - 0.19, fl + 1.0, c, 0.12); cab(0.02, 0.12, 0.13, 0.008, M.silver, x - 0.175, fl + 0.9, c, 0.12); } cab(0.42, 0.18, w * 0.8, 0.04, M.dash, x + 0.16, fl + 0.12, z); };
  for (const z of [-zs, zs]) seat(xf, z, 0.53); seat(xr, 0, Math.min(1.34, W * 0.7)); if (m.row3) seat(X(X0 ? 3.3 : 3.42), 0, 1.16);
  const dw = hb * 2 - 0.3, dy = belt - 0.085; // dashboard: padded top, trim band, light line, vents
  cab(0.44, 0.13, dw, 0.06, M.dash, dx, dy, 0); cab(0.3, 0.2, dw - 0.03, 0.06, M.dash, dx - 0.02, dy - 0.14, 0); cab(0.05, 0.075, dw - 0.06, 0.025, M.trim, dx - 0.2, dy - 0.055, 0); cab(0.012, 0.008, dw - 0.1, 0.003, M.glow, dx - 0.226, dy - 0.012, 0);
  for (const z of [-dw / 2 + 0.13, -0.16, 0.16, dw / 2 - 0.13]) { cab(0.02, 0.042, 0.17, 0.008, M.gloss, dx - 0.222, dy - 0.098, z); for (const k of [-0.01, 0.004]) cab(0.01, 0.003, 0.155, 0.001, M.silver, dx - 0.234, dy - 0.098 + k, z); }
  cab(0.3, 0.19, 0.5, 0.05, M.dash, dx - 0.04, dy - 0.27, zs); // glove box
  // Screens, with a drawn map and gauges
  const face = (w, h, mat, x, y, z, tilt = 0.14) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); q.position.set(x, y, z); q.rotation.set(0, -Math.PI / 2, 0); q.rotateX(-tilt); q.renderOrder = 2.6; g.add(q); };
  const sw = X0 && L < 4.4 ? 0.32 : 0.38, sh2 = sw * 0.58; cab(0.02, sh2 + 0.022, sw + 0.022, 0.009, M.gloss, dx - 0.15, dy + 0.12, 0, -0.14); face(sw, sh2, M.screen, dx - 0.163, dy + 0.12, 0); cab(0.03, 0.09, 0.12, 0.01, M.dash, dx - 0.12, dy + 0.06, 0);
  cab(0.02, 0.1, 0.27, 0.009, M.gloss, dx - 0.12, dy + 0.1, -zs, -0.14); face(0.255, 0.086, M.gauge, dx - 0.133, dy + 0.1, -zs);
  // Steering wheel on its column
  const wx = dx - 0.37, wy = dy - 0.03, tw2 = 0.42; put(new THREE.TorusGeometry(0.182, 0.0165, 14, 56).rotateY(Math.PI / 2).rotateZ(-tw2 + Math.PI), M.dash, { at: [wx, wy, -zs], flat: true });
  cab(0.05, 0.1, 0.15, 0.03, M.dash, wx + 0.01, wy, -zs, -tw2); for (const [h, d, z2, y2] of [[0.035, 0.12, -0.11, 0.005], [0.035, 0.12, 0.11, 0.005]]) cab(0.02, h, d, 0.008, M.silver, wx + 0.008, wy + y2, -zs + z2, -tw2); cab(0.02, 0.11, 0.03, 0.008, M.silver, wx + 0.045, wy - 0.115, -zs, -tw2); cab(0.36, 0.07, 0.08, 0.03, M.dash, wx + 0.2, wy - 0.06, -zs, -0.25);
  // Console between the seats
  cab(0.98, 0.26, 0.25, 0.05, M.dash, dx - 0.72, fl + 0.25, 0); cab(0.36, 0.06, 0.24, 0.028, M.trim, dx - 1.03, fl + 0.405, 0); cab(0.46, 0.012, 0.17, 0.005, M.gloss, dx - 0.6, fl + 0.383, 0); for (const z of [-0.042, 0.042]) put(new THREE.TorusGeometry(0.036, 0.004, 8, 32).rotateX(Math.PI / 2), M.silver, { at: [dx - 0.7, fl + 0.392, z], flat: true }); cab(0.05, 0.045, 0.06, 0.016, M.silver, dx - 0.5, fl + 0.41, 0);
  // Doors, floor, pillars, roof lining and sun visors
  const zd = hb - 0.155; for (const [a, b] of [[dx - 0.12, xf - 0.28], [xf - 0.3, xr - 0.1]]) { const n = a - b, x = (a + b) / 2; cab(n, belt - fl - 0.03, 0.03, 0.012, M.dash, x, (belt + fl) / 2, zd, { both: true }); cab(n * 0.86, 0.17, 0.02, 0.01, M.trim, x, belt - 0.2, zd - 0.02, { both: true }); cab(n * 0.62, 0.055, 0.08, 0.024, M.trim, x - 0.02, belt - 0.31, zd - 0.05, { both: true }); cab(n * 0.8, 0.007, 0.006, 0.002, M.glow, x, belt - 0.11, zd - 0.03, { both: true }); cab(0.12, 0.022, 0.02, 0.006, M.silver, x + n * 0.28, belt - 0.16, zd - 0.034, { both: true }); }
  cab(m.rear - (X0 ? 1.1 : 0.9), 0.04, dw, 0.02, M.dash, X((m.rear + 0.7) / 2), fl, 0);
  const rf = roof - 0.085, lx0 = X(m.wst + 0.06), lx1 = B + m.lean + 0.14; put(new THREE.PlaneGeometry(lx0 - lx1, W * 0.68).rotateX(Math.PI / 2), M.lining, { at: [(lx0 + lx1) / 2, rf, 0], flat: true });
  put(new THREE.PlaneGeometry((lx0 - lx1) * 0.6, W * 0.4).rotateX(Math.PI / 2), M.gloss, { at: [(lx0 + lx1) / 2, rf - 0.004, 0], flat: true }); // glass roof seen from below
  for (const z of [-zs, zs]) cab(0.15, 0.014, 0.34, 0.006, M.lining, lx0 - 0.1, rf - 0.018, z, 0.08); cab(0.12, 0.03, 0.15, 0.012, M.lining, lx0 - 0.12, rf - 0.016, 0);
  g.userData.eye = [new THREE.Vector3(xf + 0.0, fl + 1.06, 0), dx];

  const glassy = new Set([M.tint, M.tintDark, M.shine]);
  for (const [mat, list] of parts) { const me = new THREE.Mesh(mergeGeometries(list), mat); const gls = glassy.has(mat); me.castShadow = !gls; me.receiveShadow = !gls && mat !== paint; me.renderOrder = gls ? (mat === M.shine ? 4 : 3) : 2.5; g.add(me); }

  // Wheels
  const proto = buildWheel(R, m.wheel);
  for (const x of [fx, rx]) for (const z of [-1, 1]) { const w = proto.clone(); const h = new THREE.Group(); h.add(w); h.position.set(x, R, z * (W / 2 - 0.155)); if (z < 0) h.rotation.y = Math.PI; wheels.push({ w, dir: z }); g.add(h); }

  return g;
}
