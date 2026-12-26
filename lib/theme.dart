import 'package:flutter/cupertino.dart' show CupertinoPageTransitionsBuilder;
import 'package:flutter/material.dart';

/// Colours come from Alif's own sign: black board, white letters, signal red.
/// Every colour asks [mode], so light and dark change in one place.
abstract final class C {
  static final mode = ValueNotifier(false); // true is light
  static bool get light => mode.value;
  static Color _of(int dark, int day) => Color(light ? day : dark);
  static Color get ink => _of(0xFF0B0B0C, 0xFFF1EFEC);
  static Color get panel => _of(0xFF161618, 0xFFFFFFFF);
  static Color get raised => _of(0xFF202023, 0xFFE4E0DB);
  static Color get line => _of(0xFF2C2C30, 0xFFDAD5CF);
  static Color get text => _of(0xFFF6F4F1, 0xFF17161A);
  static Color get mute => _of(0xFFABA9AD, 0xFF5C5960);
  static const red = Color(0xFFD5121E);
  static Color get redText => _of(0xFFFF6469, 0xFFB80F19);
  static Color get good => _of(0xFF6CCB98, 0xFF1C7A4B);
  static Color get wait => _of(0xFFE9B45C, 0xFF9A5F00);
  static Color get bar => _of(0xD9101012, 0xE6FBFAF8);
  static Color get dot => _of(0xFF45454B, 0xFFC4BEB7);
  static Color get logo => _of(0xFFFFFFFF, 0xFFD5121E);
  static Color get desk => _of(0xFF1C1B1D, 0xFFDEDAD5);
  // words and shade on top of photos, the same in both modes
  static const night = Color(0xFF0B0B0C), photoText = Color(0xFFF6F4F1), photoMute = Color(0xFFC9C7CB);
  // staff desk
  static Color get card => panel;
  static Color get rule => line;
  static Color get deskInk => text;
  static Color get deskMute => mute;
}

TextStyle face(double size, {double weight = 500, Color? color, double height = 1.35, double spacing = 0}) => TextStyle(
      fontFamily: 'Archivo',
      fontSize: size,
      height: height,
      letterSpacing: spacing,
      color: color,
      fontWeight: weight >= 700 ? FontWeight.w700 : (weight >= 600 ? FontWeight.w600 : FontWeight.w400),
      fontVariations: [FontVariation('wght', weight)],
    );

/// Wide, heavy headline, like lettering on a car or a sign.
TextStyle display(double size, {Color? color}) => TextStyle(fontFamily: 'ArchivoWide', fontSize: size, height: 1.08, letterSpacing: -0.4, color: color);
TextStyle title(double size, {Color? color}) => TextStyle(fontFamily: 'ArchivoTitle', fontSize: size, height: 1.2, color: color);

ThemeData appTheme({required bool dark}) {
  Color of(int night, int day) => Color(dark ? night : day);
  final text = of(0xFFF6F4F1, 0xFF17161A), mute = of(0xFFABA9AD, 0xFF5C5960);
  final surface = of(0xFF161618, 0xFFFFFFFF), bg = of(0xFF0B0B0C, 0xFFF1EFEC), line = of(0xFF2C2C30, 0xFFDAD5CF), redText = of(0xFFFF6469, 0xFFB80F19);
  final scheme = ColorScheme.fromSeed(seedColor: C.red, brightness: dark ? Brightness.dark : Brightness.light).copyWith(
    primary: C.red, onPrimary: Colors.white, surface: surface, onSurface: text, onSurfaceVariant: mute, outline: line, outlineVariant: line, error: redText);
  final border = OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: line));
  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    scaffoldBackgroundColor: bg,
    fontFamily: 'Archivo',
    splashFactory: InkSparkle.splashFactory,
    textTheme: TextTheme(bodyMedium: face(15, color: text), bodyLarge: face(16, color: text), titleMedium: title(16, color: text), labelLarge: face(15, weight: 650, color: text)),
    dividerTheme: DividerThemeData(color: line, thickness: 1, space: 1),
    pageTransitionsTheme: const PageTransitionsTheme(builders: {
      TargetPlatform.android: CupertinoPageTransitionsBuilder(), TargetPlatform.iOS: CupertinoPageTransitionsBuilder(),
      TargetPlatform.windows: CupertinoPageTransitionsBuilder(), TargetPlatform.macOS: CupertinoPageTransitionsBuilder(), TargetPlatform.linux: CupertinoPageTransitionsBuilder(),
    }),
    filledButtonTheme: FilledButtonThemeData(style: FilledButton.styleFrom(minimumSize: const Size(48, 50), textStyle: face(15.5, weight: 680), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)))),
    outlinedButtonTheme: OutlinedButtonThemeData(style: OutlinedButton.styleFrom(minimumSize: const Size(48, 50), foregroundColor: text, side: BorderSide(color: dark ? const Color(0xFF45454B) : const Color(0xFFC9C4BE)), textStyle: face(15.5, weight: 650), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)))),
    textButtonTheme: TextButtonThemeData(style: TextButton.styleFrom(minimumSize: const Size(44, 44), foregroundColor: redText, textStyle: face(15, weight: 650))),
    inputDecorationTheme: InputDecorationTheme(
      filled: true, fillColor: of(0xFF202023, 0xFFFFFFFF), border: border, enabledBorder: border, focusedBorder: border.copyWith(borderSide: BorderSide(color: redText, width: 1.6)),
      labelStyle: face(15, color: mute), hintStyle: face(15, color: mute), contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14)),
    bottomSheetTheme: BottomSheetThemeData(backgroundColor: surface, showDragHandle: true, dragHandleColor: mute, shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(22)))),
    snackBarTheme: SnackBarThemeData(behavior: SnackBarBehavior.floating, backgroundColor: text, contentTextStyle: face(14.5, weight: 560, color: bg)),
  );
}
