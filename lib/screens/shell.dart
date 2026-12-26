import 'dart:ui';
import 'package:flutter/material.dart';
import '../store.dart';
import '../platform/embed.dart';
import '../theme.dart';
import '../widgets.dart';
import 'explore.dart';
import 'garage.dart';
import 'home.dart';
import 'more.dart';
import 'orders.dart';

/// The customer app: five tabs, as in the brief.
class Shell extends StatefulWidget {
  const Shell({super.key});
  static void tab(BuildContext c, int i) => c.findAncestorStateOfType<_ShellState>()?.pick(i);
  static void open(int i) => _ShellState.now?.pick(i);
  @override
  State<Shell> createState() => _ShellState();
}

class _ShellState extends State<Shell> {
  static _ShellState? now;
  late int at = (int.tryParse(kept('tab') ?? '') ?? 0).clamp(0, 4); // a reload stays on the same tab
  late final built = {at};
  @override
  void initState() {
    super.initState();
    now = this;
  }
  @override
  void dispose() { if (now == this) now = null; super.dispose(); }
  void pick(int i) { keep('tab', '$i'); setState(() { at = i; built.add(i); }); }
  static const pages = [HomeScreen(), ExploreScreen(), OrdersScreen(), GarageScreen(), MoreScreen()];
  static const items = [(Icons.home_outlined, Icons.home_rounded, 'Home'), (Icons.explore_outlined, Icons.explore_rounded, 'Explore'), (Icons.route_outlined, Icons.route_rounded, 'Orders'), (Icons.garage_outlined, Icons.garage_rounded, 'Garage'), (Icons.menu_rounded, Icons.menu_rounded, 'More')];
  @override
  Widget build(BuildContext context) {
    final low = MediaQuery.paddingOf(context).bottom;
    return PopScope(canPop: at == 0, onPopInvokedWithResult: (gone, _) { if (!gone) pick(0); }, child: Scaffold(
      extendBody: true,
      body: IndexedStack(index: at, children: [for (var i = 0; i < 5; i++) built.contains(i) ? pages[i] : const SizedBox()]),
      bottomNavigationBar: ClipRect(
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 22, sigmaY: 22),
          child: DecoratedBox(
            decoration: BoxDecoration(color: C.bar, border: Border(top: BorderSide(color: C.line))),
            child: Padding(
              padding: EdgeInsets.only(bottom: low),
              child: Row(children: [
                for (final (i, (off, on, text)) in items.indexed)
                  Expanded(child: Semantics(selected: i == at, child: Tap(radius: 14, label: text, onTap: () => pick(i),
                      child: SizedBox(height: 58, child: ExcludeSemantics(child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                        Icon(i == at ? on : off, size: 25, color: i == at ? C.redText : C.mute), const SizedBox(height: 3),
                        Text(text, style: face(11.5, weight: i == at ? 680 : 520, color: i == at ? C.text : C.mute, height: 1)),
                      ])))))),
              ]),
            ),
          ),
        ),
      ),
    ));
  }
}

/// Rebuilds a page whenever the shared record changes.
class Live extends StatelessWidget {
  const Live(this.build2, {super.key});
  final Widget Function(BuildContext) build2;
  @override
  Widget build(BuildContext context) => ListenableBuilder(listenable: store, builder: (c, _) => build2(c));
}
