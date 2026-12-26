import 'package:flutter/material.dart';
import '../data/cars.dart';
import '../route_map.dart';
import '../store.dart';
import '../theme.dart';
import '../widgets.dart';
import 'chat.dart';
import 'configure.dart';
import 'shell.dart';

class OrdersScreen extends StatelessWidget {
  const OrdersScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(body: Live((context) {
        final o = store.myOrders, t = store.myTickets;
        return ListView(padding: EdgeInsets.fromLTRB(0, MediaQuery.paddingOf(context).top + 14, 0, MediaQuery.paddingOf(context).bottom + 24), children: [
          Padding(padding: const EdgeInsets.fromLTRB(20, 0, 8, 12), child: Row(children: [Expanded(child: Text('Orders', style: display(30))), TextButton.icon(onPressed: () => go(context, const ConfigureScreen()), icon: const Icon(Icons.add_rounded, size: 20), label: const Text('New'))])),
          if (o.isEmpty) Empty(icon: Icons.route_outlined, title: 'No orders yet', text: 'Build a car and Alif sends you a quotation.', action: 'Build a car', onAction: () => go(context, const ConfigureScreen())),
          for (final x in o) Padding(padding: const EdgeInsets.fromLTRB(20, 0, 20, 12), child: Tap(radius: 18, color: C.panel, label: '${x.id}, ${x.car.full}', onTap: () => go(context, OrderScreen(x.id)), child: Column(children: [
                Padding(padding: const EdgeInsets.all(14), child: Row(children: [
                  ClipRRect(borderRadius: BorderRadius.circular(12), child: SizedBox(width: 92, height: 70, child: Photo(x.car.coverPhoto))), const SizedBox(width: 14),
                  Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(x.car.full, style: title(17)), const SizedBox(height: 3), Text('${x.id}, ${x.paint}', style: face(13.5, color: C.mute)), const SizedBox(height: 7), Pill(x.headline, color: x.delivered ? C.mute : statusColor(x.status))])),
                  Icon(Icons.chevron_right_rounded, color: C.mute)])),
                if (x.open) _Steps(x.step),
              ]))),
          if (t.isNotEmpty) const Heading('Requests'),
          for (final x in t) TicketTile(x),
        ]);
      }));
}

class _Steps extends StatelessWidget {
  const _Steps(this.step);
  final int step;
  @override
  Widget build(BuildContext context) => Padding(padding: const EdgeInsets.fromLTRB(14, 0, 14, 14), child: Row(children: [for (var i = 0; i < milestones.length; i++) Expanded(child: Container(height: 4, margin: EdgeInsets.only(right: i == milestones.length - 1 ? 0 : 4), decoration: BoxDecoration(color: i <= step ? C.red : C.line, borderRadius: BorderRadius.circular(2))))]));
}

class TicketTile extends StatelessWidget {
  const TicketTile(this.t, {super.key});
  final Ticket t;
  @override
  Widget build(BuildContext context) => ListTile(contentPadding: const EdgeInsets.fromLTRB(20, 4, 16, 4), onTap: () => go(context, TicketScreen(t.id)), title: Text('${t.type}: ${t.title}', style: face(15.5, weight: 640)), subtitle: Padding(padding: const EdgeInsets.only(top: 5), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [if (store.slotText(t.id).isNotEmpty) Padding(padding: const EdgeInsets.only(bottom: 4), child: Text('Your time: ${store.slotText(t.id)}', style: face(14, weight: 620, color: C.text))), Pill(ticketText[t.status]!, color: ticketColor(t.status))])), trailing: Icon(Icons.chevron_right_rounded, color: C.mute));
}

class OrderScreen extends StatelessWidget {
  const OrderScreen(this.id, {super.key});
  final String id;

  Future<void> answer(BuildContext context, bool yes) async {
    if (!yes) {
      final sure = await showDialog<bool>(context: context, builder: (c) => AlertDialog(title: Text('Decline this quotation?', style: title(19)), content: const Text('The order closes. You can always build a new one.'), actions: [TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Keep it')), TextButton(onPressed: () => Navigator.pop(c, true), child: const Text('Decline'))]));
      if (sure != true) return;
    }
    final e = store.answerQuote(id, yes);
    if (context.mounted) toast(context, e ?? (yes ? 'Accepted. Alif confirms the order next.' : 'Quotation declined.'));
  }

  @override
  Widget build(BuildContext context) => Live((context) {
        final o = store.order(id);
        if (o == null || o.customer != store.me) return const PageShell(title: 'Order', child: Empty(icon: Icons.search_off_rounded, title: 'Order not found', text: 'It is not in your account.'));
        final moving = o.status == OrderStatus.confirmed;
        return PageShell(
          title: o.id,
          bottom: o.status == OrderStatus.quoted ? Row(children: [Expanded(child: OutlinedButton(onPressed: () => answer(context, false), child: const Text('Decline'))), const SizedBox(width: 10), Expanded(flex: 2, child: FilledButton(onPressed: () => answer(context, true), child: const Text('Accept quotation')))]) : null,
          child: ListView(padding: const EdgeInsets.only(bottom: 32), children: [
            if (moving) RouteMap(step: o.step, height: 236) else SizedBox(height: 220, width: double.infinity, child: Photo(o.car.coverPhoto, label: o.car.full)),
            Padding(padding: const EdgeInsets.fromLTRB(20, 20, 20, 0), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(o.headline, style: display(27)), const SizedBox(height: 8),
              Text(moving ? o.story : switch (o.status) { OrderStatus.sent => 'The sales desk is checking your ${o.car.full}.', OrderStatus.quoted => 'Read the price and answer when you are ready.', OrderStatus.accepted => 'You accepted. Alif confirms the order, then the import starts.', _ => 'This order is closed.' }, style: face(16, color: C.mute)),
              if (moving && !o.delivered) Padding(padding: const EdgeInsets.only(top: 8), child: Text('The map shows the last step Alif confirmed, not a live position.', style: face(13, color: C.mute))),
            ])),
            if (o.price != null) Padding(padding: const EdgeInsets.fromLTRB(20, 20, 20, 0), child: Container(padding: const EdgeInsets.all(18), decoration: BoxDecoration(color: C.panel, borderRadius: BorderRadius.circular(18), border: Border.all(color: o.status == OrderStatus.quoted ? C.red : C.line)), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('Quotation from Alif', style: face(14, color: C.mute)), const SizedBox(height: 5), Text(birr(o.price!), style: display(25)), if (o.quoteNote.isNotEmpty) ...[const SizedBox(height: 8), Text(o.quoteNote, style: face(14.5))], for (final p in store.payments.where((p) => p['orderId'] == o.id)) Padding(padding: const EdgeInsets.only(top: 10), child: Row(children: [Expanded(child: Text('${day(DateTime.parse(p['at']))}, ${p['method'].toLowerCase()}', style: face(14, color: C.mute))), Text(birr(p['amount']), style: face(14.5, weight: 640))])), if (store.paid(o.id) > 0) Padding(padding: const EdgeInsets.only(top: 10), child: Row(children: [Expanded(child: Text('Still open', style: face(14.5, weight: 640))), Text(birr(o.price! - store.paid(o.id)), style: face(14.5, weight: 680))]))]))),
            if (moving) ...[const Heading('The journey'), _Timeline(o)],
            const Heading('Your car'),
            Padding(padding: const EdgeInsets.symmetric(horizontal: 20), child: Facts({'Model': o.car.full, 'Version': o.trim, 'Outside': o.paint, 'Inside': o.interior, if (o.note.isNotEmpty) 'Note': o.note, 'Requested': day(o.created)})),
            Padding(padding: const EdgeInsets.fromLTRB(20, 22, 20, 0), child: OutlinedButton.icon(onPressed: () => contactSheet(context, about: o.car.full, onChat: () => go(context, ChatScreen(about: '${o.car.full}, ${o.id}'))), icon: const Icon(Icons.support_agent_rounded, size: 21), label: const Text('Ask about this order'))),
          ]),
        );
      });
}

class _Timeline extends StatelessWidget {
  const _Timeline(this.o);
  final Order o;
  @override
  Widget build(BuildContext context) => Padding(padding: const EdgeInsets.symmetric(horizontal: 20), child: Column(children: [
        for (var i = 0; i < milestones.length; i++)
          IntrinsicHeight(child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            SizedBox(width: 26, child: Column(children: [
              Container(width: 20, height: 20, decoration: BoxDecoration(shape: BoxShape.circle, color: i <= o.step ? C.red : C.ink, border: Border.all(color: i <= o.step ? C.red : C.dot, width: 2)), child: i <= o.step ? const Icon(Icons.check_rounded, size: 13, color: Colors.white) : null),
              if (i < milestones.length - 1) Expanded(child: Container(width: 2, color: i < o.step ? C.red : C.line)),
            ])), const SizedBox(width: 14),
            Expanded(child: Padding(padding: const EdgeInsets.only(bottom: 20), child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [Expanded(child: Text(milestones[i], style: face(16, weight: i == o.step ? 720 : 540, color: i <= o.step ? C.text : C.mute, height: 1.25))), Text(i <= o.step ? day(o.times[i]) : (i == o.step + 1 ? 'Next' : ''), style: face(13.5, color: C.mute))]))),
          ])),
      ]));
}

class TicketScreen extends StatelessWidget {
  const TicketScreen(this.id, {super.key});
  final String id;
  @override
  Widget build(BuildContext context) => PageShell(title: 'Request', child: Live((context) {
        final t = store.ticket(id);
        if (t == null || t.customer != store.me) return const Empty(icon: Icons.search_off_rounded, title: 'Request not found', text: 'It is not in your account.');
        return ListView(padding: const EdgeInsets.all(20), children: [
          Text(t.title, style: display(26)), const SizedBox(height: 10), Pill(ticketText[t.status]!, color: ticketColor(t.status)), const SizedBox(height: 18),
          if (t.reply.isNotEmpty) Container(padding: const EdgeInsets.all(18), margin: const EdgeInsets.only(bottom: 18), decoration: BoxDecoration(color: C.panel, borderRadius: BorderRadius.circular(18)), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('${t.assignee} at Alif', style: face(14, color: C.mute)), if (t.offer != null) ...[const SizedBox(height: 6), Text(birr(t.offer!), style: display(24)), Text('Valuation, final after inspection', style: face(13.5, color: C.mute))], const SizedBox(height: 8), Text(t.reply, style: face(16))])),
          Facts({'Request': t.type, if (t.details.isNotEmpty) 'Details': t.details, if (t.upgradeId != null) 'Upgrade to': carById(t.upgradeId!).full, 'Sent': ago(t.created), if (store.slotText(t.id).isNotEmpty) 'Your time': store.slotText(t.id), 'Looked after by': t.assignee ?? 'Waiting for a specialist', 'Reference': t.id}),
          for (final b in store.bills.where((b) => b['ticketId'] == t.id)) Container(width: double.infinity, padding: const EdgeInsets.all(18), margin: const EdgeInsets.only(top: 18), decoration: BoxDecoration(color: C.panel, borderRadius: BorderRadius.circular(18)), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('Bill ${b['id']}', style: face(14, color: C.mute)), const SizedBox(height: 5), Text(birr(b['amount']), style: display(23)), const SizedBox(height: 4), Text(b['what'], style: face(15)), const SizedBox(height: 8), Pill(store.billPaid(b['id']) ? 'Paid, thank you' : 'Pay at the service cashier', color: store.billPaid(b['id']) ? C.good : C.red)])),
          const SizedBox(height: 22), OutlinedButton.icon(onPressed: () => go(context, ChatScreen(about: '${t.type}, ${t.id}')), icon: const Icon(Icons.chat_bubble_outline_rounded, size: 20), label: const Text('Chat about this')),
        ]);
      }));
}
