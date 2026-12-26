import 'dart:async';
import 'package:flutter/gestures.dart' show PointerDeviceKind;
import 'package:flutter/material.dart';
import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';
import 'screens/home.dart';
import 'screens/shell.dart';
import 'screens/welcome.dart';
import 'staff/desk.dart';
import 'store.dart';
import 'theme.dart';
import 'widgets.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  SemanticsBinding.instance.ensureSemantics(); // screen readers work from the first page
  SystemChrome.setSystemUIOverlayStyle(SystemUiOverlayStyle.light);
  await store.start();
  runApp(const AlifOne());
}

final _nav = GlobalKey<NavigatorState>();

class _Drag extends MaterialScrollBehavior {
  const _Drag();
  @override
  Set<PointerDeviceKind> get dragDevices => PointerDeviceKind.values.toSet(); // a mouse can swipe, like a finger
  @override
  Widget buildScrollbar(BuildContext context, Widget child, ScrollableDetails details) => child;
}

class AlifOne extends StatefulWidget {
  const AlifOne({super.key});
  @override
  State<AlifOne> createState() => _AlifOneState();
}

class _AlifOneState extends State<AlifOne> {
  // The browser asks for keyboard focus before the first layout. Anything outside
  // the app's own pages joins one frame later, or that request fails.
  bool ready = false;
  @override
  void initState() { super.initState(); C.mode.addListener(repaint); WidgetsBinding.instance.addPostFrameCallback((_) { if (mounted) setState(() => ready = true); }); }
  @override
  void dispose() { C.mode.removeListener(repaint); super.dispose(); }
  /// Colours are read while building, so a new mode redraws every open page and keeps its place.
  void repaint() { void all(Element e) { e.markNeedsBuild(); e.visitChildren(all); } if (mounted) (context as Element)..markNeedsBuild()..visitChildren(all); }
  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'ALIF ONE', debugShowCheckedModeBanner: false, theme: appTheme(dark: !C.light), themeAnimationDuration: Duration.zero, scrollBehavior: const _Drag(), navigatorKey: _nav,
        home: const _Gate(),
        builder: (context, child) => ListenableBuilder(listenable: store, builder: (context, _) => _Stage(app: child!, ready: ready)),
      );
}

/// Signed out shows the welcome page. Signing out also clears the page stack.
class _Gate extends StatefulWidget {
  const _Gate();
  @override
  State<_Gate> createState() => _GateState();
}

class _GateState extends State<_Gate> {
  String? last = store.me;
  @override
  void initState() { super.initState(); store.addListener(check); }
  @override
  void dispose() { store.removeListener(check); super.dispose(); }
  void check() { if (store.me != last) { last = store.me; _nav.currentState?.popUntil((r) => r.isFirst); setState(() {}); } }
  @override
  Widget build(BuildContext context) => store.me == null ? const WelcomeScreen() : Shell(key: ValueKey(store.me));
}

/// Phone: the app fills the screen. Computer: the app sits in a phone, and the
/// staff desk can open next to it to show both sides working on one record.
class _Stage extends StatelessWidget {
  const _Stage({required this.app, required this.ready});
  final Widget app;
  final bool ready;
  static final _app = GlobalKey(), _staff = GlobalKey();
  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.sizeOf(context);
    final phone = KeyedSubtree(key: _app, child: Semantics(container: true, explicitChildNodes: true, child: _WithBanner(child: app)));
    final staff = ready ? KeyedSubtree(key: _staff, child: Semantics(container: true, explicitChildNodes: true, child: const _StaffHost())) : const SizedBox.expand();
    final small = size.width < 620;
    var view = store.view;
    if (view == 'split' && size.width < 1000) view = 'app';
    if (view == 'staff') return Stack(children: [Offstage(child: SizedBox(width: 390, height: 800, child: TickerMode(enabled: false, child: phone))), staff]);
    if (small) return phone;
    final device = Center(child: Padding(padding: const EdgeInsets.all(16), child: FittedBox(child: _Phone(child: phone))));
    return Material(
      color: C.desk,
      child: Column(children: [
        SizedBox(height: 60, child: Padding(padding: const EdgeInsets.symmetric(horizontal: 20), child: Row(children: [
          Image.asset('assets/brand/logo.png', height: 38, color: C.logo, excludeFromSemantics: true), const SizedBox(width: 14),
          Text('ALIF ONE', style: display(16, color: C.text)), const Spacer(),
          if (ready) const ModeSwitch(), const SizedBox(width: 8),
          if (ready && size.width >= 1000) TextButton.icon(onPressed: () => store.setView(view == 'split' ? 'app' : 'split'), icon: Icon(view == 'split' ? Icons.smartphone_rounded : Icons.splitscreen_rounded, size: 20), label: Text(view == 'split' ? 'Phone only' : 'Show the staff desk next to it')),
        ]))),
        Expanded(child: view == 'split'
            ? Row(children: [SizedBox(width: (size.width * .34).clamp(340.0, 460.0), child: device), Expanded(child: Padding(padding: const EdgeInsets.fromLTRB(0, 0, 16, 16), child: ClipRRect(borderRadius: BorderRadius.circular(16), child: staff)))])
            : device),
      ]),
    );
  }
}

class _StaffHost extends StatelessWidget {
  const _StaffHost();
  @override
  Widget build(BuildContext context) => Theme(data: appTheme(dark: !C.light), child: ScaffoldMessenger(child: HeroControllerScope.none(child: Navigator(onGenerateRoute: (_) => MaterialPageRoute(builder: (_) => const StaffDesk())))));
}

class _Phone extends StatelessWidget {
  const _Phone({required this.child});
  final Widget child;
  @override
  Widget build(BuildContext context) {
    // The clock and battery stay readable: on a strip in light mode, on the photo in dark mode.
    final strip = C.light && store.me != null, bar = strip ? C.text : C.photoText;
    return Container(
        width: 414, height: 868, padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(color: const Color(0xFF050506), borderRadius: BorderRadius.circular(62), border: Border.all(color: const Color(0xFF57555B), width: 2), boxShadow: const [BoxShadow(color: Color(0x99000000), blurRadius: 60, offset: Offset(0, 26))]),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(49),
          child: MediaQuery(
            data: MediaQuery.of(context).copyWith(size: const Size(386, 840), padding: const EdgeInsets.only(top: 50, bottom: 20), viewPadding: const EdgeInsets.only(top: 50, bottom: 20), viewInsets: EdgeInsets.zero),
            child: Stack(children: [
              Positioned.fill(child: child),
              IgnorePointer(child: ExcludeSemantics(child: Container(height: 50, color: strip ? C.ink : null, child: DefaultTextStyle(style: face(15.5, weight: 680, color: bar), child: Padding(padding: const EdgeInsets.symmetric(horizontal: 28), child: Row(children: [const _Clock(), const Spacer(), Container(width: 104, height: 30, decoration: BoxDecoration(color: Colors.black, borderRadius: BorderRadius.circular(16))), const Spacer(), Icon(Icons.signal_cellular_alt_rounded, size: 17, color: bar), const SizedBox(width: 4), Icon(Icons.battery_full_rounded, size: 18, color: bar)])))))),
              Positioned(bottom: 7, left: 128, right: 128, child: IgnorePointer(child: Container(height: 5, decoration: BoxDecoration(color: C.text.withValues(alpha: .8), borderRadius: BorderRadius.circular(3))))),
            ]),
          ),
        ),
      );
  }
}

class _Clock extends StatefulWidget {
  const _Clock();
  @override
  State<_Clock> createState() => _ClockState();
}

class _ClockState extends State<_Clock> {
  late final t = Timer.periodic(const Duration(seconds: 20), (_) => setState(() {}));
  @override
  void initState() { super.initState(); t.isActive; }
  @override
  void dispose() { t.cancel(); super.dispose(); }
  @override
  Widget build(BuildContext context) => SizedBox(width: 48, child: Text(clock(DateTime.now())));
}

/// A push style alert that drops in over the app when Alif changes something.
class _WithBanner extends StatefulWidget {
  const _WithBanner({required this.child});
  final Widget child;
  @override
  State<_WithBanner> createState() => _WithBannerState();
}

class _WithBannerState extends State<_WithBanner> {
  Entry? now;
  bool shown = false;
  Timer? timer;
  @override
  void initState() { super.initState(); store.banner.addListener(show); }
  @override
  void dispose() { store.banner.removeListener(show); timer?.cancel(); super.dispose(); }
  void show() {
    final e = store.banner.value;
    if (e == null) return;
    HapticFeedback.mediumImpact();
    setState(() { now = e; shown = true; });
    timer?.cancel();
    timer = Timer(const Duration(seconds: 6), () { if (mounted) setState(() => shown = false); });
  }
  @override
  Widget build(BuildContext context) {
    final e = now, top = MediaQuery.paddingOf(context).top;
    return Stack(children: [
      Positioned.fill(child: widget.child),
      if (e != null) AnimatedPositioned(
        duration: MediaQuery.disableAnimationsOf(context) ? Duration.zero : Duration(milliseconds: shown ? 280 : 200), curve: Curves.easeOutCubic, left: 10, right: 10, top: shown ? top + 6 : -130,
        child: Semantics(liveRegion: true, child: Dismissible(key: ValueKey(e.at), direction: DismissDirection.up, onDismissed: (_) => setState(() { shown = false; now = null; }), child: Tap(radius: 20, color: const Color(0xFFF6F4F1), label: '${e.title}. ${e.text}', onTap: () { setState(() => shown = false); final c = _nav.currentContext; if (c != null && store.me != null) openRef(c, e.ref); },
            child: Padding(padding: const EdgeInsets.all(13), child: ExcludeSemantics(child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Container(width: 40, height: 40, padding: const EdgeInsets.all(5), decoration: BoxDecoration(color: C.red, borderRadius: BorderRadius.circular(10)), child: Image.asset('assets/brand/emblem.png')), const SizedBox(width: 12),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(e.title, style: face(15, weight: 700, color: C.night)), Text(e.text, maxLines: 2, overflow: TextOverflow.ellipsis, style: face(14, color: const Color(0xFF454348)))]))]))))))),
    ]);
  }
}
