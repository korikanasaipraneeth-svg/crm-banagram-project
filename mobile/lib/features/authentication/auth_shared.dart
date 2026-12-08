import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';
import '../../shared/widgets/executive_hero_banner.dart';
import '../../shared/widgets/status_badge.dart';

/// Shared Figma-aligned header, hero frame, and field helpers for Login & Signup (`71:2`, `71:66`).
class AuthBrandHeader extends StatelessWidget {
  final VoidCallback? onBack;

  const AuthBrandHeader({super.key, this.onBack});

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Flexible(
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              ConstrainedBox(
                constraints: const BoxConstraints(maxHeight: 32, maxWidth: 112),
                child: Image.asset(
                  'assets/images/hrx-logo.png',
                  height: 32,
                  fit: BoxFit.contain,
                  errorBuilder: (_, _, _) => Text(
                    'HRX CRM',
                    style: TextStyle(
                      color: c.textPrimary,
                      fontWeight: FontWeight.w700,
                      fontSize: 16,
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              const StatusBadge(label: 'Live', showDot: true),
            ],
          ),
        ),
        if (onBack != null)
          OutlinedButton.icon(
            style: OutlinedButton.styleFrom(
              backgroundColor: c.card,
              foregroundColor: c.textPrimary,
              side: BorderSide(color: c.border.withValues(alpha: 0.85)),
              minimumSize: const Size(0, 36),
              padding: const EdgeInsets.symmetric(horizontal: 14),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(999),
              ),
            ),
            onPressed: onBack,
            icon: const Icon(Icons.arrow_back_rounded, size: 16),
            label: const Text(
              'Back',
              style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600),
            ),
          ),
      ],
    );
  }
}

class AuthHeroFrame extends StatelessWidget {
  final double height;

  const AuthHeroFrame({super.key, this.height = 204});

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final dark = context.isDarkMode;
    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: dark
                ? Colors.black.withValues(alpha: 0.42)
                : AppColors.brandNavy.withValues(alpha: 0.14),
            blurRadius: 18,
            spreadRadius: -2,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: ExecutiveHeroBanner(
        height: height,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: c.border.withValues(alpha: 0.6)),
      ),
    );
  }
}

class AuthFieldGroup extends StatelessWidget {
  final String label;
  final Widget child;

  const AuthFieldGroup({
    super.key,
    required this.label,
    required this.child,
  });

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: TextStyle(
            color: c.textPrimary,
            fontSize: 12,
            fontWeight: FontWeight.w600,
            letterSpacing: 0.15,
          ),
        ),
        const SizedBox(height: 6),
        child,
      ],
    );
  }
}

InputDecoration authFieldDecoration(
  BuildContext context, {
  required String hintText,
  IconData? prefixIcon,
  Widget? suffixIcon,
}) {
  final c = context.hrx;
  final dark = context.isDarkMode;
  final borderSide = BorderSide(color: c.border.withValues(alpha: dark ? 0.8 : 0.75));
  return InputDecoration(
    hintText: hintText,
    filled: true,
    fillColor: dark ? c.elevated : const Color(0xFFF6F7FA),
    isDense: true,
    contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
    prefixIcon: prefixIcon != null
        ? Icon(prefixIcon, size: 18, color: c.textSecondary)
        : null,
    suffixIcon: suffixIcon,
    border: OutlineInputBorder(
      borderRadius: BorderRadius.circular(10),
      borderSide: borderSide,
    ),
    enabledBorder: OutlineInputBorder(
      borderRadius: BorderRadius.circular(10),
      borderSide: borderSide,
    ),
    focusedBorder: OutlineInputBorder(
      borderRadius: BorderRadius.circular(10),
      borderSide: BorderSide(color: c.accent, width: 1.5),
    ),
    errorBorder: OutlineInputBorder(
      borderRadius: BorderRadius.circular(10),
      borderSide: const BorderSide(color: AppColors.danger),
    ),
    focusedErrorBorder: OutlineInputBorder(
      borderRadius: BorderRadius.circular(10),
      borderSide: const BorderSide(color: AppColors.danger, width: 1.5),
    ),
  );
}
