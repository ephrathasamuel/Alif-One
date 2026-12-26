import 'package:flutter/material.dart';

class Paint3d {
  const Paint3d(this.name, this.color, {this.matte = false});
  final String name;
  final Color color;
  final bool matte;
  String get hex => '#${(color.toARGB32() & 0xFFFFFF).toRadixString(16).padLeft(6, '0')}';
}

class Film {
  const Film(this.id, this.title, this.seconds);
  final String id, title;
  final int seconds;
  String get url => 'https://www.youtube.com/shorts/$id';
}

class Car {
  const Car({required this.id, required this.brand, required this.name, required this.year, required this.type, required this.seats, required this.line, required this.walk, this.more = const [], this.inside = const [], required this.cover, this.model3d = false, this.specs = const {}, this.trims = const ['Standard, Alif advises'], this.clips = const [], this.tags = const {}});
  final String id, brand, name, line;
  final int year, cover;
  final String type; // Hybrid or Electric, as posted by Alif
  final String seats;
  final List<int> walk, more, inside; // photo numbers
  final bool model3d;
  final Map<String, String> specs;
  final List<String> trims;
  final List<Film> clips;
  final Set<String> tags;
  String photo(int i) => 'assets/cars/${id}_$i.webp';
  String get coverPhoto => photo(cover);
  String get full => '$brand $name';
}

const paints = [
  Paint3d('Graphite', Color(0xFF4A5056)),
  Paint3d('Black', Color(0xFF0E0F11)),
  Paint3d('Sand white', Color(0xFFD9D3C7)),
  Paint3d('Forest green', Color(0xFF35452F)),
  Paint3d('Lake blue', Color(0xFF3F5866)),
  Paint3d('Matte black', Color(0xFF1B1C1E), matte: true),
];
const interiors = ['Black', 'Cream', 'Tan'];

/// Cars, years, types and photos: Alif's public Telegram posts, Dec 2025 to Nov 2026.
/// Specs: published figures for the China market version (CarNewsChina, auto-data.net, EVKX).
/// A car without confirmed figures shows none, Alif sends the sheet.
const cars = <Car>[
  Car(id: 'leopard5', brand: 'BYD', name: 'Leopard 5', year: 2026, type: 'Hybrid', seats: '5', line: 'Body on frame off roader with an electric heart.', walk: [0, 1, 2, 3, 4], more: [5, 6], inside: [7], cover: 1, model3d: true,
      specs: {'Power': '505 kW', '0 to 100': '4.8 s', 'Electric range': 'up to 210 km', 'Combined range': 'about 1,200 km', 'Battery': '31.8 or 47.8 kWh', 'Length': '4,890 mm', 'Width': '1,970 mm', 'Height': '1,920 mm', 'Wheelbase': '2,800 mm'},
      trims: ['31.8 kWh battery', '47.8 kWh long range'],
      clips: [Film('TqW1ZD4wS34', 'Leopard 5 in silver', 42), Film('b1NJsGC0rmw', 'Leopard 5 in black', 56)], tags: {'offroad', 'long', 'power'}),
  Car(id: 'leopard8', brand: 'BYD', name: 'Leopard 8', year: 2025, type: 'Hybrid', seats: '5, 6 or 7', line: 'The big one. Room for seven and the longest reach.', walk: [0, 1, 2, 3], more: [4, 5, 6], cover: 0, model3d: true,
      specs: {'Power': '550 kW', '0 to 100': '4.8 s', 'Electric range': 'about 100 km', 'Combined range': '1,200 km', 'Battery': '36.8 kWh', 'Length': '5,195 mm', 'Width': '1,994 mm', 'Height': '1,905 mm', 'Wheelbase': '2,920 mm'},
      trims: ['5 seats', '6 seats', '7 seats'], tags: {'offroad', 'long', 'family', 'seven', 'power'}),
  Car(id: 'leopard7', brand: 'BYD', name: 'Leopard 7', year: 2025, type: 'Hybrid', seats: '5', line: 'Square shoulders, family manners.', walk: [0, 1, 2, 3, 4], more: [5], inside: [6, 7], cover: 1, model3d: true,
      specs: {'Electric range': 'up to 200 km', 'Combined range': 'up to 1,300 km', 'Battery': '26.6 or 35.6 kWh', 'Length': '4,999 mm', 'Width': '1,995 mm', 'Height': '1,865 mm', 'Wheelbase': '2,920 mm'},
      trims: ['26.6 kWh battery', '35.6 kWh battery'],
      clips: [Film('jgzacamtiaU', 'Leopard 7 on the road', 56), Film('vq7PQwYUDdg', 'Leopard 7 off the transporter', 40)], tags: {'family', 'long', 'offroad'}),
  Car(id: 'leopard3', brand: 'BYD', name: 'Leopard 3', year: 2025, type: 'Electric', seats: '5', line: 'The Leopard look, fully electric, city sized.', walk: [0, 1, 2, 3, 4], more: [5], inside: [6, 7, 8], cover: 1, model3d: true,
      specs: {'Electric range': '501 km', 'Length': '4,605 mm', 'Width': '1,900 mm', 'Height': '1,720 mm', 'Wheelbase': '2,745 mm'}, tags: {'city', 'family'}),
  Car(id: 'sealion06ev', brand: 'BYD', name: 'Sealion 06 EV', year: 2026, type: 'Electric', seats: '5', line: 'A calm electric family SUV.', walk: [1, 0, 2, 3, 4, 5], inside: [6, 7], cover: 4, model3d: true,
      specs: {'Electric range': '520 to 710 km', 'Battery': '65.3 to 82.7 kWh', 'Length': '4,810 mm', 'Width': '1,920 mm', 'Height': '1,675 mm', 'Wheelbase': '2,820 mm'}, tags: {'city', 'family', 'long'}),
  Car(id: 'tangl', brand: 'BYD', name: 'Tang L EV', year: 2025, type: 'Electric', seats: '6 or 7', line: 'Three rows, fully electric.', walk: [0, 1, 2, 3], inside: [4, 5], cover: 0, model3d: true,
      clips: [Film('FuCRAXNuRZQ', 'Tang L outside', 44)], specs: {'Length': '5,040 mm', 'Width': '1,996 mm', 'Height': '1,760 mm', 'Wheelbase': '2,950 mm'}, tags: {'family', 'seven', 'power'}),
  Car(id: 'tang', brand: 'BYD', name: 'Tang', year: 2025, type: 'Hybrid', seats: '6 or 7', line: 'Three rows with petrol as backup.', walk: [0, 1, 2], inside: [3, 4, 5], cover: 0, model3d: true, specs: {'Length': '4,870 mm', 'Width': '1,950 mm', 'Height': '1,725 mm', 'Wheelbase': '2,820 mm'}, tags: {'family', 'seven', 'long'}),
  Car(id: 'sealion06h', brand: 'BYD', name: 'Sealion 06 Hybrid', year: 2026, type: 'Hybrid', seats: '5', line: 'Electric in town, petrol for the long road.', walk: [0, 1, 2, 3, 4], cover: 0, model3d: true, specs: {'Length': '4,810 mm', 'Width': '1,920 mm', 'Height': '1,675 mm', 'Wheelbase': '2,820 mm'}, tags: {'city', 'family', 'long'}),
  Car(id: 'sealion05', brand: 'BYD', name: 'Sealion 05', year: 2025, type: 'Hybrid', seats: '5', line: 'Easy to park, easy to run.', walk: [1, 0, 2], inside: [3, 4, 5, 6], cover: 0, model3d: true, specs: {'Length': '4,710 mm', 'Width': '1,880 mm', 'Height': '1,720 mm', 'Wheelbase': '2,712 mm'}, tags: {'city', 'family', 'value'}),
  Car(id: 'songplus', brand: 'BYD', name: 'Song Plus', year: 2025, type: 'Electric', seats: '5', line: 'The familiar face of BYD in Addis.', walk: [1, 0, 2], inside: [3, 4], cover: 0, model3d: true,
      clips: [Film('lKUkTXvlxdk', 'Song Plus walkaround', 40)], specs: {'Length': '4,785 mm', 'Width': '1,890 mm', 'Height': '1,660 mm', 'Wheelbase': '2,765 mm'}, tags: {'city', 'family', 'value'}),
  Car(id: 'yuanup', brand: 'BYD', name: 'Yuan Up', year: 2025, type: 'Electric', seats: '5', line: 'A small SUV for daily Addis traffic.', walk: [1, 0, 2], inside: [3], cover: 0, model3d: true, specs: {'Length': '4,310 mm', 'Width': '1,830 mm', 'Height': '1,675 mm', 'Wheelbase': '2,620 mm'}, tags: {'city', 'small', 'value'}),
  Car(id: 'seagull', brand: 'BYD', name: 'Seagull', year: 2025, type: 'Electric', seats: '4', line: 'Small, light and easy to charge.', walk: [0, 1], inside: [2, 3], cover: 0, model3d: true, specs: {'Length': '3,780 mm', 'Width': '1,715 mm', 'Height': '1,540 mm', 'Wheelbase': '2,500 mm'}, tags: {'city', 'small', 'value'}),
  Car(id: 'bz3x', brand: 'Toyota', name: 'bZ3X', year: 2025, type: 'Electric', seats: '5', line: 'A Toyota that never visits a fuel station.', walk: [1, 0, 2], more: [4], inside: [3, 5, 6, 7], cover: 0, model3d: true, specs: {'Length': '4,600 mm', 'Width': '1,875 mm', 'Height': '1,645 mm', 'Wheelbase': '2,765 mm'}, tags: {'city', 'family'}),
  Car(id: 'q05', brand: 'Changan', name: 'Q05', year: 2026, type: 'Electric', seats: '5', line: 'Fresh shape, bright cabin.', walk: [0, 1, 2], inside: [3], cover: 0, model3d: true, specs: {'Length': '4,435 mm', 'Width': '1,855 mm', 'Height': '1,600 mm', 'Wheelbase': '2,735 mm'}, tags: {'city', 'value'}),
];

/// Official videos where the model is not confirmed, so they sit on no car page.
const otherFilms = [Film('gpkZnSVA8kQ', 'At the Alif showroom', 45)];

Car carById(String id) => cars.firstWhere((c) => c.id == id, orElse: () => cars.first);

/// Alif's public contact details, from alifcarimport.com and the Telegram channel.
abstract final class Alif {
  static const phone = '+251976011111', phoneNice = '+251 976 011 111';
  static const phone2 = '+251969696936', phone2Nice = '+251 969 696 936';
  static const email = 'info@alifcar.com';
  static const telegram = 'https://t.me/Alif_Car_Import';
  static const youtube = 'https://www.youtube.com/@alifcarimport';
  static const tiktok = 'https://www.tiktok.com/@alif_car_import';
  static const instagram = 'https://www.instagram.com/alif_car_import';
  static const map = 'https://www.google.com/maps/search/?api=1&query=ALIF%20CAR%20IMPORT%2C%20Addis%20Ababa%2C%20Ethiopia';
  static const address = 'Meskel Flower, by Dreamliner Hotel, in front of Zemen Bank, Addis Ababa';
  static const hours = 'Mon to Sat 9:00 to 19:00, Sun 10:00 to 17:00';
}

// ---- Car advisor: reads a plain sentence and scores Alif's own list ----
class Match {
  Match(this.car, this.score, this.why);
  final Car car;
  final int score;
  final List<String> why;
}

const _needs = <String, (List<String>, String)>{
  'seven': (['seven', '7 ', '7seat', 'big family', 'six', 'three rows', 'third row'], 'seats up to seven'),
  'offroad': (['off road', 'offroad', 'upcountry', 'rough', 'countryside', 'mountain', 'gravel', 'farm', 'mud', 'field'], 'built for rough roads'),
  'long': (['long', ' far ', 'hawassa', 'bahir', 'gondar', 'mekelle', 'dire dawa', 'adama', 'travel', 'trip', ' range', 'highway'], 'goes far between stops'),
  'city': (['city', 'addis', 'town', 'traffic', 'work', 'daily', 'commute', 'office'], 'suits daily city use'),
  'family': (['family', 'kids', 'children', 'school', 'wife', 'husband', 'parents'], 'room for a family'),
  'small': (['small', 'park', 'compact', 'first car', 'little'], 'small and easy to park'),
  'value': (['cheap', 'budget', 'afford', 'save', 'value', 'low cost', 'economy'], 'one of the simpler cars in the list'),
  'power': (['fast', 'power', 'quick', 'sport', 'strong', 'luxury', 'premium'], 'strong performance'),
};

/// Returns the best matches, or an empty list when nothing in the sentence was understood.
List<Match> advise(String input, {bool Function(String)? skip}) {
  final t = ' ${input.toLowerCase().replaceAll(RegExp(r'[^a-z0-9 ]'), ' ')} ';
  final wants = {for (final e in _needs.entries) if (e.value.$1.any(t.contains)) e.key};
  // "no petrol", "I do not want electric", "without a hybrid"
  bool no(String what) => RegExp(' (no|not|without|avoid|never|don t|dont)( want| need| like| get| buy| a| an| any| use| the| to| be| in| or| electric| hybrid| petrol){0,4} ($what) ').hasMatch(t);
  final noEv = no('electric|ev|evs|battery'), noHy = no('hybrid|hybrids'), noFuel = no('petrol|fuel|gas|diesel') || noHy;
  if (noEv && noFuel) return []; // nothing left to offer
  final ev = !noEv && (noFuel || t.contains('electric') || t.contains(' ev '));
  final hy = !noFuel && (noEv || t.contains('hybrid') || t.contains('petrol') || t.contains('fuel'));
  final leopard = t.contains('leopard');
  if (wants.isEmpty && !ev && !hy && !leopard) return [];
  final out = <Match>[];
  for (final c in cars) {
    if (skip?.call(c.id) ?? false) continue;
    if (wants.contains('seven') && !c.tags.contains('seven')) continue;
    if (ev && !hy && c.type != 'Electric') continue;
    if (hy && !ev && c.type != 'Hybrid') continue;
    var score = 0;
    final why = <String>[];
    for (final w in wants) {
      if (c.tags.contains(w)) { score += w == 'value' ? 5 : (w == 'seven' || w == 'offroad' ? 4 : 2); why.add(_needs[w]!.$2); }
    }
    if (ev && c.type == 'Electric') { score += 2; why.add('fully electric'); }
    if (hy && c.type == 'Hybrid') { score += 2; why.add('hybrid, so petrol is there as backup'); }
    if (leopard && c.name.startsWith('Leopard')) { score += 3; why.add('from the Leopard range'); }
    if (score > 0) out.add(Match(c, score, why));
  }
  out.sort((a, b) => b.score != a.score ? b.score - a.score : cars.indexOf(a.car) - cars.indexOf(b.car));
  return out.take(3).toList();
}
