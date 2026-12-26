import 'dart:async';
import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'data/cars.dart';
import 'platform/embed.dart';
import 'theme.dart' show C;

part 'shop.dart';

/// Import milestones, in the order given in the brief.
const milestones = ['Request received', 'Sourced', 'Shipment in transit', 'Djibouti arrival', 'Customs clearance', 'Ready for handover', 'Delivered'];
const milestoneNotes = [
  'Alif has your request and will confirm it.',
  'Your car has been found and inspected at the supplier.',
  'Your car is on the ship to Djibouti.',
  'The ship has arrived at the Port of Djibouti.',
  'Papers and duty are being cleared.',
  'Your car is in Addis Ababa. Come and meet it.',
  'Handed over. Enjoy the road.',
];

enum OrderStatus { sent, quoted, accepted, confirmed, declined }

const statusText = {OrderStatus.sent: 'Waiting for quotation', OrderStatus.quoted: 'Quotation ready', OrderStatus.accepted: 'Accepted, waiting for Alif', OrderStatus.confirmed: 'Order confirmed', OrderStatus.declined: 'Closed'};

class Order {
  Order({required this.id, required this.customer, required this.carId, required this.paint, required this.interior, required this.trim, this.note = '', this.status = OrderStatus.sent, this.price, this.quoteNote = '', required this.times, this.owned = false, required this.created});
  final String id, customer, carId, paint, interior, trim, note;
  OrderStatus status;
  int? price;
  String quoteNote;
  List<DateTime> times; // one time for each milestone reached
  bool owned;
  final DateTime created;
  int get step => times.length - 1;
  Car get car => carById(carId);
  bool get delivered => step == milestones.length - 1;
  /// What to call this order right now. A confirmed order is no longer 'received'.
  String get headline => status != OrderStatus.confirmed ? statusText[status]! : (step == 0 ? 'Order confirmed' : milestones[step]);
  String get story => step == 0 ? 'Alif is finding your car at the supplier.' : milestoneNotes[step];
  bool get open => status != OrderStatus.declined && !delivered;
  Map<String, dynamic> toJson() => {'id': id, 'customer': customer, 'carId': carId, 'paint': paint, 'interior': interior, 'trim': trim, 'note': note, 'status': status.name, 'price': price, 'quoteNote': quoteNote, 'times': [for (final t in times) t.toIso8601String()], 'owned': owned, 'created': created.toIso8601String()};
  factory Order.fromJson(Map<String, dynamic> j) => Order(id: j['id'], customer: j['customer'], carId: j['carId'], paint: j['paint'], interior: j['interior'], trim: j['trim'], note: j['note'], status: OrderStatus.values.byName(j['status']), price: j['price'], quoteNote: j['quoteNote'], times: [for (final t in j['times']) DateTime.parse(t)], owned: j['owned'], created: DateTime.parse(j['created']));
}

enum TicketStatus { sent, assigned, replied, closed }

const ticketText = {TicketStatus.sent: 'Sent to Alif', TicketStatus.assigned: 'With a specialist', TicketStatus.replied: 'Alif replied', TicketStatus.closed: 'Closed'};
const ticketTypes = ['Test drive', 'Service', 'Spare parts', 'Warranty', 'Support', 'Trade in'];

class Ticket {
  Ticket({required this.id, required this.customer, required this.type, required this.title, this.details = '', this.status = TicketStatus.sent, this.assignee, this.reply = '', this.offer, this.photos = const [], this.upgradeId, required this.created});
  final String id, customer, type, title, details;
  TicketStatus status;
  String? assignee;
  String reply;
  int? offer;
  final List<String> photos; // base64
  final String? upgradeId;
  final DateTime created;
  Map<String, dynamic> toJson() => {'id': id, 'customer': customer, 'type': type, 'title': title, 'details': details, 'status': status.name, 'assignee': assignee, 'reply': reply, 'offer': offer, 'photos': photos, 'upgradeId': upgradeId, 'created': created.toIso8601String()};
  factory Ticket.fromJson(Map<String, dynamic> j) => Ticket(id: j['id'], customer: j['customer'], type: j['type'], title: j['title'], details: j['details'], status: TicketStatus.values.byName(j['status']), assignee: j['assignee'], reply: j['reply'], offer: j['offer'], photos: List<String>.from(j['photos']), upgradeId: j['upgradeId'], created: DateTime.parse(j['created']));
}

class Vehicle {
  Vehicle({required this.id, required this.customer, required this.carId, required this.paint, required this.orderId, required this.delivered});
  final String id, customer, carId, paint, orderId;
  final DateTime delivered;
  Car get car => carById(carId);
  DateTime get nextService => DateTime(delivered.year, delivered.month + 6, delivered.day);
  Map<String, dynamic> toJson() => {'id': id, 'customer': customer, 'carId': carId, 'paint': paint, 'orderId': orderId, 'delivered': delivered.toIso8601String()};
  factory Vehicle.fromJson(Map<String, dynamic> j) => Vehicle(id: j['id'], customer: j['customer'], carId: j['carId'], paint: j['paint'], orderId: j['orderId'], delivered: DateTime.parse(j['delivered']));
}

/// One line of chat, one notification or one audit entry.
class Entry {
  Entry({required this.customer, required this.text, required this.at, this.by = '', this.title = '', this.ref = '', this.seen = false});
  final String customer, text, by, title, ref;
  final DateTime at;
  bool seen;
  Map<String, dynamic> toJson() => {'customer': customer, 'text': text, 'by': by, 'title': title, 'ref': ref, 'at': at.toIso8601String(), 'seen': seen};
  factory Entry.fromJson(Map<String, dynamic> j) => Entry(customer: j['customer'], text: j['text'], by: j['by'], title: j['title'], ref: j['ref'], at: DateTime.parse(j['at']), seen: j['seen']);
}

enum Desk { owner, manager, sales, showroom, cashier, servicecash, accountant, imports, service }

const deskText = {Desk.owner: 'Owner', Desk.manager: 'Manager', Desk.sales: 'Sales desk', Desk.showroom: 'Showroom', Desk.cashier: 'Car cashier', Desk.servicecash: 'Service cashier', Desk.accountant: 'Accountant', Desk.imports: 'Import desk', Desk.service: 'Service desk'};
// Sample people. Alif gives the real names before launch.
const deskPerson = {Desk.owner: 'Hanan A.', Desk.manager: 'Bethel K.', Desk.sales: 'Selam T.', Desk.showroom: 'Mahlet D.', Desk.cashier: 'Natnael W.', Desk.servicecash: 'Eyob S.', Desk.accountant: 'Liya G.', Desk.imports: 'Yonas B.', Desk.service: 'Dawit M.'};
const stockStates = ['In the showroom', 'On the way', 'On order'];
const sampleCustomer = 'Hana Bekele';
const sampleNames = {'hana bekele', 'bereket alemu', 'meron girma', 'abdi kemal', 'rahel tesfaye', 'samrawit hailu'};

/// The shared record. The customer app and the staff desk both read and write here,
/// and every rule is checked here so neither side can skip a step.
/// Methods return null when they worked, or a sentence that explains why not.
class Store extends ChangeNotifier {
  Store({this.persist = true, DateTime Function()? clock}) : now = clock ?? DateTime.now {
    _seed();
  }
  static const _key = 'alif_one_v1', _shopKey = 'alif_shop_v1';
  final bool persist;
  final DateTime Function() now;
  SharedPreferences? _prefs;

  List<Order> orders = [];
  List<Ticket> tickets = [];
  List<Vehicle> vehicles = [];
  List<Entry> chat = [], notes = [], audit = [];
  Map<String, String> stock = {};
  Rec shop = {}; // see shop.dart
  Set<String> saved = {}; // 'customer|car', so saved cars never show in another account
  bool isSaved(String id) => saved.contains('${me ?? ''}|$id');
  int _n = 2100;

  String? me; // signed in customer on this device
  Desk? desk; // signed in staff desk on this device
  String view = 'app'; // app, staff or split
  final banner = ValueNotifier<Entry?>(null);

  // ---- start, save, share between tabs ----
  Future<void> start() async {
    view = switch (startView()) { 'staff' => 'staff', 'split' => 'split', _ => 'app' };
    if (persist) {
      desk = Desk.values.where((d) => d.name == kept('desk')).firstOrNull;
      try {
        _prefs = await SharedPreferences.getInstance();
        final raw = _prefs!.getString(_key);
        if (raw != null) _read(jsonDecode(raw));
        _readShop();
        me = _prefs!.getString('alif_me');
        C.mode.value = _prefs!.getString('alif_theme') == 'light';
        onOtherTabChange(() async {
          final before = {for (final n in notes) '${n.at}${n.title}'};
          await _prefs!.reload();
          C.mode.value = _prefs!.getString('alif_theme') == 'light';
          _readShop();
          final r = _prefs!.getString(_key);
          if (r == null) { notifyListeners(); return; }
          try { _read(jsonDecode(r)); } catch (_) { return; }
          for (final n in notes) {
            if (n.customer == me && !n.seen && !before.contains('${n.at}${n.title}')) banner.value = n;
          }
          notifyListeners();
        });
      } catch (_) {
        // Storage blocked or damaged: carry on in memory with the sample data.
        _seed();
      }
    }
    notifyListeners();
  }

  void _readShop() {
    try { final s = jsonDecode(_prefs!.getString(_shopKey) ?? 'null'); if (_goodShop(s)) { for (final k in ['leads', 'slots', 'info', 'media']) { s[k] ??= <String, dynamic>{}; } s['warranty'] ??= _seedWarranty(); shop = s; } } catch (_) {}
    _news();
  }

  void _read(Map<String, dynamic> j) {
    final o = [for (final x in j['orders']) Order.fromJson(x)], t = [for (final x in j['tickets']) Ticket.fromJson(x)], v = [for (final x in j['vehicles']) Vehicle.fromJson(x)];
    final c = [for (final x in j['chat']) Entry.fromJson(x)], n = [for (final x in j['notes']) Entry.fromJson(x)], a = [for (final x in j['audit']) Entry.fromJson(x)];
    final s = Map<String, String>.from(j['stock']), sv = Set<String>.from(j['saved']);
    orders = o; tickets = t; vehicles = v; chat = c; notes = n; audit = a; stock = s; saved = sv; _n = j['n'];
  }

  Map<String, dynamic> toJson() => {'orders': orders, 'tickets': tickets, 'vehicles': vehicles, 'chat': chat, 'notes': notes, 'audit': audit, 'stock': stock, 'saved': saved.toList(), 'n': _n};

  void _done() {
    notifyListeners();
    final p = _prefs;
    if (p == null) return;
    unawaited(p.setString(_shopKey, jsonEncode(shop)).catchError((_) => false));
    unawaited(p.setString(_key, jsonEncode(toJson())).catchError((_) => false));
  }

  void reset() { _seed(); _done(); }

  void signIn(String name) { me = name.trim(); _prefs?.setString('alif_me', me!).ignore(); _done(); }
  void signOut() { me = null; keep('tab', null); _prefs?.remove('alif_me').ignore(); notifyListeners(); }
  void deskIn(Desk d) { desk = d; keep('desk', d.name); notifyListeners(); }
  void deskOut() { desk = null; keep('desk', null); notifyListeners(); }
  void setLight(bool on) { C.mode.value = on; _prefs?.setString('alif_theme', on ? 'light' : 'dark').ignore(); notifyListeners(); }
  void setView(String v) { view = v; notifyListeners(); }
  void toggleSaved(String id) { final k = '${me ?? ''}|$id'; saved.contains(k) ? saved.remove(k) : saved.add(k); _done(); }

  // ---- what the signed in customer can see: only their own records ----
  List<Order> get myOrders => orders.where((o) => o.customer == me).toList()..sort((a, b) => b.created.compareTo(a.created));
  List<Ticket> get myTickets => tickets.where((t) => t.customer == me).toList()..sort((a, b) => b.created.compareTo(a.created));
  List<Vehicle> get myVehicles => vehicles.where((v) => v.customer == me).toList();
  List<Entry> get myNotes => notes.where((n) => n.customer == me).toList()..sort((a, b) => b.at.compareTo(a.at));
  List<Entry> chatOf(String? c) => chat.where((m) => m.customer == c).toList()..sort((a, b) => a.at.compareTo(b.at));
  int get unread => notes.where((n) => n.customer == me && !n.seen).length;
  Order? get active => myOrders.where((o) => o.open && o.status == OrderStatus.confirmed).firstOrNull ?? myOrders.where((o) => o.open).firstOrNull;
  Order? order(String id) => orders.where((o) => o.id == id).firstOrNull;
  Ticket? ticket(String id) => tickets.where((t) => t.id == id).firstOrNull;

  String get _who => desk == null ? 'Alif' : '${deskPerson[desk]}, ${deskText[desk]}';
  void _tell(String customer, String title, String text, String ref) {
    final e = Entry(customer: customer, title: title, text: text, ref: ref, at: now());
    notes.add(e);
    if (customer == me) banner.value = e;
  }
  void _log(String what, String ref, {String? by}) => audit.add(Entry(customer: '', text: what, by: by ?? _who, ref: ref, at: now()));
  String _id(String p) => '$p ${++_n}';

  // ---- customer actions ----
  Order placeOrder({required String carId, required String paint, required String interior, required String trim, String note = ''}) {
    final o = Order(id: _id('AL'), customer: me!, carId: carId, paint: paint, interior: interior, trim: trim, note: note.trim(), created: now(), times: [now()]);
    orders.add(o);
    _log('$me asked for a quotation: ${o.car.full}', o.id, by: me);
    _done();
    return o;
  }

  String? answerQuote(String id, bool yes) {
    final o = order(id);
    if (o == null || o.customer != me) return 'This order is not in your account.';
    if (o.status != OrderStatus.quoted) return 'There is no open quotation to answer.';
    o.status = yes ? OrderStatus.accepted : OrderStatus.declined;
    _log(yes ? '$me accepted the quotation' : '$me declined the quotation', id, by: me);
    _done();
    return null;
  }

  Ticket sendTicket({required String type, required String title, String details = '', List<String> photos = const [], String? upgradeId}) {
    final t = Ticket(id: _id('RQ'), customer: me!, type: type, title: title, details: details, photos: photos, upgradeId: upgradeId, created: now());
    tickets.add(t);
    _log('$me sent a request: $type', t.id, by: me);
    _done();
    return t;
  }

  void say(String text) {
    if (text.trim().isEmpty) return;
    final first = !chat.any((m) => m.customer == me);
    chat.add(Entry(customer: me!, text: text.trim(), at: now(), by: ''));
    if (first) chat.add(Entry(customer: me!, text: 'Thank you, your message is with the sales desk. We are open ${Alif.hours}.', at: now().add(const Duration(milliseconds: 1)), by: 'Automatic reply'));
    _done();
  }

  void seeNotes() {
    var changed = false;
    for (final n in notes) { if (n.customer == me && !n.seen) { n.seen = true; changed = true; } }
    if (changed) _done();
  }

  // ---- staff actions ----
  bool may(Set<Desk> who) => desk != null && (desk == Desk.owner || who.contains(desk));

  String? sendQuote(String id, int? price, String note) {
    if (!may({Desk.sales, Desk.manager})) return 'Only the sales desk can send quotations.';
    final o = order(id);
    if (o == null) return 'This order no longer exists.';
    if (o.status != OrderStatus.sent && o.status != OrderStatus.quoted) return 'This order has moved on, the quotation is closed.';
    if (price == null || price <= 0) return 'Enter the full price in birr.';
    o..price = price..quoteNote = note.trim()..status = OrderStatus.quoted;
    _log('Quotation sent: ${birr(price)}', id);
    _tell(o.customer, 'Your quotation is ready', '${o.car.full}, ${birr(price)}. Open it to answer.', id);
    _done();
    return null;
  }

  String? confirmOrder(String id) {
    if (!may({Desk.sales, Desk.manager})) return 'Only the sales desk can confirm orders.';
    final o = order(id);
    if (o == null) return 'This order no longer exists.';
    if (o.status != OrderStatus.accepted) return 'The customer has not accepted a quotation yet.';
    o.status = OrderStatus.confirmed;
    _log('Order confirmed', id);
    _tell(o.customer, 'Order confirmed', 'Alif has started on your ${o.car.full}.', id);
    _done();
    return null;
  }

  String? advance(String id) {
    if (!may({Desk.imports, Desk.manager})) return 'Only the import desk can update milestones.';
    final o = order(id);
    if (o == null) return 'This order no longer exists.';
    if (o.status != OrderStatus.confirmed) return 'Confirm the order before moving it.';
    if (o.delivered) return 'This car is already delivered.';
    o.times.add(now());
    _log('Milestone: ${milestones[o.step]}', id);
    _tell(o.customer, milestones[o.step], '${o.car.full}. ${milestoneNotes[o.step]}', id);
    _done();
    return null;
  }

  String? verifyOwner(String id) {
    if (!may({Desk.imports, Desk.manager})) return 'Only the import desk can verify a handover.';
    final o = order(id);
    if (o == null) return 'This order no longer exists.';
    if (!o.delivered) return 'The car must be delivered first.';
    if (o.owned) return 'Ownership is already verified.';
    o.owned = true;
    vehicles.add(Vehicle(id: _id('VH'), customer: o.customer, carId: o.carId, paint: o.paint, orderId: o.id, delivered: o.times.last));
    _log('Ownership verified, car added to the garage', id);
    _tell(o.customer, 'Your car is in My Garage', 'Service, parts and warranty help for your ${o.car.full} are open now.', 'garage');
    _done();
    return null;
  }

  String? answerTicket(String id, String reply, {int? offer, bool close = false}) {
    if (!may({Desk.service, Desk.sales, Desk.showroom, Desk.manager})) return 'Your desk cannot answer requests.';
    final t = ticket(id);
    if (t == null) return 'This request no longer exists.';
    if (!handles(t)) return 'This request belongs to another desk.';
    if (t.status == TicketStatus.closed) return 'This request is closed.';
    if (t.assignee == null) return 'Take the request before you reply.';
    if (reply.trim().isEmpty) return 'Write a reply for the customer.';
    t..reply = reply.trim()..offer = offer ?? t.offer..status = close ? TicketStatus.closed : TicketStatus.replied;
    _log(close ? '${t.type} answered and closed' : '${t.type} answered', id);
    _tell(t.customer, 'Alif replied: ${t.type}', t.reply, id);
    _done();
    return null;
  }

  String? takeTicket(String id) {
    if (!may({Desk.service, Desk.sales, Desk.showroom, Desk.manager})) return 'Your desk cannot take requests.';
    final t = ticket(id);
    if (t == null || t.assignee != null) return 'Someone already has this request.';
    if (!handles(t)) return 'This request belongs to another desk.';
    t..assignee = deskPerson[desk]..status = TicketStatus.assigned;
    _log('${t.type} taken by ${t.assignee}', id);
    _tell(t.customer, 'Your request has an owner', '${t.assignee} at Alif is looking at: ${t.title}.', id);
    _done();
    return null;
  }

  String? staffSay(String customer, String text) {
    if (!may({Desk.sales, Desk.service, Desk.manager})) return 'Your desk cannot use customer chat.';
    if (text.trim().isEmpty) return 'Write a message first.';
    chat.add(Entry(customer: customer, text: text.trim(), at: now(), by: deskPerson[desk]!));
    _tell(customer, 'Message from ${deskPerson[desk]}', text.trim(), 'chat');
    _done();
    return null;
  }

  String? setStock(String carId, String state) {
    if (!may({Desk.showroom, Desk.manager})) return 'Only the showroom, the manager or the owner can change stock.';
    if (!stockStates.contains(state)) return 'Unknown stock state.';
    stock[carId] = state;
    _log('${carById(carId).full} set to: $state', 'stock');
    _done();
    return null;
  }

  // ---- sample data, always recent, and always within the rules above ----
  void _seed() {
    final t = now();
    DateTime ago(int days, [int h = 10]) {
      final d = DateTime(t.year, t.month, t.day - days, h, 20), latest = t.subtract(const Duration(minutes: 3));
      return d.isAfter(latest) ? latest : d; // never in the future
    }
    List<DateTime> steps(List<int> d) => [for (final x in d) ago(x)];
    orders = [
      Order(id: 'AL 2041', customer: sampleCustomer, carId: 'leopard8', paint: 'Black', interior: 'Tan', trim: '7 seats', status: OrderStatus.confirmed, price: 8400000, quoteNote: 'Sample price. Includes shipping and clearance.', created: ago(41), times: steps([41, 33, 12])),
      Order(id: 'AL 1987', customer: sampleCustomer, carId: 'sealion06ev', paint: 'Sand white', interior: 'Cream', trim: 'Standard, Alif advises', status: OrderStatus.confirmed, price: 4900000, quoteNote: 'Sample price.', owned: true, created: ago(214), times: steps([214, 207, 190, 171, 166, 158, 156])),
      Order(id: 'AL 2066', customer: 'Bereket Alemu', carId: 'leopard5', paint: 'Graphite', interior: 'Black', trim: '47.8 kWh long range', note: 'Can it arrive before Easter?', created: ago(1), times: steps([1])),
      Order(id: 'AL 2058', customer: 'Meron Girma', carId: 'leopard7', paint: 'Lake blue', interior: 'Tan', trim: '35.6 kWh battery', status: OrderStatus.accepted, price: 7100000, quoteNote: 'Sample price.', created: ago(6), times: steps([6])),
      Order(id: 'AL 2029', customer: 'Abdi Kemal', carId: 'leopard3', paint: 'Sand white', interior: 'Cream', trim: 'Standard, Alif advises', status: OrderStatus.confirmed, price: 5600000, quoteNote: 'Sample price.', created: ago(58), times: steps([58, 49, 30, 9, 4])),
      Order(id: 'AL 2012', customer: 'Rahel Tesfaye', carId: 'tangl', paint: 'Lake blue', interior: 'Tan', trim: 'Standard, Alif advises', status: OrderStatus.confirmed, price: 7800000, quoteNote: 'Sample price.', created: ago(80), times: steps([80, 71, 52, 28, 22, 5, 0])),
    ];
    vehicles = [Vehicle(id: 'VH 1990', customer: sampleCustomer, carId: 'sealion06ev', paint: 'Sand white', orderId: 'AL 1987', delivered: ago(156))];
    tickets = [
      Ticket(id: 'RQ 2070', customer: 'Samrawit Hailu', type: 'Trade in', title: 'Toyota Yaris 2018', details: '64,000 km, good condition', upgradeId: 'yuanup', created: ago(0, 8)),
      Ticket(id: 'RQ 2063', customer: 'Rahel Tesfaye', type: 'Test drive', title: 'Leopard 8', details: 'Saturday morning', created: ago(2)),
      Ticket(id: 'RQ 1996', customer: sampleCustomer, type: 'Service', title: 'First check for Sealion 06 EV', details: 'Any weekday', status: TicketStatus.closed, assignee: 'Dawit M.', reply: 'All checked. Tyres rotated, software up to date.', created: ago(96)),
    ];
    chat = [
      Entry(customer: sampleCustomer, text: 'Hello, is the Leopard 8 on the ship already?', at: ago(12, 11)),
      Entry(customer: sampleCustomer, text: 'Yes, it left port this morning. I will write when it reaches Djibouti.', at: ago(12, 12), by: 'Selam T.'),
      Entry(customer: 'Bereket Alemu', text: 'Good morning, how long does an import take?', at: ago(1, 9)),
    ];
    notes = [
      Entry(customer: sampleCustomer, title: 'Shipment in transit', text: 'BYD Leopard 8. ${milestoneNotes[2]}', ref: 'AL 2041', at: ago(12)),
      Entry(customer: sampleCustomer, title: 'Sourced', text: 'BYD Leopard 8. ${milestoneNotes[1]}', ref: 'AL 2041', at: ago(33), seen: true),
    ];
    audit = [
      Entry(customer: '', text: 'Milestone: Shipment in transit', by: 'Yonas B., Import desk', ref: 'AL 2041', at: ago(12)),
      Entry(customer: '', text: 'Milestone: Customs clearance', by: 'Yonas B., Import desk', ref: 'AL 2029', at: ago(4)),
      Entry(customer: '', text: 'Milestone: Delivered', by: 'Yonas B., Import desk', ref: 'AL 2012', at: ago(0)),
    ];
    stock = {for (final c in cars) c.id: stockStates[2], for (final id in ['leopard5', 'leopard7', 'sealion06ev', 'sealion06h']) id: stockStates[0], for (final id in ['leopard8', 'tangl']) id: stockStates[1]};
    saved = {};
    _n = 2100;
    shop = seedShop(t);
  }
}

String birr(int v) => 'ETB ${grouped(v)}';
String grouped(int v) => v.toString().replaceAllMapped(RegExp(r'(\d)(?=(\d{3})+$)'), (m) => '${m[1]},');
const _mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
String day(DateTime d) => '${d.day} ${_mon[d.month - 1]} ${d.year}';
String clock(DateTime d) => '${d.hour}:${d.minute.toString().padLeft(2, '0')}';
String ago(DateTime d) {
  final n = DateTime.now(), days = DateTime(n.year, n.month, n.day).difference(DateTime(d.year, d.month, d.day)).inDays;
  if (days <= 0) return n.difference(d).inMinutes.abs() < 2 ? 'Just now' : 'Today ${clock(d)}';
  return days == 1 ? 'Yesterday' : (days < 14 ? '$days days ago' : day(d));
}

final store = Store();
