import 'package:flutter/material.dart';
import '../data/cars.dart';
import '../store.dart';
import '../theme.dart';
import '../widgets.dart';
import 'advisor.dart';
import 'car.dart';
import 'compare.dart';
import 'shell.dart';

class CarCard extends StatelessWidget {
  const CarCard(this.car, {super.key});
  final Car car;
  @override
  Widget build(BuildContext context) => Live((context) {
        final s = store.stock[car.id] ?? stockStates[2];
        return Tap(
          radius: 18, color: C.panel, label: '${car.full}, ${car.year}, ${car.type}, $s', onTap: () => go(context, CarScreen(car)),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Expanded(child: Stack(fit: StackFit.expand, children: [
              Hero(tag: 'car ${car.id} ${identityHashCode(this)}', child: Photo(car.coverPhoto, align: const Alignment(0, .3))),
              if (car.model3d) Positioned(left: 10, top: 10, child: Container(padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 6), decoration: BoxDecoration(color: const Color(0xD90B0B0C), borderRadius: BorderRadius.circular(8)), child: Row(children: [const Icon(Icons.threed_rotation_rounded, size: 15, color: Colors.white), const SizedBox(width: 5), Text('3D', style: face(12.5, weight: 700, height: 1, color: Colors.white))]))),
              Positioned(right: 4, top: 4, child: IconButton(tooltip: store.isSaved(car.id) ? 'Remove from saved' : 'Save this car', style: IconButton.styleFrom(backgroundColor: const Color(0x990B0B0C)), onPressed: () => store.toggleSaved(car.id), icon: Icon(store.isSaved(car.id) ? Icons.favorite_rounded : Icons.favorite_border_rounded, size: 20, color: store.isSaved(car.id) ? C.redText : Colors.white))),
            ])),
            Padding(padding: const EdgeInsets.fromLTRB(15, 12, 15, 14), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(car.full, maxLines: 1, overflow: TextOverflow.ellipsis, style: title(17)), const SizedBox(height: 3),
              Text('${car.year}, ${car.type.toLowerCase()}, ${car.seats} seats', style: face(13.5, color: C.mute)), const SizedBox(height: 8), Row(children: [Expanded(child: Align(alignment: Alignment.centerLeft, child: Pill(s, color: stockColor(s)))), if (store.priceOf(car.id) != null) Text(birr(store.priceOf(car.id)!.$1), style: face(13.5, weight: 660))]),
            ])),
          ]),
        );
      });
}

class ExploreScreen extends StatefulWidget {
  const ExploreScreen({super.key});
  @override
  State<ExploreScreen> createState() => _ExploreScreenState();
}

class _ExploreScreenState extends State<ExploreScreen> {
  static const filters = ['All', 'Leopard', 'Electric', 'Hybrid', 'Seven seats', 'In the showroom', 'Saved'];
  String filter = 'All', text = '';
  bool ok(Car c) => '${c.full} ${c.type}'.toLowerCase().contains(text.toLowerCase().trim()) && switch (filter) {
        'Leopard' => c.name.startsWith('Leopard'), 'Electric' || 'Hybrid' => c.type == filter, 'Seven seats' => c.seats.contains('7'),
        'In the showroom' => store.stock[c.id] == filter, 'Saved' => store.isSaved(c.id), _ => true };
  @override
  Widget build(BuildContext context) => Scaffold(body: Live((context) {
        final list = store.shown.where(ok).toList();
        return CustomScrollView(slivers: [
          SliverPadding(padding: EdgeInsets.fromLTRB(20, MediaQuery.paddingOf(context).top + 14, 8, 14), sliver: SliverToBoxAdapter(child: Row(children: [
            Expanded(child: Text('Explore', style: display(30))),
            TextButton.icon(onPressed: () => go(context, const CompareScreen()), icon: const Icon(Icons.compare_arrows_rounded, size: 20), label: const Text('Compare')),
          ]))),
          SliverToBoxAdapter(child: Padding(padding: const EdgeInsets.symmetric(horizontal: 20), child: TextField(onChanged: (v) => setState(() => text = v), decoration: const InputDecoration(hintText: 'Search a model', prefixIcon: Icon(Icons.search_rounded))))),
          SliverPadding(padding: const EdgeInsets.symmetric(vertical: 14), sliver: SliverToBoxAdapter(child: ChoiceRow(items: filters, value: filter, onPick: (v) => setState(() => filter = v)))),
          if (filter == 'All' && text.isEmpty) SliverToBoxAdapter(child: Padding(padding: const EdgeInsets.fromLTRB(20, 0, 20, 16), child: Tap(radius: 18, color: C.red, label: 'Not sure? Tell the advisor what you need', onTap: () => go(context, const AdvisorScreen()),
              child: Padding(padding: const EdgeInsets.all(18), child: ExcludeSemantics(child: Row(children: [Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('Not sure which one?', style: title(18, color: Colors.white)), const SizedBox(height: 4), Text('Say what you need in your own words.', style: face(14.5, color: Colors.white))])), const Icon(Icons.arrow_forward_rounded, color: Colors.white)])))))),
          if (list.isEmpty) SliverToBoxAdapter(child: Empty(icon: Icons.search_off_rounded, title: 'No car here', text: filter == 'Saved' ? 'Tap the heart on a car to keep it here.' : 'Try another word, or ask Alif to source it for you.', action: 'Show all cars', onAction: () => setState(() { filter = 'All'; text = ''; })))
          else SliverPadding(padding: EdgeInsets.fromLTRB(20, 0, 20, MediaQuery.paddingOf(context).bottom + 24), sliver: SliverList.separated(itemCount: list.length, separatorBuilder: (_, _) => const SizedBox(height: 14), itemBuilder: (_, i) => SizedBox(height: 330, child: CarCard(list[i])))),
        ]);
      }));
}
