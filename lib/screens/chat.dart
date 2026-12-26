import 'package:flutter/material.dart';
import '../store.dart';
import '../theme.dart';
import '../widgets.dart';
import 'shell.dart';

class ChatScreen extends StatefulWidget {
  const ChatScreen({super.key, this.about});
  final String? about;
  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final box = TextEditingController();
  @override
  void dispose() { box.dispose(); super.dispose(); }
  void send(String t) { store.say(t); box.clear(); }
  @override
  Widget build(BuildContext context) {
    final a = widget.about;
    final quick = a == null ? ['Which cars are in the showroom?', 'How long does an import take?', 'Can I visit today?'] : ['Is it available now? ($a)', 'Which colours can I get? ($a)', 'Please call me about $a'];
    return PageShell(
      title: 'Sales desk',
      actions: [IconButton(tooltip: 'Other ways to reach Alif', onPressed: () => contactSheet(context, onChat: () {}), icon: const Icon(Icons.call_outlined, size: 22))],
      child: Column(children: [
        Expanded(child: Live((context) { final m = store.chatOf(store.me).reversed.toList(); return ListView.builder(reverse: true, padding: const EdgeInsets.all(16), itemCount: m.length, itemBuilder: (_, i) => Bubble(m[i], mine: m[i].by.isEmpty)); })),
        SizedBox(height: 46, child: ListView.separated(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 16), itemCount: quick.length, separatorBuilder: (_, _) => const SizedBox(width: 8), itemBuilder: (_, i) => Tap(radius: 12, border: C.line, onTap: () => send(quick[i]), child: Padding(padding: const EdgeInsets.symmetric(horizontal: 14), child: Center(widthFactor: 1, child: Text(quick[i], style: face(14, weight: 560))))))),
        SafeArea(top: false, minimum: const EdgeInsets.only(bottom: 12), child: Padding(padding: const EdgeInsets.fromLTRB(16, 10, 10, 0), child: ChatInput(box, send))),
      ]),
    );
  }
}

class ChatInput extends StatelessWidget {
  const ChatInput(this.box, this.send, {super.key});
  final TextEditingController box;
  final ValueChanged<String> send;
  @override
  Widget build(BuildContext context) => Row(children: [
        Expanded(child: TextField(controller: box, textInputAction: TextInputAction.send, onSubmitted: send, minLines: 1, maxLines: 4, decoration: const InputDecoration(hintText: 'Write a message'))), const SizedBox(width: 6),
        IconButton(tooltip: 'Send', style: IconButton.styleFrom(backgroundColor: C.red, foregroundColor: Colors.white, minimumSize: const Size(48, 48)), onPressed: () => send(box.text), icon: const Icon(Icons.arrow_upward_rounded)),
      ]);
}

class Bubble extends StatelessWidget {
  const Bubble(this.m, {super.key, required this.mine});
  final Entry m;
  final bool mine;
  @override
  Widget build(BuildContext context) {
    final s = Theme.of(context).colorScheme;
    return Align(alignment: mine ? Alignment.centerRight : Alignment.centerLeft, child: Container(
      constraints: const BoxConstraints(maxWidth: 292), margin: const EdgeInsets.only(bottom: 10), padding: const EdgeInsets.fromLTRB(14, 10, 14, 9),
      decoration: BoxDecoration(color: mine ? C.red : (s.brightness == Brightness.dark ? C.raised : Colors.white), borderRadius: BorderRadius.only(topLeft: const Radius.circular(18), topRight: const Radius.circular(18), bottomLeft: Radius.circular(mine ? 18 : 5), bottomRight: Radius.circular(mine ? 5 : 18))),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [if (!mine && m.by.isNotEmpty) Text(m.by, style: face(12.5, weight: 660, color: s.onSurfaceVariant)), Text(m.text, style: face(15.5, color: mine ? Colors.white : s.onSurface)), const SizedBox(height: 3), Text(ago(m.at), style: face(11.5, color: mine ? const Color(0xFFFFE1E2) : s.onSurfaceVariant))]),
    ));
  }
}
