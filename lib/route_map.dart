import 'dart:math';
import 'dart:typed_data';
import 'dart:ui' show PointMode;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'theme.dart';

/// The import route from southern China to Addis Ababa, drawn from open map data
/// (Natural Earth). The car sits at the last milestone Alif confirmed.
class RouteMap extends StatefulWidget {
  const RouteMap({super.key, required this.step, this.height = 210});
  final int step;
  final double height;
  @override
  State<RouteMap> createState() => _RouteMapState();
}

const _at = [0.0, 0.0, 0.52, 0.9, 0.9, 1.0, 1.0]; // share of the route for each milestone

class _RouteMapState extends State<RouteMap> with SingleTickerProviderStateMixin {
  static List<String>? _land;
  late final anim = AnimationController(vsync: this, duration: const Duration(milliseconds: 1500));
  double from = 0;
  @override
  void initState() {
    super.initState();
    if (_land == null) rootBundle.loadString('assets/map/land.txt').then((t) { _land = t.trim().split('\n'); if (mounted) setState(() {}); });
    anim.forward();
  }
  @override
  void didUpdateWidget(RouteMap old) {
    super.didUpdateWidget(old);
    if (old.step != widget.step) { from = _at[old.step]; anim.forward(from: 0); }
  }
  @override
  void dispose() { anim.dispose(); super.dispose(); }
  @override
  Widget build(BuildContext context) {
    final still = MediaQuery.disableAnimationsOf(context);
    return Semantics(label: 'Map of the import route from China to Addis Ababa through Djibouti', child: SizedBox(height: widget.height, width: double.infinity, child: AnimatedBuilder(animation: anim, builder: (_, _) {
      final t = still ? 1.0 : Curves.easeInOutCubic.transform(anim.value);
      return CustomPaint(painter: _MapPainter(_land, from + (_at[widget.step] - from) * t));
    })));
  }
}

class _MapPainter extends CustomPainter {
  _MapPainter(this.land, this.progress);
  final List<String>? land;
  final double progress;
  final bool light = C.light;
  static const pts = [(113.9, 22.4), (112.0, 16.5), (109.5, 9.5), (105.0, 3.2), (103.6, 1.2), (100.2, 3.4), (95.2, 5.9), (88.0, 5.6), (80.4, 5.3), (72.0, 7.6), (61.0, 11.4), (52.0, 12.7), (46.0, 12.1), (43.2, 11.6), (41.5, 11.4), (40.0, 9.6), (38.75, 9.0)];
  @override
  void paint(Canvas canvas, Size s) {
    const west = 30.0, east = 122.0;
    final k = s.width / (east - west); // px per degree
    final midLat = 11.5;
    Offset p(double lon, double lat) => Offset((lon - west) * k, s.height / 2 - (lat - midLat) * k * 1.04);
    canvas.clipRect(Offset.zero & s);
    final rows = land;
    if (rows != null) {
      final dots = <Offset>[];
      for (var r = 0; r < rows.length; r++) {
        for (var c = 0; c < rows[r].length; c++) {
          if (rows[r][c] == '1') { final o = p(28 + c * 1.25, 38 - r * 1.25); if (o.dy > -2 && o.dy < s.height + 2) dots.add(o); }
        }
      }
      canvas.drawRawPoints(PointMode.points, Float32List.fromList([for (final d in dots) ...[d.dx, d.dy]]), Paint()..color = C.dot..strokeWidth = max(1.7, k * 0.62)..strokeCap = StrokeCap.round);
    }
    final path = Path();
    final o = [for (final (a, b) in pts) p(a, b)];
    path.moveTo(o[0].dx, o[0].dy);
    for (var i = 1; i < o.length - 1; i++) { final m = (o[i] + o[i + 1]) / 2; path.quadraticBezierTo(o[i].dx, o[i].dy, m.dx, m.dy); }
    path.lineTo(o.last.dx, o.last.dy);
    final m = path.computeMetrics().first;
    canvas.drawPath(path, Paint()..color = C.mute..style = PaintingStyle.stroke..strokeWidth = 1.4);
    canvas.drawPath(m.extractPath(0, m.length * progress), Paint()..color = C.red..style = PaintingStyle.stroke..strokeWidth = 3.4..strokeCap = StrokeCap.round);
    void place(String t, Offset at, {required bool right, double dy = 0}) {
      canvas.drawCircle(at, 3.6, Paint()..color = C.text);
      final tp = TextPainter(text: TextSpan(text: t, style: face(12, weight: 640, color: C.text)), textDirection: TextDirection.ltr)..layout();
      final pos = Offset(right ? at.dx + 8 : at.dx - tp.width - 8, at.dy - tp.height / 2 + dy);
      canvas.drawRRect(RRect.fromRectAndRadius(pos & tp.size, const Radius.circular(4)).inflate(3), Paint()..color = C.panel.withValues(alpha: .8));
      tp.paint(canvas, pos);
    }
    place('Shenzhen', o.first, right: false, dy: -8);
    place('Djibouti', o[13], right: true, dy: -22);
    place('Addis Ababa', o.last, right: true, dy: 16);
    final here = m.getTangentForOffset(m.length * progress.clamp(0.0, 1.0))?.position ?? o.first;
    canvas.drawCircle(here, 13, Paint()..color = const Color(0x44D5121E));
    canvas.drawCircle(here, 7, Paint()..color = C.red);
    canvas.drawCircle(here, 7, Paint()..color = Colors.white..style = PaintingStyle.stroke..strokeWidth = 2);
  }
  @override
  bool shouldRepaint(_MapPainter old) => old.light != light || old.progress != progress || old.land != land;
}
