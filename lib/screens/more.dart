import 'package:flutter/material.dart';
import '../data/cars.dart';
import '../store.dart';
import '../theme.dart';
import '../widgets.dart';
import 'advisor.dart';
import 'chat.dart';
import 'compare.dart';
import 'home.dart';
import 'shell.dart';
import 'tradein.dart';

class MoreScreen extends StatelessWidget {
  const MoreScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(body: Live((context) {
        Widget row(IconData i, String a, VoidCallback f, {String? b}) => ListTile(contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 2), leading: Icon(i, color: C.redText), title: Text(a, style: face(16, weight: 620)), subtitle: b == null ? null : Text(b, style: face(13.5, color: C.mute)), trailing: Icon(Icons.chevron_right_rounded, color: C.mute), onTap: f);
        final me = store.me ?? '';
        return ListView(padding: EdgeInsets.fromLTRB(0, MediaQuery.paddingOf(context).top + 14, 0, MediaQuery.paddingOf(context).bottom + 24), children: [
          Padding(padding: const EdgeInsets.fromLTRB(20, 0, 20, 18), child: Row(children: [
            CircleAvatar(radius: 28, backgroundColor: C.red, foregroundColor: Colors.white, child: Text(me.isEmpty ? '' : me[0].toUpperCase(), style: title(22))), const SizedBox(width: 14),
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(me, style: title(21)), Text(me == sampleCustomer ? 'Sample account' : 'Account on this device', style: face(14, color: C.mute))]))])),
          const Divider(),
          Padding(padding: const EdgeInsets.fromLTRB(20, 12, 20, 12), child: Row(children: [Icon(C.light ? Icons.light_mode_outlined : Icons.dark_mode_outlined, color: C.redText), const SizedBox(width: 16), Expanded(child: Text('Look', style: face(16, weight: 620))), const ModeSwitch()])),
          const Divider(),
          row(Icons.swap_horiz_rounded, 'Trade in and upgrade', () => go(context, const TradeInScreen())), row(Icons.auto_awesome_outlined, 'Car advisor', () => go(context, const AdvisorScreen())), row(Icons.compare_arrows_rounded, 'Compare cars', () => go(context, const CompareScreen())), row(Icons.notifications_none_rounded, 'Alerts', () => go(context, const AlertsScreen()), b: store.unread == 0 ? null : '${store.unread} new'),
          const Divider(),
          row(Icons.chat_bubble_outline_rounded, 'Chat with sales', () => go(context, const ChatScreen())), row(Icons.call_outlined, 'Call or visit', () => contactSheet(context, onChat: () => go(context, const ChatScreen())), b: Alif.phoneNice), row(Icons.mail_outline_rounded, 'Email', () => openLink(context, 'mailto:${Alif.email}'), b: Alif.email),
          const Divider(),
          row(Icons.send_outlined, 'Telegram', () => openLink(context, Alif.telegram)), row(Icons.play_circle_outline_rounded, 'YouTube', () => openLink(context, Alif.youtube)), row(Icons.music_note_outlined, 'TikTok', () => openLink(context, Alif.tiktok)), row(Icons.photo_camera_outlined, 'Instagram', () => openLink(context, Alif.instagram)),
          const Divider(),
          row(Icons.logout_rounded, 'Sign out', () => store.signOut()),
          Padding(padding: const EdgeInsets.fromLTRB(20, 14, 20, 0), child: Text('ALIF ONE preview. Orders, prices and staff names are samples. Photos, videos and contact details come from Alif Car Import.', style: face(13, color: C.mute))),
        ]);
      }));
}
