part of 'desk.dart';

/// Pages for the owner, manager, showroom, cashiers and accountant. The website has the same ones.

Widget _sub(String t) => Padding(padding: const EdgeInsets.only(top: 22, bottom: 10), child: Text(t, style: title(18)));
Widget _none(String t) => Text(t, style: face(15, color: C.deskMute));
Widget _pad(List<Widget> kids) => ListView(padding: const EdgeInsets.fromLTRB(24, 4, 24, 28), children: kids);
int? _birr(TextEditingController c) => int.tryParse(c.text);
final _digits = [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(10)];
String _at(Rec r) => ago(DateTime.parse(r['at']));

Widget _line(String a, String b, {VoidCallback? onTap, Widget? end}) => InkWell(onTap: onTap, child: Container(padding: const EdgeInsets.symmetric(vertical: 11), decoration: BoxDecoration(border: Border(bottom: BorderSide(color: C.rule))), child: Row(children: [Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(a, style: face(15.5, weight: 620)), if (b.isNotEmpty) Text(b, style: face(13.5, color: C.deskMute))])), if (end != null) Padding(padding: const EdgeInsets.only(left: 12), child: end)])));

Widget _numbers(List<(String, String)> l) => Padding(padding: const EdgeInsets.only(bottom: 6), child: Wrap(spacing: 28, runSpacing: 14, children: [for (final (n, t) in l) SizedBox(width: 150, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Container(height: 2, color: C.deskInk), const SizedBox(height: 9), FittedBox(fit: BoxFit.scaleDown, child: Text(n, style: display(23))), Text(t, style: face(14, color: C.deskMute))]))]));

Widget _pick(List<String> items, String value, ValueChanged<String> onPick) => Wrap(spacing: 8, runSpacing: 8, children: [for (final s in items) ChoiceChip(label: Text(s), selected: value == s, showCheckmark: false, selectedColor: C.deskInk, backgroundColor: C.card, side: BorderSide(color: C.rule), labelStyle: face(14, weight: 600, color: value == s ? C.card : C.deskInk), onSelected: (_) => onPick(s))]);

/// A form in a sheet. [send] returns null when it worked, then the sheet closes.
Future<void> _form(BuildContext context, String heading, String button, List<TextEditingController> boxes, List<Widget> Function(BuildContext, StateSetter) fields, String? Function() send, {String? done, VoidCallback? after, Widget? second}) {
  String? error;
  var ok = false;
  return formSheet(context, heading, (c, set) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        for (final f in fields(c, set)) Padding(padding: const EdgeInsets.only(bottom: 12), child: f),
        if (error != null) Padding(padding: const EdgeInsets.only(bottom: 10), child: Semantics(liveRegion: true, child: Text(error!, style: face(14.5, weight: 620, color: C.redText)))),
        FilledButton(onPressed: () { if (!sheetOpen(c)) return; final e = send(); if (e != null) { set(() => error = e); return; } ok = true; Navigator.pop(c); }, child: Text(button)),
        ?second,
      ])).whenComplete(() {
    Future.delayed(const Duration(milliseconds: 400), () { for (final b in boxes) { b.dispose(); } });
    if (ok && context.mounted) { if (done != null) toast(context, done); after?.call(); }
  });
}

Widget _money(TextEditingController c, String label) => TextField(controller: c, keyboardType: TextInputType.number, inputFormatters: _digits, decoration: InputDecoration(labelText: label));
Widget _text(TextEditingController c, String label, {int max = 40, int lines = 1, TextInputType? keys}) => TextField(controller: c, maxLines: lines, keyboardType: keys, inputFormatters: [LengthLimitingTextInputFormatter(max)], decoration: InputDecoration(labelText: label));
/// One row in a list to choose from.
typedef _Item = ({String id, String text, String? note, String? photo, bool off});
_Item _item(String id, String text, {String? note, String? photo, bool off = false}) => (id: id, text: text, note: note, photo: photo, off: off);
_Item _carItem(Car c) { final p = store.priceOf(c.id); return _item(c.id, c.full, note: '${store.stock[c.id] ?? stockStates[2]}, ${p == null ? 'price on request' : '${p.$2.startsWith('Sample') ? 'sample price ' : ''}${birr(p.$1)}'}', photo: c.coverPhoto); }

/// The list itself, up from the bottom. Gives back the id, or null when nothing was chosen.
Future<String?> _chooseFrom(BuildContext context, String heading, List<_Item> items, [String? value]) => showModalBottomSheet<String>(
      context: context, isScrollControlled: true, constraints: BoxConstraints(maxWidth: 620, maxHeight: MediaQuery.sizeOf(context).height * .74),
      builder: (c) => SafeArea(child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Padding(padding: const EdgeInsets.fromLTRB(20, 0, 20, 10), child: Text(heading, style: title(21))),
        Flexible(child: ListView(shrinkWrap: true, padding: const EdgeInsets.fromLTRB(12, 0, 12, 14), children: [
          for (final x in items) Opacity(opacity: x.off ? .5 : 1, child: Tap(radius: 12, selected: x.id == value, onTap: x.off ? null : () { if (sheetOpen(c)) Navigator.pop(c, x.id); }, child: Container(
            constraints: const BoxConstraints(minHeight: 56), padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 7),
            child: Row(children: [
              if (x.photo != null) Padding(padding: const EdgeInsets.only(right: 13), child: ClipRRect(borderRadius: BorderRadius.circular(8), child: SizedBox(width: 66, height: 46, child: Photo(x.photo!)))),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(x.text, style: face(15.5, weight: 620)), if (x.note != null) Text(x.note!, style: face(13.5, color: C.deskMute))])),
              if (x.id == value) Icon(Icons.check_rounded, size: 22, color: C.redText),
            ])))),
        ])),
      ])));

Widget _choose(BuildContext context, String label, String value, List<_Item> items, ValueChanged<String> onPick) => Semantics(button: true, child: InkWell(
      borderRadius: BorderRadius.circular(12),
      onTap: () async { FocusScope.of(context).unfocus(); final v = await _chooseFrom(context, label, items, value); if (v != null && context.mounted) onPick(v); },
      child: InputDecorator(decoration: InputDecoration(labelText: label, suffixIcon: Icon(Icons.expand_more_rounded, size: 22, color: C.deskMute)), child: Text(items.firstWhere((x) => x.id == value).text, overflow: TextOverflow.ellipsis, style: face(16)))));

// ---- owner ----
class _Today extends StatelessWidget {
  const _Today();
  @override
  Widget build(BuildContext context) {
    final got = store.payments.fold(0, (n, p) => n + (p['amount'] as int)), see = store.postsToSee, held = store.heldPosts;
    void say(String? no, String yes) => toast(context, no ?? yes);
    return _pad([
      _numbers([(birr(got), 'received'), (birr(store.owedAll), 'still open'), ('${see.length}', see.length == 1 ? 'post to look at' : 'posts to look at')]),
      _sub('New posts by your team'), if (see.isEmpty) _none('Nothing to look at.'),
      for (final p in see) _PostJob(p, by: true, buttons: [FilledButton(onPressed: () => say(store.review(p['id'], 'ok'), 'Okay. The post stays online.'), child: const Text('Okay')), OutlinedButton(onPressed: () { final no = store.review(p['id'], 'hold'); if (no != null) { toast(context, no); } else { _editPost(context, p); } }, child: const Text('Hold and edit'))]),
      if (held.isNotEmpty) _sub('Held back by you'),
      for (final p in held) _PostJob(p, by: true, buttons: [FilledButton(onPressed: () => say(store.review(p['id'], 'live'), 'Online again.'), child: const Text('Put back online')), OutlinedButton(onPressed: () => _editPost(context, p), child: const Text('Edit'))]),
      const SizedBox(height: 18), const _Overview(),
    ]);
  }
}

class _Landing extends StatefulWidget {
  const _Landing();
  @override
  State<_Landing> createState() => _LandingState();
}

class _LandingState extends State<_Landing> {
  final head = TextEditingController(text: store.headline);
  @override
  void dispose() { head.dispose(); super.dispose(); }
  void put(String id) { final no = store.setLanding(id, head.text); toast(context, no ?? 'Online. The website and the app open with the ${store.lead.name}.'); }
  @override
  Widget build(BuildContext context) => _pad([
        Text('Choose the car that opens the website and the home page of the app. Only the owner can switch it.', style: face(15.5, color: C.deskMute)), const SizedBox(height: 16),
        _text(head, 'Headline, empty for the standard sentence', max: 60), const SizedBox(height: 10),
        Align(alignment: Alignment.centerLeft, child: OutlinedButton(onPressed: () => put(store.lead.id), child: const Text('Save the headline'))), const SizedBox(height: 18),
        for (final c in cars) _Job(photo: c.coverPhoto, title2: c.full, lines: ['${c.year}, ${c.type.toLowerCase()}'], state: c.id == store.lead.id ? 'Opens the page now' : null, stateColor: C.good, action: c.id == store.lead.id ? null : 'Use this car', quiet: true, onAction: () => put(c.id)),
      ]);
}

// ---- manager ----
class _GiveTo extends StatelessWidget {
  const _GiveTo(this.t);
  final Ticket t;
  @override
  Widget build(BuildContext context) => Align(alignment: Alignment.centerLeft, child: Tap(
        radius: 12, label: 'Give ${t.title} to',
        onTap: () async {
          final p = await _chooseFrom(context, 'Give to', [for (final e in deskNeeds.entries) if (e.value.contains(t.type)) _item(deskPerson[e.key]!, deskPerson[e.key]!, note: deskPerson[e.key] == t.assignee ? 'Has it now' : deskText[e.key]!, off: deskPerson[e.key] == t.assignee)], t.assignee);
          if (p != null && context.mounted) toast(context, store.assign(t.id, p) ?? '$p has it. The customer knows.');
        },
        child: Container(constraints: const BoxConstraints(minHeight: 46), padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 11), decoration: BoxDecoration(borderRadius: BorderRadius.circular(12), border: Border.all(color: C.rule)), child: Row(mainAxisSize: MainAxisSize.min, children: [Text(t.assignee == null ? 'Give to' : 'Give to someone else', style: face(15, weight: 640)), const SizedBox(width: 6), const Icon(Icons.expand_more_rounded, size: 20)])),
      ));
}

class _Team extends StatelessWidget {
  const _Team();
  @override
  Widget build(BuildContext context) {
    final l = store.tickets.where((t) => t.status == TicketStatus.sent).toList()..sort((a, b) => a.created.compareTo(b.created));
    String many(int n, String one, String more) => n == 0 ? '' : '$n ${n == 1 ? one : more}';
    int orders(OrderStatus s) => store.orders.where((o) => o.status == s).length;
    String load(Desk d) => [
          many(store.tickets.where((t) => t.assignee == deskPerson[d] && t.status != TicketStatus.closed).length, 'open request', 'open requests'),
          ...switch (d) {
            Desk.sales => [many(orders(OrderStatus.sent) + orders(OrderStatus.accepted), 'quotation to handle', 'quotations to handle'), many(store.visits.where((v) => v['state'] == 'with' && v['with'] == deskPerson[d]).length, 'visitor right now', 'visitors right now')],
            Desk.imports => [many(_DeskState.waitingImport(), 'car to follow', 'cars to follow')], Desk.showroom => [many(store.walkIns.length, 'visitor waiting', 'visitors waiting')],
            Desk.cashier => [many(store.owing.length, 'order to collect', 'orders to collect')], Desk.servicecash => [many(store.openBills.length, 'bill to collect', 'bills to collect')],
            Desk.accountant => [many(store.payments.where((p) => p['checked'] == '').length, 'payment to check', 'payments to check')], _ => <String>[] },
        ].where((x) => x.isNotEmpty).join(', ');
    return _pad([
      _numbers([('${l.length}', l.length == 1 ? 'request without a person' : 'requests without a person'), ('${store.walkIns.length}', store.walkIns.length == 1 ? 'visitor waiting' : 'visitors waiting'), ('${orders(OrderStatus.sent)}', orders(OrderStatus.sent) == 1 ? 'customer waiting for a price' : 'customers waiting for a price')]),
      _sub('Give out the work'), if (l.isEmpty) _none('Every request has a person.'),
      for (final t in l) _Job(title2: '${t.customer}, ${t.type.toLowerCase()}: ${t.title}', lines: [t.details, ago(t.created)], extra: _GiveTo(t)),
      _sub('Who has what'),
      for (final d in Desk.values) if (d != Desk.owner && d != Desk.manager) _line('${deskPerson[d]}, ${deskText[d]!.toLowerCase()}', load(d).isEmpty ? 'Nothing open' : load(d)),
    ]);
  }
}

// ---- showroom ----
class _Visitors extends StatelessWidget {
  const _Visitors();
  void add(BuildContext context) {
    final name = TextEditingController(), phone = TextEditingController();
    var pick = '';
    _form(context, 'New visitor', 'Write down', [name, phone], (c, set) => [_text(name, 'Name'), _text(phone, 'Phone, only if they want a call', max: 20, keys: TextInputType.phone), _choose(c, 'Came to see', pick, [_item('', 'Not sure yet'), for (final x in cars) _carItem(x)], (v) => set(() => pick = v))], () => store.visit(name.text, phone: phone.text, carId: pick), done: 'Written down. Sales can see it now.');
  }
  void finish(BuildContext context, Rec v) => formSheet(context, '${v['name']} is leaving', (c, _) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [Text('How did it go?', style: face(15, color: C.deskMute)), const SizedBox(height: 12), for (final e in visitEnds) Padding(padding: const EdgeInsets.only(bottom: 8), child: OutlinedButton(onPressed: () { if (!sheetOpen(c)) return; Navigator.pop(c); toast(context, store.leave(v['id'], e) ?? 'Saved.'); }, child: Text(e)))]));
  @override
  Widget build(BuildContext context) {
    final l = store.visits.where((v) => v['state'] != 'left').toList().reversed, past = store.visits.where((v) => v['state'] == 'left').take(10).toList();
    return _pad([
      Align(alignment: Alignment.centerLeft, child: FilledButton.icon(onPressed: () => add(context), icon: const Icon(Icons.add_rounded, size: 20), label: const Text('New visitor'))), const SizedBox(height: 16),
      if (l.isEmpty) _none('Nobody is waiting.'),
      for (final v in l) _Job(photo: v['carId'] == '' ? null : carById(v['carId']).coverPhoto, title2: v['name'], lines: [v['carId'] == '' ? 'Not sure which car yet' : 'Came to see the ${carById(v['carId']).full}', v['phone'], 'Came in at ${clock(DateTime.parse(v['at']))}'], state: v['state'] == 'waiting' ? 'Waiting' : 'With ${v['with']}', stateColor: v['state'] == 'waiting' ? C.red : C.good,
          extra: Wrap(spacing: 8, runSpacing: 8, children: [if (v['state'] == 'waiting' && store.desk != Desk.showroom) FilledButton(onPressed: () => toast(context, store.meet(v['id']) ?? 'You are with ${v['name']}.'), child: const Text('I will help')), OutlinedButton(onPressed: () => finish(context, v), child: const Text('Visit is over'))])),
      if (past.isNotEmpty) _sub('Earlier visits'),
      for (final v in past) _line('${v['name']}${v['carId'] == '' ? '' : ', ${carById(v['carId']).name}'}', '${v['end']}${v['with'] == '' ? '' : ', with ${v['with']}'}, ${_at(v).toLowerCase()}'),
    ]);
  }
}

// ---- money ----
void _receipt(BuildContext context, Rec p) {
  final o = store.order(p['orderId'] ?? '');
  formSheet(context, 'Receipt', (c, _) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Text('Alif Car Import, ${Alif.address}', style: face(15, weight: 620)), const SizedBox(height: 8),
        Facts({'Receipt': p['id'], 'Date': day(DateTime.parse(p['at'])), 'From': p['customer'], 'For': '${store.payFor(p)}, ${p['orderId'] == '' ? p['billId'] : p['orderId']}', 'Paid': p['method'], if (p['slip'] != '') 'Reference': p['slip'], 'Amount': birr(p['amount']), if (o != null) 'Still open': birr(o.price! - store.paid(o.id)), 'Taken by': p['by']}),
        const SizedBox(height: 14), Text('Sample receipt from the demo, not a fiscal receipt.', style: face(13.5, color: C.deskMute)),
      ]));
}

Widget _payLine(BuildContext context, Rec p, {bool check = false}) => _line('${p['customer']}, ${birr(p['amount'])}', '${store.payFor(p)}, ${p['method'].toLowerCase()}${p['slip'] == '' ? '' : ', ${p['slip']}'}, ${day(DateTime.parse(p['at']))}', onTap: () => _receipt(context, p),
    end: p['checked'] != '' ? Pill('Checked', color: C.good) : check && p['by'] != deskPerson[store.desk] ? FilledButton(onPressed: () => toast(context, store.checkPay(p['id']) ?? 'Checked.'), child: const Text('Mark as checked')) : Pill('Not checked', color: C.wait));

class _CarPay extends StatelessWidget {
  const _CarPay();
  void take(BuildContext context, Order o) {
    final sum = TextEditingController(), slip = TextEditingController();
    var how = payMethods.first;
    Rec? got;
    _form(context, 'Payment from ${o.customer}', 'Take the payment', [sum, slip], (c, set) => [Facts({'Car': o.car.full, 'Price': birr(o.price!), 'Paid so far': birr(store.paid(o.id)), 'Still open': birr(o.price! - store.paid(o.id))}), _money(sum, 'Amount in birr'), _pick(payMethods, how, (v) => set(() => how = v)), _text(slip, 'Bank slip or transaction number')],
        () { final (p, no) = store.pay(o.id, _birr(sum), how, slip.text); got = p; return no; }, after: () => _receipt(context, got!));
  }
  @override
  Widget build(BuildContext context) {
    final l = store.owing, done = store.payments.where((p) => p['orderId'] != '' && (store.desk == Desk.owner || p['by'] == deskPerson[store.desk])).toList();
    return _pad([
      if (l.isEmpty) _none('Nothing to collect. Orders show here once the customer accepts the price.'),
      for (final o in l) _Job(photo: o.car.coverPhoto, title2: '${o.customer}, ${o.car.full}', lines: ['${birr(o.price! - store.paid(o.id))} open of ${birr(o.price!)}', o.id], action: 'Take a payment', onAction: () => take(context, o)),
      _sub('Taken'), for (final p in done) _payLine(context, p),
    ]);
  }
}

class _Till extends StatelessWidget {
  const _Till();
  void take(BuildContext context, Rec b) {
    final slip = TextEditingController();
    var how = payMethods.first;
    Rec? got;
    _form(context, 'Collect from ${b['customer']}', 'Collect ${birr(b['amount'])}', [slip], (c, set) => [Facts({'For': b['what'], 'Bill': b['id'], 'Amount': birr(b['amount'])}), _pick(payMethods, how, (v) => set(() => how = v)), _text(slip, 'Bank slip or transaction number')], () { final (p, no) = store.collect(b['id'], how, slip.text); got = p; return no; }, after: () => _receipt(context, got!));
  }
  @override
  Widget build(BuildContext context) {
    final l = store.openBills, done = store.payments.where((p) => p['billId'] != null && (store.desk == Desk.owner || p['by'] == deskPerson[store.desk])).toList();
    return _pad([
      _numbers([('${l.length}', l.length == 1 ? 'bill to collect' : 'bills to collect'), (birr(l.fold(0, (n, b) => n + (b['amount'] as int))), 'still open')]), const SizedBox(height: 14),
      for (final b in l) _Job(title2: '${b['customer']}, ${birr(b['amount'])}', lines: [b['what'], '${b['id']}, written by ${b['by']}, ${_at(b).toLowerCase()}'], action: 'Collect', onAction: () => take(context, b)),
      _sub('Collected'), for (final p in done) _payLine(context, p),
    ]);
  }
}

class _Books extends StatelessWidget {
  const _Books();
  @override
  Widget build(BuildContext context) {
    int sum(Iterable<Rec> l) => l.fold(0, (n, p) => n + (p['amount'] as int));
    final l = store.payments, open = store.owing;
    return _pad([
      _numbers([(birr(sum(l)), 'received'), (birr(sum(l.where((p) => p['billId'] != null))), 'of it service and parts'), (birr(store.owedAll), 'still open'), ('${l.where((p) => p['checked'] == '').length}', 'to check')]),
      _sub('Payments'), for (final p in l) _payLine(context, p, check: true),
      _sub('Still open'), if (open.isEmpty && store.openBills.isEmpty) _none('Everything is paid.'),
      for (final b in store.openBills) _line('${b['customer']}, ${birr(b['amount'])}', '${b['what']}, bill ${b['id']}'),
      for (final o in open) _line('${o.customer}, ${birr(o.price! - store.paid(o.id))}', '${o.car.full}, of ${birr(o.price!)}'),
    ]);
  }
}

class _Bills extends StatelessWidget {
  const _Bills();
  void add(BuildContext context) {
    final name = TextEditingController(), what = TextEditingController(), sum = TextEditingController();
    final t = [_item('', 'Someone at the desk'), for (final x in store.tickets) if (deskNeeds[Desk.service]!.contains(x.type) && x.type != 'Trade in' && !store.bills.any((b) => b['ticketId'] == x.id)) _item(x.id, x.customer, note: '${x.type}: ${x.title}')];
    var pick = '';
    _form(context, 'New bill', 'Send to the cashier', [name, what, sum], (c, set) => [_choose(c, 'For', pick, t, (v) => set(() => pick = v)), if (pick.isEmpty) _text(name, 'Customer'), _text(what, 'What was done or sold', max: 80), _money(sum, 'Amount in birr')], () => store.bill(ticketId: pick, customer: name.text, what: what.text, amount: _birr(sum)), done: 'Sent to the service cashier.');
  }
  @override
  Widget build(BuildContext context) => _pad([
        Align(alignment: Alignment.centerLeft, child: FilledButton.icon(onPressed: () => add(context), icon: const Icon(Icons.add_rounded, size: 20), label: const Text('New bill'))), const SizedBox(height: 16),
        for (final b in store.bills) _Job(title2: '${b['customer']}, ${birr(b['amount'])}', lines: [b['what'], '${b['id']}, by ${b['by']}, ${_at(b).toLowerCase()}'], state: store.billPaid(b['id']) ? 'Paid' : 'Not paid yet', stateColor: store.billPaid(b['id']) ? C.good : C.wait),
      ]);
}

// ---- posts ----
class _PostJob extends StatelessWidget {
  const _PostJob(this.p, {required this.buttons, this.by = false});
  final Rec p;
  final bool by;
  final List<Widget> buttons;
  @override
  Widget build(BuildContext context) => Container(margin: const EdgeInsets.only(bottom: 10), padding: const EdgeInsets.all(14), decoration: BoxDecoration(color: C.card, borderRadius: BorderRadius.circular(14), border: Border.all(color: C.rule)), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          ClipRRect(borderRadius: BorderRadius.circular(9), child: SizedBox(width: 104, height: 80, child: PostPhoto(p['photos'][0]))), const SizedBox(width: 14),
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(p['name'], style: title(16.5)), Text(p['price'] == null ? 'No price' : birr(p['price']), style: face(14.5, weight: 640)), if (p['text'] != '') Text(p['text'], maxLines: 2, overflow: TextOverflow.ellipsis, style: face(14, color: C.deskMute)), Text('By ${p['by']}, ${_at(p).toLowerCase()}', style: face(13.5, color: C.deskMute)), const SizedBox(height: 6),
            Pill(p['state'] == 'draft' ? 'Draft' : p['state'] == 'held' ? 'Held by the owner' : p['review'] == 'new' ? 'Online, owner not seen yet' : 'Online', color: p['state'] == 'live' ? (p['review'] == 'new' ? C.red : C.good) : C.wait)])),
        ]),
        if (buttons.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 12), child: Wrap(spacing: 8, runSpacing: 8, children: buttons)),
      ]));
}

void _editPost(BuildContext context, [Rec? p]) {
  final photos = List<String>.from(p?['photos'] ?? const []), name = TextEditingController(text: p?['name'] ?? ''), price = TextEditingController(text: '${p?['price'] ?? ''}'), text = TextEditingController(text: p?['text'] ?? '');
  var pick = (p?['carId'] ?? cars.first.id) as String, draft = false;
  _form(context, p == null ? 'New post' : 'Edit the post', 'Post it', [name, price, text], (c, set) => [
    _PhotoPick(photos),
    _choose(c, 'Car', pick, [for (final x in cars) _carItem(x), _item('', 'Another car', note: 'Write its name yourself')], (v) => set(() => pick = v)),
    if (pick.isEmpty) _text(name, 'Name of the car', max: 60), _money(price, 'Price in birr, empty for: on request'), _text(text, 'What should people know?', max: 400, lines: 3),
    CheckboxListTile(contentPadding: EdgeInsets.zero, controlAffinity: ListTileControlAffinity.leading, value: draft, onChanged: (v) => set(() => draft = v!), title: Text('Keep it as a draft for now', style: face(15))),
  ], () => store.post(id: p?['id'], carId: pick, name: pick.isEmpty ? name.text : carById(pick).full, price: _birr(price), text: text.text, photos: photos, draft: draft), done: 'Saved.');
}

class _Posts extends StatelessWidget {
  const _Posts();
  @override
  Widget build(BuildContext context) {
    final me = deskPerson[store.desk], owner = store.desk == Desk.owner, l = store.posts.where((p) => owner || p['by'] == me || p['state'] == 'live');
    return _pad([
      Align(alignment: Alignment.centerLeft, child: FilledButton.icon(onPressed: () => _editPost(context), icon: const Icon(Icons.add_rounded, size: 20), label: const Text('New post'))), const SizedBox(height: 16),
      for (final p in l) _PostJob(p, buttons: [
        if (owner || (p['by'] == me && p['state'] != 'held')) OutlinedButton(onPressed: () => _editPost(context, p), child: const Text('Edit')),
        if (owner || (p['by'] == me && p['state'] == 'draft')) TextButton(onPressed: () async { final y = await showDialog<bool>(context: context, builder: (c) => AlertDialog(backgroundColor: C.card, title: Text('Remove this post?', style: title(20)), content: const Text('The photos and the text are gone for good.'), actions: [TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Keep it')), FilledButton(onPressed: () => Navigator.pop(c, true), child: const Text('Remove'))])); if (y == true) store.removePost(p['id']); }, child: const Text('Remove')),
      ]),
    ]);
  }
}

/// Up to six photos, added from the phone. Fills the list it was given.
class _PhotoPick extends StatefulWidget {
  const _PhotoPick(this.photos);
  final List<String> photos;
  @override
  State<_PhotoPick> createState() => _PhotoPickState();
}

class _PhotoPickState extends State<_PhotoPick> {
  bool busy = false;
  @override
  Widget build(BuildContext context) => Wrap(spacing: 8, runSpacing: 8, children: [
      for (final (i, x) in widget.photos.indexed) Tap(radius: 12, label: 'Remove photo ${i + 1}', onTap: () => setState(() => widget.photos.removeAt(i)), child: SizedBox(width: 96, height: 76, child: Stack(fit: StackFit.expand, children: [PostPhoto(x), const Positioned(right: 4, top: 4, child: CircleAvatar(radius: 11, backgroundColor: Color(0xCC0B0B0C), foregroundColor: Colors.white, child: Icon(Icons.close_rounded, size: 14)))]))),
      if (widget.photos.length < 6) OutlinedButton.icon(onPressed: busy ? null : () async {
        setState(() => busy = true);
        try {
          for (final f in (await ImagePicker().pickMultiImage(maxWidth: 900, maxHeight: 900, imageQuality: 55)).take(6 - widget.photos.length)) { final b = await f.readAsBytes(); if (b.length < 700000) widget.photos.add('data:${b.length > 8 && b[0] == 0x89 ? 'image/png' : b.length > 8 && b[0] == 0x52 ? 'image/webp' : 'image/jpeg'};base64,${base64Encode(b)}'); }
        } catch (_) { if (context.mounted) toast(context, 'The photos could not be opened.'); }
        if (mounted) setState(() => busy = false);
      }, icon: const Icon(Icons.add_a_photo_outlined, size: 19), label: Text(widget.photos.isEmpty ? 'Add photos' : 'Add more')),
    ]);
}

// ---- leads, cars and times ----
class _Leads extends StatelessWidget {
  const _Leads();
  void follow(BuildContext context, Lead l) {
    final text = TextEditingController(text: l.note);
    var state = l.state, seller = l.seller;
    _form(context, l.name, 'Save', [text], (c, set) => [Text('How far are you?', style: face(14.5, weight: 620)), _pick(leadStates, state, (v) => set(() => state = v)), Text('Who follows up', style: face(14.5, weight: 620)), _pick(sellers, seller, (v) => set(() => seller = v)), _text(text, 'What was said, when to call again', max: 200, lines: 2)], () => store.setLead(l.name, state, seller, text.text), done: 'Saved.');
  }
  @override
  Widget build(BuildContext context) {
    final l = store.leads;
    return _pad([
      Text('Everybody who may still buy: price requests, test drives, trade ins, chats and visitors.', style: face(15, color: C.deskMute)), const SizedBox(height: 14), if (l.isEmpty) _none('No leads yet.'),
      for (final x in l) _Job(title2: x.name, lines: [x.text, x.phone, if (x.note.isNotEmpty) '"${x.note}"', 'With ${x.seller}, ${ago(x.at).toLowerCase()}'], state: x.state, stateColor: switch (x.state) { 'New' => C.red, 'Contacted' => C.wait, 'Interested' => C.good, _ => C.mute },
          extra: Wrap(spacing: 8, runSpacing: 8, children: [OutlinedButton(onPressed: () => follow(context, x), child: const Text('Follow up')), if (x.phone.isNotEmpty) OutlinedButton(onPressed: () => openLink(context, 'tel:${x.phone.replaceAll(' ', '')}'), child: const Text('Call'))])),
    ]);
  }
}

void _editCar(BuildContext context, Car car) {
  final i = store.info(car.id), photos = store.extraPhotos(car.id), price = TextEditingController(text: '${i['price'] ?? ''}');
  var seller = store.sellerOf(car.id), show = !store.hidden(car.id);
  _form(context, car.full, 'Save', [price], (c, set) => [
    _money(price, 'Price in birr, empty for: on request'), Text('Who sells it', style: face(14.5, weight: 620)), _pick(sellers, seller, (v) => set(() => seller = v)), Text('More real photos', style: face(14.5, weight: 620)), _PhotoPick(photos),
    CheckboxListTile(contentPadding: EdgeInsets.zero, controlAffinity: ListTileControlAffinity.leading, value: show, onChanged: (v) => set(() => show = v!), title: Text('Visitors see this car', style: face(15))),
  ], () => store.setInfo(car.id, price: _birr(price), contact: seller, hide: !show, photos: photos), done: '${car.name} saved. The website and the app show it now.');
}

Future<void> _setTime(BuildContext context, Ticket t) async {
  final now = DateTime.now(), from = store.slot(t.id) ?? DateTime(now.year, now.month, now.day + 1, 10);
  final d = await showDatePicker(context: context, initialDate: from.isBefore(now) ? now : from, firstDate: now, lastDate: DateTime(now.year + 1, now.month, now.day), helpText: 'Day for ${t.customer}');
  if (d == null || !context.mounted) return;
  final h = await showTimePicker(context: context, initialTime: TimeOfDay.fromDateTime(from), helpText: 'Time for ${t.customer}');
  if (h == null || !context.mounted) return;
  toast(context, store.setSlot(t.id, DateTime(d.year, d.month, d.day, h.hour, h.minute)) ?? 'Set. The customer has an alert.');
}

// ---- prices, warranty, real scans ----
class _Prices extends StatefulWidget {
  const _Prices();
  @override
  State<_Prices> createState() => _PricesState();
}

class _PricesState extends State<_Prices> {
  final boxes = {for (final c in cars) c.id: TextEditingController(text: '${store.info(c.id)['price'] ?? ''}')};
  @override
  void dispose() { for (final b in boxes.values) { b.dispose(); } super.dispose(); }
  @override
  Widget build(BuildContext context) => _pad([
        Text('Prices of Alif in birr. Empty means: price on request. The quotation still has the final price.', style: face(15, color: C.deskMute)), const SizedBox(height: 16),
        for (final c in cars) Padding(padding: const EdgeInsets.only(bottom: 12), child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 520), child: _money(boxes[c.id]!, c.full))),
        Align(alignment: Alignment.centerLeft, child: FilledButton(onPressed: () => toast(context, store.setPrices({for (final e in boxes.entries) e.key: _birr(e.value)}) ?? 'Saved. The website and the app show the prices now.'), child: const Text('Save all prices'))),
      ]);
}

class _Warranty extends StatefulWidget {
  const _Warranty();
  @override
  State<_Warranty> createState() => _WarrantyState();
}

class _WarrantyState extends State<_Warranty> {
  final boxes = {for (final (k, _, _) in warrantyParts) k: TextEditingController(text: '${store.warranty['draft'][k] ?? ''}')};
  @override
  void dispose() { for (final b in boxes.values) { b.dispose(); } super.dispose(); }
  bool save({bool quiet = false}) { final no = store.writeWarranty({for (final e in boxes.entries) e.key: e.value.text}); if (no != null || !quiet) toast(context, no ?? 'Draft saved. The owner approves it.'); return no == null; }
  void approve() {
    if (!save(quiet: true)) return;
    if (store.sampleWarranty) { toast(context, store.approveWarranty(true)!); return; }
    _form(context, 'Show this warranty?', 'Yes, show it', const [], (c, _) => [Text('Visitors will read it as a promise by Alif. Has Alif agreed to exactly these words?', style: face(15.5))], () => store.approveWarranty(true), done: 'Online now, on every car and in My Garage.');
  }
  @override
  Widget build(BuildContext context) {
    final live = store.liveWarranty != null, same = live && jsonEncode(store.liveWarranty) == jsonEncode(store.warranty['draft']), owner = store.desk == Desk.owner;
    return _pad([
      Text(live ? (same ? 'Online' : 'Online, a new draft is waiting') : 'Draft, visitors do not see it', style: face(15, weight: 660, color: live && same ? C.good : C.wait)), const SizedBox(height: 4),
      Text('The words visitors and customers read. They go online only when the owner approves them.', style: face(15, color: C.deskMute)), const SizedBox(height: 16),
      for (final (k, name, hint) in warrantyParts) Padding(padding: const EdgeInsets.only(bottom: 14), child: TextField(controller: boxes[k], minLines: 2, maxLines: 5, inputFormatters: [LengthLimitingTextInputFormatter(500)], decoration: InputDecoration(labelText: name, hintText: hint))),
      Wrap(spacing: 10, runSpacing: 10, children: [
        if (owner) FilledButton(onPressed: approve, child: const Text('Approve and show')),
        if (owner) OutlinedButton(onPressed: save, child: const Text('Save the draft')) else FilledButton(onPressed: save, child: const Text('Save the draft')),
        if (owner && live) OutlinedButton(onPressed: () => toast(context, store.approveWarranty(false) ?? 'Visitors do not see it any more.'), child: const Text('Take it offline')),
      ]),
    ]);
  }
}

/// Adds a real scan or 360 photos. The page is the same one the website uses.
void _realView(BuildContext context, Car car) { store.keepShop(); go(context, PageShell(title: 'Scan and 360°, ${car.name}', child: Padding(padding: const EdgeInsets.fromLTRB(14, 8, 14, 14), child: Embed(src: 'showroom/media.html?car=${car.id}&edit=1', label: 'Add a scan or 360 photos of the ${car.full}')))); }
