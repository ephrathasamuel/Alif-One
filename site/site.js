// The landing page. Which car opens it is the choice of the owner, on the staff page.
if (small.matches) phoneHome(); else bigPage();
function bigPage() {
const HEAD = () => $('header').offsetHeight;
let model = shop.lead, paint = paints[0], spin = 0, held = false, flat = false, zoom = 1, push = 0;
function pickModel(id) {
  model = id; const c = car(id), s = c.specs;
  $('#word span').textContent = c.name.replace(' ', '\u2009'); const w = $('#word'); w.style.setProperty('--n', Math.max(9, c.name.length)); w.classList.remove('swap'); void w.offsetWidth; w.classList.add('swap');
  $('#spec').textContent = [s.Power, s['0 to 100'] && `0 to 100 in ${s['0 to 100'].replace(' s', ' seconds')}`, s['Combined range'] ? `${s['Combined range']} combined range` : s['Electric range'] && `${s['Electric range']} electric range`, !s.Power && !s['Combined range'] && !s['Electric range'] && `${c.type}, ${c.seats} seats`].filter(Boolean).slice(-2).join(', ');
  $('#powertext').textContent = c.type === 'Hybrid' ? 'A petrol engine and electric motors share the work. Drive in town on the battery, and keep petrol for the long road.' : 'Fully electric. The battery lies flat under the floor, so the weight stays low and the cabin stays quiet.';
  const list = (box, keys) => $(box).replaceChildren(...keys.filter((k) => s[k]).flatMap((k) => [el('dt', { textContent: k }), el('dd', { textContent: s[k] })]));
  list('#power', ['Power', '0 to 100', 'Battery', 'Electric range', 'Combined range']); if (!$('#power').children.length) $('#power').append(el('dt', { textContent: 'Range and battery' }), el('dd', { textContent: 'Ask Alif' })); list('#size', ['Length', 'Width', 'Height', 'Wheelbase']);
  $('#close').href = carUrl(id); heroStill(); Stage.tell({ model: id });
}
const heroStill = () => { const s = $('#stage'); poster(model, { ...cams.hero[0], k: cams.hero[0].k * Math.max(1, s.clientWidth / s.clientHeight / 1.55) }); }; // until the 3D is ready, and where 3D is not possible
// Visitors see the one car the owner chose. Only the owner gets the button that switches it.
$('#switch').onclick = switchCar;
function drawHead() { $('#switch').hidden = !may(); $('h1').textContent = shop.headline || `The ${car(shop.lead).name.startsWith('Leopard') ? 'Leopard' : car(shop.lead).name} has landed in Addis.`; }
for (const box of [$('#paints'), $('#play .dots')]) for (const p of paints) { const b = el('button', { type: 'button', attr: { 'aria-label': p.name }, className: p.matte ? 'matte' : '', onclick: () => pickPaint(p) }); b.style.setProperty('--c', p.hex); box.append(b); }
function pickPaint(p) { paint = p; for (const box of [$('#paints'), $('#play .dots')]) press(box, $$('button', box)[paints.indexOf(p)]); $('#paintname').textContent = p.name; Stage.tell({ color: p.hex, finish: p.matte ? 'matte' : 'gloss' }); }

// Each scene is one camera place. Scrolling moves between them.
const cams = {
  hero: [{ az: 0.72, pol: 1.35, k: 1.2, x: 0.04, y: 0.085, roll: 0 }, { az: 0.72, pol: 1.32, k: 1.0, x: 0, y: 0.09, roll: 0 }],
  paint: [{ az: 1.12, pol: 1.38, k: 1.02, x: 0.2, y: 0.03, roll: 5 }, { az: 1.1, pol: 1.34, k: 0.8, x: 0, y: -0.14, roll: 5 }],
  power: [{ az: 0.92, pol: 1.14, k: 1.5, x: -0.23, y: 0.03, roll: 10 }, { az: 0.9, pol: 1.1, k: 1.0, x: 0, y: -0.2, roll: 10 }],
  size: [{ az: 1.15, pol: 1.26, k: 1.5, x: 0.15, y: 0.02, roll: 14 }, { az: 1.15, pol: 1.24, k: 1.2, x: 0, y: -0.15, roll: 14 }],
  night: [{ az: 0.42, pol: 1.44, k: 1.0, x: 0.23, y: 0.07, roll: 22 }, { az: 0.5, pol: 1.42, k: 0.95, x: 0, y: -0.12, roll: 22 }],
};
const scenes = $$('.scene'), drive = $('#drive'); let mode = '';
const mixCam = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, a[k] + (b[k] - a[k]) * t]));
function moveStage() {
  const head = HEAD(), vh = innerHeight - head, mid = head + vh / 2, i0 = small.matches ? 1 : 0;
  const c = scenes.map((s) => { const r = s.getBoundingClientRect(); return r.top + r.height / 2 - mid; });
  let i = 0; while (i < c.length - 1 && c[i + 1] <= 0) i++;
  let t = i < c.length - 1 ? Math.min(1, Math.max(0, -c[i] / (c[i + 1] - c[i]))) : 0; t = Math.min(1, Math.max(0, (t - 0.18) / 0.64)); t = t * t * (3 - 2 * t);
  const a = scenes[i].dataset.scene, b = scenes[Math.min(i + 1, c.length - 1)].dataset.scene, cam = mixCam(cams[a][i0], cams[b][i0], t), name = t < 0.5 ? a : b;
  if (!i0) cam.k *= Math.max(1, innerWidth / vh / (a === 'hero' ? 1.55 + 0.23 * t : 1.78)); // short laptop screens: step back, so the car stays clear of the words
  if (name !== 'hero') { spin *= 0.9; push = 0; zoom += (1 - zoom) * 0.1; } cam.az += spin; if (a === 'hero') cam.k *= zoom + (1 - zoom) * t; Stage.tell({ cam, pace: held || push ? 24 : 7 });
  const settled = Math.abs(t - Math.round(t)) < 0.35, want = settled ? name : ''; if (want !== mode) { mode = want; Stage.tell({ xray: want === 'power', size: want === 'size', lights: want === 'night' }); }
  const p = Math.min(1, Math.max(0, (head - scenes[0].getBoundingClientRect().top) / vh)), w = $('#word'); w.style.transform = `translate3d(${-p * 18}vw,0,0)`; w.style.opacity = 1 - p * 1.25;
}
// Turn the car by hand on the first screen
{ const h = $('#hero'), at = new Map(); let gap = 0, last = 0, seen2 = 0;
  const span = () => { const [a, b] = [...at.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; }, near = (k) => { zoom = Math.min(1.12, Math.max(0.5, zoom * k)); frame(); };
  const roll = (t) => { if (held || !push) return; const k = Math.min(3, Math.max(0.1, (t - seen2) / 16.7)); seen2 = t; spin += push * k; push *= 0.945 ** k; if (Math.abs(push) < 0.0004) push = 0; moveStage(); if (push) requestAnimationFrame(roll); }; // the car runs on a little after a swipe
  $('#closer').append(icon(IC.plus)); $('#further').append(icon(IC.minus)); $('#closer').onclick = () => near(0.8); $('#further').onclick = () => near(1.25);
  h.addEventListener('wheel', (e) => { if (!e.ctrlKey) return; e.preventDefault(); near(Math.exp(e.deltaY * 0.009)); }, { passive: false });
  h.addEventListener('touchmove', (e) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });
  h.addEventListener('pointerdown', (e) => { if (e.target.closest('button,a')) return; held = true; push = 0; at.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (at.size === 2) gap = span(); last = e.timeStamp; h.setPointerCapture(e.pointerId); });
  h.addEventListener('pointermove', (e) => { const f = at.get(e.pointerId); if (!f) return; const d = ((e.clientX - f.x) / innerWidth) * -5.4; f.x = e.clientX; f.y = e.clientY; if (at.size === 2) { const g = span(); near(gap / g); gap = g; return; } spin += d; const dt = Math.max(1, e.timeStamp - last); last = e.timeStamp; push += (d / dt * 16.7 - push) * Math.min(1, dt / 70); frame(); });
  for (const n of ['pointerup', 'pointercancel']) h.addEventListener(n, (e) => { if (!at.has(e.pointerId)) return; at.delete(e.pointerId); held = at.size > 0; if (calm.matches || e.timeStamp - last > 90) push = 0; push = Math.max(-0.12, Math.min(0.12, push)); seen2 = performance.now(); if (!held && push) requestAnimationFrame(roll); }); }
let asked = 0; const frame = () => { asked ||= requestAnimationFrame(() => { asked = 0; moveStage(); moveMap(); }); };
addEventListener('scroll', frame, { passive: true }); addEventListener('resize', () => { frame(); drawMap(); heroStill(); });
new IntersectionObserver(([e]) => Stage.tell({ pause: !e.isIntersecting })).observe(drive);

// ---- cars and posts
const groups = { All: () => true, Leopard: (c) => c.name.startsWith('Leopard'), Electric: (c) => c.type === 'Electric', Hybrid: (c) => c.type === 'Hybrid', 'Seven seats': (c) => c.seats.includes('7') };
function showCars(name) { press($('#filters'), $$('#filters button').find((b) => b.dataset.k === name)); const list = shown().filter(groups[name]); $('#grid').replaceChildren(...list.map((c, i) => carCard(c, (i < 2 || (list.length % 3 !== 2 && i < 4)) && list.length > 3))); }
for (const k of Object.keys(groups)) $('#filters').append(el('button', { type: 'button', textContent: `${k} ${shown().filter(groups[k]).length}`, data: { k }, onclick: () => showCars(k) }));
function showPosts() { const l = livePosts().slice(0, 6); $('#lot').hidden = !l.length; $('#lot .posts').replaceChildren(...l.map((p) => postCard(p, p.carId && linkBtn('See it in 3D', carUrl(p.carId), 'line small')))); }

// ---- the journey
const miles = window.ALIF.miles; let sail = 0; const drawMap = () => routeMap($('#map'), sail, !small.matches);
$('#miles').append(...miles.map(([a, b]) => el('li', {}, el('b', { textContent: a }), el('span', {}, el('i', { textContent: b })))));
function moveMap() { const r = $('#journey').getBoundingClientRect(); if (r.top > innerHeight || r.bottom < 0) return; const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))), s = Math.min(miles.length - 1, p * 0.98 * miles.length), i = Math.floor(s), a = SAIL[i], b = SAIL[Math.min(i + 1, SAIL.length - 1)]; sail = a + (b - a) * (s - i); $$('#miles li').forEach((l, k) => { l.className = k < i ? 'done' : k === i ? 'done now' : ''; }); drawMap(); }

// ---- films, buttons, opening hours
$('#reel').append(...[...cars.flatMap((c) => c.clips), ...other].map(filmBtn));
$$('[data-order]').forEach((b) => { b.onclick = () => { location.href = carUrl(model, { paint: paint.name }) + '#build'; }; }); $('#getapp').onclick = getApp;
{ const n = new Date(Date.now() + 3 * 36e5), day = n.getUTCDay(), h = n.getUTCHours() + n.getUTCMinutes() / 60, [a, b] = day ? [9, 19] : [10, 17], yes = h >= a && h < b, next = h < a ? `today at ${a}:00` : `tomorrow at ${day === 6 ? 10 : 9}:00`; $('#open').textContent = yes ? `Open now, until ${b}:00` : `Closed now, opens ${next}`; $('#open').classList.toggle('yes', yes); }
{ const p = $('.phonewrap'); if (matchMedia('(hover: hover)').matches && !calm.matches) p.addEventListener('pointermove', (e) => { const r = p.getBoundingClientRect(); p.style.setProperty('--ry', ((e.clientX - r.left) / r.width - 0.5) * 26 + 'deg'); p.style.setProperty('--rx', (0.5 - (e.clientY - r.top) / r.height) * 12 + 'deg'); }); }
$('#phoneshot').src = 'img/phone.webp';
{ const io = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' }); $$('.head,#pocket>div:last-child,#visit>div').forEach((n) => { n.classList.add('up'); io.observe(n); });
  const nav = new IntersectionObserver((l) => l.forEach((e) => { const a = $(`nav a[href="#${e.target.id}"]`); if (a) e.isIntersecting ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }), { rootMargin: '-45% 0px -50% 0px' }); ['cars', 'journey', 'visit'].forEach((i) => nav.observe(document.getElementById(i))); }

drawHead(); pickPaint(paint); pickModel(model); showCars('All'); showPosts(); moveStage(); themeWatch.push(drawMap, heroStill); document.fonts?.ready.then(drawMap);
let was = shop.lead, seen = shown().length; watchers.push(() => { drawHead(); showPosts(); if (shown().length !== seen) { seen = shown().length; $$('#filters button').forEach((b) => { b.textContent = `${b.dataset.k} ${shown().filter(groups[b.dataset.k]).length}`; }); showCars($('#filters [aria-pressed=true]').dataset.k); } if (shop.lead !== was) { was = shop.lead; pickModel(was); } });
Stage.tell({ ring: false }); Stage.start({ model, color: paint.hex, auto: 0, free: 0 }, (ok) => { if (!ok) { flat = true; root.classList.add('flat'); $('#stage').classList.remove('on'); heroStill(); return; } moveStage(); window.alif({ cam: {}, jump: true }); });
}
