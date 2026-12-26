part of 'store.dart';

typedef Rec = Map<String, dynamic>;

const payMethods = ['Bank transfer', 'Cash', 'Telebirr', 'Cheque'];
const sellers = ['Selam T.', 'Robel A.', 'Tsion M.']; // sample names
const leadStates = ['New', 'Contacted', 'Interested', 'Lost'];
const visitEnds = ['Wants a quotation', 'Test drive booked', 'Comes back later', 'Just looking'];

/// Which requests a desk works on. Desks that are not here see every kind.
const deskNeeds = {
  Desk.service: ['Service', 'Spare parts', 'Warranty', 'Support', 'Trade in'],
  Desk.sales: ['Test drive', 'Trade in'],
  Desk.showroom: ['Test drive'],
};

/// Ethiopian mobile numbers, written in one way. Empty when it is not one.
String tidyPhone(String v) {
  final d = v.replaceAll(RegExp(r'[^\d]'), '').replaceFirst(RegExp('^251'), '').replaceFirst(RegExp('^0'), '');
  return RegExp(r'^[79]\d{8}$').hasMatch(d) ? '+251$d' : '';
}

/// The parts of the warranty text: key, title, what to write.
const warrantyParts = [('covered', 'What is covered', 'Which parts Alif repairs without cost'), ('time', 'For how long', 'Years or kilometres, whichever comes first'), ('battery', 'Battery', 'Years, kilometres and the lowest capacity'), ('not', 'What is not covered', 'Tyres, accidents, water damage'), ('claim', 'How to ask for help', 'Whom to call, what to bring')];

typedef Lead = ({String name, String text, DateTime at, String phone, String state, String seller, String note});

String _cut(String v, int n) { final t = v.trim(); return t.length > n ? t.substring(0, n) : t; }

/// The second record, shared with the website: landing page choice, posts, visitors,
/// bills, payments and the diary. Same rules as `staff` in site/core.js.
extension ShopRules on Store {
  List<Rec> _rows(String k) => (shop[k] as List).cast<Rec>();
  List<Rec> _newest(String k) => _rows(k).toList()..sort((a, b) => (b['at'] as String).compareTo(a['at']));
  Rec? _row(String k, String id) => _rows(k).where((r) => r['id'] == id).firstOrNull;
  void _put(String k, Rec r) => (shop[k] as List).add(r);
  String _shopId(String p) => '$p ${shop['n'] = (shop['n'] as int) + 1}';
  String get _iso => now().toIso8601String();
  String get _name => deskPerson[desk]!;
  void _diary(String text) { final l = shop['log'] as List; l.add(<String, dynamic>{'text': text, 'by': _who, 'at': _iso}); if (l.length > 200) l.removeAt(0); }

  Car get lead => carById(shop['lead']);
  String get headline => shop['headline'];
  List<Rec> get posts => _newest('posts');
  List<Rec> get livePosts => posts.where((p) => p['state'] == 'live').toList();
  List<Rec> get postsToSee => livePosts.where((p) => p['review'] == 'new').toList();
  List<Rec> get heldPosts => posts.where((p) => p['state'] == 'held').toList();
  List<Rec> get payments => _newest('payments');
  List<Rec> get bills => _newest('bills');
  List<Rec> get openBills => bills.where((b) => !billPaid(b['id'])).toList();
  List<Rec> get visits => _newest('visits');
  List<Rec> get walkIns => visits.where((v) => v['state'] == 'waiting').toList();
  List<Rec> get diary => _rows('log');
  bool billPaid(String id) => _rows('payments').any((p) => p['billId'] == id);
  int paid(String orderId) => _rows('payments').where((p) => p['orderId'] == orderId).fold(0, (n, p) => n + (p['amount'] as int));
  List<Order> get owing => orders.where((o) => (o.status == OrderStatus.accepted || o.status == OrderStatus.confirmed) && (o.price ?? 0) > paid(o.id)).toList();
  int get owedAll => owing.fold(0, (n, o) => n + o.price! - paid(o.id)) + openBills.fold(0, (n, b) => n + (b['amount'] as int));
  String payFor(Rec p) => _row('bills', p['billId'] ?? '')?['what'] ?? order(p['orderId'])?.car.full ?? '';
  bool handles(Ticket t) => deskNeeds[desk]?.contains(t.type) ?? true;

  // ---- cars: price, photos, who sells it, and whether visitors see it ----
  Rec info(String carId) => (shop['info'][carId] as Rec?) ?? const {};
  String sellerOf(String? carId) => info(carId ?? '')['contact'] ?? sellers.first;
  bool hidden(String carId) => info(carId)['hidden'] == true;
  List<Car> get shown => [for (final c in cars) if (!hidden(c.id)) c];
  List<String> extraPhotos(String carId) => List<String>.from(info(carId)['photos'] ?? const []);
  (int, String)? priceOf(String carId) {
    if (info(carId)['price'] != null) return (info(carId)['price'], 'Price by Alif');
    final p = livePosts.where((p) => p['carId'] == carId && p['price'] != null).firstOrNull;
    return p == null ? null : (p['price'], '${p['sample'] == true ? 'Sample price, f' : 'F'}rom a post by Alif, ${ago(DateTime.parse(p['at'])).toLowerCase()}');
  }

  Rec media(String carId) => (shop['media'][carId] as Rec?) ?? const {};
  Rec get warranty => shop['warranty'];
  Rec? get liveWarranty => warranty['live'];
  bool get sampleWarranty => (warranty['draft'] as Rec).values.any((x) => '$x'.toLowerCase().startsWith('sample'));

  String? setPrices(Map<String, int?> list) {
    if (!may({Desk.sales, Desk.manager})) return 'Only sales, the manager or the owner set prices.';
    final l = {for (final e in list.entries) if (cars.any((c) => c.id == e.key) && info(e.key)['price'] != e.value) e.key: e.value};
    if (l.values.any((p) => p != null && p <= 0)) return 'Write each price in birr, or leave it empty.';
    if (l.isEmpty) return 'Nothing has changed.';
    for (final MapEntry(key: id, value: p) in l.entries) {
      shop['info'][id] = <String, dynamic>{'contact': sellerOf(id), 'hidden': false, 'photos': [], ...info(id), 'price': p};
      _diary('${carById(id).full}: ${p == null ? 'price on request' : birr(p)}');
    }
    _done();
    return null;
  }

  // ---- warranty: a draft by staff, online only after the owner approved it ----
  String? writeWarranty(Map<String, String> words) {
    if (!may({Desk.service, Desk.manager})) return 'Only the service desk, the manager or the owner write the warranty.';
    final d = <String, dynamic>{for (final (k, _, _) in warrantyParts) k: _cut(words[k] ?? '', 500)};
    if (d['covered'] == '' || d['time'] == '') return 'Write at least what is covered and for how long.';
    warranty.addAll({'draft': d, 'by': _name, 'at': _iso});
    _diary('Wrote the warranty text');
    _done();
    return null;
  }

  String? approveWarranty(bool yes) {
    if (!may({})) return 'Only the owner approves the warranty.';
    if (!yes) {
      if (liveWarranty == null) return 'It is not online.';
      warranty.addAll({'live': null, 'ok': '', 'okAt': ''});
      _diary('Took the warranty offline');
    } else {
      final Rec d = warranty['draft'];
      if (d['covered'] == '' || d['time'] == '') return 'Write at least what is covered and for how long.';
      if (sampleWarranty) return 'Replace the sample words first. Visitors would take them as a promise.';
      warranty.addAll({'live': <String, dynamic>{...d}, 'ok': _name, 'okAt': _iso});
      _diary('Approved the warranty text');
    }
    _done();
    return null;
  }

  /// Saves the record as it is, so the page for scans finds it.
  void keepShop() => _done();

  /// What the owner published with the website. It replaces older words, prices and photos on this device, never orders or chats. Same as news() in site/core.js.
  void _news() {
    try {
      final Rec? n = jsonDecode(publishedNews() ?? 'null');
      if (n == null || (n['stamp'] as String).compareTo(shop['stamp'] ?? '') <= 0 || !cars.any((c) => c.id == n['lead'])) return;
      String key(dynamic p) => '${p['id']}${p['at']}';
      final fresh = n['posts'] as List, had = {for (final p in fresh) key(p)};
      for (final k in ['info', 'lead', 'headline', 'warranty', 'stamp']) { shop[k] = n[k]; }
      shop['media'] = <String, dynamic>{for (final e in (n['media'] as Rec).entries) e.key: <String, dynamic>{...e.value as Rec, 'published': true}};
      shop['posts'] = [for (final p in shop['posts'] as List) if (p['sample'] != true && !had.contains(key(p))) p, ...fresh];
      stock.addAll(Map<String, String>.from(n['stock']));
    } catch (_) {} // a damaged update must never stop the app
  }

  String? setInfo(String carId, {int? price, required String contact, bool hide = false, List<String> photos = const []}) {
    if (!may({Desk.showroom, Desk.sales, Desk.manager})) return 'Your desk cannot change the cars.';
    if (!cars.any((c) => c.id == carId)) return 'Choose a car.';
    if (price != null && price <= 0) return 'Write the price in birr, or leave it empty.';
    if (!sellers.contains(contact)) return 'Choose who sells this car.';
    if (hide && shop['lead'] == carId) return 'This car opens the landing page. The owner has to choose another one first.';
    shop['info'][carId] = <String, dynamic>{'price': price, 'contact': contact, 'hidden': hide, 'photos': photos.take(6).toList()};
    _diary('${carById(carId).full}: ${hide ? 'hidden' : 'shown'}, ${price == null ? 'price on request' : birr(price)}, sold by $contact');
    _done();
    return null;
  }

  // ---- leads: everybody who may still buy ----
  List<Lead> get leads {
    final m = <String, ({List<String> text, List<DateTime> at, List<String> car, List<String> phone})>{};
    void add(String name, String text, DateTime at, [String car = '', String phone = '']) {
      final l = m.putIfAbsent(name, () => (text: [], at: [], car: [], phone: []));
      l.text.add(text); l.at.add(at);
      if (car.isNotEmpty) l.car.add(car);
      if (phone.isNotEmpty) l.phone.add(phone);
    }
    for (final o in orders) { if (o.status != OrderStatus.confirmed) add(o.customer, '${switch (o.status) { OrderStatus.sent => 'Asked for a price', OrderStatus.quoted => 'Has a quotation', OrderStatus.accepted => 'Accepted the price', _ => 'Declined the price' }}: ${o.car.full}', o.created, o.carId); }
    for (final t in tickets) { if ((t.type == 'Test drive' || t.type == 'Trade in') && t.status != TicketStatus.closed) add(t.customer, '${t.type}: ${t.title}', t.created, t.upgradeId ?? ''); }
    for (final v in _rows('visits')) { if (v['end'] != 'Just looking') add(v['name'], v['end'] == '' ? 'In the showroom now' : v['end'], DateTime.parse(v['at']), v['carId'], v['phone']); }
    for (final c in chat) { if (c.by.isEmpty && !orders.any((o) => o.customer == c.customer && o.status == OrderStatus.confirmed) && !(m[c.customer]?.text.contains('Wrote in the chat') ?? false)) add(c.customer, 'Wrote in the chat', c.at); }
    return [for (final MapEntry(key: name, value: l) in m.entries) () { final Rec s = shop['leads'][name] ?? const <String, dynamic>{}; return (name: name, text: l.text.join('. '), at: l.at.reduce((a, b) => a.isAfter(b) ? a : b), phone: l.phone.firstOrNull ?? (_rows('people').where((p) => p['name'] == name).firstOrNull?['phone'] ?? '') as String, state: (s['state'] ?? 'New') as String, seller: (s['seller'] ?? sellerOf(l.car.firstOrNull)) as String, note: (s['note'] ?? '') as String); }()]
      ..sort((a, b) => a.state != b.state ? leadStates.indexOf(a.state) - leadStates.indexOf(b.state) : b.at.compareTo(a.at));
  }

  String? setLead(String name, String state, String seller, String text) {
    if (!may({Desk.sales, Desk.manager})) return 'Only sales follows leads.';
    if (!leads.any((l) => l.name == name)) return 'This lead is gone.';
    if (!leadStates.contains(state) || !sellers.contains(seller)) return 'Choose a state and a person.';
    shop['leads'][name] = <String, dynamic>{'state': state, 'seller': seller, 'note': _cut(text, 200)};
    _diary('Lead $name: ${state.toLowerCase()}, with $seller');
    _done();
    return null;
  }

  // ---- times for service and test drives ----
  DateTime? slot(String ticketId) => DateTime.tryParse(shop['slots'][ticketId] ?? '');
  String slotText(String ticketId) { final d = slot(ticketId); return d == null ? '' : '${const ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][d.weekday - 1]} ${day(d)}, ${'${d.hour}'.padLeft(2, '0')}:${'${d.minute}'.padLeft(2, '0')}'; }
  String? setSlot(String id, DateTime at) {
    if (!may({Desk.service, Desk.sales, Desk.showroom, Desk.manager})) return 'Your desk cannot set times.';
    final t = ticket(id);
    if (t == null || !const ['Service', 'Test drive'].contains(t.type)) return 'Only service and test drives have a time.';
    if (!handles(t)) return 'This request belongs to another desk.';
    if (t.status == TicketStatus.closed) return 'This request is closed.';
    if (t.assignee == null) return 'Take the request first.';
    if (!at.isAfter(now())) return 'Choose a time in the future.';
    shop['slots'][id] = at.toIso8601String();
    _log('Time set: ${slotText(id)}', id);
    _tell(t.customer, 'Your time is set', '${t.type}: ${slotText(id)}.', id);
    _done();
    return null;
  }

  // ---- register and sign in, one list of people for the website and the app ----
  String? register(String name, String phone) {
    final n = name.trim().replaceAll(RegExp(r'\s+'), ' '), t = tidyPhone(phone);
    if (n.length < 2) return 'Write your name.';
    if (t.isEmpty) return 'Write a phone number, for example 0911 234 567.';
    if (sampleNames.contains(n.toLowerCase()) || _rows('people').any((p) => (p['name'] as String).toLowerCase() == n.toLowerCase())) return 'This name is taken here. Add your second name, or sign in.';
    if (_rows('people').any((p) => p['phone'] == t)) return 'This number has an account. Use sign in instead.';
    _put('people', {'name': n, 'phone': t, 'at': _iso});
    signIn(n);
    return null;
  }

  String? enter(String phone) {
    final t = tidyPhone(phone), p = _rows('people').where((x) => t.isNotEmpty && x['phone'] == t).firstOrNull;
    if (p == null) return 'No account with this number on this device. Register first.';
    signIn(p['name']);
    return null;
  }

  // ---- owner ----
  String? setLanding(String carId, String text) {
    if (!may({})) return 'Only the owner chooses the landing page.';
    if (!cars.any((c) => c.id == carId)) return 'Choose a car first.';
    shop['lead'] = carId; shop['headline'] = _cut(text, 60);
    _diary('Landing page now leads with ${lead.full}');
    _done();
    return null;
  }

  String? review(String id, String what) {
    if (!may({})) return 'Only the owner reviews posts.';
    final p = _row('posts', id);
    if (p == null) return 'This post no longer exists.';
    p['review'] = 'ok';
    p['state'] = switch (what) { 'hold' => 'held', 'draft' => 'draft', 'live' => 'live', _ => p['state'] };
    _diary('${const {'ok': 'Said okay to', 'hold': 'Held back', 'draft': 'Moved to drafts', 'live': 'Put back online'}[what]}: ${p['name']}, by ${p['by']}');
    _done();
    return null;
  }

  // ---- posts, open to everybody at Alif ----
  String? post({String? id, String carId = '', required String name, int? price, String text = '', required List<String> photos, bool draft = false}) {
    if (desk == null) return 'Sign in first.';
    if (photos.isEmpty) return 'Add at least one photo.';
    if (price != null && price <= 0) return 'Write the price in birr, or leave it empty.';
    if (name.trim().isEmpty) return 'Choose the car, or write its name.';
    final old = id == null ? null : _row('posts', id), owner = desk == Desk.owner, state = draft ? 'draft' : 'live';
    if (id != null && old == null) return 'This post no longer exists.';
    if (old != null && !owner && old['by'] != _name) return 'You can only edit your own posts.';
    if (old?['state'] == 'held' && !owner) return 'The owner is holding this post.';
    final data = <String, dynamic>{'carId': carId, 'name': _cut(name, 60), 'text': _cut(text, 400), 'price': price, 'photos': photos.take(6).toList(), 'state': state, 'review': owner || draft ? 'ok' : 'new'};
    final cost = price == null ? '' : ', ${birr(price)}';
    if (old != null) {
      old.addAll({...data, 'sample': false, 'edited': _iso, 'last': _name});
      _diary('${draft ? 'Saved as a draft' : 'Edited and posted'}: ${data['name']}$cost');
    } else {
      _put('posts', {'id': _shopId('P'), 'by': _name, 'role': desk!.name, 'at': _iso, ...data});
      _diary('${draft ? 'Saved a draft' : 'Posted'}: ${data['name']}${price == null ? ', no price' : cost}');
    }
    _done();
    return null;
  }

  String? removePost(String id) {
    final p = _row('posts', id);
    if (p == null) return 'This post no longer exists.';
    if (desk != Desk.owner && !(desk != null && p['by'] == _name && p['state'] == 'draft')) return 'Only the owner can remove a post.';
    (shop['posts'] as List).remove(p);
    _diary('Removed: ${p['name']}, by ${p['by']}');
    _done();
    return null;
  }

  // ---- manager and showroom ----
  String? assign(String id, String person) {
    if (!may({Desk.manager})) return 'Only the manager gives out work.';
    final t = ticket(id);
    if (t == null || !deskPerson.containsValue(person)) return 'Choose a request and a person.';
    if (t.status == TicketStatus.closed) return 'This request is closed.';
    if (t.assignee == person) return '$person has it already.';
    t.assignee = person;
    if (t.status == TicketStatus.sent) t.status = TicketStatus.assigned;
    _log('${t.type} given to $person', id);
    _tell(t.customer, 'Your request has an owner', '$person at Alif is looking at: ${t.title}.', id);
    _done();
    return null;
  }

  String? visit(String name, {String phone = '', String carId = ''}) {
    if (!may({Desk.showroom, Desk.sales, Desk.manager})) return 'Only the showroom writes down visitors.';
    if (name.trim().length < 2) return 'Write the name of the visitor.';
    _put('visits', {'id': _shopId('VS'), 'name': _cut(name, 40), 'phone': _cut(phone, 20), 'carId': carId, 'at': _iso, 'by': _name, 'state': 'waiting', 'with': '', 'end': ''});
    _diary('Visitor: ${_cut(name, 40)}${carId.isEmpty ? '' : ', looking at the ${carById(carId).name}'}');
    _done();
    return null;
  }

  String? meet(String id) {
    if (!may({Desk.sales, Desk.manager})) return 'Only sales takes visitors.';
    final v = _row('visits', id);
    if (v == null || v['state'] != 'waiting') return 'Somebody is with this visitor already.';
    v['state'] = 'with'; v['with'] = _name;
    _diary('Went to visitor ${v['name']}');
    _done();
    return null;
  }

  String? leave(String id, String end) {
    if (!may({Desk.sales, Desk.showroom, Desk.manager})) return 'Only sales and the showroom can do this.';
    final v = _row('visits', id);
    if (v == null || v['state'] == 'left') return 'This visit is finished already.';
    v['state'] = 'left'; v['end'] = end; v['out'] = _iso;
    _diary('Visitor ${v['name']}: ${end.toLowerCase()}');
    _done();
    return null;
  }

  // ---- money ----
  /// Returns the new payment, or why not.
  (Rec?, String?) pay(String orderId, int? amount, String method, String slip) {
    if (!may({Desk.cashier})) return (null, 'Only the car cashier takes payments for cars.');
    final o = order(orderId);
    if (o == null || o.price == null) return (null, 'Choose an order with a price.');
    if (o.status != OrderStatus.accepted && o.status != OrderStatus.confirmed) return (null, 'The customer has not accepted the quotation yet.');
    if (amount == null || amount <= 0) return (null, 'Enter the amount in birr.');
    final left = o.price! - paid(orderId);
    if (amount > left) return (null, left > 0 ? 'Only ${birr(left)} is still open on this order.' : 'This order is fully paid.');
    if (!payMethods.contains(method)) return (null, 'Choose how it was paid.');
    final p = <String, dynamic>{'id': _shopId('PM'), 'orderId': orderId, 'customer': o.customer, 'amount': amount, 'method': method, 'slip': _cut(slip, 40), 'by': _name, 'at': _iso, 'checked': ''};
    _put('payments', p);
    _log('Payment received: ${birr(amount)}, ${method.toLowerCase()}', orderId);
    _tell(o.customer, 'Payment received', '${birr(amount)} for your ${o.car.full}. Thank you.', orderId);
    _diary('Took ${birr(amount)} for $orderId');
    _done();
    return (p, null);
  }

  String? checkPay(String id) {
    if (!may({Desk.accountant})) return 'Only the accountant checks payments.';
    final p = _row('payments', id);
    if (p == null) return 'This payment no longer exists.';
    if (p['checked'] != '') return 'Already checked.';
    if (p['by'] == _name) return 'Someone else has to check this payment.';
    p['checked'] = _name;
    _diary('Checked payment $id, ${birr(p['amount'])}');
    _done();
    return null;
  }

  String? bill({String ticketId = '', String customer = '', required String what, int? amount}) {
    if (!may({Desk.service, Desk.manager})) return 'Only the service desk writes bills.';
    final who = _cut(ticketId.isEmpty ? customer : ticket(ticketId)?.customer ?? customer, 40), w = _cut(what, 80);
    if (who.length < 2) return 'Write the name of the customer.';
    if (w.isEmpty) return 'Write what was done or sold.';
    if (amount == null || amount <= 0) return 'Write the amount in birr.';
    _put('bills', {'id': _shopId('BL'), 'ticketId': ticketId, 'customer': who, 'what': w, 'amount': amount, 'by': _name, 'at': _iso});
    _diary('Bill for $who: $w, ${birr(amount)}');
    if (ticketId.isNotEmpty) _tell(who, 'Your bill is ready', '$w, ${birr(amount)}. Pay at the service cashier.', ticketId);
    _done();
    return null;
  }

  (Rec?, String?) collect(String billId, String method, String slip) {
    if (!may({Desk.servicecash})) return (null, 'Only the service cashier collects these bills.');
    final b = _row('bills', billId);
    if (b == null) return (null, 'Choose a bill.');
    if (billPaid(billId)) return (null, 'This bill is paid already.');
    if (!payMethods.contains(method)) return (null, 'Choose how it was paid.');
    final p = <String, dynamic>{'id': _shopId('PM'), 'orderId': '', 'billId': billId, 'customer': b['customer'], 'amount': b['amount'], 'method': method, 'slip': _cut(slip, 40), 'by': _name, 'at': _iso, 'checked': ''};
    _put('payments', p);
    if (b['ticketId'] != '') _tell(b['customer'], 'Payment received', '${birr(b['amount'])} for ${b['what']}. Thank you.', b['ticketId']);
    _diary('Collected ${birr(b['amount'])} for bill $billId');
    _done();
    return (p, null);
  }
}

bool _goodShop(dynamic s) => s is Map && ['posts', 'payments', 'bills', 'visits', 'people', 'log'].every((k) => s[k] is List) && s['n'] is int && s['headline'] is String && cars.any((c) => c.id == s['lead']);

Rec _seedWarranty() => {'draft': <String, dynamic>{'covered': 'Sample: motor, gearbox and electrical parts that fail in normal use.', 'time': 'Sample: 2 years or 50,000 km, whichever comes first.', 'battery': 'Sample: 5 years or 100,000 km for the driving battery.', 'not': 'Sample: tyres, brake pads, glass, accidents and water damage.', 'claim': 'Sample: call the service desk and bring the car with its order number.'}, 'live': null, 'by': '', 'at': '', 'ok': '', 'okAt': ''};

/// The same start as seedShop in site/core.js, compared by tool/check_site.mjs.
Rec seedShop(DateTime now) {
  String at(num h) => now.subtract(Duration(minutes: (h * 60).round())).toIso8601String();
  Rec pay(String id, String order, String customer, int amount, String slip, num h, {String checked = 'Liya G.'}) => {'id': id, 'orderId': order, 'customer': customer, 'amount': amount, 'method': 'Bank transfer', 'slip': 'Sample $slip', 'by': 'Natnael W.', 'at': at(h), 'checked': checked};
  final s = {
    'people': [], 'leads': {}, 'slots': {}, 'info': {'leopard8': {'contact': 'Robel A.'}, 'seagull': {'contact': 'Tsion M.'}}, 'visits': [
      {'id': 'VS 94', 'name': 'Kidist Abebe', 'phone': '', 'carId': 'leopard5', 'at': at(1.2), 'by': 'Mahlet D.', 'state': 'waiting', 'with': '', 'end': ''},
      {'id': 'VS 93', 'name': 'Yared Tadesse', 'phone': '', 'carId': 'seagull', 'at': at(3), 'by': 'Mahlet D.', 'state': 'left', 'with': 'Selam T.', 'end': 'Wants a quotation', 'out': at(2.4)},
    ],
    'bills': [
      {'id': 'BL 91', 'ticketId': 'RQ 1996', 'customer': sampleCustomer, 'what': 'First check, Sealion 06 EV', 'amount': 4500, 'by': 'Dawit M.', 'at': at(24 * 95)},
      {'id': 'BL 92', 'ticketId': '', 'customer': 'Dereje Worku', 'what': 'Brake pads, Toyota Vitz', 'amount': 6800, 'by': 'Dawit M.', 'at': at(2)},
    ],
    'warranty': _seedWarranty(), 'media': {}, 'lead': 'leopard5', 'headline': '', 'n': 100, 'log': [],
    'posts': [{'id': 'P 100', 'by': 'Selam T.', 'role': 'sales', 'carId': 'leopard7', 'name': 'BYD Leopard 7', 'text': 'Just off the transporter. Come and see it at Meskel Flower.', 'price': 7100000, 'sample': true, 'photos': ['img/cars/leopard7_1.webp', 'img/cars/leopard7_0.webp', 'img/cars/leopard7_6.webp'], 'state': 'live', 'review': 'new', 'at': at(5)}],
    'payments': [
      {'id': 'PM 94', 'orderId': '', 'billId': 'BL 91', 'customer': sampleCustomer, 'amount': 4500, 'method': 'Telebirr', 'slip': 'Sample 0391', 'by': 'Eyob S.', 'at': at(24 * 95 - 2), 'checked': 'Liya G.'},
      pay('PM 95', 'AL 1987', sampleCustomer, 4900000, '0207', 24 * 165), pay('PM 96', 'AL 2012', 'Rahel Tesfaye', 3900000, '0388', 24 * 72), pay('PM 97', 'AL 2012', 'Rahel Tesfaye', 3900000, '0429', 24 * 3),
      pay('PM 98', 'AL 2041', sampleCustomer, 4200000, '0412', 960), pay('PM 99', 'AL 2029', 'Abdi Kemal', 2800000, '0431', 27, checked: ''),
    ],
  };
  return jsonDecode(jsonEncode(s)); // plain lists and maps, exactly as they come back from storage
}
