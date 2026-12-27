import 'package:alif_one/data/cars.dart';
import 'package:alif_one/main.dart';
import 'package:alif_one/screens/car.dart';
import 'package:alif_one/store.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

/// Opens every main screen at several sizes. Any overflow or layout error fails the test.
void main() {
  setUpAll(() async {
    for (final (family, file) in [('Archivo', 'ArchivoText'), ('ArchivoWide', 'ArchivoWide'), ('ArchivoTitle', 'ArchivoTitle')]) {
      await (FontLoader(family)..addFont(rootBundle.load('assets/fonts/$file.ttf'))).load();
    }
  });
  Future<void> open(WidgetTester t, Size s, {String view = 'app'}) async {
    t.view.physicalSize = s;
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.reset);
    store..reset()..desk = null..view = view..me = sampleCustomer;
    store.banner.value = null;
    await t.pumpWidget(AlifOne(key: UniqueKey()));
    await t.pump(const Duration(seconds: 2));
  }

  Future<void> tap(WidgetTester t, Finder f) async {
    await t.tap(f.first, warnIfMissed: false);
    await t.pump();
    await t.pump(const Duration(seconds: 2));
  }

  for (final (name, size) in [('small phone', const Size(320, 640)), ('phone', const Size(390, 844)), ('laptop', const Size(1366, 620))]) {
    testWidgets('five tabs on $name', (t) async {
      final sem = t.ensureSemantics();
      await open(t, size);
      for (final x in ['Explore', 'Orders', 'Garage', 'More', 'Home']) { await tap(t, find.text(x)); expect(t.takeException(), isNull, reason: x); }
      sem.dispose();
    });
  }

  testWidgets('Inside goes into the same car and back out, it is not a tab', (t) async {
    await open(t, const Size(320, 640));
    final c = cars.firstWhere((c) => c.inside.length > 1);
    t.state<NavigatorState>(find.byType(Navigator).first).push(MaterialPageRoute<void>(builder: (_) => CarScreen(c)));
    await t.pump(const Duration(seconds: 1)); await t.pump(const Duration(seconds: 1));
    expect(find.byType(InsideView), findsNothing);
    await tap(t, find.widgetWithText(FilledButton, 'Inside'));
    expect(find.byType(InsideView), findsOneWidget);
    await tap(t, find.bySemanticsLabel('Cabin photo 2'));
    expect(t.widget<InsideView>(find.byType(InsideView)).at, 1);
    await tap(t, find.widgetWithText(FilledButton, 'Outside'));
    expect(find.byType(InsideView), findsNothing);
    expect(t.takeException(), isNull);
  });

  testWidgets('signed out on a computer, then in, then the staff desk', (t) async {
    final sem = t.ensureSemantics();
    await open(t, const Size(1440, 810));
    store.signOut();
    await t.pump(const Duration(seconds: 1));
    await tap(t, find.text('Try the demo'));
    await tap(t, find.text('Customer'));
    expect(t.takeException(), isNull);
    await tap(t, find.text('Show the staff desk next to it'));
    expect(find.text('Manager'), findsOneWidget);
    expect(t.takeException(), isNull);
    sem.dispose();
  });

  testWidgets('split view: staff update reaches the customer phone', (t) async {
    final sem = t.ensureSemantics();
    await open(t, const Size(1440, 810), view: 'split');
    store.deskIn(Desk.imports); await t.pump(const Duration(seconds: 1));
    await tap(t, find.text('Mark: Djibouti arrival'));
    await tap(t, find.text('Confirm'));
    expect(store.order('AL 2041')!.step, 3);
    expect(find.textContaining('The ship has arrived'), findsWidgets);
    expect(find.text('Mark: Djibouti arrival'), findsNothing); // the staff list redraws too
    expect(find.text('Mark: Customs clearance'), findsOneWidget);
    await t.pump(const Duration(seconds: 7));
    expect(t.takeException(), isNull);
    sem.dispose();
  });

  testWidgets('a double tap on Send keeps the staff desk open and sends once', (t) async {
    final sem = t.ensureSemantics();
    await open(t, const Size(1200, 800), view: 'staff');
    store.deskIn(Desk.sales);
    await t.pump(const Duration(seconds: 1));
    await tap(t, find.text('Send quotation'));
    await t.enterText(find.byType(TextField).first, '5000000');
    final send = find.text('Send to customer');
    await t.tap(send); await t.tap(send, warnIfMissed: false);
    await t.pump(); await t.pump(const Duration(seconds: 2));
    expect(find.textContaining('Bereket Alemu'), findsWidgets);
    expect(store.notes.where((n) => n.title == 'Your quotation is ready').length, 1);
    expect(t.takeException(), isNull);
    sem.dispose();
  });

  testWidgets('back returns to Home, and a garage alert opens the garage', (t) async {
    final sem = t.ensureSemantics();
    await open(t, const Size(390, 844));
    await tap(t, find.text('Explore'));
    await t.binding.handlePopRoute();
    await t.pump(const Duration(seconds: 1));
    expect(find.text('New on the lot'), findsOneWidget);
    store.notes.add(Entry(customer: sampleCustomer, title: 'Your car is in My Garage', text: 'x', ref: 'garage', at: DateTime.now()));
    await tap(t, find.text('More'));
    await tap(t, find.text('Alerts'));
    await tap(t, find.text('Your car is in My Garage'));
    expect(find.text('Next check'), findsOneWidget);
    sem.dispose();
  });

  testWidgets('lists open in our own sheet and keep the choice', (t) async {
    await open(t, const Size(390, 844), view: 'staff');
    store.deskIn(Desk.showroom); await t.pump(const Duration(seconds: 1));
    await tap(t, find.text('New visitor'));
    await t.enterText(find.byType(TextField).first, 'Test Guest');
    await tap(t, find.text('Not sure yet'));
    expect(find.text('BYD Leopard 5'), findsOneWidget);
    await tap(t, find.text('BYD Leopard 5'));
    expect(find.text('Not sure yet'), findsNothing); expect(find.text('BYD Leopard 5'), findsOneWidget);
    await tap(t, find.text('Write down'));
    expect(store.visits.any((v) => v['name'] == 'Test Guest' && v['carId'] == 'leopard5'), isTrue);
    store.deskIn(Desk.manager); await t.pump(const Duration(seconds: 1));
    final job = store.tickets.firstWhere((x) => x.assignee == null && x.type == 'Test drive');
    await tap(t, find.text('Give to')); await tap(t, find.text('Mahlet D.').last);
    expect(job.assignee, 'Mahlet D.'); expect(t.takeException(), isNull);
  });

  for (final d in Desk.values) {
    testWidgets('${deskText[d]} pages, wide and narrow', (t) async {
      for (final s in [const Size(1200, 800), const Size(390, 844)]) {
        await open(t, s, view: 'staff');
        store.deskIn(d);
        final seen = <String>{};
        await t.pump(const Duration(seconds: 1));
        for (final x in ['Team', 'Visitors', 'Leads', 'Quotations', 'Imports', 'Car payments', 'Service till', 'Payments', 'Requests', 'Test drives', 'Bills', 'Chat', 'Stock', 'Posts', 'Landing page', 'Record']) {
          final bar = find.byType(ListView).first, step = s.width > 860 ? const Offset(0, -260) : const Offset(-260, 0);
          await t.drag(bar, step * -20, warnIfMissed: false); await t.pump(const Duration(seconds: 1));
          for (var i = 0; i < 8 && find.text(x).evaluate().isEmpty; i++) { await t.drag(bar, step, warnIfMissed: false); await t.pump(const Duration(seconds: 1)); }
          if (find.text(x).evaluate().isEmpty) { expect(d == Desk.owner && x != 'Team', isFalse, reason: 'the owner sees $x'); continue; }
          seen.add(x);
          await tap(t, find.text(x));
          expect(t.takeException(), isNull, reason: '$x $s');
        }
        expect(seen, isNotEmpty);
      }
    });
  }
}
