import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../store.dart';
import '../theme.dart';
import '../widgets.dart';

class WelcomeScreen extends StatelessWidget {
  const WelcomeScreen({super.key});
  void enter(BuildContext context, {required bool isNew}) {
    final name = TextEditingController(), phone = TextEditingController();
    String? error;
    formSheet(context, isNew ? 'Register' : 'Sign in', (c, set) {
      void done() { if (!sheetOpen(c)) return; final no = isNew ? store.register(name.text, phone.text) : store.enter(phone.text); if (no != null) { set(() => error = no); } else if (c.mounted) { Navigator.maybePop(c); } }
      return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        if (isNew) ...[TextField(controller: name, autofocus: true, inputFormatters: [LengthLimitingTextInputFormatter(40)], textCapitalization: TextCapitalization.words, decoration: const InputDecoration(labelText: 'Your name')), const SizedBox(height: 12)],
        TextField(controller: phone, autofocus: !isNew, keyboardType: TextInputType.phone, inputFormatters: [LengthLimitingTextInputFormatter(20)], onSubmitted: (_) => done(), decoration: const InputDecoration(labelText: 'Phone number', hintText: '0911 234 567')),
        if (error != null) Padding(padding: const EdgeInsets.only(top: 10), child: Semantics(liveRegion: true, child: Text(error!, style: face(14.5, weight: 620, color: C.redText)))),
        const SizedBox(height: 10), Text('Preview: this stays on this device. At launch a code comes to your phone.', style: face(14, color: C.mute)), const SizedBox(height: 16),
        FilledButton(onPressed: done, child: Text(isNew ? 'Register' : 'Sign in')),
      ]);
    }).whenComplete(() => Future.delayed(const Duration(milliseconds: 400), () { name.dispose(); phone.dispose(); }));
  }

  @override
  Widget build(BuildContext context) => Theme(data: appTheme(dark: true), child: Scaffold(body: Stack(fit: StackFit.expand, children: [
        const Photo('assets/brand/line_325_2.webp', align: Alignment(0, -.4), label: 'Two Leopards from Alif driving in Addis Ababa'),
        const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, stops: [0, .25, .5, .78], colors: [Color(0xB30B0B0C), Color(0x000B0B0C), Color(0x660B0B0C), C.night]))),
        SafeArea(minimum: const EdgeInsets.fromLTRB(24, 20, 24, 24), child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Align(alignment: Alignment.centerLeft, child: Image.asset('assets/brand/logo.png', height: 84, semanticLabel: 'Alif Car Import')), const Spacer(),
          Text('Beyond the\nshowroom.', style: display(42, color: C.photoText)), const SizedBox(height: 12),
          Text('Choose your car in 3D, follow it from China to Addis, and look after it for years.', style: face(16.5, color: const Color(0xFFD9D7DB))), const SizedBox(height: 26),
          FilledButton(onPressed: () => enter(context, isNew: true), child: const Text('Register')), const SizedBox(height: 10),
          OutlinedButton(onPressed: () => enter(context, isNew: false), child: const Text('Sign in')), const SizedBox(height: 10),
          OutlinedButton(onPressed: () { store.deskOut(); store.setView('staff'); }, child: const Text('Try the demo')),
        ])),
      ])));
}
