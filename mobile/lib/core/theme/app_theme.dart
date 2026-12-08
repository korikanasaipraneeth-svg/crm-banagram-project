import 'package:flutter/material.dart';

class AppColors {
  // Brand Core (Figma SHTiQOmP0gxxbCFtnFZgc6)
  static const Color brandNavy = Color(0xFF0B1F3A);
  static const Color brandNavyDeep = Color(0xFF071426);
  static const Color brandNavyDark = Color(0xFF07111F);
  static const Color brandBlue = Color(0xFF2563EB);
  static const Color brandTeal = Color(0xFF006B5D);
  static const Color brandMint = Color(0xFF65DAC4);
  static const Color brandMintBg = Color(0xFFB6FFEF);
  static const Color brandMintInk = Color(0xFF003730);
  static const Color brandGold = Color(0xFFD4A72C);
  static const Color brandGoldLight = Color(0xFFF0C044);
  static const Color brandGoldTextLight = Color(0xFF775A00);
  static const Color brandCyan = Color(0xFF22D3EE);
  static const Color brandPurple = Color(0xFF7C3AED);

  // Light Mode Surfaces & Borders (Exact Figma)
  static const Color lightBg = Color(0xFFF5F7FA);
  static const Color lightSurface = Color(0xFFFFFFFF);
  static const Color lightSubtle = Color(0xFFF2F0F3);
  static const Color lightBorder = Color(0xFFC4C6CE);
  static const Color lightTextPrimary = Color(0xFF1B1B1E);
  static const Color lightTextSecondary = Color(0xFF44474D);

  // Dark Mode Surfaces & Borders (Exact Figma)
  static const Color darkBg = Color(0xFF07111F);
  static const Color darkSurface = Color(0xFF0B1628);
  static const Color darkCard = Color(0xFF0F1C2E);
  static const Color darkElevated = Color(0xFF14243A);
  static const Color darkBorder = Color(0xFF364764);
  static const Color darkDrawerActiveBorder = Color(0xFFB5C7EA);
  static const Color darkTextPrimary = Color(0xFFE4E2E5);
  static const Color darkTextSecondary = Color(0xFFC4C6CE);

  // Semantic Status
  static const Color success = Color(0xFF006B5D);
  static const Color warning = Color(0xFFD4A72C);
  static const Color danger = Color(0xFFBA1A1A);
  static const Color dangerDarkContainer = Color(0xFF93000A);
  static const Color dangerLightText = Color(0xFFFFDAD6);
  static const Color barIdleLight = Color(0xFFD8E2FF);
  static const Color barIdleDark = Color(0xFF1E304D);
}

@immutable
class HrxThemeColors extends ThemeExtension<HrxThemeColors> {
  final Color bg;
  final Color surface;
  final Color card;
  final Color elevated;
  final Color border;
  final Color textPrimary;
  final Color textSecondary;
  final Color accent;
  final Color goldText;
  final Color barIdle;

  const HrxThemeColors({
    required this.bg,
    required this.surface,
    required this.card,
    required this.elevated,
    required this.border,
    required this.textPrimary,
    required this.textSecondary,
    required this.accent,
    required this.goldText,
    required this.barIdle,
  });

  static const light = HrxThemeColors(
    bg: AppColors.lightBg,
    surface: AppColors.lightSurface,
    card: AppColors.lightSurface,
    elevated: AppColors.lightSubtle,
    border: AppColors.lightBorder,
    textPrimary: AppColors.lightTextPrimary,
    textSecondary: AppColors.lightTextSecondary,
    accent: AppColors.brandTeal,
    goldText: AppColors.brandGoldTextLight,
    barIdle: AppColors.barIdleLight,
  );

  static const dark = HrxThemeColors(
    bg: AppColors.darkBg,
    surface: AppColors.darkSurface,
    card: AppColors.darkCard,
    elevated: AppColors.darkElevated,
    border: AppColors.darkBorder,
    textPrimary: AppColors.darkTextPrimary,
    textSecondary: AppColors.darkTextSecondary,
    accent: AppColors.brandMint,
    goldText: AppColors.brandGoldLight,
    barIdle: AppColors.barIdleDark,
  );

  @override
  HrxThemeColors copyWith({
    Color? bg,
    Color? surface,
    Color? card,
    Color? elevated,
    Color? border,
    Color? textPrimary,
    Color? textSecondary,
    Color? accent,
    Color? goldText,
    Color? barIdle,
  }) {
    return HrxThemeColors(
      bg: bg ?? this.bg,
      surface: surface ?? this.surface,
      card: card ?? this.card,
      elevated: elevated ?? this.elevated,
      border: border ?? this.border,
      textPrimary: textPrimary ?? this.textPrimary,
      textSecondary: textSecondary ?? this.textSecondary,
      accent: accent ?? this.accent,
      goldText: goldText ?? this.goldText,
      barIdle: barIdle ?? this.barIdle,
    );
  }

  @override
  HrxThemeColors lerp(ThemeExtension<HrxThemeColors>? other, double t) {
    if (other is! HrxThemeColors) return this;
    return HrxThemeColors(
      bg: Color.lerp(bg, other.bg, t)!,
      surface: Color.lerp(surface, other.surface, t)!,
      card: Color.lerp(card, other.card, t)!,
      elevated: Color.lerp(elevated, other.elevated, t)!,
      border: Color.lerp(border, other.border, t)!,
      textPrimary: Color.lerp(textPrimary, other.textPrimary, t)!,
      textSecondary: Color.lerp(textSecondary, other.textSecondary, t)!,
      accent: Color.lerp(accent, other.accent, t)!,
      goldText: Color.lerp(goldText, other.goldText, t)!,
      barIdle: Color.lerp(barIdle, other.barIdle, t)!,
    );
  }
}

extension HrxThemeX on BuildContext {
  HrxThemeColors get hrx =>
      Theme.of(this).extension<HrxThemeColors>() ?? HrxThemeColors.light;

  bool get isDarkMode => Theme.of(this).brightness == Brightness.dark;

  /// Subtle 3D layered card decoration (top specular highlight + soft ambient shadow)
  BoxDecoration hrx3dCard({
    double radius = 16,
    Color? borderColor,
    Color? tint,
  }) {
    final c = hrx;
    final dark = isDarkMode;
    final topColor = tint != null
        ? Color.alphaBlend(tint.withValues(alpha: dark ? 0.14 : 0.07), c.card)
        : (dark ? const Color(0xFF15253E) : Colors.white);
    final bottomColor = dark ? const Color(0xFF0C1829) : const Color(0xFFF6F9FC);
    return BoxDecoration(
      borderRadius: BorderRadius.circular(radius),
      gradient: LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [topColor, bottomColor],
      ),
      border: Border.all(
        color: borderColor ?? c.border.withValues(alpha: dark ? 0.85 : 0.72),
      ),
      boxShadow: [
        BoxShadow(
          color: dark
              ? Colors.black.withValues(alpha: 0.36)
              : AppColors.brandNavy.withValues(alpha: 0.08),
          blurRadius: 14,
          spreadRadius: -2,
          offset: const Offset(0, 6),
        ),
        BoxShadow(
          color: dark
              ? Colors.white.withValues(alpha: 0.04)
              : Colors.white.withValues(alpha: 0.9),
          blurRadius: 2,
          offset: const Offset(0, -1),
        ),
      ],
    );
  }
}

class AppTheme {
  static ThemeData get lightTheme {
    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.light,
      scaffoldBackgroundColor: AppColors.lightBg,
      extensions: const [HrxThemeColors.light],
      colorScheme: const ColorScheme.light(
        primary: AppColors.brandNavy,
        secondary: AppColors.brandTeal,
        tertiary: AppColors.brandGold,
        surface: AppColors.lightSurface,
        onSurface: AppColors.lightTextPrimary,
        error: AppColors.danger,
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: AppColors.lightSurface,
        foregroundColor: AppColors.lightTextPrimary,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
        surfaceTintColor: Colors.transparent,
      ),
      dividerTheme: const DividerThemeData(
        color: AppColors.lightBorder,
        thickness: 1,
        space: 1,
      ),
      cardTheme: CardThemeData(
        color: AppColors.lightSurface,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: const BorderSide(color: AppColors.lightBorder),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: AppColors.lightSubtle,
        hintStyle: const TextStyle(color: AppColors.lightTextSecondary, fontSize: 14),
        labelStyle: const TextStyle(color: AppColors.lightTextPrimary, fontSize: 12, fontWeight: FontWeight.w600),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(8),
          borderSide: const BorderSide(color: AppColors.lightBorder),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(8),
          borderSide: const BorderSide(color: AppColors.lightBorder),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(8),
          borderSide: const BorderSide(color: AppColors.brandTeal, width: 1.5),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(8),
          borderSide: const BorderSide(color: AppColors.danger),
        ),
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: AppColors.brandNavy,
          foregroundColor: Colors.white,
          elevation: 0,
          minimumSize: const Size(0, 48),
          textStyle: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, letterSpacing: 0.1),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: AppColors.lightTextPrimary,
          side: const BorderSide(color: AppColors.lightBorder),
          minimumSize: const Size(0, 44),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        ),
      ),
      textTheme: const TextTheme(
        headlineMedium: TextStyle(fontSize: 28, fontWeight: FontWeight.w700, letterSpacing: -0.25, color: AppColors.lightTextPrimary),
        headlineSmall: TextStyle(fontSize: 24, fontWeight: FontWeight.w700, letterSpacing: -0.2, color: AppColors.lightTextPrimary),
        titleLarge: TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: AppColors.lightTextPrimary),
        titleMedium: TextStyle(fontSize: 16, fontWeight: FontWeight.w600, color: AppColors.lightTextPrimary),
        bodyMedium: TextStyle(fontSize: 14, fontWeight: FontWeight.w400, color: AppColors.lightTextPrimary),
        bodySmall: TextStyle(fontSize: 13, fontWeight: FontWeight.w400, color: AppColors.lightTextSecondary),
        labelMedium: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, letterSpacing: 0.2, color: AppColors.lightTextPrimary),
        labelSmall: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, letterSpacing: 0.3, color: AppColors.lightTextSecondary),
      ),
    );
  }

  static ThemeData get darkTheme {
    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      scaffoldBackgroundColor: AppColors.darkBg,
      extensions: const [HrxThemeColors.dark],
      colorScheme: const ColorScheme.dark(
        primary: AppColors.brandMint,
        secondary: AppColors.brandTeal,
        tertiary: AppColors.brandGoldLight,
        surface: AppColors.darkCard,
        onSurface: AppColors.darkTextPrimary,
        error: AppColors.danger,
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: AppColors.darkSurface,
        foregroundColor: AppColors.darkTextPrimary,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
        surfaceTintColor: Colors.transparent,
      ),
      dividerTheme: const DividerThemeData(
        color: AppColors.darkBorder,
        thickness: 1,
        space: 1,
      ),
      cardTheme: CardThemeData(
        color: AppColors.darkCard,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: const BorderSide(color: AppColors.darkBorder),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: AppColors.darkElevated,
        hintStyle: const TextStyle(color: AppColors.darkTextSecondary, fontSize: 14),
        labelStyle: const TextStyle(color: AppColors.darkTextPrimary, fontSize: 12, fontWeight: FontWeight.w600),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(8),
          borderSide: const BorderSide(color: AppColors.darkBorder),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(8),
          borderSide: const BorderSide(color: AppColors.darkBorder),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(8),
          borderSide: const BorderSide(color: AppColors.brandMint, width: 1.5),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(8),
          borderSide: const BorderSide(color: AppColors.danger),
        ),
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: AppColors.brandTeal,
          foregroundColor: Colors.white,
          elevation: 0,
          minimumSize: const Size(0, 48),
          textStyle: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, letterSpacing: 0.1),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: AppColors.darkTextPrimary,
          side: const BorderSide(color: AppColors.darkBorder),
          minimumSize: const Size(0, 44),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        ),
      ),
      textTheme: const TextTheme(
        headlineMedium: TextStyle(fontSize: 28, fontWeight: FontWeight.w700, letterSpacing: -0.25, color: AppColors.darkTextPrimary),
        headlineSmall: TextStyle(fontSize: 24, fontWeight: FontWeight.w700, letterSpacing: -0.2, color: AppColors.darkTextPrimary),
        titleLarge: TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: AppColors.darkTextPrimary),
        titleMedium: TextStyle(fontSize: 16, fontWeight: FontWeight.w600, color: AppColors.darkTextPrimary),
        bodyMedium: TextStyle(fontSize: 14, fontWeight: FontWeight.w400, color: AppColors.darkTextPrimary),
        bodySmall: TextStyle(fontSize: 13, fontWeight: FontWeight.w400, color: AppColors.darkTextSecondary),
        labelMedium: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, letterSpacing: 0.2, color: AppColors.darkTextPrimary),
        labelSmall: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, letterSpacing: 0.3, color: AppColors.darkTextSecondary),
      ),
    );
  }
}
