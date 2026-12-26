import 'dart:async';
import 'package:flutter/material.dart';
import '../data/cars.dart';
import '../platform/embed.dart';
import '../store.dart';
import '../theme.dart';
import '../widgets.dart';
import 'chat.dart';
import 'configure.dart';
import 'garage.dart';
import 'shell.dart';

const cabinHex = {'Black': '#26272a', 'Cream': '#d8d2c6', 'Tan': '#8a5636'};

class CarScreen extends StatefulWidget {
  const CarScreen(this.car, {super.key});
  final Car car;
  @override
  State<CarScreen> createState() => _CarScreenState();
}

class _CarScreenState extends State<CarScreen> {
  late final car = widget.car;
  late final threeD = car.model3d && canEmbed;
  static const scan = 'Real scan', spin = '360°';
  List<String> get tabs { final m = store.media(car.id); return [if (threeD) '3D', if (canEmbed && m['scan'] != null) scan, if (canEmbed && m['spin'] != null) spin, 'Real photos']; }
  late String tab = tabs.first;
  final ctrl = EmbedController();
  Paint3d paint = paints.first;
  final modes = <String>{};
  // Inside: the same view goes through the door of this car. Its real cabin photos open in the same place, null is the 3D cabin.
  bool seated = false;
  int? cabin;
  String? cabinColor;
  Timer? _door;

  @override
  void dispose() { _door?.cancel(); super.dispose(); }

  void goIn() {
    setState(() { if (threeD) tab = '3D'; seated = true; modes.clear(); cabin = threeD ? null : 0; });
    if (!threeD) return;
    ctrl.send({'inside': true, 'lights': false, 'xray': false, 'size': false, 'drive': false});
    _door?.cancel(); _door = Timer(const Duration(milliseconds: 1600), () { if (mounted && seated && car.inside.isNotEmpty) setState(() => cabin = 0); });
  }
  void goOut() { _door?.cancel(); setState(() { seated = false; cabin = null; }); if (threeD) ctrl.send({'inside': false}); }
  void look(int? photo) { _door?.cancel(); setState(() => cabin = photo); }
  void trimIn(String name) { setState(() => cabinColor = name); look(null); ctrl.send({'cabin': cabinHex[name]}); }

  void toggle(String key) { setState(() => modes.contains(key) ? modes.remove(key) : modes.add(key)); ctrl.send({key: modes.contains(key)}); }

  void full() => Navigator.of(context).push(MaterialPageRoute(fullscreenDialog: true, builder: (_) => PageShell(title: car.full, child: Embed(src: src(), label: '3D model of ${car.full}'))));
  String src() => 'showroom/index.html?model=${car.id}&color=${Uri.encodeComponent(paint.hex)}';

  @override
  Widget build(BuildContext context) => Live((context) {
        final stock = store.stock[car.id] ?? stockStates[2];
        if (!tabs.contains(tab)) tab = tabs.first;
        final h = (MediaQuery.sizeOf(context).height * .42).clamp(250.0, 380.0);
        return PageShell(
          title: car.full,
          actions: [IconButton(tooltip: store.isSaved(car.id) ? 'Remove from saved' : 'Save this car', onPressed: () => store.toggleSaved(car.id), icon: Icon(store.isSaved(car.id) ? Icons.favorite_rounded : Icons.favorite_border_rounded, color: store.isSaved(car.id) ? C.redText : C.text, size: 23))],
          bottom: Row(children: [
            SizedBox(width: 54, child: OutlinedButton(style: OutlinedButton.styleFrom(padding: EdgeInsets.zero), onPressed: () => contactSheet(context, about: car.full, onChat: () => go(context, ChatScreen(about: car.full))), child: const Icon(Icons.call_outlined, size: 22, semanticLabel: 'Talk to sales'))), const SizedBox(width: 10),
            Expanded(child: FilledButton(onPressed: () => go(context, ConfigureScreen(car: car, paint: paint)), child: const Text('Build and get a quote'))),
          ]),
          child: Column(children: [
            // The viewer stays in place, so dragging the car never fights with scrolling.
            SizedBox(height: h, child: Stack(fit: StackFit.expand, children: [
              if (tab == '3D') Embed(src: src(), controller: ctrl, live: cabin == null, label: '3D model of ${car.full}') else if (tab == scan || tab == spin) Embed(key: ValueKey(tab), src: 'showroom/media.html?car=${car.id}&show=${tab == scan ? 'scan' : 'spin'}', label: tab == scan ? 'Real 3D scan of ${car.full}' : '360 photos of ${car.full}') else WalkAround(car),
              if (seated && cabin != null) TweenAnimationBuilder(tween: Tween(begin: 0.0, end: 1.0), duration: const Duration(milliseconds: 420), curve: Curves.easeOut, builder: (_, v, child) => Opacity(opacity: v, child: Transform.scale(scale: 1.06 - .06 * v, child: child)), child: ClipRect(child: InsideView(car, cabin!, key: ValueKey(cabin)))),
            ])),
            const SizedBox(height: 10),
            Row(children: [Expanded(child: ChoiceRow(items: tabs, value: tab, onPick: (v) { if (seated) goOut(); setState(() { tab = v; modes.clear(); }); })), if (threeD || car.inside.isNotEmpty) Padding(padding: EdgeInsets.only(right: tab == '3D' && !seated ? 2 : 20), child: FilledButton(style: FilledButton.styleFrom(minimumSize: const Size(98, 46), padding: const EdgeInsets.symmetric(horizontal: 16)), onPressed: seated ? goOut : goIn, child: Text(seated ? 'Outside' : 'Inside'))), if (tab == '3D' && !seated) Padding(padding: const EdgeInsets.only(right: 12), child: IconButton(tooltip: 'Full screen', onPressed: full, icon: const Icon(Icons.open_in_full_rounded, size: 21)))]),
            Expanded(child: ListView(padding: const EdgeInsets.only(bottom: 28), children: [
              if (seated) ...[
                const SizedBox(height: 14),
                SizedBox(height: 62, child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 20), children: [
                  if (threeD) Padding(padding: const EdgeInsets.only(right: 8), child: SizedBox(width: 84, child: Tap(selected: cabin == null, label: '3D cabin', radius: 12, color: C.panel, border: cabin == null ? C.redText : null, onTap: () => look(null), child: Center(child: Text('3D', style: title(17)))))),
                  for (var i = 0; i < car.inside.length; i++) Padding(padding: const EdgeInsets.only(right: 8), child: SizedBox(width: 84, child: Tap(selected: cabin == i, label: 'Cabin photo ${i + 1}', radius: 12, border: cabin == i ? C.redText : null, onTap: () => look(i), child: Photo(car.photo(car.inside[i]))))),
                ])),
                if (threeD) ...[const SizedBox(height: 14), Padding(padding: const EdgeInsets.fromLTRB(20, 0, 20, 8), child: Text('Cabin colour', style: face(14.5, weight: 620))), ChoiceRow(items: interiors, value: cabinColor ?? '', onPick: trimIn)],
                Padding(padding: const EdgeInsets.fromLTRB(20, 12, 20, 0), child: Text(car.inside.isEmpty ? 'Alif has no cabin photo of this car yet. Drag in the 3D cabin to look around.' : 'The photos show the real cabin. Drag to look around.', style: face(13, color: C.mute))),
              ] else if (tab == '3D') ...[
                const SizedBox(height: 14),
                PaintRow(value: paint, onPick: (p) { setState(() => paint = p); ctrl.send({'color': p.hex, 'finish': p.matte ? 'matte' : 'gloss'}); }),
                const SizedBox(height: 14),
                Padding(padding: const EdgeInsets.symmetric(horizontal: 20), child: Row(children: [
                  for (final (k, icon, text) in [('lights', Icons.light_mode_outlined, 'Lights'), ('xray', Icons.layers_outlined, 'See through'), ('size', Icons.straighten_rounded, 'Size'), ('drive', Icons.play_arrow_rounded, 'Drive')])
                    Expanded(child: Padding(padding: const EdgeInsets.symmetric(horizontal: 3), child: Tap(selected: modes.contains(k), radius: 12, color: modes.contains(k) ? C.red : C.panel, onTap: () => toggle(k), child: Padding(padding: const EdgeInsets.symmetric(vertical: 10), child: Column(children: [Icon(icon, size: 21, color: modes.contains(k) ? Colors.white : C.text), const SizedBox(height: 5), Text(text, style: face(12.5, weight: 620, height: 1.1, color: modes.contains(k) ? Colors.white : C.text))]))))),
                ])),
                Padding(padding: const EdgeInsets.fromLTRB(20, 12, 20, 0), child: Text('Studio model built to the published size of the car. Colours are a guide, Alif confirms what is available.', style: face(13, color: C.mute))),
              ],
              Padding(padding: const EdgeInsets.fromLTRB(20, 22, 20, 0), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(car.line, style: title(21)), const SizedBox(height: 12),
                Wrap(spacing: 18, runSpacing: 8, children: [Pill(stock, color: stockColor(stock)), Pill('${car.year}'), Pill(car.type), Pill('${car.seats} seats')]),
                const SizedBox(height: 16),
                Text(store.priceOf(car.id) == null ? 'Price on request' : birr(store.priceOf(car.id)!.$1), style: face(16.5, weight: 680)), const SizedBox(height: 3),
                Text(store.priceOf(car.id) == null ? 'Alif sends the full price in your quotation, with shipping and clearance.' : '${store.priceOf(car.id)!.$2}. Your quotation has the final price.', style: face(14.5, color: C.mute)),
              ])),
              Padding(padding: const EdgeInsets.fromLTRB(20, 16, 20, 0), child: OutlinedButton.icon(onPressed: () => testDrive(context, car), icon: const Icon(Icons.event_available_outlined, size: 20), label: const Text('Book a test drive'))),
              if (store.extraPhotos(car.id).isNotEmpty) ...[const Heading('New photos from Alif'), SizedBox(height: 170, child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 20), children: [for (final (i, x) in store.extraPhotos(car.id).indexed) Padding(padding: const EdgeInsets.only(right: 10), child: ClipRRect(borderRadius: BorderRadius.circular(14), child: SizedBox(width: 226, child: PostPhoto(x, label: 'New photo ${i + 1} of the ${car.full}'))))]))],
              if (car.clips.isNotEmpty) ...[const Heading('Real footage'), SizedBox(height: 238, child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 20), children: [for (final k in car.clips) Padding(padding: const EdgeInsets.only(right: 10), child: ClipCard(k))]))],
              const Heading('Details'),
              Padding(padding: const EdgeInsets.symmetric(horizontal: 20), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Facts({...car.specs, 'Year': '${car.year}', 'Type': car.type, 'Seats': car.seats}), const SizedBox(height: 12),
                Text(car.specs.isEmpty ? 'Ask Alif for the full specification sheet of the exact car.' : 'Published figures for the China market version, range by the CLTC test. Alif confirms the exact car.', style: face(13, color: C.mute)),
              ])),
              if (store.liveWarranty != null) ...[const Heading('Warranty'), const Padding(padding: EdgeInsets.symmetric(horizontal: 20), child: WarrantyWords())],
              const Heading('Your contact'),
              Padding(padding: const EdgeInsets.symmetric(horizontal: 20), child: Tap(radius: 16, color: C.panel, label: 'Chat about the ${car.full}', onTap: () => go(context, ChatScreen(about: car.full)), child: Padding(padding: const EdgeInsets.all(16), child: Row(children: [
                CircleAvatar(backgroundColor: C.red, foregroundColor: Colors.white, child: Text(store.sellerOf(car.id)[0])), const SizedBox(width: 14),
                Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(store.sellerOf(car.id), style: face(16, weight: 660)), Text('Sales, sample name', style: face(13.5, color: C.mute))])), Icon(Icons.chat_bubble_outline_rounded, color: C.redText)])))),
            ])),
          ]),
        );
      });
}

void testDrive(BuildContext context, Car car) {
  var d = 'Weekday', t = 'Morning';
  formSheet(context, 'Test drive the ${car.name}', (c, set) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        ChoiceRow(padding: EdgeInsets.zero, items: const ['Weekday', 'Saturday', 'Sunday'], value: d, onPick: (v) => set(() => d = v)), const SizedBox(height: 10),
        ChoiceRow(padding: EdgeInsets.zero, items: const ['Morning', 'Afternoon'], value: t, onPick: (v) => set(() => t = v)), const SizedBox(height: 12),
        Text('Alif confirms the time and the car before you come. ${Alif.hours}.', style: face(14, color: C.mute)), const SizedBox(height: 16),
        FilledButton(onPressed: () { if (!sheetOpen(c)) return; store.sendTicket(type: 'Test drive', title: car.full, details: '$d, ${t.toLowerCase()}'); Navigator.pop(c); toast(context, 'Sent. You will get an alert when Alif confirms.'); }, child: const Text('Ask for this time')),
      ]));
}

class PaintRow extends StatelessWidget {
  const PaintRow({super.key, required this.value, required this.onPick});
  final Paint3d value;
  final ValueChanged<Paint3d> onPick;
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(horizontal: 20),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(value.name, style: face(14.5, weight: 620)), const SizedBox(height: 6), Row(children: [
          for (final p in paints) Semantics(button: true, selected: p == value, label: 'Colour ${p.name}', child: InkResponse(radius: 26, onTap: () => onPick(p), child: AnimatedContainer(duration: const Duration(milliseconds: 160), width: 38, height: 38, margin: const EdgeInsets.only(right: 6), padding: const EdgeInsets.all(4), decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: p == value ? C.redText : Colors.transparent, width: 2)), child: DecoratedBox(decoration: BoxDecoration(shape: BoxShape.circle, color: p.color, border: Border.all(color: const Color(0x55FFFFFF))))))),
        ])]),
      );
}

/// Drag to walk around the real car, photo by photo.
class WalkAround extends StatefulWidget {
  const WalkAround(this.car, {super.key});
  final Car car;
  @override
  State<WalkAround> createState() => _WalkAroundState();
}

class _WalkAroundState extends State<WalkAround> {
  double pos = 0;
  int? extra;
  List<int> get walk => widget.car.walk;
  @override
  void didChangeDependencies() { super.didChangeDependencies(); for (final i in [...walk, ...widget.car.more]) { precacheImage(AssetImage(widget.car.photo(i)), context); } }
  @override
  Widget build(BuildContext context) {
    final n = walk.length, at = (pos.round() % n + n) % n;
    final show = extra ?? walk[at];
    void step(int d) => setState(() { extra = null; pos = pos.roundToDouble() + d; });
    return Semantics(
      label: 'Photo ${at + 1} of $n around the ${widget.car.full}. Drag to walk around.', onIncrease: () => step(1), onDecrease: () => step(-1), value: '${at + 1}', increasedValue: '${(at + 1) % n + 1}', decreasedValue: '${(at - 1 + n) % n + 1}',
      child: GestureDetector(
        onHorizontalDragUpdate: (d) => setState(() { extra = null; pos -= d.delta.dx / 64; }), onHorizontalDragEnd: (_) => setState(() => pos = pos.roundToDouble()),
        child: Stack(fit: StackFit.expand, children: [
          ColoredBox(color: C.panel),
          AnimatedSwitcher(duration: const Duration(milliseconds: 220), child: SizedBox.expand(key: ValueKey(show), child: Photo(widget.car.photo(show)))),
          const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment(0, .5), end: Alignment.bottomCenter, colors: [Color(0x00000000), Color(0xCC0B0B0C)]))),
          Positioned(left: 4, bottom: 2, child: IconButton(tooltip: 'Previous angle', onPressed: () => step(-1), icon: const Icon(Icons.chevron_left_rounded, size: 28, color: Colors.white))),
          Positioned(right: 4, bottom: 2, child: IconButton(tooltip: 'Next angle', onPressed: () => step(1), icon: const Icon(Icons.chevron_right_rounded, size: 28, color: Colors.white))),
          Positioned(left: 0, right: 0, bottom: 14, child: ExcludeSemantics(child: Column(children: [
            Text('Real photos, drag to walk around', style: face(13, weight: 600, color: Colors.white)), const SizedBox(height: 7),
            Row(mainAxisAlignment: MainAxisAlignment.center, children: [for (var i = 0; i < n; i++) AnimatedContainer(duration: const Duration(milliseconds: 160), width: i == at && extra == null ? 20 : 6, height: 6, margin: const EdgeInsets.symmetric(horizontal: 2.5), decoration: BoxDecoration(color: i == at && extra == null ? C.red : const Color(0x99FFFFFF), borderRadius: BorderRadius.circular(3)))]),
          ]))),
          if (widget.car.more.isNotEmpty) Positioned(right: 10, top: 10, child: Column(children: [
            for (final m in widget.car.more) Padding(padding: const EdgeInsets.only(bottom: 6), child: SizedBox(width: 50, height: 50, child: Tap(label: 'More photos', radius: 10, border: extra == m ? C.redText : const Color(0x88FFFFFF), onTap: () => setState(() => extra = extra == m ? null : m), child: Photo(widget.car.photo(m))))),
          ])),
        ]),
      ),
    );
  }
}

/// The real cabin, pinch to zoom and drag to look around.
class InsideView extends StatefulWidget {
  const InsideView(this.car, this.at, {super.key});
  final Car car;
  final int at;
  @override
  State<InsideView> createState() => _InsideViewState();
}

class _InsideViewState extends State<InsideView> {
  Alignment look = Alignment.center;
  double zoom = 1.25;
  @override
  Widget build(BuildContext context) => LayoutBuilder(builder: (context, box) => GestureDetector(
        onScaleUpdate: (d) => setState(() {
          look = Alignment((look.x - d.focalPointDelta.dx / box.maxWidth * 3).clamp(-1, 1), (look.y - d.focalPointDelta.dy / box.maxHeight * 1.6).clamp(-1, 1));
          if (d.pointerCount > 1) zoom = (zoom * (1 + (d.scale - 1) * .06)).clamp(1.0, 2.6);
        }),
        child: Stack(fit: StackFit.expand, children: [
          ClipRect(child: Transform.scale(scale: zoom, alignment: look, child: Photo(widget.car.photo(widget.car.inside[widget.at]), align: look, label: 'Cabin of the ${widget.car.full}'))),
          const IgnorePointer(child: DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment(0, .5), end: Alignment.bottomCenter, colors: [Color(0x00000000), Color(0xCC0B0B0C)])))),
          Positioned(left: 20, bottom: 16, child: Text('Real cabin, drag to look around', style: face(13, weight: 600, color: Colors.white))),
          Positioned(right: 8, bottom: 4, child: Row(children: [
            IconButton(tooltip: 'Zoom out', onPressed: () => setState(() => zoom = (zoom - .3).clamp(1.0, 2.6)), icon: const Icon(Icons.remove_rounded, color: Colors.white)),
            IconButton(tooltip: 'Zoom in', onPressed: () => setState(() => zoom = (zoom + .3).clamp(1.0, 2.6)), icon: const Icon(Icons.add_rounded, color: Colors.white)),
          ])),
        ]),
      ));
}
