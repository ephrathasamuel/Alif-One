import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import '../data/cars.dart';
import '../store.dart';
import '../theme.dart';
import '../widgets.dart';
import 'orders.dart';

class TradeInScreen extends StatefulWidget {
  const TradeInScreen({super.key, this.from});
  final Vehicle? from;
  @override
  State<TradeInScreen> createState() => _TradeInScreenState();
}

class _TradeInScreenState extends State<TradeInScreen> {
  final form = GlobalKey<FormState>();
  late final make = TextEditingController(text: widget.from?.car.brand ?? ''), model = TextEditingController(text: widget.from?.car.name ?? '');
  late final year = TextEditingController(text: widget.from == null ? '' : '${widget.from!.car.year}'), km = TextEditingController();
  String condition = 'Good';
  Car up = cars.first;
  final photos = <String>[];
  bool busy = false, sent = false;
  @override
  void dispose() { for (final c in [make, model, year, km]) { c.dispose(); } super.dispose(); }

  Future<void> addPhotos() async {
    setState(() => busy = true);
    try {
      final got = await ImagePicker().pickMultiImage(maxWidth: 900, maxHeight: 900, imageQuality: 55, limit: 4 - photos.length);
      for (final f in got.take(4 - photos.length)) { final b = await f.readAsBytes(); if (b.length < 700000) { photos.add(base64Encode(b)); } else if (mounted) { toast(context, 'One photo was too large and was left out.'); } }
    } catch (_) { if (mounted) toast(context, 'The photos could not be opened.'); }
    if (mounted) setState(() => busy = false);
  }

  void send() {
    if (sent || !form.currentState!.validate()) return; // one tap, one request
    sent = true;
    final t = store.sendTicket(type: 'Trade in', title: '${make.text.trim()} ${model.text.trim()} ${year.text}', details: '${grouped(_km(km.text)!)} km, ${condition.toLowerCase()} condition', photos: photos, upgradeId: up.id);
    Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => TicketScreen(t.id)));
  }

  /// 64,000 and 64 000 are both fine.
  static int? _km(String t) => int.tryParse(t.replaceAll(RegExp(r'[,.\s]'), ''));
  String? need(String? v) => (v ?? '').trim().isEmpty ? 'Fill this in' : null;
  @override
  Widget build(BuildContext context) => PageShell(
        title: 'Trade in', bottom: SizedBox(width: double.infinity, child: FilledButton(onPressed: busy ? null : send, child: const Text('Ask for a valuation'))),
        child: Form(key: form, autovalidateMode: AutovalidateMode.onUserInteractionIfError, child: ListView(padding: const EdgeInsets.only(bottom: 28), children: [
          Padding(padding: const EdgeInsets.fromLTRB(20, 10, 20, 18), child: Text('Your car now,\nyour Alif next.', style: display(28))),
          Padding(padding: const EdgeInsets.symmetric(horizontal: 20), child: Column(children: [
            Row(crossAxisAlignment: CrossAxisAlignment.start, children: [Expanded(child: TextFormField(controller: make, inputFormatters: [LengthLimitingTextInputFormatter(40)], validator: need, decoration: const InputDecoration(labelText: 'Make'))), const SizedBox(width: 10), Expanded(child: TextFormField(controller: model, inputFormatters: [LengthLimitingTextInputFormatter(40)], validator: need, decoration: const InputDecoration(labelText: 'Model')))]), const SizedBox(height: 10),
            Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Expanded(child: TextFormField(controller: year, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Year'), validator: (v) { final y = int.tryParse(v ?? ''); return y == null || y < 1970 || y > DateTime.now().year + 1 ? 'Check the year' : null; })), const SizedBox(width: 10),
              Expanded(child: TextFormField(controller: km, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Kilometres'), validator: (v) { final k = _km(v ?? ''); return k == null || k < 0 || k > 2000000 ? 'Numbers only' : null; }))]),
          ])),
          const Heading('Condition'), ChoiceRow(items: const ['Like new', 'Good', 'Fair', 'Needs work'], value: condition, onPick: (v) => setState(() => condition = v)),
          const Heading('Photos'),
          SizedBox(height: 88, child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 20), children: [
            for (final (i, p) in photos.indexed) Padding(padding: const EdgeInsets.only(right: 8), child: Tap(radius: 14, label: 'Remove photo ${i + 1}', onTap: () => setState(() => photos.removeAt(i)), child: Stack(children: [Image.memory(base64Decode(p), width: 88, height: 88, fit: BoxFit.cover, gaplessPlayback: true), const Positioned(right: 4, top: 4, child: CircleAvatar(radius: 11, backgroundColor: Color(0xCC0B0B0C), foregroundColor: Colors.white, child: Icon(Icons.close_rounded, size: 14)))]))),
            if (photos.length < 4) SizedBox(width: 128, child: Tap(radius: 14, border: C.dot, onTap: busy ? null : addPhotos, label: 'Add photos', child: ExcludeSemantics(child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [Icon(Icons.add_a_photo_outlined, color: C.redText), const SizedBox(height: 6), Text(busy ? 'Opening' : 'Up to four', style: face(13.5, weight: 600))])))),
          ])),
          const Heading('Upgrade to'),
          SizedBox(height: 150, child: ListView.separated(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 20), itemCount: store.shown.length, separatorBuilder: (_, _) => const SizedBox(width: 10), itemBuilder: (_, i) => SizedBox(width: 150, child: Tap(selected: up == store.shown[i], radius: 14, color: C.panel, border: up == store.shown[i] ? C.red : C.line, label: store.shown[i].full, onTap: () => setState(() => up = store.shown[i]), child: ExcludeSemantics(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Expanded(child: SizedBox(width: double.infinity, child: Photo(store.shown[i].coverPhoto))), Padding(padding: const EdgeInsets.all(11), child: Text(store.shown[i].name, maxLines: 1, overflow: TextOverflow.ellipsis, style: face(14.5, weight: 640)))])))))),
          Padding(padding: const EdgeInsets.fromLTRB(20, 18, 20, 0), child: Text('Alif gives a first valuation from this, and a final one after seeing the car.', style: face(14, color: C.mute))),
        ])),
      );
}
