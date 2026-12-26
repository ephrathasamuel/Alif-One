import 'dart:convert';
import 'dart:js_interop';
import 'package:flutter/material.dart';
import 'package:web/web.dart' as web;
import '../theme.dart';

class EmbedController {
  web.HTMLIFrameElement? _frame;
  bool _ready = false;
  final _queue = <Map<String, Object?>>[];
  void send(Map<String, Object?> message) {
    if (!_ready) { _queue.add(message); return; }
    _frame?.contentWindow?.postMessage(jsonEncode({'alif': message}).toJS, web.window.location.origin.toJS);
  }
  void _loaded() { _ready = true; for (final m in _queue) { send(m); } _queue.clear(); }
}

const canEmbed = true;

class Embed extends StatefulWidget {
  const Embed({super.key, required this.src, this.controller, this.label = '', this.background, this.live = true});
  final String src, label;
  final EmbedController? controller;
  final Color? background;
  /// False while something is drawn over the frame and needs the touches.
  final bool live;
  @override
  State<Embed> createState() => _EmbedState();
}

class _EmbedState extends State<Embed> {
  web.HTMLIFrameElement? frame;
  bool light = C.light;
  bool get studio => widget.src.startsWith('showroom/');
  String get _back => C.light && studio ? '#eceae7' : '#0b0b0c';
  @override
  Widget build(BuildContext context) {
    // While a sheet or another page is on top, touches must not reach the frame below.
    final on = widget.live && (ModalRoute.isCurrentOf(context) ?? true);
    frame?.style.pointerEvents = on ? 'auto' : 'none';
    if (light != C.light) { light = C.light; frame?.style.backgroundColor = _back; if (studio) widget.controller?.send({'theme': light ? 'light' : 'dark'}); }
    return HtmlElementView.fromTagName(
      tagName: 'iframe',
      onElementCreated: (el) {
        final f = el as web.HTMLIFrameElement;
        f.title = widget.label;
        f.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture';
        f.referrerPolicy = 'strict-origin-when-cross-origin';
        f.style..border = '0'..width = '100%'..height = '100%'..backgroundColor = _back;
        f.onload = ((web.Event _) { widget.controller?._loaded(); }).toJS;
        f.src = studio ? '${widget.src}&theme=${light ? 'light' : 'dark'}' : widget.src;
        frame = f;
        widget.controller?._frame = f;
      },
    );
  }
}

void onOtherTabChange(void Function() run) {
  web.window.addEventListener('storage', ((web.Event _) { run(); }).toJS);
}

@JS('ALIF_CONTENT') external JSAny? get _content;
@JS('JSON.stringify') external JSString _text(JSAny? v);
/// The update the owner published with the website (/content.js, loaded by web/index.html).
String? publishedNews() { try { final c = _content; return c == null ? null : _text(c).toDart; } catch (_) { return null; } }
/// Asks the AI advisor of the website. Null when it is off, slow or fails.
Future<String?> askServer(String body) async {
  try {
    final r = await web.window.fetch('/api/advisor'.toJS, web.RequestInit(method: 'POST', headers: {'Content-Type': 'application/json'}.jsify() as web.HeadersInit, body: body.toJS)).toDart.timeout(const Duration(seconds: 28));
    return r.ok ? (await r.text().toDart).toDart : null;
  } catch (_) { return null; }
}
String? startView() => Uri.base.queryParameters['view'];
/// Small things a reload should remember, for this browser tab only.
String? kept(String key) { try { return web.window.sessionStorage.getItem('alif_app_$key'); } catch (_) { return null; } }
void keep(String key, String? value) { try { value == null ? web.window.sessionStorage.removeItem('alif_app_$key') : web.window.sessionStorage.setItem('alif_app_$key', value); } catch (_) {} }
