import 'package:flutter/material.dart';
import '../data/cars.dart';
import '../store.dart';
import '../theme.dart';
import '../widgets.dart';
import 'car.dart';

class CompareScreen extends StatefulWidget {
  const CompareScreen({super.key, this.a, this.b});
  final Car? a, b;
  @override
  State<CompareScreen> createState() => _CompareScreenState();
}

class _CompareScreenState extends State<CompareScreen> {
  late final pick = [widget.a ?? cars[0], widget.b ?? cars[1]];
  void choose(int i) => formSheet<Car>(context, 'Choose a car', (c, _) => Column(children: [for (final x in store.shown) ListTile(contentPadding: EdgeInsets.zero, enabled: x != pick[1 - i], leading: ClipRRect(borderRadius: BorderRadius.circular(8), child: SizedBox(width: 60, height: 44, child: Photo(x.coverPhoto))), title: Text(x.full, style: face(16, weight: 620)), subtitle: Text('${x.year}, ${x.type}', style: face(13.5, color: C.mute)), onTap: () => Navigator.pop(c, x))])).then((v) { if (v != null && mounted) setState(() => pick[i] = v); });
  @override
  Widget build(BuildContext context) {
    final rows = {'Type', 'Seats', 'Year', ...pick[0].specs.keys, ...pick[1].specs.keys};
    String val(Car c, String k) => switch (k) { 'Type' => c.type, 'Seats' => c.seats, 'Year' => '${c.year}', _ => c.specs[k] ?? 'Ask Alif' };
    return PageShell(title: 'Compare', child: ListView(padding: const EdgeInsets.all(20), children: [
      Row(children: [for (var i = 0; i < 2; i++) Expanded(child: Padding(padding: EdgeInsets.only(left: i * 6, right: 6 - i * 6), child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Tap(radius: 16, color: C.panel, label: 'Open ${pick[i].full}', onTap: () => go(context, CarScreen(pick[i])), child: SizedBox(height: 122, child: Photo(pick[i].coverPhoto))), const SizedBox(height: 10),
            Text(pick[i].full, style: title(17), maxLines: 1, overflow: TextOverflow.ellipsis), Text(store.stock[pick[i].id] ?? '', style: face(13.5, color: C.mute)), Align(alignment: Alignment.centerLeft, child: TextButton(style: TextButton.styleFrom(padding: EdgeInsets.zero), onPressed: () => choose(i), child: const Text('Change')))])))]),
      const SizedBox(height: 8),
      for (final k in rows) Container(padding: const EdgeInsets.symmetric(vertical: 12), decoration: BoxDecoration(border: Border(top: BorderSide(color: C.line))), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(k, style: face(13, color: C.mute)), const SizedBox(height: 4), Row(crossAxisAlignment: CrossAxisAlignment.start, children: [for (final c in pick) Expanded(child: Text(val(c, k), style: face(15.5, weight: 640, color: val(c, k) == 'Ask Alif' ? C.mute : C.text)))])])),
      const SizedBox(height: 14), Text('Published figures for the China market version, range by the CLTC test. Alif confirms the exact car.', style: face(13, color: C.mute)),
    ]));
  }
}
