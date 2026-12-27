// ALIF ONE 3D showroom. One page part, used by the website and inside the Flutter app.
// The cars are studio models: shape.js builds them, bake.js prepares them once and saves
// them in web/showroom/cars. Here they are only loaded, lit and turned.
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { gunzipSync } from 'three/examples/jsm/libs/fflate.module.js';
import { MODELS } from './models.js';
import { unpack } from './pack.js';

const q = new URLSearchParams(window.alifStage || location.search); // the website sets alifStage, the app uses the address
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const files = new URL('cars/', document.currentScript?.src || location.href).href;

// The file of the first car is asked for before anything else, so it travels while the studio is set up.
const store = {};
let since = performance.now(); const rest = () => (performance.now() - since < 7 ? null : new Promise((f) => { const c = new MessageChannel(); c.port1.onmessage = () => { since = performance.now(); f(); }; c.port2.postMessage(0); }));
const open = async (r) => { if (window.DecompressionStream) { try { return new Uint8Array(await new Response(r.clone().body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); } catch { /* the other way */ } } return gunzipSync(new Uint8Array(await r.arrayBuffer())); };
const fetchCar = (id) => store[id] ??= (async () => { for (let i = 0; ; i++) { try { const r = await fetch(`${files}${id}.bin`); if (!r.ok) throw new Error(`car file ${r.status}`); return await unpack(await open(r), rest); } catch (e) { if (i > 2) { delete store[id]; throw e; } await new Promise((f) => setTimeout(f, 500 * (i + 1))); } } })();
const first = MODELS[q.get('model')] ? q.get('model') : 'leopard5'; fetchCar(first).catch(() => {});

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NeutralToneMapping; // keeps the paint the colour it is
const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
const BACK = 1; camera.layers.enable(BACK); // things on this layer do not show in the floor reflection
const target = new THREE.Vector3(0, 0.8, 0);

const paper = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };

const sm = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

// The studio the paint reflects. Dark: black room, long light boxes. Light: white room with
// black boards beside the car, because a white room alone leaves a car without shape.
const softMap = {}; const soft = (edge) => softMap[edge] ??= new THREE.CanvasTexture(paper(128, 128, (g) => { const im = g.createImageData(128, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const v = sm(Math.min(x, 127 - x) / (127 * edge * 0.5)) * sm(Math.min(y, 127 - y) / (127 * edge)), i = (y * 128 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255 * v; im.data[i + 3] = 255 * v; } g.putImageData(im, 0, 0); }));
const rooms = {};
function studio(kind) {
  if (rooms[kind]) return rooms[kind];
  const s = new THREE.Scene(), day = kind === 'light';
  const dome = new THREE.Mesh(new THREE.SphereGeometry(28, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { day: { value: day ? 1 : 0 } }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float day;varying vec3 d;void main(){float y=normalize(d).y;
      vec3 night=mix(vec3(.030,.030,.034),vec3(.006),smoothstep(0.,.35,y));night=mix(night,vec3(.13,.13,.14),smoothstep(-.30,-.40,y)*(1.-smoothstep(-.4,-.9,y)*.5));
      vec3 noon=mix(vec3(1.05,1.04,1.02),vec3(.50,.51,.53),smoothstep(.02,.65,y));noon=mix(noon,vec3(.20,.198,.195),smoothstep(-.16,-.20,y));noon=mix(noon,vec3(.60,.59,.58),smoothstep(-.2,-.85,y));
      gl_FragColor=vec4(mix(night,noon,day),1.);}` })); s.add(dome);
  const put = (w, h, x, y, z, c, i, edge = 0.42, board = false) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: soft(edge), color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide, transparent: true, blending: board ? THREE.NormalBlending : THREE.AdditiveBlending, depthWrite: false })); m.position.set(x, y, z); m.lookAt(0, 0.8, 0); s.add(m); };
  if (day) {
    put(12, 3.6, 0, 8, 0, '#ffffff', 7, 0.3); put(14, 0.55, 0, 4.6, 7.6, '#ffffff', 9, 0.22); put(14, 0.55, 0, 4.6, -7.6, '#ffffff', 8, 0.22);
    for (const z of [8.6, -8.6]) put(17, 1.5, 0, 2.55, z, '#17181b', 1, 0.3, true); for (const x of [9.4, -9.4]) put(8, 1.3, x, 2.5, 0, '#17181b', 1, 0.3, true);
    for (const z of [8.2, -8.2]) { put(16, 0.3, 0, 2.1, z, '#ffffff', 26, 0.18); put(16, 0.24, 0, -1.05, z, '#ffffff', 12, 0.25); } for (const [x, z] of [[7, 6.4], [7, -6.4], [-7, 6.4], [-7, -6.4]]) put(7, 0.3, x, -1.4, z, '#ffffff', 11, 0.25);
    put(5, 1.2, 9, 5.2, 0, '#ffffff', 6, 0.3); put(5, 1.2, -9, 5.2, 0, '#ffffff', 5, 0.3);
  } else {
    put(13, 3.2, 0, 7.8, 0, '#ffffff', 6.5, 0.26); for (const z of [-2.9, 2.9]) put(12, 0.22, 0, 7.2, z, '#ffffff', 14, 0.2); // ceiling box with two edge tubes
    for (const [z, c, k] of [[1, '#fff6ea', 1], [-1, '#eaf1ff', 0.85]]) { put(15, 2.6, 0, 4.7, 7.6 * z, c, 3 * k); put(16, 0.34, 0, 1.95, 8 * z, '#ffffff', 30 * k, 0.16); put(15, 2.4, 0, 2.6, 8.6 * z, c, 1.2 * k); put(17, 2.6, 0, -0.75, 8 * z, c, 2.1 * k, 0.5); put(16, 0.2, 0, -1.15, 7.9 * z, '#ffffff', 9 * k, 0.2); }
    for (const [x, z] of [[7, 6.4], [7, -6.4], [-7, 6.4], [-7, -6.4]]) { put(5, 3, x, 2.6, z, '#f4f6fa', 1.7, 0.6); put(7, 3.4, x, -2.1, z, '#f4f6fa', 2.6, 0.6); put(7, 0.2, x, -1.5, z, '#ffffff', 8, 0.25); }
    put(14, 2.4, 9, 4.6, 0, '#ffffff', 3, 0.95); put(6.4, 0.26, 9, 1.85, 0, '#ffffff', 12, 0.18); put(7, 2, -9, 4.3, 0, '#ffffff', 3.6); put(5, 0.22, -9, 1.7, 0, '#ffffff', 8, 0.18);
  }
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, 0, 0.1, 60, { size: 512 }).texture; g.dispose(); s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); return (rooms[kind] = t);
}
const key = new THREE.DirectionalLight('#fffaf2', 1.5); key.position.set(2.2, 8, 3.2); scene.add(key);

// Floor: a pool of light that melts into the page, the soft shadow from the car file, a faint reflection.
const pool = new THREE.CanvasTexture(paper(256, 256, (g) => { const im = g.createImageData(256, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const v = Math.exp(-((Math.hypot(x - 127.5, y - 127.5) / 128 * 2.1) ** 2)) * 1.02 - 0.0125 + (Math.random() - 0.5) * 0.008, i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.max(0, v) * 255; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }));
const floor = new THREE.Mesh(new THREE.CircleGeometry(8, 64), new THREE.MeshBasicMaterial({ color: '#3a3a40', alphaMap: pool, transparent: true, depthWrite: false, toneMapped: false })); floor.rotation.x = -Math.PI / 2; floor.layers.set(BACK); scene.add(floor);
const mirror = new Reflector(new THREE.CircleGeometry(5, 48), {
  textureWidth: 512, textureHeight: 512, clipBias: 0.002, multisample: 0,
  shader: {
    name: 'SoftFloor', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, power: { value: 0.3 } },
    vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vP; varying vec3 vW; void main(){ vUv = textureMatrix * vec4(position,1.0); vP = position; vW = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float power; varying vec4 vUv; varying vec3 vP; varying vec3 vW;
      void main(){ vec2 uv = vUv.xy / vUv.w; vec4 c = vec4(0.0); float h = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.2832;
        for (int i = 0; i < 8; i++) { float a = float(i) * 2.39996 + h, r = sqrt(float(i) + 0.5) * 0.0036; vec4 t = texture2D(tDiffuse, uv + vec2(cos(a), sin(a) * 1.7) * r); c += vec4(min(t.rgb, vec3(1.6)) * t.a, t.a); }
        float look = 1.0 - abs(normalize(cameraPosition - vW).y); gl_FragColor = vec4(c.rgb / max(c.a, 0.001), c.a / 8.0 * power * (0.35 + 0.65 * look * look) * (1.0 - smoothstep(2.2, 4.8, length(vP.xy))));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  },
});
Object.assign(mirror.material, { transparent: true, depthWrite: false }); mirror.rotation.x = -Math.PI / 2; mirror.position.y = 0.006; mirror.renderOrder = 3; mirror.layers.set(BACK); scene.add(mirror); mirror.getReflectionCamera(camera).layers.set(0);
const ring = new THREE.Mesh(new THREE.RingGeometry(3.05, 3.073, 160), new THREE.MeshBasicMaterial({ color: '#D5121E', toneMapped: false, transparent: true })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.005; ring.renderOrder = 1; ring.layers.set(BACK); scene.add(ring);

// Surface textures, all drawn in code.
const normalFrom = (size, height, k) => { const c = paper(size, size, (g) => { const im = g.createImageData(size, size), H = (x, y) => height[((y + size) % size) * size + ((x + size) % size)]; for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const n = new THREE.Vector3((H(x - 1, y) - H(x + 1, y)) * k, (H(x, y - 1) - H(x, y + 1)) * k, 1).normalize(), i = (y * size + x) * 4; im.data[i] = n.x * 127 + 128; im.data[i + 1] = n.y * 127 + 128; im.data[i + 2] = n.z * 127 + 128; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = maxAniso; return t; };
const rand = (n) => Float32Array.from({ length: n * n }, () => Math.random());
const flakes = normalFrom(256, rand(256), 1.1); flakes.repeat.set(7, 7);
const grain = (() => { const n = 128, a = rand(n), b = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) s += a[((y + j + n) % n) * n + ((x + i + n) % n)]; b[y * n + x] = s / 9; } const t = normalFrom(n, b, 3.2); t.repeat.set(9, 9); return t; })();
const treadMap = new THREE.CanvasTexture(paper(1024, 128, (g, w, h) => { g.scale(0.5, 0.5); w = 2048; h = 256; // u runs round the tyre, v from outer wall to inner wall
  g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h);
  const n = 64, s = w / n;
  for (let i = 0; i < n; i++) { const x = i * s; g.fillStyle = '#111'; for (const [y0, y1, d] of [[84, 112, 0], [118, 138, s / 2], [144, 172, 0]]) { g.beginPath(); g.moveTo(x + d, y0); g.lineTo(x + d + 6, y0); g.lineTo(x + d + 14, y1); g.lineTo(x + d + 8, y1); g.fill(); } g.fillStyle = '#4a4a4a'; g.fillRect(x, 60, 7, 24); g.fillRect(x, 172, 7, 24); }
  g.fillStyle = '#0c0c0c'; for (const y of [84, 113, 139, 169]) g.fillRect(0, y, w, 6);
  for (const base of [0, 1]) for (const y of [16, 30, 46]) { g.fillStyle = '#c8c8c8'; g.fillRect(0, base ? h - y - 2 : y, w, 2); }
  for (let i = 0; i < w; i += 9) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(i, 50, 3, 9); g.fillRect(i, h - 59, 3, 9); }
}));
treadMap.wrapS = THREE.RepeatWrapping; treadMap.anisotropy = maxAniso;


// Materials
const paint = new THREE.MeshPhysicalMaterial({ color: '#3d4247', metalness: 0.7, roughness: 0.3, normalMap: flakes, normalScale: new THREE.Vector2(0.1, 0.1), clearcoat: 1, clearcoatRoughness: 0.012, envMapIntensity: 1.25 });
const leather = grain.clone(); leather.repeat.set(30, 30); leather.needsUpdate = true;
const std = (o) => new THREE.MeshStandardMaterial(o);
const ui = (w, h, draw) => { const t = new THREE.CanvasTexture(paper(w, h, draw)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; return t; };
const grained = { normalMap: grain, normalScale: new THREE.Vector2(0.55, 0.55) };
const M = {
  // Glass is two layers: a dark tint you can see through, and the reflection on top.
  tint: new THREE.MeshBasicMaterial({ color: '#070a0b', transparent: true, opacity: 0.5, depthWrite: false }),
  tintDark: new THREE.MeshBasicMaterial({ color: '#050606', transparent: true, opacity: 0.74, depthWrite: false }),
  shine: new THREE.MeshPhysicalMaterial({ color: '#000000', metalness: 0, roughness: 0.02, ior: 1.5, envMapIntensity: 0.75, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
  clad: std({ color: '#1c1d1f', roughness: 0.66, ...grained }),
  gloss: new THREE.MeshPhysicalMaterial({ color: '#060607', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03 }),
  mesh: std({ color: '#0b0b0c', roughness: 0.55, metalness: 0.2 }),
  silver: std({ color: '#a9acb0', roughness: 0.36, metalness: 0.9 }),
  chrome: std({ color: '#eef0f2', roughness: 0.22, metalness: 0.85 }),
  rim: std({ color: '#585b5f', roughness: 0.32, metalness: 0.85 }),
  rimFace: std({ color: '#c6c9cc', roughness: 0.24, metalness: 1 }),
  disc: std({ color: '#8c8f93', roughness: 0.35, metalness: 1 }),
  caliper: std({ color: '#2a2b2d', roughness: 0.4, metalness: 0.5 }),
  tyre: std({ color: '#18181a', roughness: 0.86, bumpMap: treadMap, bumpScale: 5 }),
  head: std({ color: '#ffffff', emissive: '#f4f7ff', emissiveIntensity: 0.55, roughness: 0.2 }),
  lamp: new THREE.MeshPhysicalMaterial({ color: '#24262a', metalness: 0.9, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.02 }),
  amber: std({ color: '#c8620e', emissive: '#ff7a10', emissiveIntensity: 0.12, roughness: 0.25 }),
  tail: new THREE.MeshPhysicalMaterial({ color: '#8d0a12', emissive: '#ff1420', emissiveIntensity: 0.3, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.02 }),
  plate: std({ color: '#D5121E', roughness: 0.42 }),
  seam: std({ color: '#030303', roughness: 1, envMapIntensity: 0.15 }),
  dark: std({ color: '#0a0a0b', roughness: 0.95, envMapIntensity: 0.25, side: THREE.DoubleSide }),
  trim: std({ color: '#3a3c3f', roughness: 0.62, normalMap: leather, normalScale: new THREE.Vector2(0.2, 0.2) }),
  dash: std({ color: '#18181b', roughness: 0.66, normalMap: leather, normalScale: new THREE.Vector2(0.22, 0.22) }),
  screen: std({ color: '#050607', emissive: '#ffffff', emissiveIntensity: 0.85, roughness: 0.2, emissiveMap: ui(720, 418, (g, w, h) => {
    g.fillStyle = '#10151b'; g.fillRect(0, 0, w, h); g.strokeStyle = '#27323d'; g.lineWidth = 13; g.lineCap = 'round'; for (const l of [[[230, 0], [330, 170], [300, 418]], [[180, 250], [430, 200], [720, 300]], [[430, 0], [520, 190], [600, 418]], [[180, 90], [420, 60], [720, 110]]]) { g.beginPath(); l.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); }
    g.strokeStyle = '#e0303a'; g.lineWidth = 11; g.beginPath(); g.moveTo(300, 418); g.lineTo(318, 225); g.lineTo(430, 200); g.lineTo(520, 190); g.lineTo(478, 86); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(318, 225, 13, 0, 7); g.fill();
    g.fillStyle = '#0a0d11'; g.fillRect(0, 0, 176, h); g.fillStyle = '#f1f1f1'; g.font = '600 46px sans-serif'; g.fillText('9:24', 26, 70); g.font = '400 24px sans-serif'; g.fillStyle = '#9aa4ae'; g.fillText('Addis Ababa', 26, 108); g.fillText('21\u00b0', 26, 330); g.fillStyle = '#2f9d6a'; g.fillRect(26, 372, 96, 14); g.fillStyle = '#26303a'; g.fillRect(122, 372, 28, 14); }) }),
  gauge: std({ color: '#050607', emissive: '#ffffff', emissiveIntensity: 0.8, roughness: 0.2, emissiveMap: ui(640, 216, (g) => { g.fillStyle = '#0a0c0f'; g.fillRect(0, 0, 640, 216); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '600 104px sans-serif'; g.fillText('0', 320, 132); g.font = '400 26px sans-serif'; g.fillStyle = '#8f99a3'; g.fillText('km/h', 320, 176); g.lineWidth = 12; for (const [x, c, a] of [[110, '#2f9d6a', 1.4], [530, '#e0303a', 0.9]]) { g.strokeStyle = '#232b33'; g.beginPath(); g.arc(x, 112, 62, 2.4, 7); g.stroke(); g.strokeStyle = c; g.beginPath(); g.arc(x, 112, 62, 2.4, 2.4 + a * 2); g.stroke(); } }) }),
  glow: std({ color: '#d5121e', emissive: '#ff2a36', emissiveIntensity: 1.6 }),
  lining: std({ color: '#b9b5ae', roughness: 0.95, envMapIntensity: 0.7, side: THREE.DoubleSide }),
  batt: std({ color: '#D5121E', emissive: '#ff1a28', emissiveIntensity: 0.9, roughness: 0.4, metalness: 0.3 }),
  motor: std({ color: '#ffb347', emissive: '#ff8a1f', emissiveIntensity: 0.7, roughness: 0.35, metalness: 0.6 }),
  mark: std({ color: '#eef0f2', roughness: 0.25, metalness: 0.85, transparent: true, alphaTest: 0.02 }), // the maker's name
  engine: std({ color: '#c9ccd1', emissive: '#8f98a5', emissiveIntensity: 0.15, roughness: 0.35, metalness: 0.8 }),
};
// Materials that fade away for the battery and motor view, with their normal opacity.
const shellMats = [[paint, 1], [M.tint, 0.42], [M.tintDark, 0.74], [M.shine, 1], [M.clad, 1], [M.gloss, 1], [M.silver, 1], [M.mesh, 1], [M.chrome, 1], [M.dark, 1], [M.trim, 1], [M.dash, 1], [M.seam, 1], [M.lamp, 1], [M.screen, 1], [M.amber, 1], [M.mark, 1], [M.gauge, 1], [M.glow, 1], [M.lining, 1]];
// Draws the maker's mark, as it sits on the bonnet and tailgate in Alif's photos.
function drawMark(k) {
  M.mark.alphaMap?.dispose(); const t = new THREE.CanvasTexture(paper(512, 192, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 512, 192); g.strokeStyle = '#fff'; g.lineWidth = 17; g.lineJoin = g.lineCap = 'round';
    const path = (...p) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }, oval = (x, y, a, b) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.stroke(); };
    if (k === 'toyota') { oval(256, 96, 120, 78); oval(256, 72, 72, 28); oval(256, 100, 30, 68); }
    else if (k === 'changan') { g.lineWidth = 24; path([176, 42], [256, 156], [336, 42]); path([222, 42], [256, 92], [290, 42]); }
    else { path([60, 52], [150, 52], [168, 70], [150, 96], [72, 96]); path([150, 96], [168, 120], [150, 142], [60, 142]); path([212, 52], [212, 84], [228, 98], [284, 98], [300, 84], [300, 52]); path([256, 98], [256, 142]); path([344, 52], [430, 52], [454, 76], [454, 118], [430, 142], [344, 142]); }
  })); t.anisotropy = maxAniso; M.mark.alphaMap = t;
}


const room = { value: 0 }; // 1 when you sit in the car: eyes get used to the dark
// The light that reaches each point was worked out when the car was prepared. It darkens gaps and arches, and stops reflections there.
for (const m of [paint, ...Object.values(M)]) { m.name = m === paint ? 'paint' : Object.keys(M).find((k) => M[k] === m); m.forceSinglePass = true; if (!m.isMeshStandardMaterial || m === M.shine || m === M.mark) continue;
  const lift = { value: /^(rim|rimFace|disc|caliper|tyre)$/.test(m.name) ? 0.55 : m.name === 'paint' ? 0.8 : 1 };
  m.onBeforeCompile = (s) => { s.uniforms.lift = lift; s.uniforms.room = room; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float lit; varying float vLit;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = lit;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLit; uniform float lift; uniform float room;').replace('#include <aomap_fragment>', `
      float ao = mix(pow(clamp(vLit, 0.0, 1.0), lift), 0.30 + 0.70 * sqrt(clamp(vLit, 0.0, 1.0)), room), sun = smoothstep(0.1, 0.55, ao); reflectedLight.directDiffuse *= sun; reflectedLight.directSpecular *= sun;
      reflectedLight.indirectDiffuse *= ao; float nv = saturate(dot(geometryNormal, geometryViewDir)); float so = saturate(pow(nv + ao, exp2(-16.0 * material.roughness - 1.0)) - 1.0 + ao); reflectedLight.indirectSpecular *= mix(so, ao, 0.5);
      #ifdef USE_CLEARCOAT
        clearcoatSpecularIndirect *= smoothstep(0.05, 0.62, ao); clearcoatSpecularDirect *= sun;
      #endif`); };
  m.customProgramCacheKey = () => 'lit'; }
M.rim.color.set('#4a4d52'); M.gloss.envMapIntensity = 0.75; M.shine.envMapIntensity = 1.05; M.tint.opacity = 0.42;
// The fewer kinds of material, the sooner the first picture: parts of the same kind share one shader.
for (const m of [paint, ...'gloss lamp tail rim rimFace disc caliper mesh silver chrome head amber plate seam dark glow lining batt motor engine'.split(' ').map((k) => M[k])]) m.side = THREE.DoubleSide;
// In the floor everything is blurred, so there all parts use one plain material each, with one shared shader.
const plain = new Map(), plainOf = (m) => { let p = plain.get(m); if (!p) { p = m === M.tint || m === M.tintDark || m === M.shine || m === M.mark ? null : new THREE.MeshStandardMaterial({ roughness: 0.4, transparent: true, side: THREE.DoubleSide, forceSinglePass: true }); if (p) { p.onBeforeCompile = M.silver.onBeforeCompile; p.customProgramCacheKey = M.silver.customProgramCacheKey; } plain.set(m, p); } if (p) { p.color.copy(m.color); p.metalness = m.metalness; p.emissive.copy(m.emissive); p.emissiveIntensity = m.emissiveMap ? 0 : m.emissiveIntensity; p.opacity = m.opacity; p.depthWrite = m.depthWrite; } return p; };
const calm = (on) => car?.traverse((o) => { if (!o.isMesh || !o.geometry.attributes.lit) return; if (on) { o.userData.own = o.material; const p = plainOf(o.material); if (p) o.material = p; } else if (o.userData.own) { o.material = o.userData.own; } });
const mirrorRender = mirror.onBeforeRender; mirror.onBeforeRender = (...a) => { calm(true); mirrorRender.apply(mirror, a); calm(false); };
// They are always drawn as see through materials, so switching the view needs no new shader and never stutters.
for (const [m] of shellMats) m.transparent = true;
const ROOM = new Set(['trim', 'dash', 'screen', 'gauge', 'glow', 'lining']), GLASS = { tint: 3, tintDark: 3, shine: 4 };

let car, wheels = [], beams, bones, dims, spec;
const boxGeo = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const rbox = (w, h, d, r, mat, x, y, z) => { const m = new THREE.Mesh(boxGeo(w, h, d, r), mat); m.position.set(x, y, z); return m; };

function buildCar(m, data) {
  const g = new THREE.Group(), { L, W, H, wb, R, hoodF } = m, F = L / 2, fx = F - m.fo, rx = fx - wb, X0 = !!m.cross; wheels = [];
  M.trim.color.set(m.trim); drawMark(m.mark);
  const geo = (p) => { if (p.geo) return p.geo; const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); b.setAttribute('normal', new THREE.BufferAttribute(p.nor, 4, true)); b.setAttribute('uv', new THREE.BufferAttribute(p.uv, 2)); b.setAttribute('lit', new THREE.BufferAttribute(p.light, 1, true)); b.setIndex(new THREE.BufferAttribute(p.idx, 1)); b.userData.keep = true; return (p.geo = b); };
  const wheel = new THREE.Group();
  for (const p of data.parts) { const on = p.name.startsWith('wheel_'), k = on ? p.name.slice(6) : p.name, me = new THREE.Mesh(geo(p), k === 'paint' ? paint : M[k]); me.renderOrder = GLASS[k] || (k === 'mark' || k === 'screen' || k === 'gauge' ? 2.6 : 2.5); if (ROOM.has(k)) me.layers.set(BACK); (on ? wheel : g).add(me); }
  for (const x of [fx, rx]) for (const z of [-1, 1]) { const w = wheel.clone(), h = new THREE.Group(); h.add(w); h.position.set(x, R, z * (W / 2 - 0.155)); if (z < 0) h.rotation.y = Math.PI; wheels.push({ w, dir: z }); g.add(h); }
  g.userData.eye = [new THREE.Vector3(...data.eye), data.dash];

  // The soft shadow under the car
  const s = data.shadow, map = new THREE.DataTexture(s.data, s.w, s.h, THREE.RedFormat); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true; map.unpackAlignment = 1;
  const under = new THREE.Mesh(new THREE.PlaneGeometry(s.W, s.D).rotateX(-Math.PI / 2), shade); shade.uniforms.map.value?.dispose(); shade.uniforms.map.value = map; under.position.y = 0.004; under.renderOrder = 2; under.layers.set(BACK); g.add(under);

  // Inside view: battery, motors, engine
  bones = new THREE.Group(); bones.visible = false;
  bones.add(rbox(wb - 0.95, 0.13, W * 0.62, 0.03, M.batt, (fx + rx) / 2, 0.42, 0));
  for (let i = 0; i < 9; i++) bones.add(rbox(0.012, 0.14, W * 0.62, 0.003, M.seam, rx + 0.6 + i * ((wb - 1.2) / 8), 0.422, 0));
  const drive = m.motor === 'front' ? [fx] : m.hybrid ? [fx, rx] : [rx]; for (const x of drive) { const mo = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.34, 32), M.motor); mo.rotation.x = Math.PI / 2; mo.position.set(x, R + 0.02, 0); bones.add(mo); }
  for (const x of [fx, rx]) { const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, W - 0.4, 16), M.engine); ax.rotation.x = Math.PI / 2; ax.position.set(x, R, 0); bones.add(ax); }
  if (m.hybrid) bones.add(rbox(0.46, 0.36, 0.44, 0.05, M.engine, fx + 0.12, 0.82, 0));
  g.add(bones);

  // Light beams
  beams = new THREE.Group(); beams.visible = false;
  for (const z of [-1, 1]) {
    const c = paper(128, 128, (x) => { const im = x.createImageData(128, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const u = i / 127, half = 0.14 + u * 0.36, v = Math.abs(j / 127 - 0.5) / half, k = (j * 128 + i) * 4; im.data[k] = 255; im.data[k + 1] = 250; im.data[k + 2] = 240; im.data[k + 3] = 150 * (1 - u) ** 1.4 * sm(u * 6) * (1 - sm(v)); } x.putImageData(im, 0, 0); });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 }));
    p.rotation.x = -Math.PI / 2; p.position.set(F + 1.95, 0.012, z * (W / 2 - 0.3)); beams.add(p);
  }
  const glow = new THREE.CanvasTexture(paper(128, 128, (c) => { const r = c.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(0.12, 'rgba(235,242,255,.45)'); r.addColorStop(0.45, 'rgba(200,220,255,.09)'); r.addColorStop(1, 'rgba(200,220,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); }));
  for (const z of [-1, 1]) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })); s.scale.set(1.15, 0.8, 1); s.renderOrder = 6; s.position.set(F - 0.05, X0 ? m.face.ly : hoodF - 0.19, z * (W / 2 - 0.33)); beams.add(s); }
  g.add(beams);

  // Size lines
  dims = new THREE.Group(); dims.visible = false; const lm = new THREE.LineBasicMaterial({ color: '#ff5a5f' });
  const dim = (...p) => dims.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(p.map((a) => new THREE.Vector3(...a))), lm));
  const zz = W / 2 + 0.38; dim([-L / 2, 0.02, zz], [L / 2, 0.02, zz]); for (const e of [-L / 2, L / 2]) dim([e, 0.02, zz - 0.09], [e, 0.02, zz + 0.09]);
  dim([F + 0.45, 0, zz], [F + 0.45, H, zz]); for (const e of [0, H]) dim([F + 0.36, e, zz], [F + 0.54, e, zz]);
  dim([F + 0.45, 0.02, -W / 2], [F + 0.45, 0.02, W / 2]); for (const e of [-W / 2, W / 2]) dim([F + 0.36, 0.02, e], [F + 0.54, 0.02, e]);
  g.add(dims);
  dims.userData = [[new THREE.Vector3(0, 0.02, zz), `${Math.round(L * 1000).toLocaleString('en')} mm long`], [new THREE.Vector3(F + 0.45, H * 0.62, zz), `${Math.round(H * 1000).toLocaleString('en')} mm high`], [new THREE.Vector3(F + 0.45, 0.02, 0), `${Math.round(W * 1000).toLocaleString('en')} mm wide`]];
  bones.userData = [[new THREE.Vector3((fx + rx) / 2, 0.12, W / 2), m.mark ? 'Battery' : 'Blade battery']].concat(drive.includes(rx) ? [[new THREE.Vector3(rx, 0.75, 0), 'Rear motor']] : [], drive.includes(fx) ? [[new THREE.Vector3(fx, 0.1, W / 2 + 0.25), 'Front motor']] : [], m.hybrid ? [[new THREE.Vector3(fx + 0.12, 1.75, 0), 'Petrol engine']] : []);

  bones.traverse((o) => { if (o.isMesh) o.geometry.setAttribute('lit', new THREE.BufferAttribute(new Uint8Array(o.geometry.attributes.position.count).fill(255), 1, true)); });
  for (const o of [beams, dims]) o.traverse((c) => c.layers.set(BACK));
  return g;
}
const shade = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: null }, power: { value: 1 }, tone: { value: new THREE.Color('#000000') } }, vertexShader: 'varying vec2 v;void main(){v=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D map;uniform float power;uniform vec3 tone;varying vec2 v;void main(){vec2 e=smoothstep(vec2(0.),vec2(.16),v)*smoothstep(vec2(0.),vec2(.16),1.-v);float a=smoothstep(.02,1.,texture2D(map,v).r);gl_FragColor=vec4(tone,a*power*e.x*e.y);}' });

// Labels
const labels = document.getElementById('labels'); let live = [];
function setLabels(src) { labels.innerHTML = ''; live = (src || []).map(([p, t]) => { const e = document.createElement('span'); e.textContent = t; labels.append(e); return { p, e }; }); }


const state = { color: '#3d4247', lights: false, xray: false, size: false, drive: false, auto: !reduced };
const wantColor = new THREE.Color(state.color); let shell = 1, shellWant = 1, matte = false;
// Pale paints are solid colours, dark and mid paints are metallic. Clear coat never goes to zero: that would build a new shader and make the page wait.
function body() { const l = wantColor.getHSL({}).l; paint.metalness = l > 0.6 ? 0.1 : l < 0.12 ? 0.5 : 0.78; paint.roughness = matte ? 0.55 : l > 0.6 ? 0.45 : 0.34; paint.clearcoat = matte ? 0.06 : 1; paint.clearcoatRoughness = matte ? 0.5 : 0.012; }

// ---- turning and zooming by hand. th: around, ph: up and down, k: distance, 1 is the whole car.
const now = { th: Math.PI / 2 - 0.72, ph: 1.33, k: 1 }, want = { ...now }, spin = { th: 0, ph: 0 }, fingers = new Map(); let pace = 18, free = true, page = false, baseDist = 9, gap = 0;
const near = () => 3.5 / baseDist, far = 1.35, keep = () => { want.ph = Math.min(1.53, Math.max(0.5, want.ph)); want.k = Math.min(far, Math.max(near(), want.k)); };
const used = () => { state.auto = false; document.body.classList.add('used'); };
const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
canvas.addEventListener('pointerdown', (e) => { if (seated || !free || e.button) return; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp }); try { canvas.setPointerCapture(e.pointerId); } catch { /* already gone */ } spin.th = spin.ph = 0; want.th = now.th; want.ph = now.ph; pace = 22; if (fingers.size === 2) gap = spread(); used(); wake(); });
canvas.addEventListener('pointermove', (e) => { const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y, dt = Math.max(1, e.timeStamp - f.t) / 1000;
  if (fingers.size === 2) { f.x = e.clientX; f.y = e.clientY; const g = spread(); want.k *= gap / g; gap = g; want.th -= dx / vw * 2; spin.th = spin.ph = 0; } else {
    const a = -dx / Math.min(vw, vh * 1.5) * 4.6, b = page && e.pointerType === 'touch' ? 0 : -dy / vh * 2; want.th += a; want.ph += b; const s = Math.min(1, dt * 14); spin.th += (a / dt - spin.th) * s; spin.ph += (b / dt - spin.ph) * s; f.x = e.clientX; f.y = e.clientY; }
  f.t = e.timeStamp; keep(); wake(); });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, (e) => { const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); if (fingers.size || reduced || e.timeStamp - f.t > 90) spin.th = spin.ph = 0; spin.th = Math.max(-7, Math.min(7, spin.th)); spin.ph = Math.max(-2, Math.min(2, spin.ph)); if (fingers.size === 1) { const [o] = fingers.values(); o.t = e.timeStamp; } wake(); });
canvas.addEventListener('touchstart', (e) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false }); // two fingers zoom the car, never the page
canvas.addEventListener('touchmove', (e) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });
// The wheel comes closer to the car. Back at the whole car, it scrolls the page again.
canvas.addEventListener('wheel', (e) => { if (seated || !free) return; const y = e.deltaY * (e.deltaMode ? 24 : 1); if (page && !e.ctrlKey && (scrollY > 2 || (y > 0 && want.k > 0.985))) return; e.preventDefault(); want.k *= Math.exp(y * (e.ctrlKey ? 0.009 : 0.0011)); if (page) want.k = Math.min(1, want.k); pace = 12; keep(); used(); wake(); }, { passive: false });

const swap = { id: null };
function apply(d) {
  if (d.model && MODELS[d.model] && d.model !== swap.id) load(d.model);
  if (d.color) { wantColor.set(d.color); body(); }
  for (const k of ['lights', 'xray', 'size', 'drive', 'auto']) if (k in d) state[k] = !!d[k];
  if ('finish' in d) { matte = d.finish === 'matte'; body(); }
  if ('pause' in d) { paused = !!d.pause; if (paused) { cancelAnimationFrame(raf); raf = 0; } }
  if ('ring' in d) ring.visible = ringOn = !!d.ring;
  if (d.theme) setTheme(d.theme);
  if ('inside' in d) sit(!!d.inside);
  if (d.cam) { cam = { ...cam, ...d.cam }; if (!camNow || d.jump) camNow = { ...cam }; camPace = d.pace || 6; state.auto = false; }
  if (d.cam === null) { cam = camNow = null; }
  if ('free' in d) { free = !!d.free; if (d.free) cam = camNow = null; }
  if (d.view) flyTo(d.view);
  if ('zoom' in d) { page = !d.zoom; canvas.style.touchAction = page ? 'pan-y' : 'none'; } // off: the page keeps scrolling over the car
  if (d.dolly) { want.k *= d.dolly; pace = 7; state.auto = false; keep(); }
  if (d.cabin) M.trim.color.set(cabin = d.cabin);
  if (d.cabin === null) { cabin = null; if (spec) M.trim.color.set(MODELS[spec].trim); }
  sync();
}
// Inside: the camera moves through the door to the middle of the car, then you look around by dragging.
const sky = new THREE.Mesh(new THREE.SphereGeometry(24, 32, 20), new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false, map: ui(1024, 512, (g, w, h) => {
  const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#7f9fc0'); d.addColorStop(0.36, '#c3d3df'); d.addColorStop(0.485, '#ebe7dd'); d.addColorStop(0.5, '#b9b0a2'); d.addColorStop(0.56, '#8f887d'); d.addColorStop(1, '#5d5953'); g.fillStyle = d; g.fillRect(0, 0, w, h); g.filter = 'blur(3px)';
  for (const [c, y, a, f] of [['#a9b7bd', 236, 15, 0.012], ['#8b9c98', 245, 9, 0.021]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, 257); for (let x = 0; x <= w; x += 4) g.lineTo(x, y - a * Math.sin(x * f + a) * Math.sin(x * f * 0.37)); g.lineTo(w, 257); g.fill(); } // hills around the city
}) })); sky.position.y = 1.2; sky.visible = false; scene.add(sky);
sky.layers.set(BACK);
let ringOn = true, seated = false, sat = 0, from = null, gaze = { yaw: 0, pitch: -0.2 }, wantGaze = { ...gaze }, drag = null;
function sit(on) { if (on === seated) return; seated = on; fingers.clear(); if (on) { from = camera.position.clone(); wantGaze = { yaw: 0, pitch: -0.2 }; gaze = { ...wantGaze }; state.auto = false; } document.documentElement.classList.toggle('seated', on); wake(); }
function lookOut() { const [eye] = car.userData.eye, e = sm(sat), dir = new THREE.Vector3(Math.cos(gaze.pitch) * Math.cos(gaze.yaw), Math.sin(gaze.pitch), -Math.cos(gaze.pitch) * Math.sin(gaze.yaw));
  camera.position.lerpVectors(from, eye, e); const aim = target.clone().lerp(eye.clone().add(dir), e); camera.up.set(0, 1, 0); camera.lookAt(aim); camera.fov = 28 + ((vw < vh * 1.1 ? 78 : 62) - 28) * e; camera.near = 0.1 - 0.06 * e; camera.updateProjectionMatrix(); room.value = e; if (!state.lights) scene.environmentIntensity = 1 + e * (theme === 'light' ? 0.2 : 1.1); sky.visible = sat > 0.55; ring.visible = ringOn && !sky.visible; mirror.visible = !sky.visible; }
canvas.addEventListener('pointerdown', (e) => { if (seated) { drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); } });
canvas.addEventListener('pointermove', (e) => { if (!drag || !seated) return; wantGaze.yaw += (e.clientX - drag[0]) / vw * 2.4; wantGaze.pitch = Math.max(-0.75, Math.min(0.6, wantGaze.pitch + (e.clientY - drag[1]) / vh * 1.5)); drag = [e.clientX, e.clientY]; wake(); });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { drag = null; });
// Scripted camera for the website: az and pol in radians, k is distance, x and y move the car on screen.
let cam = null, camNow = null, camPace = 6, cabin = null, theme = '';
function setTheme(t) { t = t === 'light' ? 'light' : 'dark'; if (t === theme) return; theme = t; const day = t === 'light'; scene.environment = studio(t); floor.material.color.set(day ? '#ffffff' : '#34343a'); floor.material.opacity = day ? 0.75 : 1; mirror.material.uniforms.power.value = day ? 0.26 : 0.5; shade.uniforms.power.value = day ? 0.86 : 0.97; shade.uniforms.tone.value.set(day ? '#0d0b0a' : '#000000'); document.documentElement.dataset.stage = t; if (car) sync(); }
function sync() {
  if (!car) return; const night = state.lights && theme === 'dark';
  M.head.emissiveIntensity = state.lights ? 5 : 0.55; M.tail.emissiveIntensity = state.lights ? 2.6 : 0.3;
  beams.visible = state.lights; bones.visible = state.xray; dims.visible = state.size; shellWant = state.xray && !seated ? 0.075 : 1;
  key.intensity = night ? 0.4 : theme === 'light' ? 1.8 : 1.3; scene.environmentIntensity = night ? 0.4 : 1; renderer.toneMappingExposure = theme === 'light' ? 1 : 1.05;
  setLabels(state.size ? dims.userData : state.xray ? bones.userData : null); wake();
}
// The car on screen stays until the next one is ready.
async function load(id) { swap.id = id; let data; try { data = await fetchCar(id); } catch (e) { if (swap.id === id) swap.id = spec; if (!car) throw e; return; } if (swap.id !== id) return; if (car) { scene.remove(car); car.traverse((o) => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); }); } spec = id; car = buildCar(MODELS[id], data); if (cabin) M.trim.color.set(cabin); scene.add(car); sync(); }

const VIEWS = { hero: [0.72, 1.33, 1], front: [0, 1.42, 0.98], side: [Math.PI / 2, 1.42, 1.02], rear: [Math.PI - 0.6, 1.35, 1], top: [0.5, 0.62, 1.1] };
function flyTo(v) { const [az, pol, k] = VIEWS[v] || VIEWS.hero; let to = Math.PI / 2 - az; while (to - now.th > Math.PI) to -= 2 * Math.PI; while (to - now.th < -Math.PI) to += 2 * Math.PI; Object.assign(want, { th: to, ph: pol, k }); spin.th = spin.ph = 0; pace = 5; state.auto = false; wake(); }

// Sharpness. While the car moves, the picture is as sharp as this device can draw 60 times a second.
// Once it stands still, one last picture is drawn extra sharp, so edges are clean like in a photo.
let vw = 1, vh = 1, drawn = 0, quick = Math.min(devicePixelRatio, 1.5), roof = quick, slow = 0, good = 0; try { quick = Math.min(quick, +sessionStorage.alif_sharp || quick); } catch { /* private window */ }
const sharp = () => Math.min(devicePixelRatio < 1.5 ? devicePixelRatio * 2 : Math.min(devicePixelRatio, 2.5), Math.sqrt(4.2e6 / (vw * vh)));
const size = (r) => { if (Math.abs(r - drawn) < 0.01) return; drawn = r; renderer.setPixelRatio(r); renderer.setSize(vw, vh, false); };
function measure(ms) { // ms between two pictures in a row
  slow += (ms - slow) * 0.12; if (slow > 21 && quick > 0.7) { roof = quick * 0.98; quick = Math.max(0.7, quick * (slow > 34 ? 0.72 : 0.86)); slow = 16; good = 0; const s = quick < 1 ? 320 : 448; mirror.getRenderTarget().setSize(s, s); try { sessionStorage.alif_sharp = quick; } catch { /* private window */ } } else if (slow < 17.6 && ++good > 150 && quick * 1.08 < roof) { quick *= 1.08; good = 0; }
}
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; vw = w; vh = h; drawn = 0;
  camera.aspect = w / h; camera.updateProjectionMatrix();
  // keep the whole car in frame on any shape of screen
  const half = camera.aspect < 1.3 ? 2.9 : 3.2, vf = (28 * Math.PI) / 360; baseDist = Math.max(half / (Math.tan(vf) * camera.aspect), 1.45 / Math.tan(vf)); keep(); wake();
}

// Drive mode: moving road marks and spinning wheels
const road = new THREE.Group(); for (let i = 0; i < 10; i++) for (const z of [-1.75, 1.75]) { const d = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.05), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35 })); d.rotation.x = -Math.PI / 2; d.position.set(i * 1.8 - 9, 0.006, z); road.add(d); } scene.add(road);

for (const d of road.children) d.layers.set(BACK);
const S3 = new THREE.Spherical();
let warm = false, last = 0, idle = 0, raf = 0, speed = 0, paused = false;
function wake() { idle = 0; if (!raf && !document.hidden && !paused && warm) { last = 0; raf = requestAnimationFrame(tick); } }
function tick(t) {
  raf = 0; const gapMs = last ? t - last : 16; const dt = Math.min(0.05, Math.max(0.001, gapMs / 1000)); if (last && gapMs < 250) measure(gapMs); last = t;
  let turning = false;
  if (cam) { const f = reduced ? 1 : 1 - Math.exp(-dt * camPace); let off = 0; for (const k in cam) { const d = cam[k] - (camNow[k] ?? cam[k]); off += Math.abs(d); camNow[k] = (camNow[k] ?? cam[k]) + d * f; } turning = off > 0.0006;
    const c = camNow; target.set(c.tx ?? 0, c.ty ?? 0.8, c.tz ?? 0); camera.position.setFromSpherical(S3.set(baseDist * (c.k ?? 1), c.pol ?? 1.33, Math.PI / 2 - (c.az ?? 0))).add(target);
    camera.setViewOffset(vw, vh, -(c.x ?? 0) * vw, -(c.y ?? 0) * vh, vw, vh); if (c.roll != null) for (const { w, dir } of wheels) w.rotation.z = -dir * c.roll;
  } else {
    if (camera.view?.enabled) { camera.clearViewOffset(); target.set(0, 0.8, 0); }
    if (state.auto && !seated && !sat) want.th += dt * 0.2;
    if (!fingers.size && (spin.th || spin.ph)) { want.th += spin.th * dt; want.ph += spin.ph * dt; const f = Math.exp(-dt * 3.4); spin.th *= f; spin.ph *= f; if (Math.abs(spin.th) + Math.abs(spin.ph) < 0.02) spin.th = spin.ph = 0; keep(); }
    const f = reduced ? 1 : 1 - Math.exp(-dt * pace); let off = 0; for (const k in now) { const d = want[k] - now[k]; off += Math.abs(d); now[k] += d * f; } if (off < 0.0004) Object.assign(now, want); else turning = true;
    if (!sat && !seated) camera.position.setFromSpherical(S3.set(baseDist * now.k, now.ph, now.th)).add(target);
  }
  if (!sat && !seated) camera.lookAt(target);
  if (seated || sat > 0) { sat = reduced ? +seated : Math.max(0, Math.min(1, sat + (seated ? dt : -dt) / 1.1)); for (const k of ['yaw', 'pitch']) { const v = wantGaze[k] - gaze[k]; if (Math.abs(v) > 0.0008) { turning = true; gaze[k] += v * (1 - Math.exp(-dt * 14)); } } lookOut(); turning ||= sat > 0 && sat < 1; if (!seated && sat === 0) { camera.fov = 28; camera.near = 0.1; camera.updateProjectionMatrix(); turning = true; } }
  camera.updateMatrixWorld();
  paint.color.lerp(wantColor, 1 - Math.exp(-dt * 32)); const tint = Math.abs(paint.color.r - wantColor.r) + Math.abs(paint.color.g - wantColor.g) + Math.abs(paint.color.b - wantColor.b) > 0.003; if (!tint) paint.color.copy(wantColor);
  if (Math.abs(shell - shellWant) > 0.002) shell += (shellWant - shell) * (1 - Math.exp(-dt * 8)); else shell = shellWant;
  for (const [m, base] of shellMats) { m.opacity = base * shell; if (base === 1 && m !== M.shine) m.depthWrite = shell > 0.6; }
  speed += ((state.drive ? 1 : 0) - speed) * (1 - Math.exp(-dt * 2.5)); road.visible = speed > 0.02;
  if (speed > 0.002) { for (const { w, dir } of wheels) w.rotation.z -= dir * speed * dt * 9; for (const d of road.children) { d.position.x -= speed * dt * 5.2; if (d.position.x < -9) d.position.x += 18; d.material.opacity = 0.35 * speed * Math.max(0, 1 - Math.abs(d.position.x) / 7); } car.position.y = Math.sin(t / 90) * 0.0025 * speed; }
  const busy = turning || state.auto || spin.th || spin.ph || state.drive || speed > 0.002 || shell !== shellWant || tint;
  idle = busy ? 0 : idle + 1; const done = idle > 7; size(done ? sharp() : quick);
  const r0 = performance.now(); renderer.render(scene, camera); window.alifTime.first ??= [Math.round(r0), Math.round(performance.now() - r0)]; if (done) last = 0;
  for (const { p, e } of live) { const v = p.clone().project(camera); const x = Math.min(vw - e.offsetWidth / 2 - 8, Math.max(e.offsetWidth / 2 + 8, (v.x * 0.5 + 0.5) * vw)); const y = Math.min(vh - 24, Math.max(26, (-v.y * 0.5 + 0.5) * vh)); e.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; }
  if (!raf && !done && !document.hidden && !paused) raf = requestAnimationFrame(tick);
}
new ResizeObserver(resize).observe(canvas); document.addEventListener('visibilitychange', () => !document.hidden && wake());
canvas.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[e.key], z = { '+': 0.85, '=': 0.85, '-': 1.18 }[e.key]; if ((!k && !z) || !free || e.ctrlKey || e.metaKey) return; e.preventDefault(); state.auto = false; if (seated) { if (k) wantGaze.yaw -= k[0]; return wake(); } if (k) { want.th += k[0]; want.ph += k[1]; } else want.k *= z; pace = 9; keep(); wake(); });
addEventListener('message', (e) => { if (e.origin !== location.origin) return; let d = e.data; if (typeof d === 'string') { try { d = JSON.parse(d); } catch { return; } } if (d && d.alif) apply(d.alif); });
window.alif = apply; // used by a native web view later
// Phones take the drawing board away when they run low on memory. Set the studio up again when it comes back.
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; });
canvas.addEventListener('webglcontextrestored', () => { for (const k in rooms) delete rooms[k]; const t = theme; theme = ''; setTheme(t); drawn = 0; wake(); });

window.alifTime = { start: Math.round(performance.now()) };
paint.color.set(q.get('color') || state.color); wantColor.copy(paint.color); body(); setTheme(q.get('theme') || 'dark');
if (q.get('auto') === '0') state.auto = false; if (q.get('free') === '0') free = false; if (q.get('mini')) { page = true; canvas.style.touchAction = 'pan-y'; document.body.classList.add('used'); }
window.alifTime.studio = Math.round(performance.now());
// Everything is prepared for the picture and for its reflection before the car shows, so the first turn never stutters.
window.alifWarm = load(first).then(async () => { window.alifTime.car = Math.round(performance.now()); resize(); const all = [bones, beams, dims, sky, road].map((o) => [o, o.visible]); all.forEach(([o]) => { o.visible = true; });
  const a = renderer.compileAsync(scene, camera); calm(true); renderer.setRenderTarget(mirror.getRenderTarget()); const b = renderer.compileAsync(scene, mirror.getReflectionCamera(camera)); renderer.setRenderTarget(null); calm(false); window.alifTime.kinds = renderer.info.programs.length; all.forEach(([o, v]) => { o.visible = v; });
  await Promise.race([Promise.all([a, b]), new Promise((r) => setTimeout(r, 12000))]).catch(() => {}); window.alifTime.shaders = Math.round(performance.now()); warm = true; tick(performance.now()); return true; }).catch((e) => { console.warn(e); return false; });
parent !== window && parent.postMessage({ alifReady: true }, location.origin);
