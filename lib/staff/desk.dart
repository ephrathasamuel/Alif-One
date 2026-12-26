import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import '../data/cars.dart';
import '../screens/chat.dart';
import '../screens/shell.dart';
import '../platform/embed.dart';
import '../store.dart';
import '../theme.dart';
import '../widgets.dart';

part 'more_pages.dart';

/// The staff web portal. Each desk signs in to its own work, not to a shared dashboard.
class StaffDesk extends StatelessWidget {
  const StaffDesk({super.key});
  @override
  Widget build(BuildContext context) => Theme(
        data: appTheme(dark: !C.light),
        child: Live((context) => store.desk == null ? const _SignIn() : _Desk(key: ValueKey(store.desk))),
      );
}

const _jobs = {Desk.owner: 'Sees everything, reviews posts, switches the car on the landing page', Desk.manager: 'Runs the day: gives work to people, follows every desk', Desk.sales: 'Quotations, test drives, visitors and customer chats', Desk.showroom: 'Welcomes visitors, test drives, which car stands where', Desk.cashier: 'Takes payments for cars and prints receipts', Desk.servicecash: 'Collects bills for service and spare parts', Desk.accountant: 'Checks payments, follows what is still owed', Desk.imports: 'Moves cars through the seven steps', Desk.service: 'Service, parts, warranty and trade ins, writes the bills'};

class _SignIn extends StatelessWidget {
  const _SignIn();
  @override
  Widget build(BuildContext context) => Scaffold(body: Center(child: SingleChildScrollView(padding: const EdgeInsets.all(24), child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 460), child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Align(alignment: Alignment.centerLeft, child: Image.asset('assets/brand/logo.png', height: 78, color: C.logo, semanticLabel: 'Alif Car Import')), const SizedBox(height: 22),
        Text('Try the demo', style: display(31)), const SizedBox(height: 6), Text('Touch a person and you are in. Each one sees only what the job needs. All names and figures are samples.', style: face(15.5, color: C.deskMute)), const SizedBox(height: 20),
        if (store.view == 'staff') Padding(padding: const EdgeInsets.only(bottom: 10), child: Tap(radius: 14, color: C.card, border: C.rule, label: 'Sign in: Customer', onTap: () { store.signIn(sampleCustomer); store.setView('app'); }, child: Padding(padding: const EdgeInsets.all(16), child: Row(children: [
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('Customer', style: title(17)), const SizedBox(height: 2), Text('Orders, garage, service, trade in and chat', style: face(14, color: C.deskMute))])), const Icon(Icons.arrow_forward_rounded, color: C.red)])))),
        for (final d in Desk.values) Padding(padding: const EdgeInsets.only(bottom: 10), child: Tap(radius: 14, color: C.card, border: C.rule, label: 'Sign in: ${deskText[d]}', onTap: () => store.deskIn(d), child: Padding(padding: const EdgeInsets.all(16), child: Row(children: [
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(deskText[d]!, style: title(17)), const SizedBox(height: 2), Text(_jobs[d]!, style: face(14, color: C.deskMute))])), const Icon(Icons.arrow_forward_rounded, color: C.red)])))),
        if (store.view == 'staff') TextButton(onPressed: () => store.setView('app'), child: const Text('Back to the customer app')),
      ])))));
}

typedef _Page = (IconData, String, int Function(), Widget Function());

class _Desk extends StatefulWidget {
  const _Desk({super.key});
  @override
  State<_Desk> createState() => _DeskState();
}

class _DeskState extends State<_Desk> {
  int at = 0;
  static int waitingSales() => store.orders.where((o) => o.status == OrderStatus.sent || o.status == OrderStatus.accepted).length;
  static int waitingImport() => store.orders.where((o) => o.status == OrderStatus.confirmed && !o.owned).length;
  static int openTickets(bool drives) => store.tickets.where((t) => store.handles(t) && (t.type == 'Test drive') == drives && (t.status == TicketStatus.sent || t.status == TicketStatus.assigned)).length;
  static int unanswered() => _threads().where((c) => store.chatOf(c).last.by.isEmpty || store.chatOf(c).last.by == 'Automatic reply').length;
  static List<String> _threads() { final l = {for (final m in store.chat) m.customer}.toList(); l.sort((a, b) => store.chatOf(b).last.at.compareTo(store.chatOf(a).last.at)); return l; }

  late final List<_Page> pages = switch (store.desk!) {
    Desk.owner => [_today, _team, _visitors, _leads, _quotes, _imports, _carPay, _till, _books, _tickets, _drives, _bills, _chat, _stock, _prices, _warranty, _posts, _landing, _record],
    Desk.sales => [_quotes, _leads, _visitors, _drives, _tickets, _chat, _stock, _prices, _posts], Desk.imports => [_imports, _posts], Desk.service => [_tickets, _bills, _warranty, _chat, _posts],
    Desk.showroom => [_visitors, _drives, _stock, _posts], Desk.cashier => [_carPay, _posts], Desk.servicecash => [_till, _posts], Desk.accountant => [_books, _posts],
    Desk.manager => [_team, _visitors, _leads, _quotes, _imports, _tickets, _drives, _bills, _chat, _stock, _prices, _warranty, _posts, _record] };
  // Not const on purpose: a const page is never redrawn when the record changes.
  // ignore_for_file: prefer_const_constructors
  static final _Page _quotes = (Icons.request_quote_outlined, 'Quotations', waitingSales, () => _Quotes());
  static final _Page _imports = (Icons.directions_boat_outlined, 'Imports', waitingImport, () => _Imports());
  static final _Page _tickets = (Icons.build_outlined, 'Requests', () => openTickets(false), () => _Tickets(drives: false));
  static final _Page _drives = (Icons.event_available_outlined, 'Test drives', () => openTickets(true), () => _Tickets(drives: true));
  static final _Page _chat = (Icons.chat_bubble_outline_rounded, 'Chat', unanswered, () => _Chats(_threads()));
  static final _Page _today = (Icons.grid_view_rounded, 'Today', () => store.postsToSee.length + store.heldPosts.length, () => _Today());
  static final _Page _team = (Icons.groups_outlined, 'Team', () => store.tickets.where((t) => t.status == TicketStatus.sent).length, () => _Team());
  static final _Page _leads = (Icons.person_search_outlined, 'Leads', () => store.leads.where((l) => l.state == 'New').length, () => _Leads());
  static final _Page _visitors = (Icons.waving_hand_outlined, 'Visitors', () => store.walkIns.length, () => _Visitors());
  static final _Page _carPay = (Icons.payments_outlined, 'Car payments', () => 0, () => _CarPay());
  static final _Page _till = (Icons.point_of_sale_outlined, 'Service till', () => store.openBills.length, () => _Till());
  static final _Page _books = (Icons.menu_book_outlined, 'Payments', () => store.payments.where((p) => p['checked'] == '').length, () => _Books());
  static final _Page _bills = (Icons.receipt_long_outlined, 'Bills', () => 0, () => _Bills());
  static final _Page _posts = (Icons.photo_library_outlined, 'Posts', () => 0, () => _Posts());
  static final _Page _landing = (Icons.star_outline_rounded, 'Landing page', () => 0, () => _Landing());
  static final _Page _stock = (Icons.directions_car_outlined, 'Stock', () => 0, () => _Stock());
  static final _Page _prices = (Icons.sell_outlined, 'Prices', () => 0, () => _Prices());
  static final _Page _warranty = (Icons.verified_outlined, 'Warranty', () => 0, () => _Warranty());
  static final _Page _record = (Icons.history_rounded, 'Record', () => 0, () => _Record());

  @override
  Widget build(BuildContext context) => LayoutBuilder(builder: (context, box) {
        final wide = box.maxWidth > 860;
        Widget item(int i) { final (icon, name, count, _) = pages[i]; final on = i == at, n = count(); return Tap(selected: on, radius: 10, color: on ? C.red : Colors.transparent, onTap: () => setState(() => at = i), child: Padding(padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11), child: Row(mainAxisSize: wide ? MainAxisSize.max : MainAxisSize.min, children: [Icon(icon, size: 20, color: on ? Colors.white : C.deskMute), const SizedBox(width: 10), if (wide) Expanded(child: Text(name, maxLines: 1, overflow: TextOverflow.ellipsis, style: face(15, weight: 620, color: on ? Colors.white : C.deskInk))) else Text(name, style: face(15, weight: 620, color: on ? Colors.white : C.deskInk)), if (n > 0) Padding(padding: const EdgeInsets.only(left: 8), child: Text('$n', style: face(14, weight: 700, color: on ? Colors.white : C.redText)))]))); }
        final who = Row(children: [Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(deskPerson[store.desk]!, style: face(15.5, weight: 680)), Text(deskText[store.desk]!, style: face(13.5, color: C.deskMute))])), IconButton(tooltip: 'Sign out of this desk', onPressed: store.deskOut, icon: const Icon(Icons.logout_rounded, size: 20))]);
        final page = Column(crossAxisAlignment: CrossAxisAlignment.start, children: [if (at > 0) Padding(padding: const EdgeInsets.fromLTRB(14, 8, 24, 0), child: TextButton.icon(onPressed: () => setState(() => at = 0), icon: const Icon(Icons.arrow_back_ios_new_rounded, size: 16), label: const Text('Back'))),
          Padding(padding: EdgeInsets.fromLTRB(24, at > 0 ? 0 : 22, 24, 12), child: Semantics(header: true, child: Text(pages[at].$2, style: display(26)))), Expanded(child: KeyedSubtree(key: ValueKey(at), child: pages[at].$4()))]);
        return Scaffold(body: SafeArea(child: wide
            ? Row(children: [Container(width: 226, padding: const EdgeInsets.all(14), decoration: BoxDecoration(color: C.card, border: Border(right: BorderSide(color: C.rule))), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Padding(padding: const EdgeInsets.fromLTRB(8, 6, 8, 20), child: Image.asset('assets/brand/logo.png', height: 60, color: C.logo, semanticLabel: 'Alif Car Import')), Expanded(child: ListView(children: [for (var i = 0; i < pages.length; i++) Padding(padding: const EdgeInsets.only(bottom: 4), child: item(i))])), const ModeSwitch(), const SizedBox(height: 14), who])), Expanded(child: page)])
            : Column(children: [Container(color: C.card, padding: const EdgeInsets.fromLTRB(20, 10, 10, 8), child: who), if (pages.length > 1) Container(color: C.card, height: 52, padding: const EdgeInsets.only(bottom: 6), child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 12), children: [for (var i = 0; i < pages.length; i++) item(i)])), const Divider(), Expanded(child: page)])));
      });
}

Widget _list(List<Widget> kids, String empty) => kids.isEmpty
    ? Padding(padding: const EdgeInsets.fromLTRB(24, 8, 24, 0), child: Text(empty, style: face(16, color: C.deskMute)))
    : ListView(padding: const EdgeInsets.fromLTRB(24, 4, 24, 28), children: kids);

/// One piece of work: what it is, and the single next action.
class _Job extends StatelessWidget {
  const _Job({required this.title2, required this.lines, this.photo, this.state, this.stateColor, this.action, this.onAction, this.quiet = false, this.extra});
  final String title2;
  final List<String> lines;
  final String? photo, state, action;
  final Color? stateColor;
  final VoidCallback? onAction;
  final bool quiet;
  final Widget? extra;
  @override
  Widget build(BuildContext context) => LayoutBuilder(builder: (context, box) {
        final narrow = box.maxWidth < 560;
        final button = action == null ? null : (quiet ? OutlinedButton(onPressed: onAction, child: Text(action!)) : FilledButton(onPressed: onAction, child: Text(action!)));
        return Container(
          margin: const EdgeInsets.only(bottom: 10), padding: const EdgeInsets.all(14), decoration: BoxDecoration(color: C.card, borderRadius: BorderRadius.circular(14), border: Border.all(color: C.rule)),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              if (photo != null) Padding(padding: const EdgeInsets.only(right: 14), child: ClipRRect(borderRadius: BorderRadius.circular(9), child: SizedBox(width: 84, height: 66, child: Photo(photo!)))),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(title2, style: title(16.5)), for (final l in lines) if (l.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 3), child: Text(l, style: face(14, color: C.deskMute))), if (state != null) Padding(padding: const EdgeInsets.only(top: 8), child: Pill(state!, color: stateColor))])),
              if (button != null && !narrow) Padding(padding: const EdgeInsets.only(left: 14), child: button),
            ]),
            if (extra != null) Padding(padding: const EdgeInsets.only(top: 12), child: extra),
            if (button != null && narrow) Padding(padding: const EdgeInsets.only(top: 12), child: button),
          ]),
        );
      });
}

class _Quotes extends StatelessWidget {
  const _Quotes();
  void quote(BuildContext context, Order o) {
    final price = TextEditingController(text: o.price?.toString() ?? ''), note = TextEditingController(text: o.quoteNote);
    String? error;
    formSheet(context, 'Quotation for ${o.customer}', (c, set) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Facts({'Car': o.car.full, 'Version': o.trim, 'Colours': '${o.paint}, ${o.interior.toLowerCase()} cabin', if (o.note.isNotEmpty) 'Customer note': o.note}), const SizedBox(height: 16),
          TextField(controller: price, autofocus: true, keyboardType: TextInputType.number, inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(10)], decoration: InputDecoration(labelText: 'Full price in birr', errorText: error)), const SizedBox(height: 10),
          TextField(controller: note, maxLines: 2, maxLength: 200, decoration: const InputDecoration(labelText: 'What is included')), const SizedBox(height: 8),
          FilledButton(onPressed: () { if (!sheetOpen(c)) return; final e = store.sendQuote(o.id, int.tryParse(price.text), note.text); if (e != null) { set(() => error = e); return; } Navigator.pop(c); }, child: const Text('Send to customer')),
        ])).whenComplete(() => Future.delayed(const Duration(milliseconds: 400), () { price.dispose(); note.dispose(); }));
  }
  @override
  Widget build(BuildContext context) {
    final l = store.orders.where((o) => o.status != OrderStatus.confirmed).toList();
    int rank(Order o) => switch (o.status) { OrderStatus.accepted => 0, OrderStatus.sent => 1, OrderStatus.quoted => 2, _ => 3 };
    l.sort((a, b) => rank(a) != rank(b) ? rank(a) - rank(b) : a.created.compareTo(b.created));
    return _list([
      for (final o in l) _Job(photo: o.car.coverPhoto, title2: '${o.customer}, ${o.car.full}', lines: ['${o.id}, ${o.trim}, ${o.paint}', if (o.note.isNotEmpty) '"${o.note}"', if (o.price != null) birr(o.price!), 'Asked ${ago(o.created).toLowerCase()}'],
          state: switch (o.status) { OrderStatus.accepted => 'Customer accepted', OrderStatus.sent => 'Needs a price', OrderStatus.quoted => 'Waiting for the customer', _ => 'Declined by customer' }, stateColor: o.status == OrderStatus.accepted ? C.good : (o.status == OrderStatus.sent ? C.red : C.mute),
          action: switch (o.status) { OrderStatus.accepted => 'Confirm order', OrderStatus.sent => 'Send quotation', OrderStatus.quoted => 'Change price', _ => null }, quiet: o.status == OrderStatus.quoted,
          onAction: o.status == OrderStatus.accepted ? () { final e = store.confirmOrder(o.id); toast(context, e ?? 'Confirmed. The import desk has it now.'); } : () => quote(context, o)),
    ], 'No open quotations.');
  }
}

class _Imports extends StatelessWidget {
  const _Imports();
  Future<void> move(BuildContext context, Order o) async {
    final next = milestones[o.step + 1];
    final yes = await showDialog<bool>(context: context, builder: (c) => AlertDialog(backgroundColor: C.card, title: Text('Mark as: $next?', style: title(20)), content: Text('${o.customer} gets an alert now. Only confirm what you have checked, a step cannot be taken back here.'), actions: [TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Not yet')), FilledButton(onPressed: () => Navigator.pop(c, true), child: const Text('Confirm'))]));
    if (yes != true) return;
    final e = store.advance(o.id);
    if (e != null && context.mounted) toast(context, e);
  }
  @override
  Widget build(BuildContext context) {
    final l = store.orders.where((o) => o.status == OrderStatus.confirmed && !o.owned).toList()..sort((a, b) => b.step.compareTo(a.step));
    return _list([
      for (final o in l) _Job(photo: o.car.coverPhoto, title2: '${o.car.full} for ${o.customer}', lines: ['${o.id}, last update ${ago(o.times.last).toLowerCase()}'], state: milestones[o.step], stateColor: o.delivered ? C.good : C.wait,
          action: o.delivered ? 'Verify ownership' : 'Mark: ${milestones[o.step + 1]}',
          onAction: o.delivered ? () { final e = store.verifyOwner(o.id); toast(context, e ?? 'Done. The car is in the customer garage.'); } : () => move(context, o),
          extra: Row(children: [for (var i = 0; i < milestones.length; i++) Expanded(child: Tooltip(message: i <= o.step ? '${milestones[i]}, ${day(o.times[i])}' : milestones[i], child: Container(height: 6, margin: const EdgeInsets.only(right: 4), decoration: BoxDecoration(color: i <= o.step ? C.red : C.rule, borderRadius: BorderRadius.circular(3)))))])),
    ], 'No cars on the way.');
  }
}

class _Tickets extends StatelessWidget {
  const _Tickets({required this.drives});
  static bool timed(Ticket t) => (t.type == 'Service' || t.type == 'Test drive') && t.status != TicketStatus.closed;
  final bool drives;
  void reply(BuildContext context, Ticket t) {
    final text = TextEditingController(), offer = TextEditingController();
    final trade = t.type == 'Trade in';
    var close = false;
    String? error;
    formSheet(context, 'Reply to ${t.customer}', (c, set) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Text('${t.type}: ${t.title}. ${t.details}', style: face(15, color: C.deskMute)), const SizedBox(height: 14),
          if (trade) ...[TextField(controller: offer, keyboardType: TextInputType.number, inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(10)], decoration: const InputDecoration(labelText: 'First valuation in birr, optional')), const SizedBox(height: 10)],
          TextField(controller: text, autofocus: true, maxLines: 3, maxLength: 400, decoration: InputDecoration(labelText: 'Your reply', errorText: error)),
          CheckboxListTile(contentPadding: EdgeInsets.zero, controlAffinity: ListTileControlAffinity.leading, value: close, onChanged: (v) => set(() => close = v!), title: Text('This closes the request', style: face(15))), const SizedBox(height: 8),
          FilledButton(onPressed: () { if (!sheetOpen(c)) return; final v = int.tryParse(offer.text); final e = store.answerTicket(t.id, text.text, offer: v == 0 ? null : v, close: close); if (e != null) { set(() => error = e); return; } Navigator.pop(c); }, child: const Text('Send reply')),
        ])).whenComplete(() => Future.delayed(const Duration(milliseconds: 400), () { text.dispose(); offer.dispose(); }));
  }
  @override
  Widget build(BuildContext context) {
    final l = store.tickets.where((t) => store.handles(t) && (t.type == 'Test drive') == drives).toList()..sort((a, b) => a.status.index != b.status.index ? a.status.index - b.status.index : a.created.compareTo(b.created));
    return _list([
      for (final t in l) _Job(title2: '${t.customer}, ${drives ? t.title : '${t.type.toLowerCase()}: ${t.title}'}', lines: [t.details, if (t.upgradeId != null) 'Wants: ${carById(t.upgradeId!).full}', if (t.offer != null) 'Valued at ${birr(t.offer!)}', if (t.reply.isNotEmpty) '${t.assignee}: ${t.reply}', if (store.slotText(t.id).isNotEmpty) 'Time: ${store.slotText(t.id)}', '${t.id}, ${ago(t.created).toLowerCase()}'],
          state: switch (t.status) { TicketStatus.sent => 'New', TicketStatus.assigned => 'With ${t.assignee}', TicketStatus.replied => 'Replied', TicketStatus.closed => 'Closed' }, stateColor: t.status == TicketStatus.sent ? C.red : ticketColor(t.status),
          action: switch (t.status) { TicketStatus.sent => 'Take it', TicketStatus.closed => null, _ => 'Reply' }, quiet: t.status == TicketStatus.replied,
          onAction: t.status == TicketStatus.sent ? () { final e = store.takeTicket(t.id); if (e != null) toast(context, e); } : () => reply(context, t),
          extra: t.photos.isEmpty && !store.may({Desk.manager}) && !(t.assignee != null && timed(t)) ? null : Wrap(spacing: 8, runSpacing: 8, children: [if (t.assignee != null && timed(t)) OutlinedButton(onPressed: () => _setTime(context, t), child: Text(store.slot(t.id) == null ? 'Set the time' : 'Change the time')), if (store.may({Desk.manager}) && t.status != TicketStatus.closed) _GiveTo(t), for (final p in t.photos) ClipRRect(borderRadius: BorderRadius.circular(8), child: Image.memory(base64Decode(p), width: 96, height: 72, fit: BoxFit.cover, gaplessPlayback: true, semanticLabel: 'Photo from the customer'))])),
    ], drives ? 'No test drives asked for.' : 'No requests.');
  }
}

class _Chats extends StatefulWidget {
  const _Chats(this.threads);
  final List<String> threads;
  @override
  State<_Chats> createState() => _ChatsState();
}

class _ChatsState extends State<_Chats> {
  String? who;
  final box = TextEditingController();
  @override
  void dispose() { box.dispose(); super.dispose(); }
  @override
  Widget build(BuildContext context) {
    final l = _DeskState._threads();
    if (l.isEmpty) return _list(const [], 'No messages yet.');
    final w = l.contains(who) ? who! : l.first;
    final m = store.chatOf(w).reversed.toList();
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      ChoiceRow(padding: const EdgeInsets.symmetric(horizontal: 24), items: l, value: w, onPick: (v) => setState(() => who = v)),
      Expanded(child: ListView.builder(reverse: true, padding: const EdgeInsets.fromLTRB(24, 16, 24, 12), itemCount: m.length, itemBuilder: (_, i) => Bubble(m[i], mine: m[i].by.isNotEmpty))),
      Padding(padding: const EdgeInsets.fromLTRB(24, 0, 18, 18), child: ChatInput(box, (t) { if (store.staffSay(w, t) == null) box.clear(); })),
    ]);
  }
}

class _Overview extends StatelessWidget {
  const _Overview();
  @override
  Widget build(BuildContext context) {
    final live = store.orders.where((o) => o.status == OrderStatus.confirmed && !o.owned).toList();
    final most = [for (var i = 0; i < milestones.length; i++) live.where((o) => o.step == i).length];
    final top = most.fold(1, (a, b) => a > b ? a : b);
    final waits = [('Orders that need a price', store.orders.where((o) => o.status == OrderStatus.sent).length), ('Accepted, not confirmed', store.orders.where((o) => o.status == OrderStatus.accepted).length), ('Delivered, ownership not verified', live.where((o) => o.delivered).length), ('Requests nobody has taken', store.tickets.where((t) => t.status == TicketStatus.sent).length), ('Chats waiting for an answer', _DeskState.unanswered())];
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text('Waiting for Alif', style: title(18)), const SizedBox(height: 6),
      for (final (t, n) in waits) Container(padding: const EdgeInsets.symmetric(vertical: 11), decoration: BoxDecoration(border: Border(bottom: BorderSide(color: C.rule))), child: Row(children: [Expanded(child: Text(t, style: face(15.5))), Text('$n', style: title(19, color: n > 0 ? C.red : C.deskMute))])),
      const SizedBox(height: 28), Text('Cars on the way, by step', style: title(18)), const SizedBox(height: 10),
      for (var i = 0; i < milestones.length; i++) Semantics(label: '${milestones[i]}: ${most[i]}', excludeSemantics: true, child: Padding(padding: const EdgeInsets.symmetric(vertical: 5), child: Row(children: [SizedBox(width: 148, child: Text(milestones[i], style: face(14.5))), Expanded(child: Align(alignment: Alignment.centerLeft, child: FractionallySizedBox(widthFactor: most[i] == 0 ? .012 : most[i] / top, child: Container(height: 18, decoration: BoxDecoration(color: most[i] == 0 ? C.rule : C.red, borderRadius: BorderRadius.circular(4)))))), SizedBox(width: 34, child: Text('${most[i]}', textAlign: TextAlign.end, style: face(14.5, weight: 680)))]))),
      const SizedBox(height: 22), Align(alignment: Alignment.centerLeft, child: OutlinedButton(onPressed: () async { final y = await showDialog<bool>(context: context, builder: (c) => AlertDialog(backgroundColor: C.card, title: Text('Reset the preview?', style: title(20)), content: const Text('All sample orders, chats and requests go back to the start on this device.'), actions: [TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Keep')), FilledButton(onPressed: () => Navigator.pop(c, true), child: const Text('Reset'))])); if (y == true) store.reset(); }, child: const Text('Reset sample data'))),
    ]);
  }
}

class _Stock extends StatelessWidget {
  const _Stock();
  @override
  Widget build(BuildContext context) => _list([
        for (final c in cars) _Job(photo: c.coverPhoto, title2: c.full, lines: ['${c.year}, ${c.type.toLowerCase()}, ${store.priceOf(c.id) == null ? 'price on request' : birr(store.priceOf(c.id)!.$1)}', 'Sold by ${store.sellerOf(c.id)}. ${c.walk.length + c.more.length + c.inside.length + store.extraPhotos(c.id).length} photos, ${c.clips.length} ${c.clips.length == 1 ? 'film' : 'films'}${c.model3d ? ', 3D model' : ''}${store.media(c.id)['scan'] != null ? ', real scan' : ''}${store.media(c.id)['spin'] != null ? ', 360 photos' : ''}'], state: store.hidden(c.id) ? 'Hidden from visitors' : null, stateColor: C.wait, action: 'Edit', quiet: true, onAction: () => _editCar(context, c),
            extra: Wrap(spacing: 8, runSpacing: 8, children: [if (canEmbed) OutlinedButton(onPressed: () => _realView(context, c), child: const Text('Scan and 360°')), if (store.may({Desk.showroom, Desk.manager})) for (final s in stockStates) ChoiceChip(label: Text(s), selected: store.stock[c.id] == s, showCheckmark: false, selectedColor: C.deskInk, backgroundColor: C.card, side: BorderSide(color: C.rule), labelStyle: face(14, weight: 600, color: store.stock[c.id] == s ? C.card : C.deskInk), onSelected: (_) => store.setStock(c.id, s))])),
      ], '');
}

class _Record extends StatelessWidget {
  const _Record();
  @override
  Widget build(BuildContext context) {
    final l = [...store.audit, for (final d in store.diary) Entry(customer: '', text: d['text'], by: d['by'], at: DateTime.parse(d['at']))]..sort((a, b) => b.at.compareTo(a.at));
    return ListView.separated(padding: const EdgeInsets.fromLTRB(24, 0, 24, 28), itemCount: l.length, separatorBuilder: (_, _) => const Divider(), itemBuilder: (_, i) => Padding(padding: const EdgeInsets.symmetric(vertical: 11), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(l[i].text, style: face(15.5, weight: 620)), Text('${l[i].by}, ${l[i].ref.isEmpty ? '' : '${l[i].ref}, '}${ago(l[i].at)}', style: face(13.5, color: C.deskMute))])));
  }
}
