import 'package:flutter/material.dart';
import '../data/cars.dart';
import '../platform/embed.dart';
import '../store.dart';
import '../theme.dart';
import '../widgets.dart';
import 'car.dart';
import 'orders.dart';

class ConfigureScreen extends StatefulWidget {
  const ConfigureScreen({super.key, this.car, this.paint});
  final Car? car;
  final Paint3d? paint;
  @override
  State<ConfigureScreen> createState() => _ConfigureScreenState();
}

class _ConfigureScreenState extends State<ConfigureScreen> {
  late Car car = widget.car ?? cars.first;
  late Paint3d paint = widget.paint ?? paints.first;
  String inside = interiors.first;
  late String trim = car.trims.first;
  final note = TextEditingController();
  final ctrl = EmbedController();
  bool sent = false;
  @override
  void dispose() { note.dispose(); super.dispose(); }

  void pickCar(Car c) { setState(() { car = c; trim = c.trims.first; }); if (c.model3d) ctrl.send({'model': c.id}); }

  void send() {
    if (sent) return; // one tap, one order
    sent = true;
    final o = store.placeOrder(carId: car.id, paint: paint.name, interior: inside, trim: trim, note: note.text);
    Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => OrderSent(o.id)));
  }

  @override
  Widget build(BuildContext context) {
    final live = car.model3d && canEmbed;
    return PageShell(
      title: 'Build your car',
      bottom: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Text('${car.full}, ${paint.name}, ${inside.toLowerCase()} cabin', textAlign: TextAlign.center, maxLines: 1, overflow: TextOverflow.ellipsis, style: face(14, color: C.mute)), const SizedBox(height: 8),
        FilledButton(onPressed: send, child: const Text('Ask Alif for a quotation')),
      ]),
      child: Column(children: [
        SizedBox(height: 220, child: live ? Embed(src: 'showroom/index.html?model=${car.id}&color=${Uri.encodeComponent(paint.hex)}&mini=1', controller: ctrl, label: '3D model of ${car.full}') : SizedBox.expand(child: Photo(car.coverPhoto, label: car.full))),
        Expanded(child: ListView(padding: const EdgeInsets.only(bottom: 28), children: [
          const Heading('Model'), ChoiceRow(items: cars, value: car, text: (c) => c.name, onPick: pickCar),
          const Heading('Version'), ChoiceRow(items: car.trims, value: trim, onPick: (v) => setState(() => trim = v)),
          const Heading('Outside'), PaintRow(value: paint, onPick: (p) { setState(() => paint = p); ctrl.send({'color': p.hex, 'finish': p.matte ? 'matte' : 'gloss'}); }),
          if (!live) Padding(padding: const EdgeInsets.fromLTRB(20, 8, 20, 0), child: Text('The photo shows a car from Alif stock, not your colour.', style: face(13, color: C.mute))),
          const Heading('Cabin colour'), ChoiceRow(items: interiors, value: inside, onPick: (v) => setState(() => inside = v)),
          const Heading('Anything else?'),
          Padding(padding: const EdgeInsets.symmetric(horizontal: 20), child: TextField(controller: note, maxLines: 3, maxLength: 300, decoration: const InputDecoration(hintText: 'Tow bar, roof box, when you need it'))),
          Padding(padding: const EdgeInsets.fromLTRB(20, 6, 20, 0), child: Text('This is a request, not a purchase. Nothing is ordered until you accept the quotation and Alif confirms it.', style: face(14, color: C.mute))),
        ])),
      ]),
    );
  }
}

class OrderSent extends StatelessWidget {
  const OrderSent(this.id, {super.key});
  final String id;
  @override
  Widget build(BuildContext context) {
    final o = store.order(id)!;
    return Theme(data: appTheme(dark: true), child: Scaffold(body: Stack(fit: StackFit.expand, children: [
      Photo(o.car.coverPhoto),
      const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, stops: [0, .55, 1], colors: [Color(0x330B0B0C), Color(0xE60B0B0C), C.night]))),
      SafeArea(minimum: const EdgeInsets.all(24), child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, mainAxisAlignment: MainAxisAlignment.end, children: [
        const Align(alignment: Alignment.centerLeft, child: CircleAvatar(radius: 26, backgroundColor: C.red, foregroundColor: Colors.white, child: Icon(Icons.check_rounded, size: 30))), const SizedBox(height: 18),
        Text('Your request is with Alif.', style: display(30, color: C.photoText)), const SizedBox(height: 10),
        Text('${o.id}. The sales desk reviews it and sends a quotation. You will get an alert here.', style: face(16, color: C.photoMute)), const SizedBox(height: 26),
        FilledButton(onPressed: () => Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => OrderScreen(id))), child: const Text('See my order')), const SizedBox(height: 10),
        OutlinedButton(onPressed: () => Navigator.of(context).popUntil((r) => r.isFirst), child: const Text('Back to the app')),
      ])),
    ])));
  }
}
