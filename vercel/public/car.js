// One page for each car: its own 3D model, real photos, the build form and the facts.
const ask0 = new URLSearchParams(location.search), CAB = { Black: '#26272a', Cream: '#d8d2c6', Tan: '#8a5636' };
let c = car(ask0.get('car')), paint = paints.find((p) => p.name === ask0.get('paint')) || paints[0], inside = null, trim = c.trims[0], text = '', building = location.hash === '#build', tab = '3D', flat = false, sitting = false, late = 0;
const on = new Set();

// ---- 3D stage
function dress() {
  document.title = `${full(c)}, Alif Car Import`; $('#word span').textContent = c.name; const w = $('#word'); w.style.setProperty('--n', Math.max(6, c.name.length)); w.classList.remove('swap'); void w.offsetWidth; w.classList.add('swap');
  if (flat) { $('#stage').classList.remove('posted'); $('#still img').removeAttribute('style'); $('#still img').src = cover(c); } else if (paint === paints[0]) poster(c.id);
}
const pickPaint = (p) => { paint = p; Stage.tell({ color: p.hex, finish: p.matte ? 'matte' : 'gloss' }); remember(); };
const remember = () => history.replaceState(null, '', carUrl(c.id, paint === paints[0] ? {} : { paint: paint.name }) + (building ? '#build' : ''));
function pickCar(id) { if (sitting) goOut(); c = car(id); trim = c.trims[0]; on.clear(); Stage.tell({ model: c.id, lights: false, xray: false, size: false, drive: false }); dress(); remember(); drawView(); drawMore(); }
const MODES = [['lights', 'Lights'], ['xray', 'See through'], ['size', 'Size'], ['drive', 'Drive']], VIEW = [['hero', 'Corner'], ['front', 'Front'], ['side', 'Side'], ['rear', 'Back'], ['top', 'Top']];
for (const [k, name] of MODES) $('#modes').append(el('button', { type: 'button', textContent: name, data: { k }, onclick: () => { on.has(k) ? on.delete(k) : on.add(k); Stage.tell({ [k]: on.has(k) }); if (k === 'size' && on.has(k)) Stage.tell({ view: 'hero' }); marks(); } }));
$('#modes').append(el('button', { type: 'button', textContent: 'Closer', className: 'step', onclick: () => Stage.tell({ dolly: 0.8 }) }), el('button', { type: 'button', textContent: 'Further', className: 'step', onclick: () => Stage.tell({ dolly: 1.25 }) }));
for (const [k, name] of VIEW) $('#views').append(el('button', { type: 'button', textContent: name, onclick: () => Stage.tell({ view: k }) }));
const SCAN = 'Real scan', SPIN = '360°';
const marks = () => $$('#modes [data-k]').forEach((b) => b.setAttribute('aria-pressed', on.has(b.dataset.k)));
// Inside: the same view takes you through the door of this car. Its real cabin photos open in the same place.
$('#back').append(icon(IC.left)); $('#back').onclick = () => { if (sitting) goOut(); else if (tab !== '3D') { tab = '3D'; drawView(); } else goBack('index.html#cars'); };
$('#door').onclick = () => (sitting ? goOut() : goIn());
function goIn(photo = 0) { tab = '3D'; sitting = true; on.clear(); Stage.tell({ inside: true, lights: false, xray: false, size: false, drive: false }); drawView(); clearTimeout(late); late = setTimeout(() => sitting && cabin(c.inside.length ? photo : -1), flat || !Stage.ready ? 0 : 1250); }
function goOut() { sitting = false; clearTimeout(late); Stage.tell({ inside: false }); $('#cab').hidden = true; drawView(); }
function drawView() {
  const m = mediaOf(c.id); if ((tab === SCAN && !m.scan) || (tab === SPIN && !m.spin)) tab = '3D';
  $('#tabs').replaceChildren(...choices(['3D', m.scan && SCAN, m.spin && SPIN, 'Real photos'].filter(Boolean), tab, (t) => { if (sitting) goOut(); tab = t; drawView(); }, '').children); marks(); $('#view').classList.toggle('sitting', sitting);
  const three = tab === '3D'; $('#stage').hidden = !three; $('#tools3d').hidden = !three || flat || sitting; $('#walk').hidden = three; $('#door').hidden = !three || (flat && !c.inside.length); $('#door').textContent = sitting ? 'Outside' : 'Inside'; Stage.tell({ pause: !three });
  if (three) $('#walk').replaceChildren(); else if (tab === 'Real photos') walkAround(); else $('#walk').replaceChildren(el('iframe', { className: 'real', title: tab === SCAN ? `Real 3D scan of the ${full(c)}` : `360 photos of the ${full(c)}`, src: `media.html?car=${c.id}&show=${tab === SCAN ? 'scan' : 'spin'}&theme=${theme()}` })); $('#walk').classList.toggle('framed', !three && tab !== 'Real photos');
}

// ---- the real car, photo by photo
function walkAround() {
  const ring = c.walk, all = [...ring, ...c.more, ...extraPhotos(c)], src = (n) => (typeof n === 'string' ? photoSrc(n) : pic(c, n)); let at = 0, from = null; const img = el('img', { alt: '', draggable: false }), count = el('p', { className: 'cap' });
  const show = (i) => { at = (i + all.length) % all.length; img.src = src(all[at]); img.alt = `${full(c)}, photo ${at + 1} of ${all.length}`; count.textContent = `Real photo ${at + 1} of ${all.length}. Drag to walk around.`; press(th, $$('button', th)[at]); };
  const th = el('div', { className: 'thumbs' }, all.map((n, i) => el('button', { type: 'button', attr: { 'aria-label': `Photo ${i + 1}` }, onclick: () => show(i) }, el('img', { src: src(n), alt: '' })))); all.forEach((n) => { new Image().src = src(n); });
  const box = el('div', { className: 'big', tabIndex: 0, on: { pointerdown: (e) => { from = e.clientX; box.setPointerCapture(e.pointerId); }, pointermove: (e) => { if (from == null || Math.abs(e.clientX - from) < 60) return; show(at + (e.clientX < from ? 1 : -1)); from = e.clientX; }, pointerup: () => { from = null; }, pointercancel: () => { from = null; }, keydown: (e) => { if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); } } }, truck('Loading the photo'), img);
  $('#walk').replaceChildren(box, el('button', { type: 'button', className: 'round turn prev', attr: { 'aria-label': 'Previous photo' }, onclick: () => show(at - 1) }, icon(IC.left)), el('button', { type: 'button', className: 'round turn next', attr: { 'aria-label': 'Next photo' }, onclick: () => show(at + 1) }, icon(IC.right)), count, th); show(0);
}
let cabinView = () => {};
function cabin(first) { // -1 is the 3D cabin, the others are photos of this car
  let at = first, pan = [50, 50], zoom = 1.15, from = null; const img = el('img', { alt: '', draggable: false }), cap = el('p', { className: 'cap' });
  const place = () => { img.style.objectPosition = `${pan[0]}% ${pan[1]}%`; img.style.transformOrigin = `${pan[0]}% ${pan[1]}%`; img.style.transform = `scale(${zoom})`; }, move = (dx, dy) => { pan = [pan[0] + dx, pan[1] + dy].map((v) => Math.min(100, Math.max(0, v))); place(); };
  const show = (i) => { at = i; const live = i < 0; box.hidden = zoomer.hidden = live; $('#cab').classList.toggle('live', live); if (th) press(th, $$('button', th)[i + (flat ? 0 : 1)]); cap.textContent = live ? (c.inside.length ? '3D cabin. Drag to look around, change the cabin colour on the side.' : '3D cabin. Drag to look around. Alif has no cabin photo of this car yet.') : `Real cabin of the ${c.name}, photo ${i + 1} of ${c.inside.length}. Drag to look around.`; if (live) return; pan = [50, 50]; img.src = pic(c, c.inside[i]); img.alt = `Cabin of the ${full(c)}, photo ${i + 1}`; place(); };
  const th = c.inside.length ? el('div', { className: 'thumbs' }, !flat && el('button', { type: 'button', className: 'three', textContent: '3D', attr: { 'aria-label': '3D cabin' }, onclick: () => show(-1) }), c.inside.map((n, i) => el('button', { type: 'button', attr: { 'aria-label': `Cabin photo ${i + 1}` }, onclick: () => show(i) }, el('img', { src: pic(c, n), alt: '' })))) : null;
  const box = el('div', { className: 'big', tabIndex: 0, on: { pointerdown: (e) => { from = [e.clientX, e.clientY]; box.setPointerCapture(e.pointerId); }, pointermove: (e) => { if (!from) return; move(-(e.clientX - from[0]) / box.clientWidth * 130, -(e.clientY - from[1]) / box.clientHeight * 130); from = [e.clientX, e.clientY]; }, pointerup: () => { from = null; }, pointercancel: () => { from = null; }, keydown: (e) => { const d = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key]; if (d) { e.preventDefault(); move(...d); } } } }, img);
  const z = (k) => { zoom = Math.min(2.8, Math.max(1, zoom + k)); place(); };
  const zoomer = el('div', { className: 'zoom' }, el('button', { type: 'button', className: 'round', attr: { 'aria-label': 'Zoom in' }, onclick: () => z(0.3) }, icon(IC.plus)), el('button', { type: 'button', className: 'round', attr: { 'aria-label': 'Zoom out' }, onclick: () => z(-0.3) }, icon(IC.minus))); $('#cab').hidden = false; $('#cab').replaceChildren(box, zoomer, cap, th || ''); show(first); cabinView = show;
}

// ---- the panel on the right: look, or build
const dots = () => { const name = el('b', { textContent: paint.name, attr: { 'aria-live': 'polite' } }), box = el('div', { className: 'dots', attr: { role: 'group', 'aria-label': 'Paint colour' } }); paints.forEach((p) => { const b = el('button', { type: 'button', attr: { 'aria-label': p.name, 'aria-pressed': p === paint }, className: p.matte ? 'matte' : '', onclick: () => { press(box, b); name.textContent = p.name; pickPaint(p); if (sitting) goOut(); else if (tab !== '3D') { tab = '3D'; drawView(); } } }); b.style.setProperty('--c', p.hex); box.append(b); }); return el('div', { className: 'group' }, el('h3', {}, 'Outside ', name), box); };
const cabins = () => el('div', { className: 'group' }, el('h3', { textContent: 'Cabin colour' }), choices(interiors, inside, (v) => { inside = v; Stage.tell({ cabin: CAB[v] }); if (sitting) cabinView(-1); }, 'Cabin colour'));
function drawPanel() {
  const p = $('#panel'), pp = priceOf(c.id); if (building) { drawBuild(p); return phoneCar(p); }
  p.replaceChildren(el('div', { className: 'name' }, el('div', {}, el('h1', { textContent: full(c) }), el('p', { textContent: c.line })), heart(c)),
    el('p', { className: 'chips' }, pill(rec.stock[c.id] || STOCK[2], rec.stock[c.id] === STOCK[0] ? 'good' : 'wait'), pill(String(c.year)), pill(c.type), pill(`${c.seats} seats`)), dots(), cabins(),
    el('div', { className: 'price' }, el('b', { textContent: pp ? birr(pp.price) : 'Price on request' }), el('span', { textContent: pp ? `${pp.text}. Your quotation has the final price.` : 'Alif sends the full price in your quotation, with shipping and clearance.' })),
    el('div', { className: 'row' }, btn('Build and get a quote', () => { building = true; remember(); drawPanel(); $('#panel').scrollIntoView({ block: 'nearest' }); $('#panel h2').focus(); }), btn('Book a test drive', () => testDrive(c), 'line'), btn('Talk to sales', () => contact(full(c)), 'line')), el('p', { className: 'fine', textContent: `Your contact: ${sellerOf(c.id)}, sales (sample name)` }),
    el('p', { className: 'fine', textContent: 'Studio model built to the published size of the car, shaped from the photos of Alif. Colours are a guide, Alif confirms what is available.' })); phoneCar(p);
}
// On a phone: the name on top, the main button always in reach at the bottom.
function phoneCar(p) {
  if (!small.matches) return; phoneBar(building ? 'Build your car' : full(c), () => (building ? $('.back', p) : $('#back')).click(), !building && heart(c));
  const go = building ? $('.wide', p) : $('.row .btn', p); p.append(el('div', { className: 'cta' }, !building && el('button', { type: 'button', className: 'square', attr: { 'aria-label': 'Talk to sales' }, onclick: () => contact(full(c)) }, icon(PI.call)), go));
}
function drawBuild(p) {
  inside ||= interiors[0]; Stage.tell({ cabin: CAB[inside] }); let sent = false; const area = el('textarea', { rows: 3, maxLength: 300, value: text, placeholder: 'Tow bar, roof box, when you need it', oninput: () => { text = area.value; } });
  const pickModel = drop({ label: 'Model', value: c.id, onchange: () => { pickCar(pickModel.value); drawPanel(); } }, cars.filter((x) => x === c || shown().includes(x)).map((x) => carItem(x)));
  const send = () => { if (sent) return; signIn(() => { if (sent) return; sent = true; const { id, no } = act.placeOrder({ carId: c.id, paint: paint.name, interior: inside, trim, note: text }); if (no) { sent = false; return toast(no); } location.href = `account.html#sent/${encodeURIComponent(id)}`; }, 'Alif needs a name for your quotation.'); };
  p.replaceChildren(el('button', { type: 'button', className: 'back', onclick: () => { building = false; remember(); drawPanel(); } }, icon(IC.left), 'Back to the car'), el('h2', { textContent: 'Build your car', tabIndex: -1 }), field('Model', pickModel),
    el('div', { className: 'group' }, el('h3', { textContent: 'Version' }), choices(c.trims, trim, (v) => { trim = v; }, 'Version')), dots(), cabins(), field('Anything else?', area), btn('Ask Alif for a quotation', send, 'wide'),
    el('p', { className: 'fine', textContent: 'This is a request, not a purchase. Nothing is ordered until you accept the quotation and Alif confirms it.' }));
}

// ---- below the car
function drawMore() {
  const s = { ...c.specs, Year: String(c.year), Type: c.type, Seats: c.seats }, posts = livePosts().filter((p) => p.carId === c.id), near = shown().filter((x) => x !== c).map((x) => [x, (x.type === c.type) * 2 + x.tags.filter((t) => c.tags.includes(t)).length]).sort((a, b) => b[1] - a[1]).slice(0, 3).map((x) => x[0]);
  $('#more').replaceChildren(el('div', { className: 'two' }, el('div', {}, el('h2', { textContent: 'Details' }), dl(s), el('p', { className: 'fine', textContent: 'Published figures for the China market version, range by the CLTC test. Alif confirms the exact car.' }), el('div', { className: 'row' }, linkBtn('Compare with another car', `find.html?a=${c.id}#compare`, 'line'))),
    el('div', {}, el('h2', { textContent: 'Real photos' }), el('div', { className: 'pics' }, [...c.walk, ...c.more, ...c.inside].slice(0, 6).map((n) => el('button', { type: 'button', attr: { 'aria-label': c.inside.includes(n) ? 'See the cabin' : 'Walk around the car' }, onclick: () => { scrollTo({ top: 0 }); if (c.inside.includes(n)) goIn(c.inside.indexOf(n)); else { if (sitting) goOut(); tab = 'Real photos'; drawView(); } } }, el('img', { src: pic(c, n), alt: '', loading: 'lazy' })))))),
  shop.warranty.live ? el('div', { className: 'part' }, el('h2', { textContent: 'Warranty' }), warrantyWords()) : '',
  posts.length ? el('div', { className: 'part' }, el('h2', { textContent: 'New from the lot' }), el('div', { className: 'posts' }, posts.map((p) => postCard(p)))) : '',
  c.clips.length ? el('div', { className: 'part' }, el('h2', { textContent: 'Filmed at Alif' }), el('div', { className: 'reel' }, c.clips.map(filmBtn))) : '',
  el('div', { className: 'part' }, el('h2', { textContent: 'Close to this one' }), el('div', { className: 'cars3' }, near.map((x) => carCard(x)))));
}

dress(); drawPanel(); drawView(); drawMore();
let seen = JSON.stringify(mediaOf(c.id)); watchers.push(() => { if (!building) drawPanel(); drawMore(); const m = JSON.stringify(mediaOf(c.id)); if (m !== seen) { seen = m; drawView(); } });
themeWatch.push(() => $('iframe.real')?.contentWindow?.postMessage({ alif: { theme: theme() } }, location.origin));
Stage.tell({ zoom: false }); if (paint.matte) Stage.tell({ finish: 'matte' });
Stage.start({ model: c.id, color: paint.hex }, (ok) => { if (!ok) { flat = true; dress(); drawView(); } });
