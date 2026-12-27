// The small file format of the prepared cars. Written by bake.js, read by main.js.
// gzip( length of the header, header as JSON, then for each part: positions, normals, light, texture places, triangles ).
// Numbers are stored as steps from the one before, low bytes apart from high bytes, because that packs far smaller.
const zig = (v) => (v << 1) ^ (v >> 31), zag = (v) => (v >>> 1) ^ -(v & 1);

export function pack(head, parts) { // parts: { name, pos Float32, nor Float32, ao Float32, uv Float32 | null, axis Uint8 | null, idx }
  const out = [], u16 = (a, step) => { const n = a.length, b = new Uint8Array(n * 2); for (let i = 0; i < n; i++) { const v = zig(((a[i] - (i >= step ? a[i - step] : 0)) << 16) >> 16); b[i] = v & 255; b[n + i] = (v >> 8) & 255; } out.push(b); };
  head.parts = parts.map(({ name, pos, nor, ao, uv, axis, idx }) => {
    const n = pos.length / 3, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], pos[i]); hi[i % 3] = Math.max(hi[i % 3], pos[i]); }
    const size = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) || 1, fine = name === 'paint' || name === 'shine' ? 4095 : 127;
    const P = [[], [], []]; for (let i = 0; i < pos.length; i++) P[i % 3].push(Math.round((pos[i] - lo[i % 3]) / size * 16383)); P.forEach((a) => u16(a, 1));
    const A = [], B = []; for (let i = 0; i < n; i++) { let [x, y, z] = [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]]; const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= s; y /= s; z /= s; if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1)]; A.push(Math.round(x * fine)); B.push(Math.round(y * fine)); } u16(A, 1); u16(B, 1);
    { const b = new Uint8Array(n); let was = 0; for (let i = 0; i < n; i++) { const v = Math.round(ao[i] * 63); b[i] = (v - was) & 255; was = v; } out.push(b); }
    let place = null; if (axis) out.push(axis); else if (uv) { place = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < uv.length; i++) { place[i % 2] = Math.min(place[i % 2], uv[i]); place[2 + i % 2] = Math.max(place[2 + i % 2], uv[i]); } for (const k of [0, 1]) u16(Array.from({ length: n }, (_, i) => Math.round((uv[i * 2 + k] - place[k]) / (place[k + 2] - place[k] || 1) * 16383)), 1); }
    const T = [], H = []; let top = 0; for (const v of idx) { const d = top - v; T.push(d & 65535); H.push(d >> 16); if (v === top) top++; } const b = new Uint8Array(idx.length * 2); T.forEach((v, i) => { b[i] = v & 255; b[idx.length + i] = v >> 8; }); if (H.some(Boolean)) throw new Error('too many points in ' + name); out.push(b);
    return { name, n, t: idx.length, lo, size, fine, axis: !!axis, place };
  });
  if (head.shadow) out.push(head.shadow.data), head.shadow = { ...head.shadow, data: undefined };
  const j = new TextEncoder().encode(JSON.stringify(head)), all = new Uint8Array(4 + j.length + out.reduce((a, b) => a + b.length, 0)); new DataView(all.buffer).setUint32(0, j.length, true); all.set(j, 4); let o = 4 + j.length; for (const b of out) { all.set(b, o); o += b.length; } return all;
}

// rest: called between the steps, so the page can answer touches while a car is unpacked
export async function unpack(raw, rest = async () => {}) {
  const len = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + len))); let o = 4 + len;
  const u16 = (n) => { const a = new Int32Array(n); let was = 0; for (let i = 0; i < n; i++) { was = ((was + zag(raw[o + i] | (raw[o + n + i] << 8))) << 16) >> 16; a[i] = was; } o += n * 2; return a; };
  for (const p of head.parts) {
    const { n, t, lo, size, fine } = p, P = [u16(n), u16(n), u16(n)], A = u16(n), B = u16(n); p.pos = new Float32Array(n * 3); p.nor = new Int16Array(n * 4); p.light = new Uint8Array(n); p.uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) p.pos[i * 3 + k] = lo[k] + P[k][i] / 16383 * size; let x = A[i] / fine, y = B[i] / fine; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1)]; const l = 32767 / Math.hypot(x, y, z); p.nor[i * 4] = x * l; p.nor[i * 4 + 1] = y * l; p.nor[i * 4 + 2] = z * l; }
    let was = 0; for (let i = 0; i < n; i++) { was = (was + raw[o + i]) & 255; p.light[i] = was * 255 / 63; } o += n;
    if (p.axis) { for (let i = 0; i < n; i++) { const a = raw[o + i]; p.uv[i * 2] = a === 0 ? p.pos[i * 3 + 2] : p.pos[i * 3]; p.uv[i * 2 + 1] = a === 1 ? p.pos[i * 3 + 2] : p.pos[i * 3 + 1]; } o += n; }
    else if (p.place) { const [a, b, c, d] = p.place, U = u16(n), V = u16(n); for (let i = 0; i < n; i++) { p.uv[i * 2] = a + U[i] / 16383 * (c - a); p.uv[i * 2 + 1] = b + V[i] / 16383 * (d - b); } }
    await rest(); p.idx = new (n > 65535 ? Uint32Array : Uint16Array)(t); let top = 0; for (let i = 0; i < t; i++) { const v = top - (raw[o + i] | (raw[o + t + i] << 8)); p.idx[i] = v; if (v === top) top++; } o += t * 2; await rest();
  }
  if (head.shadow) { const { w, h } = head.shadow; head.shadow.data = raw.slice(o, o + w * h); }
  return head;
}
