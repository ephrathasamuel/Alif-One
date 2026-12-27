// The website on a phone: the same screens as the ALIF ONE app, made of web pages. Computers never use this file's screens.
const PI = { plus: 'M12 5v14M5 12h14', wrench: 'M14.500 6.500a4 4 0 0 1 5-3l-2.500 2.500 1 2 2 .5 1-1a4 4 0 0 1-5.500 4L8 19a2.100 2.100 0 0 1-3-3l7.500-7.500a4 4 0 0 1 2-2z', parts: 'M6 3v5M6 16v5M3.500 8h5v8h-5zM12 3v3M12 14v7M9.500 6h5v8h-5zM18 3v7M18 18v3M15.500 10h5v8h-5z', shield: 'M12 3l8 3v6c0 4.500-3.500 7.500-8 9-4.500-1.500-8-4.500-8-9V6zM8.500 12l2.500 2.500 4.500-5', folder: 'M3 6h6l2 2.500h10V19H3z', help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.400-1 .9-1 1.700M12 16.700v.1', home: 'M4 11l8-7 8 7v9h-5.500v-6h-5v6H4z', explore: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.500 8.500l-2 5-5 2 2-5z', orders: 'M6 21a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM18 8a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM6 16V7a3 3 0 0 1 6 0v10a3 3 0 0 0 6 0V8', garage: 'M3 20V9l9-5 9 5v11M7 20v-8h10v8M7 16h10', more: 'M4 7h16M4 12h16M4 17h16', chat: 'M4 5h16v11H9l-5 4z', tune: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500v-5M9 19.500v-5', swap: 'M4 8h15l-4-4M20 16H5l4 4', call: 'M6 3h3.500l1.500 5-2.500 1.500a12 12 0 0 0 6 6L16 13l5 1.500V18a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5', star: 'M11 4l1.800 5.200L18 11l-5.200 1.800L11 18l-1.800-5.200L4 11l5.200-1.800zM19 3v4M17 5h4', compare: 'M9 8H3M9 8l-3-3M9 8l-3 3M15 16h6M15 16l3-3M15 16l3 3', look: 'M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z', mail: 'M3 6h18v12H3zM3 7l9 7 9-7', send: 'M4 12l16-8-6 16-3-6z', play: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM10.500 8.500v7l5-3.500z', music: 'M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zM9 18V4c1 3 4 5 8 5', camera: 'M4 8h4l1.500-2h5L16 8h4v11H4zM12 16.500a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', out: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9', down: 'M12 4v11M7 11l5 5 5-5M5 20h14', people: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c.4-3.500 3-5.500 6.500-5.500s6.100 2 6.500 5.500M16 4.500a3.300 3.300 0 0 1 0 6.200M18 15c2 .8 3.200 2.500 3.500 5' };
const YT = 'https://www.youtube.com/@alifcarimport', MAPS = 'https://www.google.com/maps/search/?api=1&query=ALIF%20CAR%20IMPORT%2C%20Addis%20Ababa%2C%20Ethiopia', out = { target: '_blank', rel: 'noopener' };

// ---- the five tabs at the bottom. at is the open one, -1 hides them, as on the inner screens of the app.
function phoneTabs(at) {
  $('.tabbar')?.remove(); root.classList.toggle('tabbed', at >= 0); if (!small.matches || at < 0) return;
  document.body.append(el('nav', { className: 'tabbar', attr: { 'aria-label': 'Tabs' } }, [['Home', 'index.html', PI.home], ['Explore', 'explore.html', PI.explore], ['Orders', 'account.html#orders', PI.orders], ['Garage', 'account.html#garage', PI.garage], ['More', 'more.html', PI.more]].map(([t, u, i], n) => el('a', { href: u, attr: { 'aria-current': n === at ? 'page' : null }, onclick: (e) => { if (n === at) { e.preventDefault(); scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); } } }, icon(i), el('span', { textContent: t })))));
}
// ---- the bar at the top of the inner screens: back, name, one action
function phoneBar(name, back, ...more) {
  $('.pbar')?.remove(); root.classList.toggle('nobar', !name); if (!small.matches || !name) return;
  $('#top').prepend(el('div', { className: 'pbar' }, el('button', { type: 'button', className: 'round', attr: { 'aria-label': 'Back' }, onclick: back }, icon(IC.left)), el('b', { textContent: name }), el('div', {}, more)));
}
const flipLook = () => $('#theme').click();
// Only the owner can switch the car that opens the page.
const switchCar = () => { const d = sheet('Which car opens the website?', el('div', { className: 'pick' }, cars.map((c) => el('button', { type: 'button', attr: { 'aria-pressed': c.id === shop.lead }, onclick: () => { d.close(); toast(staff.landing(c.id, shop.headline) || `Online. The page opens with the ${c.name}.`); } }, el('img', { src: cover(c), alt: '' }), c.name)))); d.classList.add('wide'); };
// Draws again only when something it shows has changed, so the page never jumps while you scroll.
function phonePage(parts, facts2) { const main = $('main'); main.className = 'pscreen'; main.id = 'main'; let was = ''; const draw = () => { const now = JSON.stringify(facts2()); if (now === was) return; was = now; const x = $$('.slide', main).map((s) => s.scrollLeft); main.replaceChildren(...parts().flat().filter(Boolean)); $$('.slide', main).forEach((s, i) => { s.scrollLeft = x[i] || 0; }); }; watchers.push(draw); draw(); return draw; }

const priceShort = (c) => { const p = priceOf(c.id); return p && el('span', { className: 'cost', textContent: `${birr(p.price)}${p.text.startsWith('Sample') ? ', sample' : ''}` }); };
const phoneCard = (c) => el('div', { className: 'pcard' }, el('a', { href: carUrl(c.id) }, el('span', { className: 'ph' }, el('img', { src: cover(c), alt: '', loading: 'lazy', decoding: 'async' }), el('em', { textContent: '3D' })), el('span', { className: 'in' }, el('b', { textContent: full(c) }), el('span', { textContent: facts(c) }), el('span', { className: 'st' }, pill(rec.stock[c.id] || STOCK[2], rec.stock[c.id] === STOCK[0] ? 'good' : 'wait'), priceShort(c)))), heart(c));
const heading = (t, act2, url, more = {}) => el('div', { className: 'heading' }, el('h2', { textContent: t }), act2 && el('a', { href: url, textContent: act2, ...more }));
const smallMap = (n) => { const cv = el('canvas', { attr: { 'aria-hidden': 'true' } }), d = () => cv.isConnected && routeMap(cv, n); requestAnimationFrame(d); document.fonts?.ready.then(d); themeWatch.push(d); return cv; };
const openNow = () => { const n = new Date(Date.now() + 3 * 36e5), day2 = n.getUTCDay(), h = n.getUTCHours() + n.getUTCMinutes() / 60, [a, b] = day2 ? [9, 19] : [10, 17]; return h >= a && h < b ? [`Open now, until ${b}:00`, 'good'] : [`Closed now, opens ${h < a ? `today at ${a}:00` : `tomorrow at ${day2 === 6 ? 10 : 9}:00`}`, '']; };

// The live 3D car of the home page. It sits in its own box and scrolls away with the page. It draws only while it is
// touched, so scrolling stays smooth. A picture of the same car is there from the first moment.
function phoneStage() {
  let lead = '', paint = paints[0], live = false; const name = el('b', { textContent: paint.name, attr: { 'aria-live': 'polite' } });
  const box = el('div', { id: 'stage' }, el('div', { id: 'word', attr: { 'aria-hidden': 'true' } }, el('span')), el('div', { id: 'still' }, el('img', { alt: '' })), el('canvas', { id: 'c', tabIndex: 0, attr: { 'aria-label': '3D model, swipe to turn it, two fingers to zoom' } }), el('div', { id: 'labels' }), el('div', { id: 'load' }, truck('Loading the 3D car')));
  const dots = el('div', { className: 'dots', attr: { role: 'group', 'aria-label': 'Paint colour' } }, paints.map((p) => { const b = el('button', { type: 'button', className: p.matte ? 'matte' : '', attr: { 'aria-label': p.name, 'aria-pressed': p === paint }, onclick: () => { paint = p; press(dots, b); name.textContent = p.name; Stage.tell({ color: p.hex, finish: p.matte ? 'matte' : 'gloss' }); } }); b.style.setProperty('--c', p.hex); return b; }));
  const under = el('div', { className: 'under' }, dots, el('p', {}, name, ' Swipe to turn, pinch to zoom'));
  const show = () => { const c = car(shop.lead); if (c.id !== lead) { lead = c.id; const w = $('#word', box); $('span', w).textContent = c.name; w.style.setProperty('--n', Math.max(7, c.name.length)); if (live) Stage.tell({ model: lead }); } if (box.isConnected) poster(lead); };
  const start = () => { if (live) return; live = true; Stage.tell({ zoom: false, ring: false }); Stage.start({ model: lead, color: paint.hex, auto: 0 }, (ok) => { if (!ok) under.hidden = true; }); };
  themeWatch.push(show); addEventListener('resize', show);
  new IntersectionObserver(([e]) => Stage.tell({ pause: !e.isIntersecting })).observe(box);
  // After the page itself is ready, and not in the middle of a scroll
  let quiet = 0; const later = () => { clearTimeout(quiet); if (!live) quiet = setTimeout(start, 250); }; addEventListener('scroll', later, { passive: true }); document.readyState === 'complete' ? later() : addEventListener('load', later); box.addEventListener('pointerdown', start, { once: true });
  return { box, dots: under, show, url: (hash = '') => carUrl(lead, paint === paints[0] ? {} : { paint: paint.name }) + hash };
}
// ---- Home
function phoneHome() {
  if (location.hash === '#cars') return location.replace('explore.html');
  $('#foot').remove(); $('#drive').remove(); phoneBar(''); phoneTabs(0); const three = phoneStage(), to3d = (hash, more, ...kids) => el('a', { ...more, href: carUrl(shop.lead) + hash, onclick: (e) => { e.currentTarget.href = three.url(hash); } }, kids);
  phonePage(() => { requestAnimationFrame(three.show);
    const lead = car(shop.lead), leo = lead.name.startsWith('Leopard'), o = me && !desk ? mine.orders() : [], on = o.find((x) => isOpen(x) && x.status === 'confirmed') || o.find(isOpen), here = shown().filter((c) => rec.stock[c.id] === STOCK[0]), list = here.length ? here : shown(), posts = livePosts().slice(0, 6), n = me ? mine.unread() : 0, [open, tone2] = openNow();
    return [
      el('section', { className: 'front' },
        el('div', { className: 'over' }, el('i', { className: 'mark', attr: { role: 'img', 'aria-label': 'Alif Car Import' } }), desk ? el('a', { className: 'chip', href: 'staff.html', textContent: 'My desk' }) : me ? [el('a', { className: 'round', href: 'account.html#chat', attr: { 'aria-label': 'Chat with sales' } }, icon(PI.chat)), el('a', { className: 'round', href: 'account.html#alerts', attr: { 'aria-label': n ? `Alerts, ${n} new` : 'Alerts' } }, icon(IC.bell), n > 0 && el('i', { textContent: String(n) }))] : el('a', { className: 'chip', href: 'login.html', textContent: 'Sign in' })),
        el('h1', { textContent: shop.headline || (me && !desk ? `Hello ${me.split(' ')[0]},\nmeet the ${lead.name}.` : `The ${leo ? 'Leopard' : lead.name} has landed in Addis.`) }), three.box, three.dots, el('div', { className: 'pair2' }, to3d('', { className: 'btn' }, 'See it up close'), el('a', { className: 'btn line', href: 'find.html', textContent: 'Help me choose' })), may() && btn('Switch this car', switchCar, 'line small')),
      el('a', { className: 'track', href: on ? `account.html#order/${encodeURIComponent(on.id)}` : 'account.html#orders' }, smallMap(on ? SAIL[step(on)] : 0.5), el('span', {}, el('span', {}, el('b', { textContent: on ? full(car(on.carId)) : 'From Shenzhen to your street' }), on ? pill(orderText(on), tone(on)) : el('small', { textContent: 'Follow every step of your car here.' })), on && el('small', { textContent: `${step(on) + 1} of 7` }), icon(IC.right))),
      el('div', { className: 'quick3' }, to3d('#build', {}, icon(PI.tune), 'Order a car'), el('a', { href: 'account.html#tradein' }, icon(PI.swap), 'Trade in'), el('button', { type: 'button', onclick: () => contact() }, icon(PI.call), 'Call sales')),
      posts.length > 0 && [heading('New on the lot'), el('div', { className: 'slide' }, posts.map((p) => el('button', { type: 'button', className: 'pcard', onclick: () => openPost(p) }, el('span', { className: 'ph' }, el('img', { src: photoSrc(p.photos[0]), alt: '', loading: 'lazy', decoding: 'async' })), el('span', { className: 'in' }, el('b', { textContent: p.name }), el('span', { textContent: `${p.price ? birr(p.price) : 'Price on request'}${p.sample ? ', sample' : ''}` })))))],
      heading(here.length ? 'In the showroom now' : 'Cars at Alif', 'All cars', 'explore.html'), el('div', { className: 'slide' }, list.map(phoneCard)),
      heading('Filmed at Alif', 'YouTube', YT, out), el('div', { className: 'slide films' }, [...cars.flatMap((c) => c.clips), ...other].map(filmBtn)),
      heading('Visit'), el('section', { id: 'visit', className: 'place' }, el('a', { href: MAPS, ...out }, el('img', { src: 'img/brand/sign.webp', alt: 'The lit sign of Alif Car Import at night', loading: 'lazy', decoding: 'async' }), el('span', {}, el('b', { textContent: 'Meskel Flower, by Dreamliner Hotel, in front of Zemen Bank, Addis Ababa' }), el('small', { textContent: HOURS }), pill(open, tone2)))),
      el('button', { type: 'button', className: 'getapp', onclick: getApp }, icon(PI.down), el('span', {}, el('b', { textContent: 'Download the app' }), el('small', { textContent: 'ALIF ONE for your phone' })), icon(IC.right)),
      el('p', { className: 'fine', textContent: 'Demo with sample customers and prices. Nothing you type is sent to Alif.' }),
    ];
  }, () => [me, desk, shop.lead, shop.headline, shop.info, shop.posts, rec.stock, rec.saved, me && [mine.orders(), mine.unread()], openNow()]);
  if (location.hash === '#visit') $('#visit').scrollIntoView();
}

// ---- Explore
function phoneExplore() {
  if (!small.matches) return location.replace('index.html#cars'); phoneBar(''); phoneTabs(1);
  const F = { All: () => true, Leopard: (c) => c.name.startsWith('Leopard'), Electric: (c) => c.type === 'Electric', Hybrid: (c) => c.type === 'Hybrid', 'Seven seats': (c) => c.seats.includes('7'), 'In the showroom': (c) => rec.stock[c.id] === STOCK[0], Saved: (c) => isSaved(c.id) }, ask1 = new URLSearchParams(location.search).get('show'); let pick = F[ask1] ? ask1 : 'All';
  const list = el('div', { className: 'cards' }), box = el('input', { type: 'search', placeholder: 'Search a model', attr: { 'aria-label': 'Search a model' }, oninput: () => draw() }), chips = choices(Object.keys(F), pick, (k) => { pick = k; history.replaceState(null, '', k === 'All' ? 'explore.html' : `explore.html?show=${encodeURIComponent(k)}`); draw(); }, 'Filter the cars'), ad = el('a', { className: 'unsure', href: 'find.html' }, el('span', {}, el('b', { textContent: 'Not sure which one?' }), el('span', { textContent: 'Say what you need in your own words.' })), icon(IC.right)); let was = '';
  const draw = () => { const q = box.value.trim().toLowerCase(), l = shown().filter((c) => F[pick](c) && `${full(c)} ${c.type}`.toLowerCase().includes(q)), now = JSON.stringify([pick, q, l.map((c) => c.id), rec.stock, shop.info, shop.posts, me]); if (now === was) return; was = now; ad.hidden = pick !== 'All' || !!q; list.replaceChildren(...(l.length ? l.map(phoneCard) : [empty('No car here', pick === 'Saved' ? 'Tap the heart on a car to keep it here.' : 'Try another word, or ask Alif to source it for you.', btn('Show all cars', () => { box.value = ''; $('button', chips).click(); draw(); }, 'line'))])); };
  $('main').append(el('div', { className: 'ptitle' }, el('h1', { textContent: 'Explore' }), el('a', { href: 'find.html#compare' }, icon(PI.compare), 'Compare')), el('label', { className: 'search' }, icon(PI.search), box), el('div', { className: 'chipline' }, chips), ad, list); watchers.push(draw); draw();
}

// ---- More
function phoneMore() {
  if (!small.matches) return location.replace('index.html'); phoneBar(''); phoneTabs(4);
  const row = (i, t, url, note, more = {}) => el(typeof url === 'string' ? 'a' : 'button', { ...(typeof url === 'string' ? { href: url } : { type: 'button', onclick: url }), ...more }, icon(i), el('span', {}, el('b', { textContent: t }), note && el('small', { textContent: note })), icon(IC.right)), line = () => el('hr');
  const look = () => { const b = choices(['Dark', 'Light'], theme() === 'light' ? 'Light' : 'Dark', (k) => { if ((k === 'Light') !== (theme() === 'light')) flipLook(); }, 'Look'); b.classList.add('seg'); return b; };
  phonePage(() => { const n = me ? mine.unread() : 0, name = desk ? who() : me; return [
    name ? el('div', { className: 'whoami' }, el('i', { textContent: name[0].toUpperCase() }), el('div', {}, el('h1', { textContent: name }), el('p', { textContent: desk ? ROLES[desk].title : me === SAMPLE ? 'Sample account' : 'Account on this device' }))) : el('div', { className: 'whoami out' }, el('div', {}, el('h1', { textContent: 'Welcome' }), el('p', { textContent: 'Sign in to follow your car, your garage and your chat.' }), el('div', { className: 'pair2' }, linkBtn('Sign in', 'login.html'), linkBtn('Try the demo', 'login.html#demo', 'line')))), line(),
    el('div', { className: 'looks' }, icon(PI.look), el('b', { textContent: 'Look' }), look()), line(),
    el('div', { className: 'menu' }, desk && row(PI.people, 'My desk', 'staff.html'), row(PI.swap, 'Trade in and upgrade', 'account.html#tradein'), row(PI.star, 'Car advisor', 'find.html'), row(PI.compare, 'Compare cars', 'find.html#compare'), row(IC.heart, 'Saved cars', 'explore.html?show=Saved'), row(IC.bell, 'Alerts', 'account.html#alerts', n ? `${n} new` : '')), line(),
    el('div', { className: 'menu' }, row(PI.chat, 'Chat with sales', 'account.html#chat'), row(PI.call, 'Call or visit', () => contact(), '+251 976 011 111'), row(PI.mail, 'Email', 'mailto:info@alifcar.com', 'info@alifcar.com')), line(),
    el('div', { className: 'menu' }, row(PI.send, 'Telegram', 'https://t.me/Alif_Car_Import', '', out), row(PI.play, 'YouTube', YT, '', out), row(PI.music, 'TikTok', 'https://www.tiktok.com/@alif_car_import', '', out), row(PI.camera, 'Instagram', 'https://www.instagram.com/alif_car_import', '', out), row(PI.down, 'Download the app', getApp)), line(),
    el('div', { className: 'menu' }, name ? row(PI.out, 'Sign out', () => { desk ? setDesk(null) : act.signOut(); location.href = 'index.html'; }) : row(PI.people, 'Staff and owner', 'login.html#demo')),
    el('p', { className: 'fine', textContent: 'Preview. Orders, prices and staff names are samples. Photos, videos and contact details come from Alif Car Import.' })]; }, () => [me, desk, me && mine.unread()]);
}
if (small.matches) root.classList.add('isphone');
// Turning the phone or making the window wide changes the kind of page, once the new size has settled and nothing is half written.
const born = small.matches; let settle = 0;
small.addEventListener?.('change', () => { clearTimeout(settle); settle = setTimeout(() => { if (small.matches !== born && !$('dialog[open]') && !$$('input,textarea').some((i) => i.value !== i.defaultValue)) location.reload(); }, 500); });
