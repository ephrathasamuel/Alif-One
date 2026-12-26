import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';
import 'data/cars.dart';
import 'platform/embed.dart';
import 'store.dart';
import 'theme.dart';

Future<T?> go<T>(BuildContext c, Widget page) => Navigator.of(c).push<T>(MaterialPageRoute(builder: (_) => page));

void toast(BuildContext c, String text) => ScaffoldMessenger.of(c)..hideCurrentSnackBar()..showSnackBar(SnackBar(content: Text(text), duration: const Duration(seconds: 3)));

Future<void> openLink(BuildContext c, String url) async {
  try {
    if (await launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication)) return;
  } catch (_) {}
  if (c.mounted) toast(c, 'This link could not open here.');
}

/// Touch feedback used on every custom tile.
class Tap extends StatelessWidget {
  const Tap({super.key, required this.onTap, required this.child, this.radius = 16, this.color, this.label, this.border, this.selected});
  final VoidCallback? onTap;
  final Widget child;
  final double radius;
  final Color? color, border;
  final String? label;
  final bool? selected;
  @override
  Widget build(BuildContext context) => Semantics(
        button: true, label: label, selected: selected,
        child: Material(
          color: color ?? Colors.transparent, clipBehavior: Clip.antiAlias,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(radius), side: border == null ? BorderSide.none : BorderSide(color: border!)),
          child: InkWell(onTap: onTap == null ? null : () { HapticFeedback.selectionClick(); onTap!(); }, child: child),
        ),
      );
}

class Photo extends StatelessWidget {
  const Photo(this.asset, {super.key, this.fit = BoxFit.cover, this.align = Alignment.center, this.label});
  final String asset;
  final BoxFit fit;
  final Alignment align;
  final String? label;
  @override
  Widget build(BuildContext context) => Image.asset(asset, fit: fit, alignment: align, semanticLabel: label, excludeFromSemantics: label == null, gaplessPlayback: true, filterQuality: FilterQuality.medium, errorBuilder: (_, _, _) => ColoredBox(color: C.raised));
}

/// Page with an iOS style header that stays in place.
class PageShell extends StatelessWidget {
  const PageShell({super.key, required this.title, required this.child, this.actions = const [], this.bottom});
  final String title;
  final Widget child;
  final List<Widget> actions;
  final Widget? bottom;
  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(
          backgroundColor: Theme.of(context).scaffoldBackgroundColor, surfaceTintColor: Colors.transparent, centerTitle: true, toolbarHeight: 52,
          leading: Navigator.canPop(context) ? IconButton(tooltip: 'Back', icon: const Icon(Icons.arrow_back_ios_new_rounded, size: 20), onPressed: () => Navigator.pop(context)) : null,
          title: Text(title, style: face(16.5, weight: 680)), actions: actions),
        body: child,
        bottomNavigationBar: bottom == null ? null : DecoratedBox(
          decoration: BoxDecoration(color: Theme.of(context).colorScheme.surface, border: Border(top: BorderSide(color: Theme.of(context).colorScheme.outline))),
          child: SafeArea(top: false, minimum: const EdgeInsets.only(bottom: 12), child: Padding(padding: const EdgeInsets.fromLTRB(20, 12, 20, 0), child: bottom))),
      );
}

class Heading extends StatelessWidget {
  const Heading(this.text, {super.key, this.action, this.onAction});
  final String text;
  final String? action;
  final VoidCallback? onAction;
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.fromLTRB(20, 28, 12, 10),
        child: Row(children: [Expanded(child: Semantics(header: true, child: Text(text, style: title(20)))), if (action != null) TextButton(onPressed: onAction, child: Text(action!))]),
      );
}

class Pill extends StatelessWidget {
  const Pill(this.text, {super.key, this.color});
  final String text;
  final Color? color;
  @override
  Widget build(BuildContext context) => Row(mainAxisSize: MainAxisSize.min, children: [
        Container(width: 7, height: 7, decoration: BoxDecoration(color: color ?? C.mute, shape: BoxShape.circle)), const SizedBox(width: 7),
        Flexible(child: Text(text, style: face(13, weight: 600, color: Theme.of(context).colorScheme.onSurface))),
      ]);
}

Color stockColor(String s) => s == stockStates[0] ? C.good : (s == stockStates[1] ? C.wait : C.mute);
Color statusColor(OrderStatus s) => switch (s) { OrderStatus.confirmed => C.good, OrderStatus.quoted => C.redText, OrderStatus.declined => C.mute, _ => C.wait };
Color ticketColor(TicketStatus s) => switch (s) { TicketStatus.replied => C.good, TicketStatus.closed => C.mute, _ => C.wait };

class ChoiceRow<T> extends StatelessWidget {
  const ChoiceRow({super.key, required this.items, required this.value, required this.onPick, this.text, this.padding = const EdgeInsets.symmetric(horizontal: 20)});
  final List<T> items;
  final T value;
  final ValueChanged<T> onPick;
  final String Function(T)? text;
  final EdgeInsets padding;
  @override
  Widget build(BuildContext context) {
    final s = Theme.of(context).colorScheme;
    return SizedBox(
      height: 46,
      child: ListView.separated(
        scrollDirection: Axis.horizontal, padding: padding, itemCount: items.length, separatorBuilder: (_, _) => const SizedBox(width: 8),
        itemBuilder: (_, i) {
          final on = items[i] == value;
          return Tap(selected: on, radius: 12, color: on ? s.onSurface : s.surface, border: on ? null : s.outline, onTap: () => onPick(items[i]),
              child: Padding(padding: const EdgeInsets.symmetric(horizontal: 16), child: Center(widthFactor: 1, child: Text(text?.call(items[i]) ?? '${items[i]}', style: face(14.5, weight: 620, color: on ? s.surface : s.onSurface)))));
        },
      ),
    );
  }
}

class Facts extends StatelessWidget {
  const Facts(this.rows, {super.key});
  final Map<String, String> rows;
  @override
  Widget build(BuildContext context) {
    final s = Theme.of(context).colorScheme;
    return Column(children: [
      for (final e in rows.entries)
        Container(padding: const EdgeInsets.symmetric(vertical: 12), decoration: BoxDecoration(border: Border(bottom: BorderSide(color: s.outline))),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [Expanded(flex: 4, child: Text(e.key, style: face(14.5, color: s.onSurfaceVariant))), Expanded(flex: 6, child: Text(e.value, textAlign: TextAlign.end, style: face(14.5, weight: 620)))])),
    ]);
  }
}

class Empty extends StatelessWidget {
  const Empty({super.key, required this.icon, required this.title, required this.text, this.action, this.onAction});
  final IconData icon;
  final String title, text;
  final String? action;
  final VoidCallback? onAction;
  @override
  Widget build(BuildContext context) => Center(
        child: Padding(padding: const EdgeInsets.all(36), child: Column(mainAxisSize: MainAxisSize.min, children: [
          Icon(icon, size: 38, color: C.redText), const SizedBox(height: 16),
          Text(title, textAlign: TextAlign.center, style: face(19, weight: 680)), const SizedBox(height: 8),
          Text(text, textAlign: TextAlign.center, style: face(15, color: Theme.of(context).colorScheme.onSurfaceVariant)),
          if (action != null) ...[const SizedBox(height: 20), FilledButton(onPressed: onAction, child: Text(action!))],
        ])),
      );
}

/// Every way to reach the sales desk. Uses Alif's public numbers.
void contactSheet(BuildContext context, {required VoidCallback onChat, String? about}) {
  showModalBottomSheet(
    context: context,
    builder: (c) => SafeArea(child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
      Padding(padding: const EdgeInsets.fromLTRB(20, 0, 20, 4), child: Text('Talk to sales', style: title(21))),
      Padding(padding: const EdgeInsets.fromLTRB(20, 0, 20, 8), child: Text('${about == null ? '' : 'About the $about. '}Your contact is ${store.sellerOf(cars.where((c) => about?.startsWith(c.full) ?? false).firstOrNull?.id)} (sample name).', style: face(14.5, color: C.mute))),
      _contact(c, Icons.chat_bubble_outline_rounded, 'Chat in the app', 'Replies land here and in your alerts', () { Navigator.pop(c); onChat(); }),
      _contact(c, Icons.call_outlined, 'Call ${Alif.phoneNice}', Alif.hours, () => openLink(c, 'tel:${Alif.phone}')),
      _contact(c, Icons.call_outlined, 'Call ${Alif.phone2Nice}', 'Second sales line', () => openLink(c, 'tel:${Alif.phone2}')),
      _contact(c, Icons.send_outlined, 'Telegram', '@Alif_Car_Import', () => openLink(c, Alif.telegram)),
      _contact(c, Icons.place_outlined, 'Visit the showroom', Alif.address, () => openLink(c, Alif.map)),
      const SizedBox(height: 12),
    ])),
  );
}

Widget _contact(BuildContext c, IconData i, String a, String b, VoidCallback f) => ListTile(contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 2), leading: Icon(i, color: C.redText), title: Text(a, style: face(16, weight: 620)), subtitle: Text(b, style: face(13.5, color: C.mute)), onTap: f);

/// A sheet with a title, scrolls when the keyboard is open.
/// False once a sheet is closing, so a double tap cannot send twice or close the page below.
bool sheetOpen(BuildContext c) => ModalRoute.of(c)?.isCurrent ?? false;

Future<T?> formSheet<T>(BuildContext context, String heading, Widget Function(BuildContext, StateSetter) body) => showModalBottomSheet<T>(
      context: context, isScrollControlled: true, constraints: const BoxConstraints(maxWidth: 620),
      builder: (c) => StatefulBuilder(builder: (c, set) => Padding(
            padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(c).bottom),
            child: SafeArea(child: SingleChildScrollView(padding: const EdgeInsets.fromLTRB(20, 0, 20, 20), child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [Text(heading, style: title(21)), const SizedBox(height: 14), body(c, set)]))))),
    );

/// Official video from Alif's YouTube channel.
class ClipPage extends StatelessWidget {
  const ClipPage(this.clip, {super.key});
  final Film clip;
  @override
  Widget build(BuildContext context) => PageShell(
        title: clip.title,
        actions: [IconButton(tooltip: 'Open in YouTube', onPressed: () => openLink(context, clip.url), icon: const Icon(Icons.open_in_new_rounded, size: 21))],
        child: canEmbed
            ? Embed(src: 'https://www.youtube-nocookie.com/embed/${clip.id}?autoplay=1&playsinline=1&rel=0', label: clip.title)
            : Stack(fit: StackFit.expand, children: [Photo('assets/clips/${clip.id}.webp'), Center(child: FilledButton.icon(onPressed: () => openLink(context, clip.url), icon: const Icon(Icons.play_arrow_rounded), label: const Text('Play in YouTube')))]),
      );
}

class ClipCard extends StatelessWidget {
  const ClipCard(this.clip, {super.key});
  final Film clip;
  @override
  Widget build(BuildContext context) => SizedBox(
        width: 148,
        child: Tap(label: 'Play video: ${clip.title}', radius: 14, color: C.raised, onTap: () => go(context, ClipPage(clip)),
            child: Stack(fit: StackFit.expand, children: [
              Photo('assets/clips/${clip.id}.webp'),
              const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.center, end: Alignment.bottomCenter, colors: [Color(0x00000000), Color(0xE6000000)]))),
              const Positioned(top: 10, right: 10, child: Icon(Icons.play_circle_fill_rounded, size: 30, color: Colors.white)),
              Positioned(left: 12, right: 12, bottom: 12, child: ExcludeSemantics(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(clip.title, style: face(14, weight: 640, color: Colors.white, height: 1.2)), const SizedBox(height: 3), Text('${clip.seconds} sec', style: face(12.5, color: const Color(0xFFDAD8DC)))]))),
            ])),
      );
}

/// Dark or light, for the app, the staff desk and the website together.
class ModeSwitch extends StatelessWidget {
  const ModeSwitch({super.key});
  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.all(3), decoration: BoxDecoration(color: C.raised, borderRadius: BorderRadius.circular(13)),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          for (final (on, icon, name) in [(false, Icons.dark_mode_rounded, 'Dark'), (true, Icons.light_mode_rounded, 'Light')])
            Tap(radius: 10, selected: C.light == on, label: '$name mode', color: C.light == on ? C.panel : Colors.transparent, onTap: () => store.setLight(on),
                child: ExcludeSemantics(child: Container(height: 44, padding: const EdgeInsets.symmetric(horizontal: 13), child: Row(children: [Icon(icon, size: 18, color: C.light == on ? C.redText : C.mute), const SizedBox(width: 7), Text(name, style: face(14.5, weight: 640, color: C.light == on ? C.text : C.mute))])))),
        ]),
      );
}

/// A photo in a post: one of the shipped pictures, or one somebody at Alif added.
class PostPhoto extends StatelessWidget {
  const PostPhoto(this.src, {super.key, this.fit = BoxFit.cover, this.label});
  final String src;
  final BoxFit fit;
  final String? label;
  static final _seen = <String, Uint8List>{}; // decoded once, so a redraw does not flicker
  @override
  Widget build(BuildContext context) => src.startsWith('img/cars/') ? Photo(src.replaceFirst('img/', 'assets/'), fit: fit, label: label)
      : Image.memory(_seen[src] ??= _bytes(src), fit: fit, gaplessPlayback: true, semanticLabel: label, excludeFromSemantics: label == null, errorBuilder: (_, _, _) => ColoredBox(color: C.raised));
  static Uint8List _bytes(String s) { try { return base64Decode(s.substring(s.indexOf(',') + 1)); } catch (_) { return Uint8List(0); } }
}
