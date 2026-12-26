import 'package:flutter/material.dart';

/// iOS and Android build: load web/showroom/index.html in a web view here (webview_flutter)
/// and call window.alif({...}) for every message. The page needs no change.
class EmbedController { void send(Map<String, Object?> message) {} }

const canEmbed = false;

class Embed extends StatelessWidget {
  const Embed({super.key, required this.src, this.controller, this.label = '', this.background, this.live = true});
  final String src, label;
  final EmbedController? controller;
  final Color? background;
  final bool live;
  @override
  Widget build(BuildContext context) => const SizedBox.shrink();
}

void onOtherTabChange(void Function() run) {}
String? startView() => null;
String? publishedNews() => null;
Future<String?> askServer(String body) async => null;
/// Small things a reload should remember, web only.
String? kept(String key) => null;
void keep(String key, String? value) {}
