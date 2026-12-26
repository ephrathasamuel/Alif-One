import 'dart:convert';
import 'dart:io';
import 'package:alif_one/data/cars.dart';
import 'package:alif_one/store.dart';
import 'package:flutter_test/flutter_test.dart' hide paints;

void main() {
  late Store s;
  setUp(() => s = Store(persist: false)..me = sampleCustomer);

  test('an order cannot skip any step, and staff only do their own job', () {
    final o = s.placeOrder(carId: 'leopard5', paint: 'Black', interior: 'Tan', trim: 'x');
    expect(s.sendQuote(o.id, 100, ''), isNotNull, reason: 'nobody signed in at the desk');
    s.desk = Desk.imports;
    expect(s.sendQuote(o.id, 100, ''), isNotNull);
    expect(s.advance(o.id), isNotNull, reason: 'not confirmed yet');
    s.desk = Desk.sales;
    expect(s.confirmOrder(o.id), isNotNull, reason: 'customer has not accepted');
    expect(s.sendQuote(o.id, 0, ''), isNotNull);
    expect(s.sendQuote(o.id, null, ''), isNotNull);
    expect(s.sendQuote(o.id, 7000000, 'all in'), isNull);
    expect(s.answerQuote(o.id, true), isNull);
    expect(s.answerQuote(o.id, true), isNotNull, reason: 'only once');
    expect(s.sendQuote(o.id, 1, ''), isNotNull, reason: 'price is fixed after acceptance');
    expect(s.confirmOrder(o.id), isNull);
    expect(s.advance(o.id), isNotNull, reason: 'sales cannot move imports');
    s.desk = Desk.imports;
    expect(s.verifyOwner(o.id), isNotNull, reason: 'not delivered');
    for (var i = 1; i < milestones.length; i++) { expect(s.advance(o.id), isNull); expect(o.step, i); }
    expect(s.advance(o.id), isNotNull);
    final before = s.myVehicles.length;
    expect(s.verifyOwner(o.id), isNull);
    expect(s.verifyOwner(o.id), isNotNull, reason: 'only once');
    expect(s.myVehicles.length, before + 1);
    // quotation, confirmation, 6 milestones, garage
    expect(s.notes.where((n) => n.ref == o.id).length, 8);
    expect(s.banner.value!.ref, 'garage');
    expect(s.audit.where((a) => a.ref == o.id).length, 11);
  });

  test('a customer sees and answers only their own records', () {
    final other = s.orders.firstWhere((o) => o.customer != sampleCustomer);
    expect(s.myOrders.any((o) => o.customer != sampleCustomer), isFalse);
    other.status = OrderStatus.quoted;
    expect(s.answerQuote(other.id, true), isNotNull);
    s.me = 'New Person';
    expect([s.myOrders, s.myVehicles, s.myTickets, s.myNotes, s.chatOf(s.me)].every((l) => l.isEmpty), isTrue);
  });

  test('requests must be taken before a reply, and closed stays closed', () {
    final t = s.sendTicket(type: 'Trade in', title: 'Car');
    s.desk = Desk.service;
    expect(s.answerTicket(t.id, 'hello'), isNotNull);
    expect(s.takeTicket(t.id), isNull);
    expect(s.takeTicket(t.id), isNotNull);
    expect(s.answerTicket(t.id, '  '), isNotNull);
    expect(s.answerTicket(t.id, 'We can offer this', offer: 900000), isNull);
    expect(t.offer, 900000);
    expect(s.answerTicket(t.id, 'Done', close: true), isNull);
    expect(t.offer, 900000);
    expect(s.answerTicket(t.id, 'again'), isNotNull);
    expect(s.setStock('leopard5', stockStates[1]), isNotNull);
    s.desk = Desk.manager;
    expect(s.setStock('leopard5', stockStates[1]), isNull);
  });

  test('sample data obeys the rules at any hour', () {
    for (final h in [0, 7, 10, 23]) {
      final now = DateTime(2026, 12, 26, h, 5);
      final x = Store(persist: false, clock: () => now);
      for (final o in x.orders) {
        expect(o.times.length, inInclusiveRange(1, milestones.length));
        if (o.status != OrderStatus.confirmed) expect(o.step, 0, reason: o.id);
        if (o.status != OrderStatus.sent) expect(o.price, isNotNull);
        for (var i = 1; i < o.times.length; i++) { expect(o.times[i].isAfter(o.times[i - 1]), isTrue, reason: o.id); }
        expect(o.times.last.isAfter(now), isFalse);
        expect(o.owned, x.vehicles.any((v) => v.orderId == o.id));
        expect(o.car.trims.contains(o.trim), isTrue, reason: '${o.id} ${o.trim}');
        expect(paints.any((p) => p.name == o.paint) && interiors.contains(o.interior), isTrue);
      }
      for (final e in [...x.chat, ...x.notes, ...x.audit]) { expect(e.at.isAfter(now), isFalse); }
    }
  });

  test('everything survives saving and loading', () {
    s.placeOrder(carId: 'seagull', paint: 'Black', interior: 'Tan', trim: 'x', note: 'ሰላም "quote"');
    s.say('hi');
    final j = jsonEncode(s.toJson());
    final o = Order.fromJson((jsonDecode(j)['orders'] as List).last);
    expect(o.note, 'ሰላም "quote"');
    expect(jsonEncode((jsonDecode(j)['chat'] as List).map((e) => Entry.fromJson(e)).toList()), jsonEncode(s.chat));
  });

  test('advisor gives fitting cars and admits when it has none', () {
    expect(advise('family of seven, long trips to Hawassa').every((m) => m.car.tags.contains('seven')), isTrue);
    expect(advise('small electric car for Addis traffic').every((m) => m.car.type == 'Electric'), isTrue);
    expect(advise('small electric car for Addis traffic').first.car.tags.contains('small'), isTrue);
    expect(advise('hybrid for rough roads upcountry').every((m) => m.car.type == 'Hybrid'), isTrue);
    expect(advise('no petrol please').every((m) => m.car.type == 'Electric'), isTrue);
    for (final q in ['I do not want electric', "don't want an electric car", 'no ev, family']) { expect(advise(q), isNotEmpty, reason: q); expect(advise(q).every((m) => m.car.type == 'Hybrid'), isTrue, reason: q); }
    for (final q in ['no hybrid, 7 seats', 'without petrol', 'I do not like hybrid']) { expect(advise(q), isNotEmpty, reason: q); expect(advise(q).every((m) => m.car.type == 'Electric'), isTrue, reason: q); }
    expect(advise('no petrol and no electric'), isEmpty);
    expect(advise('cheap car for a farmer').first.car.tags.contains('value'), isTrue);
    expect(advise('hello'), isEmpty);
    expect(advise(''), isEmpty);
  });

  test('every photo and video picture in the data exists', () {
    for (final c in cars) {
      for (final i in {...c.walk, ...c.more, ...c.inside, c.cover}) { expect(File(c.photo(i)).existsSync(), isTrue, reason: c.photo(i)); }
      for (final k in c.clips) { expect(File('assets/clips/${k.id}.webp').existsSync(), isTrue); }
    }
  });
  test('saved cars stay with their owner', () {
    s.toggleSaved('leopard5');
    expect(s.isSaved('leopard5'), isTrue);
    s.me = 'New Person';
    expect(s.isSaved('leopard5'), isFalse);
  });

  test('a confirmed order no longer says it waits for confirmation', () {
    final o = s.orders.firstWhere((o) => o.status == OrderStatus.accepted);
    s.desk = Desk.sales;
    expect(s.confirmOrder(o.id), isNull);
    expect(o.headline, 'Order confirmed');
    expect(o.story.contains('will confirm'), isFalse);
  });

  test('the website starts with the same sample record', () {
    final now = DateTime(2026, 12, 26, 15, 0);
    final file = File('test/seed.json'), text = const JsonEncoder.withIndent(' ').convert(Store(persist: false, clock: () => now).toJson());
    if (!file.existsSync() || Platform.environment['SEED'] == 'write') file.writeAsStringSync(text);
    expect(file.readAsStringSync(), text, reason: 'run with SEED=write, then node tool/check_site.mjs');
  });
  test('the website starts with the same shop record and people', () {
    void same(String path, Object data) { final f = File(path), text = const JsonEncoder.withIndent(' ').convert(data); if (!f.existsSync() || Platform.environment['SEED'] == 'write') f.writeAsStringSync(text); expect(f.readAsStringSync(), text); }
    same('test/shop_seed.json', seedShop(DateTime(2026, 12, 26, 15)));
    same('test/roles.json', {for (final d in Desk.values) d.name: [deskPerson[d], deskText[d]]});
  });

  test('new desks do their own work and nothing else', () {
    expect(s.register('Marta Ali', '12'), isNotNull); expect(s.register('Marta Ali', '0911 234 567'), isNull); expect(s.register('Sara', '+251911234567'), isNotNull); expect(s.enter('0911234567'), isNull); expect(s.enter(''), isNotNull);
    final rq = s.sendTicket(type: 'Service', title: 'Check').id;
    s.desk = Desk.showroom;
    expect(s.takeTicket(rq), isNotNull); expect(s.assign(rq, 'Dawit M.'), isNotNull); expect(s.visit('Walk In', carId: 'seagull'), isNull); expect(s.setLanding('seagull', ''), isNotNull);
    s.desk = Desk.manager;
    expect(s.setLanding('seagull', ''), isNotNull); expect(s.assign(rq, 'Nobody'), isNotNull); expect(s.assign(rq, 'Dawit M.'), isNull); expect(s.pay('AL 2058', 1, 'Cash', '').$2, isNotNull);
    s.desk = Desk.sales;
    final v = s.walkIns.firstWhere((v) => v['name'] == 'Walk In')['id'];
    expect(s.meet(v), isNull); expect(s.meet(v), isNotNull); expect(s.leave(v, 'Just looking'), isNull);
    expect(s.post(name: 'Car', photos: []), isNotNull); expect(s.post(name: 'Car', photos: ['x']), isNull); expect(s.postsToSee.length, 2);
    s.desk = Desk.service;
    expect(s.bill(ticketId: rq, what: 'Oil'), isNotNull); expect(s.bill(ticketId: rq, what: 'Oil', amount: 3000), isNull);
    final b = s.bills.firstWhere((b) => b['ticketId'] == rq)['id'];
    expect(s.collect(b, 'Cash', '').$2, isNotNull);
    s.desk = Desk.servicecash;
    final (p, no) = s.collect(b, 'Cash', ''); expect(no, isNull); expect(s.collect(b, 'Cash', '').$2, isNotNull); expect(s.checkPay(p!['id']), isNotNull);
    s.desk = Desk.cashier;
    expect(s.pay('AL 2058', 99999999, 'Cash', '').$2, isNotNull); expect(s.pay('AL 2058', 100000, 'Cash', '').$2, isNull); expect(s.paid('AL 2058'), 100000);
    s.desk = Desk.accountant;
    expect(s.checkPay(p['id']), isNull); expect(s.checkPay(p['id']), isNotNull);
    s.desk = Desk.owner;
    expect(s.setLanding('seagull', ''), isNull); expect(s.lead.id, 'seagull'); expect(s.review(s.postsToSee.first['id'], 'hold'), isNull); expect(s.heldPosts.length, 1);
  });
  test('cars, leads and times', () {
    s.desk = Desk.cashier;
    expect(s.setInfo('seagull', contact: sellers.first), isNotNull);
    s.desk = Desk.sales;
    expect(s.setInfo('leopard5', contact: sellers.first, hide: true), isNotNull, reason: 'it opens the landing page');
    expect(s.setInfo('seagull', contact: 'Nobody'), isNotNull); expect(s.setInfo('seagull', contact: sellers[1], price: 2000000, hide: true), isNull);
    expect(s.shown.any((c) => c.id == 'seagull'), isFalse); expect(s.priceOf('seagull')!.$1, 2000000); expect(advise('small electric car', skip: s.hidden).any((m) => m.car.id == 'seagull'), isFalse);
    expect(s.leads.map((l) => l.name), containsAll(['Bereket Alemu', 'Meron Girma', 'Samrawit Hailu', 'Kidist Abebe'])); expect(s.leads.any((l) => l.name == 'Abdi Kemal'), isFalse);
    expect(s.setLead('Bereket Alemu', 'Contacted', sellers[1], 'Call on Monday'), isNull); expect(s.setLead('Nobody', 'New', sellers[1], ''), isNotNull);
    final soon = DateTime.now().add(const Duration(days: 2));
    expect(s.setSlot('RQ 2063', soon), isNotNull, reason: 'take it first'); expect(s.takeTicket('RQ 2063'), isNull); expect(s.setSlot('RQ 2063', DateTime(2020)), isNotNull); expect(s.setSlot('RQ 2063', soon), isNull); expect(s.slotText('RQ 2063'), isNotEmpty);
  });
  test('birr', () { expect(birr(8400000), 'ETB 8,400,000'); expect(birr(950), 'ETB 950'); });

  test('prices, warranty and scans follow the same rules as the website', () {
    final s = Store(persist: false);
    s.deskIn(Desk.cashier); expect(s.setPrices({'tang': 5}), isNotNull);
    s.deskIn(Desk.sales); expect(s.setPrices({'tang': 0}), isNotNull); expect(s.setPrices({'tang': 6000000, 'nobody': 4}), isNull); expect(s.priceOf('tang')!.$1, 6000000); expect(s.setPrices({'tang': 6000000}), 'Nothing has changed.');
    expect(s.writeWarranty({'covered': 'a', 'time': 'b'}), isNotNull);
    s.deskIn(Desk.owner); expect(s.approveWarranty(true), contains('sample words')); expect(s.liveWarranty, isNull);
    s.deskIn(Desk.service); expect(s.writeWarranty({'covered': 'Motor'}), isNotNull); expect(s.writeWarranty({'covered': 'Motor', 'time': '2 years'}), isNull); expect(s.approveWarranty(true), isNotNull);
    s.deskIn(Desk.owner); expect(s.approveWarranty(true), isNull); expect(s.liveWarranty!['covered'], 'Motor');
    s.deskIn(Desk.manager); expect(s.writeWarranty({'covered': 'Motor and gearbox', 'time': '2 years'}), isNull); expect(s.liveWarranty!['covered'], 'Motor');
    s.deskIn(Desk.owner); expect(s.approveWarranty(false), isNull); expect(s.liveWarranty, isNull); expect(s.media('tang'), isEmpty);
  });
}
