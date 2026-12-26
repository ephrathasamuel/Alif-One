import 'dart:convert';
import 'package:flutter/material.dart';
import '../data/cars.dart';
import '../platform/embed.dart';
import '../store.dart';
import '../theme.dart';
import '../widgets.dart';
import 'car.dart';
import 'chat.dart';
import 'compare.dart';

/// One question. [reply] is set when the AI on the website answered, otherwise the words were matched here.
class _Talk { _Talk(this.said, this.q); final String said, q; bool wait = true; String? reply; List<(Car, String)> picks = []; }

class AdvisorScreen extends StatefulWidget {
  const AdvisorScreen({super.key});
  @override
  State<AdvisorScreen> createState() => _AdvisorScreenState();
}

class _AdvisorScreenState extends State<AdvisorScreen> {
  final box = TextEditingController(), scroll = ScrollController();
  final talk = <_Talk>[];
  @override
  void dispose() { box.dispose(); scroll.dispose(); super.dispose(); }
  Future<void> ask(String t) async {
    if (t.trim().isEmpty) return;
    // A follow up like "but electric" keeps what was said before.
    final before = talk.isNotEmpty && RegExp(r'^(but|and|also|with)\b', caseSensitive: false).hasMatch(t.trim()) ? '${talk.last.q} ' : '';
    final x = _Talk(t.trim(), '$before${t.trim()}');
    setState(() => talk.add(x));
    box.clear();
    _down();
    final said = [for (final y in talk) y.said], raw = await askServer(jsonEncode({'turns': said.sublist(said.length > 5 ? said.length - 5 : 0), 'cars': [for (final c in store.shown) {'id': c.id, 'price': store.priceOf(c.id)?.$1, 'stock': store.stock[c.id]}]}));
    try {
      final a = jsonDecode(raw!);
      x.picks = [for (final p in a['picks'] as List) for (final c in store.shown) if (c.id == p['id']) (c, p['why'] as String)];
      x.reply = a['reply'] as String;
    } catch (_) { x.picks = [for (final m in advise(x.q, skip: store.hidden)) (m.car, sentence(m.why))]; }
    x.wait = false;
    if (!mounted) return;
    setState(() {});
    _down();
  }
  void _down() {
    WidgetsBinding.instance.addPostFrameCallback((_) { if (scroll.hasClients) scroll.animateTo(scroll.position.maxScrollExtent, duration: const Duration(milliseconds: 300), curve: Curves.easeOut); });
  }
  static const ideas = ['Family of seven, long trips to Hawassa', 'Small electric car for Addis traffic', 'Hybrid for rough roads upcountry', 'Something fast and premium'];
  @override
  Widget build(BuildContext context) => PageShell(title: 'Car advisor', child: Column(children: [
        Expanded(child: ListView(controller: scroll, padding: const EdgeInsets.fromLTRB(20, 14, 20, 20), children: [
          Text('What will you use it for?', style: display(28)), const SizedBox(height: 8),
          Text('Write it the way you would say it. The advisor searches the cars Alif really brings in and tells you why each one fits.', style: face(15.5, color: C.mute)), const SizedBox(height: 8),
          Text('An AI service may answer. Leave out names, phone numbers and other private details.', style: face(13, color: C.mute)), const SizedBox(height: 18),
          if (talk.isEmpty) for (final i in ideas) Padding(padding: const EdgeInsets.only(bottom: 8), child: Tap(radius: 14, color: C.panel, onTap: () => ask(i), child: Padding(padding: const EdgeInsets.all(16), child: Row(children: [Expanded(child: Text(i, style: face(15.5, weight: 580))), Icon(Icons.north_east_rounded, size: 18, color: C.redText)])))),
          for (final x in talk) ...[() { final r = x.picks; return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Align(alignment: Alignment.centerRight, child: Container(margin: const EdgeInsets.only(top: 8, bottom: 14, left: 40), padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 11), decoration: BoxDecoration(color: C.red, borderRadius: BorderRadius.circular(18)), child: Text(x.said, style: face(15.5, color: Colors.white)))),
            if (x.reply != null) Padding(padding: const EdgeInsets.only(bottom: 14), child: Text(x.reply!, style: face(16))),
            if (x.wait) Padding(padding: const EdgeInsets.only(bottom: 14), child: Semantics(liveRegion: true, child: Text('Looking through the cars', style: face(15.5, color: C.mute))))
            else if (r.isEmpty && x.reply != null) Align(alignment: Alignment.centerLeft, child: TextButton(onPressed: () => go(context, ChatScreen(about: x.said)), child: const Text('Ask the sales desk')))
            else if (r.isEmpty) Padding(padding: const EdgeInsets.only(bottom: 14), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('I have no match for that in the current list. Try how many seats you need, the roads you drive, or electric against hybrid. Alif can also source a car that is not listed.', style: face(15.5)), TextButton(onPressed: () => go(context, ChatScreen(about: x.q)), child: const Text('Ask the sales desk'))]))
            else ...[
              for (final (i, m) in r.indexed) Padding(padding: const EdgeInsets.only(bottom: 10), child: Tap(radius: 18, color: C.panel, border: i == 0 ? C.red : null, label: m.$1.full, onTap: () => go(context, CarScreen(m.$1)), child: Row(children: [
                    SizedBox(width: 112, height: 116, child: Photo(m.$1.coverPhoto)),
                    Expanded(child: Padding(padding: const EdgeInsets.all(14), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(i == 0 ? 'Best fit' : 'Also good', style: face(12.5, weight: 660, color: i == 0 ? C.redText : C.mute)), Text(m.$1.full, style: title(17)), const SizedBox(height: 4), Text(m.$2, maxLines: 4, overflow: TextOverflow.ellipsis, style: face(13.5, color: C.mute))]))),
                  ]))),
              if (r.length > 1) Align(alignment: Alignment.centerLeft, child: TextButton.icon(onPressed: () => go(context, CompareScreen(a: r[0].$1, b: r[1].$1)), icon: const Icon(Icons.compare_arrows_rounded, size: 20), label: const Text('Compare the first two'))),
            ],
            if (!x.wait) Padding(padding: const EdgeInsets.only(bottom: 10), child: Text(x.reply != null ? 'Written by AI from the car list of Alif. It can be wrong, so ask the sales desk before you decide.' : 'Found by the words you wrote, in the car list of Alif.', style: face(13, color: C.mute))),
          ]); }()],
        ])),
        SafeArea(top: false, minimum: const EdgeInsets.only(bottom: 12), child: Padding(padding: const EdgeInsets.fromLTRB(16, 8, 10, 0), child: ChatInput(box, ask))),
      ]));
  static String sentence(List<String> w) { final t = w.length < 2 ? w.join() : '${w.sublist(0, w.length - 1).join(', ')} and ${w.last}'; return '${t[0].toUpperCase()}${t.substring(1)}.'; }
}
