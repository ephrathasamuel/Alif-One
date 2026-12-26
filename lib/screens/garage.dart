import 'package:flutter/material.dart';
import '../store.dart';
import '../theme.dart';
import '../widgets.dart';
import 'explore.dart';
import '../data/cars.dart';
import 'orders.dart';
import 'shell.dart';
import 'tradein.dart';

class GarageScreen extends StatelessWidget {
  const GarageScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(body: Live((context) {
        final v = store.myVehicles, help = store.myTickets.where((t) => t.type != 'Test drive' && t.type != 'Trade in').toList();
        final coming = store.myOrders.where((o) => o.status == OrderStatus.confirmed && !o.owned).toList();
        return ListView(padding: EdgeInsets.fromLTRB(0, MediaQuery.paddingOf(context).top + 14, 0, MediaQuery.paddingOf(context).bottom + 24), children: [
          Padding(padding: const EdgeInsets.fromLTRB(20, 0, 20, 14), child: Text('My Garage', style: display(30))),
          if (v.isEmpty) Empty(icon: Icons.garage_outlined, title: 'Your garage is ready', text: coming.isEmpty ? 'After Alif hands over your car, its papers, service and parts live here.' : 'Your ${coming.first.car.full} moves in here after handover.', action: 'Explore cars', onAction: () => Shell.tab(context, 1)),
          for (final x in v) _VehicleCard(x),
          if (v.isNotEmpty && coming.isNotEmpty) Padding(padding: const EdgeInsets.fromLTRB(20, 14, 20, 0), child: Tap(radius: 16, border: C.line, onTap: () => go(context, OrderScreen(coming.first.id)), child: Padding(padding: const EdgeInsets.all(16), child: Row(children: [Icon(Icons.directions_boat_outlined, color: C.redText), const SizedBox(width: 14), Expanded(child: Text('${coming.first.car.full} moves in after handover', style: face(15, weight: 600))), Icon(Icons.chevron_right_rounded, color: C.mute)])))),
          if (help.isNotEmpty) const Heading('Service history'),
          for (final t in help) TicketTile(t),
          if (v.isNotEmpty) ...[
            Heading('Ready for the next one?', action: 'Trade in', onAction: () => go(context, TradeInScreen(from: v.first))),
            SizedBox(height: 280, child: ListView.separated(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 20), itemCount: 3, separatorBuilder: (_, _) => const SizedBox(width: 12), itemBuilder: (_, i) => SizedBox(width: 250, child: CarCard(cars[i])))),
          ],
        ]);
      }));
}

class _VehicleCard extends StatelessWidget {
  const _VehicleCard(this.v);
  final Vehicle v;
  @override
  Widget build(BuildContext context) {
    final now = DateTime.now(), n = v.nextService, left = DateTime.utc(n.year, n.month, n.day).difference(DateTime.utc(now.year, now.month, now.day)).inDays, total = v.nextService.difference(v.delivered).inDays;
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Padding(padding: const EdgeInsets.symmetric(horizontal: 20), child: ClipRRect(borderRadius: BorderRadius.circular(22), child: SizedBox(height: 250, width: double.infinity, child: Stack(fit: StackFit.expand, children: [
        Photo(v.car.coverPhoto, label: 'A ${v.car.full} from Alif stock'),
        const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment(0, -.1), end: Alignment.bottomCenter, colors: [Color(0x00000000), Color(0xE60B0B0C)]))),
        Positioned(left: 18, right: 18, bottom: 16, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(v.car.full, style: display(24, color: Colors.white)), const SizedBox(height: 4), Text('${v.paint}, with you since ${day(v.delivered)}', style: face(14.5, color: const Color(0xFFE4E2E6)))])),
      ])))),
      Padding(padding: const EdgeInsets.fromLTRB(20, 20, 20, 0), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [Expanded(child: Text('Next check', style: face(15, color: C.mute))), Text(left < 0 ? 'Due now' : (left == 0 ? 'Today' : 'In $left days'), style: face(15, weight: 680, color: left < 14 ? C.wait : C.text))]), const SizedBox(height: 9),
        ClipRRect(borderRadius: BorderRadius.circular(3), child: LinearProgressIndicator(value: (1 - left / total).clamp(0.03, 1.0), minHeight: 6, backgroundColor: C.line, color: C.red, semanticsLabel: 'Time until the next check')), const SizedBox(height: 8),
        Text('${day(v.nextService)}. Sample reminder every six months, Alif sets the real plan.', style: face(13, color: C.mute)),
      ])),
      const SizedBox(height: 14),
      for (final (icon, name, text, run) in <(IconData, String, String, VoidCallback)>[
        (Icons.build_outlined, 'Book service', 'Choose a day, Alif confirms', () => ask(context, v, 'Service', const ['Regular check', 'Battery check', 'Tyres', 'Something is wrong'])),
        (Icons.settings_input_component_outlined, 'Spare parts', 'Ask for a part and its price', () => ask(context, v, 'Spare parts', const ['Tyres', 'Brake pads', 'Charger or cable', 'Glass or lights', 'Other part'])),
        (Icons.verified_outlined, 'Warranty', 'Terms and questions', () => ask(context, v, 'Warranty', const ['Send me the terms', 'Make a claim'])),
        (Icons.folder_outlined, 'Papers', 'Order, price and handover', () => papers(context, v)),
        (Icons.help_outline_rounded, 'Get help', 'Ask anything about this car', () => ask(context, v, 'Support', const ['Charging', 'Screen and software', 'Papers', 'Something else'])),
      ]) ListTile(contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 2), leading: Icon(icon, color: C.redText), title: Text(name, style: face(16, weight: 640)), subtitle: Text(text, style: face(13.5, color: C.mute)), trailing: Icon(Icons.chevron_right_rounded, color: C.mute), onTap: run),
    ]);
  }
}

/// The approved warranty text. Only shown when there is one.
class WarrantyWords extends StatelessWidget {
  const WarrantyWords({super.key});
  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        for (final (k, name, _) in warrantyParts) if ('${store.liveWarranty![k] ?? ''}'.isNotEmpty) Padding(padding: const EdgeInsets.only(bottom: 11), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(name, style: face(14.5, weight: 660)), const SizedBox(height: 2), Text(store.liveWarranty![k], style: face(15, color: C.mute))])),
        Text('Approved by Alif on ${day(DateTime.parse(store.warranty['okAt']))}.', style: face(13, color: C.mute)),
      ]);
}

void papers(BuildContext context, Vehicle v) {
  final o = store.order(v.orderId);
  formSheet(context, 'Papers', (c, _) => Facts({'Car': v.car.full, 'Order': v.orderId, if (o?.price != null) 'Price (sample)': birr(o!.price!), if (o != null) 'Ordered': day(o.created), 'Handed over': day(v.delivered), 'Ownership': 'Verified by Alif', 'Warranty terms': store.liveWarranty == null ? 'Shown when Alif approves them' : 'Approved on ${day(DateTime.parse(store.warranty['okAt']))}'}));
}

void ask(BuildContext context, Vehicle v, String type, List<String> topics) {
  var topic = topics.first, when = 'Any weekday';
  final text = TextEditingController();
  formSheet(context, type, (c, set) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        if (type == 'Warranty') Padding(padding: const EdgeInsets.only(bottom: 14), child: store.liveWarranty == null ? null : const WarrantyWords()),
        if (type == 'Warranty' && store.liveWarranty == null) Padding(padding: const EdgeInsets.only(bottom: 12), child: Text('Warranty terms appear here once Alif approves the text. Until then the service desk answers you directly.', style: face(14, color: C.mute))),
        ChoiceRow(padding: EdgeInsets.zero, items: topics, value: topic, onPick: (x) => set(() => topic = x)), const SizedBox(height: 12),
        if (type == 'Service') ...[ChoiceRow(padding: EdgeInsets.zero, items: const ['Any weekday', 'Saturday', 'As soon as possible'], value: when, onPick: (x) => set(() => when = x)), const SizedBox(height: 12)],
        TextField(controller: text, maxLines: 3, maxLength: 300, decoration: const InputDecoration(hintText: 'Add details, if you like')), const SizedBox(height: 10),
        FilledButton(onPressed: () { if (!sheetOpen(c)) return; store.sendTicket(type: type, title: '$topic, ${v.car.name}', details: [if (type == 'Service') when, text.text.trim()].where((x) => x.isNotEmpty).join('. ')); Navigator.pop(c); toast(context, 'Sent to the service desk.'); }, child: const Text('Send to Alif')),
      ])).whenComplete(() => Future.delayed(const Duration(milliseconds: 400), text.dispose));
}
