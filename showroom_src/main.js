// ALIF ONE 3D showroom. One self contained page, shown inside the Flutter app.
// The model is a studio model built in code: published dimensions, and proportions
// measured from Alif's own photos of each car. It is not a scan of the car.
// To use a real scan later: load a GLB in buildCar() and keep the message API.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const q = new URLSearchParams(window.alifStage || location.search); // the website sets alifStage, the app uses the address
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Metres. fo: nose to front axle. The values from cowl to win are distances behind the front axle.
// win: bottom front, top front, pillar, pillar, rear end of the side windows.
const MODELS = {
  leopard5: { L: 4.89, W: 1.97, H: 1.92, wb: 2.8, fo: 0.86, R: 0.4, hoodF: 1.19, hoodB: 1.29, belt: 1.3, roof: 1.865, cowl: 0.5, wst: 1.24, rear: 3.79, lean: 0.07, win: [0.84, 1.36, 1.7, 2.62, 3.4], back: 'spare', face: 'bars', flare: 'paint', wheel: { n: 12, w: 0.052, col: 'dark' }, trim: '#3a3c3f', hybrid: true },
  leopard8: { L: 5.195, W: 1.994, H: 1.905, wb: 2.92, fo: 0.9, R: 0.415, hoodF: 1.2, hoodB: 1.29, belt: 1.29, roof: 1.85, cowl: 0.48, wst: 1.24, rear: 4.06, lean: 0.09, win: [0.84, 1.36, 1.72, 2.68, 3.66], back: 'spare', face: 'slats', flare: 'paint', wheel: { n: 6, w: 0.12, col: 'two' }, trim: '#3b322b', hybrid: true, pods: 3, row3: true },
  leopard7: { L: 4.999, W: 1.995, H: 1.865, wb: 2.92, fo: 0.86, R: 0.39, hoodF: 1.15, hoodB: 1.23, belt: 1.24, roof: 1.81, cowl: 0.5, wst: 1.16, rear: 3.96, lean: 0.06, win: [0.8, 1.27, 1.78, 2.6, 3.66], back: 'box', face: 'plain', flare: 'paint', wheel: { n: 5, w: 0.13, col: 'black' }, trim: '#8a4526', hybrid: true, pods: 1 },
  leopard3: { L: 4.605, W: 1.9, H: 1.72, wb: 2.745, fo: 0.82, R: 0.37, hoodF: 1.04, hoodB: 1.12, belt: 1.13, roof: 1.665, cowl: 0.56, wst: 1.24, rear: 3.62, lean: 0.2, win: [0.86, 1.36, 1.66, 2.4, 3.08], back: 'box', face: 'mask', flare: 'clad', wheel: { n: 5, w: 0.13, col: 'black' }, trim: '#cfccc4', hybrid: false },
  // Crossovers. qs: how far the rear side window leans in, drop: how far the roof falls towards the tail.
  // face: ly/lh/lw/tilt lamp height, size and slant, bar between the lamps, vent shape, mouth [height, tall, wide].
  sealion06ev: { cross: 1, L: 4.81, W: 1.92, H: 1.675, wb: 2.82, fo: 0.93, R: 0.36, hoodF: 0.97, hoodB: 1.07, belt: 1.08, roof: 1.62, cowl: 0.4, wst: 1.34, rear: 3.85, lean: 0.55, qs: 0.45, drop: 0.05, win: [0.7, 1.47, 1.6, 2.55, 3.22], face: { ly: 0.88, lh: 0.075, lw: 0.44, tilt: 0.2, vent: 'slash', mouth: [0.55, 0.13, 1.15] }, tail: 'arrow', flare: 'paint', wheel: { n: 5, w: 0.12, col: 'two' }, trim: '#d8d2c6', motor: 'rear' },
  tangl: { cross: 1, L: 5.04, W: 1.996, H: 1.76, wb: 2.95, fo: 0.95, R: 0.38, hoodF: 1.06, hoodB: 1.14, belt: 1.14, roof: 1.705, cowl: 0.4, wst: 1.28, rear: 4.06, lean: 0.4, qs: 0.36, drop: 0.03, win: [0.72, 1.41, 1.62, 2.65, 3.56], face: { ly: 0.965, lh: 0.065, lw: 0.5, tilt: 0.16, bar: 'silver', vent: 'big', mouth: [0.52, 0.16, 1.05] }, tail: 'bar', flare: 'paint', wheel: { n: 5, w: 0.13, col: 'two' }, trim: '#6b4a35', motor: 'rear', row3: true, bright: true },
  tang: { cross: 1, L: 4.87, W: 1.95, H: 1.725, wb: 2.82, fo: 0.93, R: 0.375, hoodF: 1.03, hoodB: 1.1, belt: 1.12, roof: 1.67, cowl: 0.4, wst: 1.25, rear: 3.91, lean: 0.42, qs: 0.36, drop: 0.03, win: [0.7, 1.38, 1.58, 2.55, 3.38], face: { ly: 0.92, lh: 0.085, lw: 0.42, tilt: 0.26, bar: 'gloss', grille: 'scales', vent: 'slot', mouth: [0.69, 0.34, 1.2] }, tail: 'bar', flare: 'paint', wheel: { n: 5, w: 0.12, col: 'two' }, trim: '#7a4a2e', hybrid: true, motor: 'front', row3: true },
  sealion06h: { cross: 1, L: 4.81, W: 1.92, H: 1.675, wb: 2.82, fo: 0.93, R: 0.36, hoodF: 0.97, hoodB: 1.07, belt: 1.08, roof: 1.62, cowl: 0.4, wst: 1.34, rear: 3.85, lean: 0.55, qs: 0.45, drop: 0.05, win: [0.7, 1.47, 1.6, 2.55, 3.22], face: { ly: 0.88, lh: 0.075, lw: 0.44, tilt: 0.2, vent: 'slash', mouth: [0.58, 0.2, 1.15] }, tail: 'arrow', flare: 'paint', wheel: { n: 5, w: 0.12, col: 'two' }, trim: '#3a3c3f', hybrid: true, motor: 'front' },
  sealion05: { cross: 1, L: 4.71, W: 1.88, H: 1.72, wb: 2.712, fo: 0.92, R: 0.36, hoodF: 1.05, hoodB: 1.12, belt: 1.12, roof: 1.665, cowl: 0.38, wst: 1.17, rear: 3.76, lean: 0.36, qs: 0.32, drop: 0.03, win: [0.66, 1.3, 1.54, 2.45, 3.22], face: { ly: 0.93, lh: 0.1, lw: 0.42, tilt: 0.1, bar: 'mesh', grille: 'bars', mouth: [0.69, 0.3, 1.5] }, tail: 'bar', flare: 'paint', wheel: { n: 6, w: 0.11, col: 'two' }, trim: '#6d4430', hybrid: true, motor: 'front' },
  songplus: { cross: 1, L: 4.785, W: 1.89, H: 1.66, wb: 2.765, fo: 0.93, R: 0.36, hoodF: 0.99, hoodB: 1.08, belt: 1.08, roof: 1.605, cowl: 0.4, wst: 1.28, rear: 3.825, lean: 0.48, qs: 0.42, drop: 0.045, win: [0.7, 1.41, 1.58, 2.5, 3.22], face: { ly: 0.88, lh: 0.1, lw: 0.46, tilt: 0.22, vent: 'fins', mouth: [0.52, 0.13, 1.25], lip: true }, tail: 'bar', flare: 'paint', wheel: { n: 5, w: 0.13, col: 'two' }, trim: '#3a3c3f', motor: 'front', bright: true, side: true },
  yuanup: { cross: 1, L: 4.31, W: 1.83, H: 1.675, wb: 2.62, fo: 0.85, R: 0.345, hoodF: 1.04, hoodB: 1.1, belt: 1.1, roof: 1.62, cowl: 0.36, wst: 1.07, rear: 3.43, lean: 0.34, qs: 0.28, drop: 0.03, win: [0.62, 1.2, 1.46, 2.3, 2.95], face: { ly: 0.92, lh: 0.1, lw: 0.4, tilt: 0.2, bar: 'gloss', vent: 'slash', mouth: [0.49, 0.16, 1.2], lip: true }, tail: 'bar', flare: 'clad', wheel: { n: 5, w: 0.11, col: 'two' }, trim: '#3a3c3f', motor: 'front', side: true },
  seagull: { cross: 1, L: 3.78, W: 1.715, H: 1.54, wb: 2.5, fo: 0.72, R: 0.31, hoodF: 0.9, hoodB: 1.0, belt: 0.99, roof: 1.5, cowl: 0.12, wst: 0.98, rear: 3.03, lean: 0.28, qs: 0.24, drop: 0.04, win: [0.44, 1.11, 1.36, 2.16, 2.66], face: { ly: 0.83, lh: 0.11, lw: 0.34, tilt: 0.42, vent: 'fang', mouth: [0.47, 0.2, 1.0] }, tail: 'bar', flare: 'clad', wheel: { n: 5, w: 0.13, col: 'black' }, trim: '#3a3c3f', motor: 'front', norails: true },
  bz3x: { cross: 1, L: 4.6, W: 1.875, H: 1.645, wb: 2.765, fo: 0.88, R: 0.365, hoodF: 1.01, hoodB: 1.07, belt: 1.08, roof: 1.6, cowl: 0.36, wst: 1.17, rear: 3.69, lean: 0.32, qs: 0.28, drop: 0.03, win: [0.66, 1.3, 1.52, 2.42, 3.24], face: { ly: 0.9, lh: 0.075, lw: 0.44, tilt: 0.14, bar: 'light', vent: 'slot', mouth: [0.49, 0.14, 1.25] }, tail: 'bar', flare: 'clad', wheel: { n: 7, w: 0.1, col: 'black' }, trim: '#4a4c50', motor: 'front', mark: 'toyota', norails: true },
  q05: { cross: 1, L: 4.435, W: 1.855, H: 1.6, wb: 2.735, fo: 0.85, R: 0.35, hoodF: 0.95, hoodB: 1.04, belt: 1.04, roof: 1.56, cowl: 0.36, wst: 1.26, rear: 3.555, lean: 0.52, qs: 0.42, drop: 0.055, win: [0.66, 1.39, 1.52, 2.42, 3.0], face: { ly: 0.86, lh: 0.05, lw: 0.46, tilt: 0.18, bar: 'light', vent: 'pod', mouth: [0.47, 0.14, 1.2] }, tail: 'arrow', flare: 'clad', wheel: { n: 5, w: 0.13, col: 'two' }, trim: '#d8d2c6', motor: 'front', mark: 'changan', norails: true },
};

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false; // the car stands still, so shadows are drawn once
const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
const controls = new OrbitControls(camera, canvas);
Object.assign(controls, { enableDamping: true, dampingFactor: 0.07, enablePan: false, minPolarAngle: 0.55, maxPolarAngle: 1.53, rotateSpeed: 0.8 });
controls.target.set(0, 0.8, 0);

const paper = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };

// Studio: soft edged light boxes, a dark horizon and a lit floor. The curved panels
// pick these up as long flowing highlights, the way a car photo studio works.
function studio() {
  const s = new THREE.Scene();
  s.background = new THREE.Color('#050506');
  const soft = (edge) => new THREE.CanvasTexture(paper(256, 256, (g) => {
    const im = g.createImageData(256, 256), sm = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const v = sm(Math.min(x, 255 - x) / (255 * edge * 0.5)) * sm(Math.min(y, 255 - y) / (255 * edge)); const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255 * v; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0);
  }));
  const wide = soft(0.42), thin = soft(0.2);
  const box = (w, h, x, y, z, c, i, map = wide) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.set(x, y, z); m.lookAt(0, 0.8, 0); s.add(m);
  };
  box(13, 3.4, 0, 7.5, 0, '#ffffff', 3.6);
  box(15, 2.6, 0, 4.4, 7.5, '#fff8f0', 2.6); box(15, 0.4, 0, 1.75, 8, '#ffffff', 20, thin); box(15, 2.6, 0, 2.3, 8.4, '#ffffff', 1.1); box(13, 0.9, 0, 0.05, 7, '#ffffff', 1.5);
  box(15, 2.6, 0, 4.4, -7.5, '#f1f5ff', 2.3); box(15, 0.4, 0, 1.75, -8, '#ffffff', 17, thin); box(15, 2.6, 0, 2.3, -8.4, '#ffffff', 1); box(13, 0.9, 0, 0.05, -7, '#ffffff', 1.2);
  box(7, 2.4, 9, 4.2, 0, '#ffffff', 3.4); box(6, 0.3, 9, 1.7, 0, '#ffffff', 6, thin);
  box(7, 2.2, -9, 4.0, 0, '#ffffff', 2.8); box(4, 0.25, -9, 1.6, 0, '#ff5a5c', 4, thin);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(paper(256, 256, (g) => { const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, '#6a6a70'); r.addColorStop(0.2, '#3c3c41'); r.addColorStop(0.5, '#141416'); r.addColorStop(1, '#050506'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); })) }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.9; s.add(ground);
  const g = new THREE.PMREMGenerator(renderer);
  const t = g.fromScene(s, 0, 0.1, 60, { size: 512 }).texture; g.dispose(); return t;
}
const E0 = performance.now(); scene.environment = studio(); const ENV = performance.now() - E0;
const key = new THREE.SpotLight('#ffffff', 70, 22, 0.7, 0.9, 1.7);
key.position.set(2.2, 8, 3.2); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02; key.shadow.radius = 7; key.shadow.camera.near = 3; key.shadow.camera.far = 13;
scene.add(key, key.target);

// Floor: polished concrete with a soft pool of light and a blurred reflection of the car.
const noise = (g, w, h, base, amp) => { const im = g.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = base + (Math.random() - 0.5) * amp; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); };
const concrete = (mid, mark) => { const t = new THREE.CanvasTexture(paper(1024, 1024, (g) => {
  g.fillStyle = mid; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 2200; i++) { g.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${mark})` : `rgba(0,0,0,${mark * 1.6})`; const s = 2 + Math.random() * 30; g.beginPath(); g.ellipse(Math.random() * 1024, Math.random() * 1024, s, s * 0.6, Math.random() * 3, 0, 7); g.fill(); }
})); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; return t; };
const floorMaps = {}; const floorFor = (n) => floorMaps[n] ??= n === 'light' ? concrete('#c9c7c4', 0.03) : concrete('#4c4c50', 0.014);
const fade = new THREE.CanvasTexture(paper(256, 256, (g) => { const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); for (let i = 0; i <= 12; i++) { const t = i / 12, v = Math.round(255 * (1 - Math.min(1, t * 1.05)) ** 1.5); r.addColorStop(t, `rgb(${v},${v},${v})`); } g.fillStyle = r; g.fillRect(0, 0, 256, 256); }));
const floor = new THREE.Mesh(new THREE.CircleGeometry(8, 96), new THREE.MeshStandardMaterial({ map: floorFor('dark'), alphaMap: fade, transparent: true, depthWrite: false, roughness: 0.7, metalness: 0, envMapIntensity: 0.14 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const mirror = new Reflector(new THREE.CircleGeometry(5.5, 64), {
  textureWidth: 768, textureHeight: 768, clipBias: 0.002, multisample: 0,
  shader: {
    name: 'SoftFloor',
    uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
    vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vP; void main(){ vUv = textureMatrix * vec4(position,1.0); vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; varying vec4 vUv; varying vec3 vP;
      void main(){ vec2 uv = vUv.xy / vUv.w; vec4 c = vec4(0.0); float w = 0.0, h = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.2832;
        for (int i = 0; i < 14; i++) { float a = float(i) * 2.39996 + h, r = sqrt(float(i) + 0.5) * 0.0032; vec4 t = texture2D(tDiffuse, uv + vec2(cos(a), sin(a) * 1.6) * r); c += vec4(min(t.rgb, vec3(1.4)), t.a); w += 1.0; }
        c /= w; gl_FragColor = vec4(c.rgb / max(c.a, 0.001), c.a * 0.2 * (1.0 - smoothstep(2.4, 5.0, length(vP.xy))));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  },
});
Object.assign(mirror.material, { transparent: true, depthWrite: false });
mirror.rotation.x = -Math.PI / 2; mirror.position.y = 0.003; mirror.renderOrder = 1; scene.add(mirror);
const ring = new THREE.Mesh(new THREE.RingGeometry(3.05, 3.073, 128), new THREE.MeshBasicMaterial({ color: '#D5121E' }));
ring.rotation.x = -Math.PI / 2; ring.position.y = 0.005; scene.add(ring);
// Reflection should show the car only, not the floor furniture.
const mirrorRender = mirror.onBeforeRender; mirror.onBeforeRender = (...a) => { const v = [floor.visible, ring.visible, road.visible]; floor.visible = ring.visible = road.visible = false; mirrorRender.apply(mirror, a); [floor.visible, ring.visible, road.visible] = v; };

// Surface textures, all drawn in code.
const normalFrom = (size, height, k) => { const c = paper(size, size, (g) => { const im = g.createImageData(size, size), H = (x, y) => height[((y + size) % size) * size + ((x + size) % size)]; for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const n = new THREE.Vector3((H(x - 1, y) - H(x + 1, y)) * k, (H(x, y - 1) - H(x, y + 1)) * k, 1).normalize(), i = (y * size + x) * 4; im.data[i] = n.x * 127 + 128; im.data[i + 1] = n.y * 127 + 128; im.data[i + 2] = n.z * 127 + 128; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = maxAniso; return t; };
const rand = (n) => Float32Array.from({ length: n * n }, () => Math.random());
const flakes = normalFrom(256, rand(256), 1.1); flakes.repeat.set(7, 7);
const grain = (() => { const n = 128, a = rand(n), b = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) s += a[((y + j + n) % n) * n + ((x + i + n) % n)]; b[y * n + x] = s / 9; } const t = normalFrom(n, b, 3.2); t.repeat.set(9, 9); return t; })();
const treadMap = new THREE.CanvasTexture(paper(2048, 256, (g, w, h) => { // u runs round the tyre, v from outer wall to inner wall
  g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h);
  const n = 64, s = w / n;
  for (let i = 0; i < n; i++) { const x = i * s; g.fillStyle = '#111'; for (const [y0, y1, d] of [[84, 112, 0], [118, 138, s / 2], [144, 172, 0]]) { g.beginPath(); g.moveTo(x + d, y0); g.lineTo(x + d + 6, y0); g.lineTo(x + d + 14, y1); g.lineTo(x + d + 8, y1); g.fill(); } g.fillStyle = '#4a4a4a'; g.fillRect(x, 60, 7, 24); g.fillRect(x, 172, 7, 24); }
  g.fillStyle = '#0c0c0c'; for (const y of [84, 113, 139, 169]) g.fillRect(0, y, w, 6);
  for (const base of [0, 1]) for (const y of [16, 30, 46]) { g.fillStyle = '#c8c8c8'; g.fillRect(0, base ? h - y - 2 : y, w, 2); }
  for (let i = 0; i < w; i += 9) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(i, 50, 3, 9); g.fillRect(i, h - 59, 3, 9); }
}));
treadMap.wrapS = THREE.RepeatWrapping; treadMap.anisotropy = maxAniso;

// Materials
const paint = new THREE.MeshPhysicalMaterial({ color: '#3d4247', metalness: 0.7, roughness: 0.3, normalMap: flakes, normalScale: new THREE.Vector2(0.14, 0.14), clearcoat: 1, clearcoatRoughness: 0.01, envMapIntensity: 1.35 });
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
const shellMats = [[paint, 1], [M.tint, 0.5], [M.tintDark, 0.74], [M.shine, 1], [M.clad, 1], [M.gloss, 1], [M.silver, 1], [M.mesh, 1], [M.chrome, 1], [M.dark, 1], [M.trim, 1], [M.dash, 1], [M.seam, 1], [M.lamp, 1], [M.screen, 1], [M.amber, 1], [M.mark, 1], [M.gauge, 1], [M.glow, 1], [M.lining, 1]];
// Draws the maker's mark, as it sits on the bonnet and tailgate in Alif's photos.
function drawMark(k) {
  M.mark.alphaMap?.dispose(); const t = new THREE.CanvasTexture(paper(512, 192, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 512, 192); g.strokeStyle = '#fff'; g.lineWidth = 17; g.lineJoin = g.lineCap = 'round';
    const path = (...p) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }, oval = (x, y, a, b) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.stroke(); };
    if (k === 'toyota') { oval(256, 96, 120, 78); oval(256, 72, 72, 28); oval(256, 100, 30, 68); }
    else if (k === 'changan') { g.lineWidth = 24; path([176, 42], [256, 156], [336, 42]); path([222, 42], [256, 92], [290, 42]); }
    else { path([60, 52], [150, 52], [168, 70], [150, 96], [72, 96]); path([150, 96], [168, 120], [150, 142], [60, 142]); path([212, 52], [212, 84], [228, 98], [284, 98], [300, 84], [300, 52]); path([256, 98], [256, 142]); path([344, 52], [430, 52], [454, 76], [454, 118], [430, 142], [344, 142]); }
  })); t.anisotropy = maxAniso; M.mark.alphaMap = t;
}

// They are always drawn as see through materials, so switching the view needs no new shader and never stutters.
for (const [m] of shellMats) m.transparent = true;

let car, wheels = [], beams, bones, dims, spec;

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

function buildWheel(R, o) {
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

function buildCar(m) {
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
    if (!flat) { o = slice(o, [0.12, mat === paint || mat === M.shine ? 0.045 : 0.09, 0.12]); bend(o); }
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
  const frame = roundedPoly(day, 0.05); frame.holes.push(inset(0.022)); plate(frame, 0.02, 0.004, m.bright ? M.silver : M.gloss, hb - 0.012);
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
    const s0 = ly + tilt * lw / 2; // the lamp carries on round the corner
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

  // Contact shadow: dark under the car and darkest at the tyres
  const sh = new THREE.CanvasTexture(paper(512, 256, (c) => { const k = 512 / (L + 1.4), px = (x) => 256 + x * k, pz = (z) => 128 + z * k; c.translate(-2000, 0); c.fillStyle = '#000'; c.shadowColor = 'rgba(0,0,0,.95)'; c.shadowOffsetX = 2000; c.shadowBlur = 26; c.fillRect(px(B + 0.15), pz(-W / 2 + 0.18), (F - B - 0.3) * k, (W - 0.36) * k); c.shadowBlur = 9; for (const x of [fx, rx]) for (const z of [-1, 1]) c.fillRect(px(x - 0.13), pz(z * (W / 2 - 0.155) - 0.13), 0.26 * k, 0.26 * k); }));
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(L + 1.4, (L + 1.4) / 2), new THREE.MeshBasicMaterial({ map: sh, transparent: true, depthWrite: false, opacity: 0.92 })); blob.rotation.x = -Math.PI / 2; blob.position.y = 0.004; blob.renderOrder = 2; g.add(blob);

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
  return g;
}

// Labels
const labels = document.getElementById('labels'); let live = [];
function setLabels(src) { labels.innerHTML = ''; live = (src || []).map(([p, t]) => { const e = document.createElement('span'); e.textContent = t; labels.append(e); return { p, e }; }); }

const state = { color: '#3d4247', lights: false, xray: false, size: false, drive: false, auto: !reduced };
let wantColor = new THREE.Color(state.color), shell = 1, shellWant = 1;
let matte = false;
// Pale paints are solid colours, dark and mid paints are metallic.
function body() { const l = wantColor.getHSL({}).l; paint.metalness = l > 0.6 ? 0.12 : l < 0.12 ? 0.45 : 0.72; paint.roughness = matte ? 0.6 : l > 0.6 ? 0.45 : 0.3; }
function apply(d) {
  if (d.model && MODELS[d.model] && d.model !== spec) load(d.model);
  if (d.color) { wantColor.set(d.color); body(); }
  for (const k of ['lights', 'xray', 'size', 'drive', 'auto']) if (k in d) state[k] = !!d[k];
  if ('finish' in d) { matte = d.finish === 'matte'; paint.clearcoat = matte ? 0 : 1; body(); paint.needsUpdate = true; }
  if ('pause' in d) { paused = !!d.pause; if (paused) { cancelAnimationFrame(raf); raf = 0; } }
  if ('ring' in d) ring.visible = ringOn = !!d.ring;
  if (d.theme) setTheme(d.theme);
  if ('inside' in d) sit(!!d.inside);
  if (d.cam) { cam = { ...cam, ...d.cam }; if (!camNow || d.jump) camNow = { ...cam }; state.auto = false; fly = null; }
  if (d.cam === null) { cam = camNow = null; }
  if ('free' in d) { controls.enabled = !!d.free; if (d.free) { cam = camNow = null; } }
  if (d.view) flyTo(d.view);
  if ('zoom' in d) { controls.enableZoom = !!d.zoom; canvas.style.touchAction = d.zoom ? 'none' : 'pan-y'; } // off: the page keeps scrolling over the car
  if (d.dolly) { const o = camera.position.clone().sub(controls.target); o.setLength(Math.min(controls.maxDistance, Math.max(controls.minDistance, o.length() * d.dolly))); camera.position.copy(controls.target).add(o); }
  if (d.cabin) M.trim.color.set(cabin = d.cabin);
  if (d.cabin === null) { cabin = null; M.trim.color.set(MODELS[spec].trim); }
  sync();
}
// Inside: the camera moves through the door to the middle of the car, then you look around by dragging.
const sky = new THREE.Mesh(new THREE.SphereGeometry(24, 32, 20), new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false, map: ui(1024, 512, (g, w, h) => {
  const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#7f9fc0'); d.addColorStop(0.36, '#c3d3df'); d.addColorStop(0.485, '#ebe7dd'); d.addColorStop(0.5, '#b9b0a2'); d.addColorStop(0.56, '#8f887d'); d.addColorStop(1, '#5d5953'); g.fillStyle = d; g.fillRect(0, 0, w, h); g.filter = 'blur(3px)';
  for (const [c, y, a, f] of [['#a9b7bd', 236, 15, 0.012], ['#8b9c98', 245, 9, 0.021]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, 257); for (let x = 0; x <= w; x += 4) g.lineTo(x, y - a * Math.sin(x * f + a) * Math.sin(x * f * 0.37)); g.lineTo(w, 257); g.fill(); } // hills around the city
}) })); sky.position.y = 1.2; sky.visible = false; scene.add(sky);
let ringOn = true, seated = false, sat = 0, from = null, gaze = { yaw: 0, pitch: -0.2 }, wantGaze = { ...gaze }, drag = null;
function sit(on) { if (on === seated) return; seated = on; if (on) { from = camera.position.clone(); wantGaze = { yaw: 0, pitch: -0.2 }; gaze = { ...wantGaze }; state.auto = false; fly = null; controls.enabled = false; } document.documentElement.classList.toggle('seated', on); wake(); }
function lookOut() { const [eye] = car.userData.eye, e = sm(sat), dir = new THREE.Vector3(Math.cos(gaze.pitch) * Math.cos(gaze.yaw), Math.sin(gaze.pitch), -Math.cos(gaze.pitch) * Math.sin(gaze.yaw));
  camera.position.lerpVectors(from, eye, e); const aim = controls.target.clone().lerp(eye.clone().add(dir), e); camera.up.set(0, 1, 0); camera.lookAt(aim); camera.fov = 28 + ((vw < vh * 1.1 ? 78 : 62) - 28) * e; camera.near = 0.1 - 0.06 * e; camera.updateProjectionMatrix(); sky.visible = sat > 0.55; ring.visible = ringOn && !sky.visible; mirror.visible = !sky.visible; }
canvas.addEventListener('pointerdown', (e) => { if (seated) { drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); } });
canvas.addEventListener('pointermove', (e) => { if (!drag || !seated) return; wantGaze.yaw += (e.clientX - drag[0]) / vw * 2.4; wantGaze.pitch = Math.max(-0.75, Math.min(0.6, wantGaze.pitch + (e.clientY - drag[1]) / vh * 1.5)); drag = [e.clientX, e.clientY]; wake(); });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { drag = null; });
// Scripted camera for the website: az and pol in radians, k is distance, x and y move the car on screen.
let cam = null, camNow = null, cabin = null, theme = 'dark';
function setTheme(t) { theme = t === 'light' ? 'light' : 'dark'; floor.material.map = floorFor(theme); floor.material.envMapIntensity = theme === 'light' ? 0.5 : 0.14; renderer.toneMappingExposure = theme === 'light' ? 1.06 : 0.95; document.documentElement.dataset.stage = theme; wake(); }
function sync() {
  M.head.emissiveIntensity = state.lights ? 5 : 0.55; M.tail.emissiveIntensity = state.lights ? 2.6 : 0.3;
  beams.visible = state.lights; bones.visible = state.xray; dims.visible = state.size; shellWant = state.xray ? 0.075 : 1;
  key.intensity = state.lights && theme === 'dark' ? 28 : 70; scene.environmentIntensity = state.lights && theme === 'dark' ? 0.4 : 1; if (seated && state.xray) shellWant = 1;
  setLabels(state.size ? dims.userData : state.xray ? bones.userData : null); wake();
}
function load(id) { if (car) { scene.remove(car); car.traverse((o) => o.geometry && o.geometry.dispose()); } spec = id; car = buildCar(MODELS[id]); if (cabin) M.trim.color.set(cabin); scene.add(car); renderer.shadowMap.needsUpdate = true; }

const VIEWS = { hero: [0.72, 1.33, 1], front: [0, 1.42, 0.98], side: [Math.PI / 2, 1.42, 1.02], rear: [Math.PI - 0.6, 1.35, 1], top: [0.5, 0.62, 1.1] };
let fly = null, baseDist = 9;
function flyTo(v) { const [az, pol, k] = VIEWS[v] || VIEWS.hero; const now = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)); let to = Math.PI / 2 - az; while (to - now.theta > Math.PI) to -= 2 * Math.PI; while (to - now.theta < -Math.PI) to += 2 * Math.PI; fly = { t: 0, a: now, b: new THREE.Spherical(baseDist * k, pol, to) }; state.auto = false; wake(); }

let vw = 1, vh = 1;
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; vw = w; vh = h;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  // keep the whole car in frame on any shape of screen
  const half = camera.aspect < 1.3 ? 2.9 : 3.2, vf = (28 * Math.PI) / 360; const d = Math.max(half / (Math.tan(vf) * camera.aspect), 1.45 / Math.tan(vf));
  const scale = d / baseDist; baseDist = d; controls.minDistance = d * 0.45; controls.maxDistance = d * 1.35;
  camera.position.sub(controls.target).multiplyScalar(scale).add(controls.target); wake();
}

// Drive mode: moving road marks and spinning wheels
const road = new THREE.Group(); for (let i = 0; i < 10; i++) for (const z of [-1.75, 1.75]) { const d = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.05), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35 })); d.rotation.x = -Math.PI / 2; d.position.set(i * 1.8 - 9, 0.006, z); road.add(d); } scene.add(road);

let warm = false, last = 0, idle = 0, raf = 0, speed = 0, paused = false;
function wake() { idle = 0; if (!raf && !document.hidden && !paused && warm) { last = performance.now(); raf = requestAnimationFrame(tick); } }
function tick(t) {
  raf = 0; const dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); last = t;
  if (state.auto && !fly && !seated && !sat) { const o = camera.position.clone().sub(controls.target); o.applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.16); camera.position.copy(controls.target).add(o); }
  if (fly) { fly.t = Math.min(1, fly.t + dt / 0.9); const e = 1 - Math.pow(1 - fly.t, 3); const s = new THREE.Spherical(THREE.MathUtils.lerp(fly.a.radius, fly.b.radius, e), THREE.MathUtils.lerp(fly.a.phi, fly.b.phi, e), THREE.MathUtils.lerp(fly.a.theta, fly.b.theta, e)); camera.position.setFromSpherical(s).add(controls.target); if (fly.t >= 1) fly = null; }
  let gliding = false;
  if (cam) { const f = reduced ? 1 : 1 - Math.exp(-dt * 6); let far = 0; for (const k in cam) { const d = cam[k] - (camNow[k] ?? cam[k]); far += Math.abs(d); camNow[k] = (camNow[k] ?? cam[k]) + d * f; } gliding = far > 0.0006;
    const c = camNow; controls.target.set(c.tx ?? 0, c.ty ?? 0.8, c.tz ?? 0); camera.position.setFromSpherical(new THREE.Spherical(baseDist * (c.k ?? 1), c.pol ?? 1.33, Math.PI / 2 - (c.az ?? 0))).add(controls.target);
    camera.setViewOffset(vw, vh, -(c.x ?? 0) * vw, -(c.y ?? 0) * vh, vw, vh); if (c.roll != null) for (const { w, dir } of wheels) w.rotation.z = -dir * c.roll;
    camera.lookAt(controls.target); camera.updateMatrixWorld();
  } else if (camera.view?.enabled) { camera.clearViewOffset(); controls.target.set(0, 0.8, 0); }
  let turning = false; if (seated || sat > 0) { sat = reduced ? +seated : Math.max(0, Math.min(1, sat + (seated ? dt : -dt) / 1.1)); for (const k of ['yaw', 'pitch']) { const v = wantGaze[k] - gaze[k]; if (Math.abs(v) > 0.0008) { turning = true; gaze[k] += v * (1 - Math.exp(-dt * 12)); } } lookOut(); turning ||= sat > 0 && sat < 1; if (!seated && sat === 0) { camera.position.copy(from); camera.fov = 28; camera.near = 0.1; camera.updateProjectionMatrix(); controls.enabled = true; } }
  const moved = cam || sat > 0 ? false : controls.update(); paint.color.lerp(wantColor, 1 - Math.exp(-dt * 7));
  if (Math.abs(shell - shellWant) > 0.002) { shell += (shellWant - shell) * (1 - Math.exp(-dt * 8)); } else shell = shellWant;
  for (const [m, base] of shellMats) { m.opacity = base * shell; if (base === 1 && m !== M.shine) m.depthWrite = shell > 0.6; }
  speed += ((state.drive ? 1 : 0) - speed) * (1 - Math.exp(-dt * 2.5)); road.visible = speed > 0.02;
  if (speed > 0.002) { for (const { w, dir } of wheels) w.rotation.z -= dir * speed * dt * 9; for (const d of road.children) { d.position.x -= speed * dt * 5.2; if (d.position.x < -9) d.position.x += 18; d.material.opacity = 0.35 * speed * Math.max(0, 1 - Math.abs(d.position.x) / 7); } car.position.y = Math.sin(t / 90) * 0.0025 * speed; }
  const r0 = performance.now(); renderer.render(scene, camera); window.alifTime && (window.alifTime.first ??= [Math.round(r0), Math.round(performance.now() - r0)]);
  for (const { p, e } of live) { const v = p.clone().project(camera); const x = Math.min(vw - e.offsetWidth / 2 - 8, Math.max(e.offsetWidth / 2 + 8, (v.x * 0.5 + 0.5) * vw)); const y = Math.min(vh - 24, Math.max(26, (-v.y * 0.5 + 0.5) * vh)); e.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; }
  const busy = turning || state.auto || gliding || fly || moved || state.drive || speed > 0.002 || shell !== shellWant || Math.abs(paint.color.r - wantColor.r) + Math.abs(paint.color.g - wantColor.g) + Math.abs(paint.color.b - wantColor.b) > 0.004;
  idle = busy ? 0 : idle + 1; if (!raf && idle < 20 && !document.hidden && !paused) raf = requestAnimationFrame(tick); // controls may have asked already, one request is enough
}
controls.addEventListener('start', () => { state.auto = false; fly = null; document.body.classList.add('used'); wake(); });
controls.addEventListener('change', wake);
new ResizeObserver(resize).observe(canvas); document.addEventListener('visibilitychange', () => !document.hidden && wake());
canvas.addEventListener('keydown', (e) => { const k = { ArrowLeft: -0.2, ArrowRight: 0.2 }[e.key]; if (!k) return; e.preventDefault(); state.auto = false; if (seated) { wantGaze.yaw -= k; return wake(); } camera.position.sub(controls.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), k).add(controls.target); wake(); });
addEventListener('message', (e) => { if (e.origin !== location.origin) return; let d = e.data; if (typeof d === 'string') { try { d = JSON.parse(d); } catch { return; } } if (d && d.alif) apply(d.alif); });
window.alif = apply; // used by a native web view later

const T0 = performance.now(); const first = MODELS[q.get('model')] ? q.get('model') : 'leopard5'; load(first); const T1 = performance.now();
paint.color.set(q.get('color') || state.color); wantColor.copy(paint.color); body();
camera.position.setFromSpherical(new THREE.Spherical(9, 1.33, Math.PI / 2 - 0.72)).add(controls.target);
if (q.get('mini')) { controls.enableZoom = false; document.body.classList.add('used'); }
window.alifTime = { before: T0, car: T1 - T0, env: ENV }; resize(); sync();
// Prepare the materials in the background, so the page never freezes while they load.
window.alifWarm = Promise.race([renderer.compileAsync(scene, camera), new Promise((r) => setTimeout(r, 12000))]).catch(() => {}).then(() => { warm = true; wake(); });
 if (q.get('auto') === '0') state.auto = false; if (q.get('theme')) setTheme(q.get('theme')); if (q.get('free') === '0') controls.enabled = false; wake();
parent !== window && parent.postMessage({ alifReady: true }, location.origin);
