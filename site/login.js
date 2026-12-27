// One door for everybody: register or sign in at the top, one touch demo logins below.
const main = $('#main'), next = (() => { const n = new URLSearchParams(location.search).get('next') || ''; return /^account\.html(#[\w%./ -]*)?$/.test(n) ? n : small.matches ? 'index.html' : 'account.html'; })();
const FACE = {
  customer: 'M12 11.5a3.8 3.8 0 1 0 0-7.6 3.8 3.8 0 0 0 0 7.6zM4.5 20.5c.6-4 3.6-6 7.5-6s6.9 2 7.5 6', owner: 'M4 18h16M4.5 15L3.5 7l5 3.5L12 5l3.5 5.5 5-3.5-1 8z', manager: 'M6 4.500h12v16H6zM9 3h6v3H9zM9 12l2 2 4-4M9 17.500h6',
  sales: 'M4 5h16v11h-9l-4 4v-4H4zM8 9h8M8 12h5', showroom: 'M3 16v-3l2.5-1 2-4h8l3 4 2.5 1v3zM6.5 18.500a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.600zM17.5 18.500a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.600z', cashier: 'M3 7h18v10H3zM12 14.500a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM6 10v4M18 10v4',
  servicecash: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6', accountant: 'M5 3h14v18H5zM8 6.500h8v3H8zM8.5 13h.01M12 13h.01M15.5 13h.01M8.5 17h.01M12 17h.01M15.5 17h.01', imports: 'M3 15h18l-2.5 5h-13zM6 15V9h5v6M11 15v-4h6v4M8.5 9V5', service: 'M14.5 6.500a4 4 0 0 1 5-3l-2.5 2.5 1 2 2 .5 1-1a4 4 0 0 1-5.5 4L8 19a2.1 2.1 0 0 1-3-3l7.5-7.500a4 4 0 0 1 2-2z',
};
const asCustomer = () => { setDesk(null); location.href = next; };
function form(kind) {
  const isNew = kind === 'Register', name = el('input', { maxLength: 40, autocomplete: 'name', required: true }), phone = el('input', { type: 'tel', maxLength: 20, autocomplete: 'tel', required: true, placeholder: '0911 234 567' }), bad = el('p', { className: 'bad', attr: { role: 'alert' } });
  return el('form', { className: 'form', on: { submit: (e) => { e.preventDefault(); const no = isNew ? act.register(name.value, phone.value) : act.enter(phone.value); if (no) bad.textContent = no; else asCustomer(); } } }, el('div', { className: 'pair' }, isNew && field('Your name', name), field('Phone number', phone)), bad, el('button', { className: 'btn', textContent: isNew ? 'Register' : 'Sign in' }), el('p', { className: 'fine', textContent: 'Preview: this stays on this device and nothing is sent to Alif. At launch a code comes to your phone.' }));
}
const enter = (role) => { if (role === 'customer') { act.signIn(SAMPLE); asCustomer(); } else { setDesk(role); location.href = 'staff.html'; } };
const card = (role, title, can, who) => el('button', { type: 'button', data: { role }, onclick: () => enter(role) }, icon(FACE[role]), el('b', { textContent: title }), el('span', { textContent: can }), el('em', { textContent: `Go in as ${who}` }));
const staffCard = (k) => card(k, ROLES[k].title, ROLES[k].can, ROLES[k].name);
const slot = el('div'), show = (k) => slot.replaceChildren(form(k)); show('Register');
const now = desk ? [who(), 'staff.html'] : me ? [me, 'account.html'] : null;
function bigDoor() {
  main.append(backBtn('index.html'), el('div', { className: 'door' }, el('section', {}, el('h1', { textContent: 'Come in' }), now && el('p', { className: 'lede' }, `You are signed in as ${now[0]}. `, linkBtn('Continue', now[1], 'line small')), el('div', { className: 'seg' }, ...choices(['Register', 'Sign in'], 'Register', show, 'New here or not').childNodes), slot), el('img', { src: 'img/hero/leopard5.webp', alt: '' })),
  el('section', { id: 'demo' }, el('h2', { textContent: 'Or try the demo' }), el('p', { className: 'lede', textContent: 'Touch a person and you are in. Each one sees only what the job needs. All names and figures are samples.' }),
    el('div', { className: 'people first' }, card('customer', 'Customer', 'Orders, garage, service, trade in and chat', SAMPLE), staffCard('owner'), staffCard('manager')),
    el('h3', { className: 'sub', textContent: 'Employees' }), el('div', { className: 'people' }, Object.keys(ROLES).filter((k) => !['owner', 'manager'].includes(k)).map(staffCard))));
}
// On a phone: the welcome screen of the app, then the list of people to try.
function phoneDoor() {
  const list = location.hash === '#demo'; $('#foot')?.remove(); phoneTabs(-1); scrollTo(0, 0); phoneBar(list ? 'Try the demo' : '', () => { location.hash = ''; }); main.className = list ? 'pscreen people1' : 'pscreen welcome';
  const open = (k) => sheet(k, form(k)), line = (k, t, can) => el('button', { type: 'button', data: { role: k }, onclick: () => enter(k) }, el('span', {}, el('b', { textContent: t }), el('span', { textContent: can })), icon(IC.right));
  main.replaceChildren(...(list ? [el('p', { textContent: 'Touch a person and you are in. Each one sees only what the job needs. All names and figures are samples.' }), el('div', { className: 'people' }, line('customer', 'Customer', 'Orders, garage, service, trade in and chat'), Object.keys(ROLES).map((k) => line(k, ROLES[k].title, ROLES[k].can)))]
    : [el('img', { src: 'img/brand/line_325_2.webp', alt: 'Two Leopards from Alif driving in Addis Ababa' }), el('div', {}, el('i', { className: 'mark', attr: { role: 'img', 'aria-label': 'Alif Car Import' } }), el('a', { className: 'round', href: 'index.html', attr: { 'aria-label': 'Close, back to the cars' } }, icon(IC.close)), el('h1', { textContent: 'Beyond the showroom.' }), el('p', { textContent: 'Choose your car in 3D, follow it from China to Addis, and look after it for years.' }), now && linkBtn(`Continue as ${now[0]}`, now[1] === 'account.html' ? 'index.html' : now[1]), btn('Register', () => open('Register'), now ? 'dark' : ''), btn('Sign in', () => open('Sign in'), 'dark'), btn('Try the demo', () => { location.hash = 'demo'; }, 'dark'))]));
}
if (small.matches) { phoneDoor(); addEventListener('hashchange', phoneDoor); } else bigDoor();
if (!small.matches && location.hash === '#demo') $('#demo').scrollIntoView({ behavior: 'instant' });
