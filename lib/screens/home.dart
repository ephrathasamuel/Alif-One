import 'package:flutter/material.dart';
import '../data/cars.dart';
import '../route_map.dart';
import '../store.dart';
import '../theme.dart';
import '../widgets.dart';
import 'advisor.dart';
import 'car.dart';
import 'chat.dart';
import 'configure.dart';
import 'explore.dart';
import 'orders.dart';
import 'shell.dart';
import 'tradein.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});
  @override
  Widget build(BuildContext context) => Live((context) {
        final o = store.active, top = MediaQuery.paddingOf(context).top;
        final first = (store.me ?? '').split(' ').first, lead = store.lead, leopard = lead.name.startsWith('Leopard');
        final here = [for (final c in store.shown) if (store.stock[c.id] == stockStates.first) c], posts = store.livePosts.take(6).toList();
        return Scaffold(
          body: ListView(padding: EdgeInsets.only(bottom: MediaQuery.paddingOf(context).bottom + 28), children: [
            SizedBox(
              height: 430 + top,
              child: Theme(data: appTheme(dark: true), child: ClipRRect(borderRadius: BorderRadius.vertical(bottom: Radius.circular(C.light ? 28 : 0)), child: Stack(fit: StackFit.expand, children: [
                Padding(padding: const EdgeInsets.fromLTRB(1, 0, 1, 1), child: leopard ? const Photo('assets/brand/line_371_2.webp', align: Alignment(0.55, 0), label: 'Three Leopards from Alif stock parked in Addis Ababa') : Photo(lead.coverPhoto, label: lead.full)),
                const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, stops: [0, .28, .5, 1], colors: [Color(0xCC0B0B0C), Color(0x220B0B0C), Color(0x330B0B0C), C.night]))),
                Positioned(top: top + 8, left: 20, right: 12, child: Row(children: [
                  Image.asset('assets/brand/logo.png', height: 46, semanticLabel: 'Alif Car Import'), const Spacer(),
                  IconButton(tooltip: 'Chat with sales', onPressed: () => go(context, const ChatScreen()), icon: const Icon(Icons.chat_bubble_outline_rounded, size: 23, color: C.photoText)),
                  IconButton(tooltip: store.unread == 0 ? 'Alerts' : 'Alerts, ${store.unread} new', onPressed: () => go(context, const AlertsScreen()), icon: Badge(isLabelVisible: store.unread > 0, backgroundColor: C.red, textColor: Colors.white, label: Text('${store.unread}'), child: const Icon(Icons.notifications_none_rounded, size: 25, color: C.photoText))),
                ])),
                Positioned(left: 20, right: 20, bottom: 14, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(store.headline.isEmpty ? 'Hello $first,\nmeet the ${lead.name}.' : store.headline, style: display(29, color: C.photoText)), const SizedBox(height: 16),
                  Row(children: [
                    Expanded(child: FilledButton.icon(onPressed: () => go(context, CarScreen(lead)), icon: const Icon(Icons.threed_rotation_rounded, size: 20), label: const Text('Open in 3D'))), const SizedBox(width: 10),
                    Expanded(child: OutlinedButton(style: OutlinedButton.styleFrom(backgroundColor: const Color(0x990B0B0C)), onPressed: () => go(context, const AdvisorScreen()), child: const Text('Help me choose'))),
                  ]),
                ])),
              ]))),
            ),
            if (o != null) Padding(
              padding: const EdgeInsets.fromLTRB(20, 18, 20, 0),
              child: Tap(color: C.panel, radius: 20, label: 'Track your ${o.car.full}', onTap: () => go(context, OrderScreen(o.id)),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    RouteMap(step: o.step, height: 158),
                    Padding(padding: const EdgeInsets.fromLTRB(18, 12, 18, 18), child: Row(children: [
                      Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(o.car.full, style: title(18)), const SizedBox(height: 4), Pill(o.headline, color: statusColor(o.status))])),
                      Text('${o.step + 1} of ${milestones.length}', style: face(14, weight: 620, color: C.mute)), const SizedBox(width: 6), Icon(Icons.chevron_right_rounded, color: C.mute),
                    ])),
                  ])),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 14, 20, 0),
              child: Row(children: [
                for (final (icon, text, run) in <(IconData, String, VoidCallback)>[
                  (Icons.tune_rounded, 'Order a car', () => go(context, const ConfigureScreen())),
                  (Icons.swap_horiz_rounded, 'Trade in', () => go(context, const TradeInScreen())),
                  (Icons.call_outlined, 'Call sales', () => contactSheet(context, onChat: () => go(context, const ChatScreen()))),
                ]) Expanded(child: Tap(radius: 16, onTap: run, label: text, child: Padding(padding: const EdgeInsets.symmetric(vertical: 14), child: ExcludeSemantics(child: Column(children: [Icon(icon, color: C.redText, size: 25), const SizedBox(height: 8), Text(text, style: face(14, weight: 620))])))))
              ]),
            ),
            if (posts.isNotEmpty) ...[const Heading('New on the lot'), SizedBox(height: 262, child: ListView.separated(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 20), itemCount: posts.length, separatorBuilder: (_, _) => const SizedBox(width: 12), itemBuilder: (_, i) => PostCard(posts[i])))],
            Heading(here.isEmpty ? 'Cars at Alif' : 'In the showroom now', action: 'All cars', onAction: () => Shell.tab(context, 1)),
            SizedBox(
              height: 292,
              child: ListView.separated(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 20), itemCount: here.isEmpty ? store.shown.length : here.length, separatorBuilder: (_, _) => const SizedBox(width: 12), itemBuilder: (_, i) => SizedBox(width: 262, child: CarCard(here.isEmpty ? store.shown[i] : here[i]))),
            ),
            Heading('Filmed at Alif', action: 'YouTube', onAction: () => openLink(context, Alif.youtube)),
            SizedBox(
              height: 238,
              child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 20), children: [
                for (final k in [for (final c in cars) ...c.clips, ...otherFilms]) Padding(padding: const EdgeInsets.only(right: 10), child: ClipCard(k)),
              ]),
            ),
            const Heading('Visit'),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20),
              child: Tap(radius: 20, color: C.panel, label: 'Open the showroom on the map', onTap: () => openLink(context, Alif.map), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                const SizedBox(height: 150, width: double.infinity, child: Photo('assets/brand/sign.webp', align: Alignment(0, -0.25), label: 'The Alif Car Import sign at night')),
                Padding(padding: const EdgeInsets.all(18), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(Alif.address, style: face(15.5, weight: 620)), const SizedBox(height: 6), Text(Alif.hours, style: face(14, color: C.mute))])),
              ])),
            ),
          ]),
        );
      });
}

class AlertsScreen extends StatefulWidget {
  const AlertsScreen({super.key});
  @override
  State<AlertsScreen> createState() => _AlertsScreenState();
}

class _AlertsScreenState extends State<AlertsScreen> {
  late final fresh = {for (final n in store.myNotes) if (!n.seen) n.at};
  @override
  void initState() { super.initState(); fresh.length; WidgetsBinding.instance.addPostFrameCallback((_) => store.seeNotes()); }
  @override
  Widget build(BuildContext context) => PageShell(title: 'Alerts', child: Live((context) {
        final n = store.myNotes;
        if (n.isEmpty) return const Empty(icon: Icons.notifications_none_rounded, title: 'Nothing yet', text: 'When Alif updates an order or answers you, it shows here.');
        return ListView.separated(itemCount: n.length, separatorBuilder: (_, _) => const Divider(indent: 20), itemBuilder: (_, i) => ListTile(
              contentPadding: const EdgeInsets.fromLTRB(20, 8, 16, 8), onTap: () => openRef(context, n[i].ref),
              title: Row(children: [Expanded(child: Text(n[i].title, style: face(16, weight: 660))), if (fresh.contains(n[i].at)) Pill('New', color: C.redText)]),
              subtitle: Padding(padding: const EdgeInsets.only(top: 4), child: Text('${n[i].text}\n${ago(n[i].at)}', style: face(14, color: C.mute))),
            ));
      }));
}

/// Opens the page that an alert or banner talks about.
void openRef(BuildContext context, String ref) {
  if (ref == 'chat') { go(context, const ChatScreen()); return; }
  if (store.order(ref) != null) { go(context, OrderScreen(ref)); return; }
  if (store.ticket(ref) != null) { go(context, TicketScreen(ref)); return; }
  Navigator.of(context).popUntil((r) => r.isFirst);
  if (ref == 'garage') Shell.open(3);
}

/// Something the people at Alif put up, the same posts as on the website.
class PostCard extends StatelessWidget {
  const PostCard(this.p, {super.key});
  final Map<String, dynamic> p;
  void open(BuildContext context) => formSheet(context, p['name'], (c, _) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        SizedBox(height: 230, child: ListView(scrollDirection: Axis.horizontal, children: [for (final (i, x) in (p['photos'] as List).indexed) Padding(padding: const EdgeInsets.only(right: 8), child: ClipRRect(borderRadius: BorderRadius.circular(14), child: SizedBox(width: 290, child: PostPhoto(x, label: 'Photo ${i + 1}'))))])), const SizedBox(height: 14),
        if (p['price'] != null) Text(birr(p['price']), style: display(23)), if (p['sample'] == true) Text('Sample post and price', style: face(13.5, color: C.mute)),
        if (p['text'] != '') Padding(padding: const EdgeInsets.only(top: 8), child: Text(p['text'], style: face(15.5))), const SizedBox(height: 16),
        if (p['carId'] != '') FilledButton(onPressed: () { Navigator.pop(c); go(context, CarScreen(carById(p['carId']))); }, child: const Text('See this car in 3D')), const SizedBox(height: 8),
        OutlinedButton(onPressed: () { Navigator.pop(c); go(context, ChatScreen(about: p['name'])); }, child: const Text('Ask about it')),
      ]));
  @override
  Widget build(BuildContext context) => SizedBox(width: 262, child: Tap(radius: 18, color: C.panel, label: 'Post: ${p['name']}', onTap: () => open(context), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Expanded(child: SizedBox(width: double.infinity, child: PostPhoto(p['photos'][0]))),
        Padding(padding: const EdgeInsets.all(14), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(p['name'], maxLines: 1, overflow: TextOverflow.ellipsis, style: title(17)), const SizedBox(height: 3), Text('${p['price'] == null ? 'Price on request' : birr(p['price'])}${p['sample'] == true ? ', sample' : ''}', maxLines: 1, overflow: TextOverflow.ellipsis, style: face(14, color: C.mute))])),
      ])));
}
