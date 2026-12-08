import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';

class StatusBadge extends StatelessWidget {
  final String label;
  final Color? color;
  final Color? backgroundColor;
  final bool showDot;

  const StatusBadge({
    super.key,
    required this.label,
    this.color,
    this.backgroundColor,
    this.showDot = false,
  });

  static ({Color fg, Color bg}) resolveColors(String label, bool isDark) {
    final lower = label.trim().toLowerCase();
    if (lower == 'live' ||
        lower.contains('healthy') ||
        lower.contains('won') ||
        lower.contains('paid') ||
        lower.contains('approved') ||
        lower.contains('active') ||
        lower.contains('online') ||
        lower.contains('verified') ||
        lower.contains('resolved') ||
        lower.contains('completed') ||
        lower.contains('success') ||
        lower.contains('ready') ||
        lower.contains('published') ||
        lower.contains('enforced') ||
        lower.contains('protected') ||
        lower.contains('deployed') ||
        lower.contains('balanced') ||
        lower.contains('committed') ||
        lower.contains('on track') ||
        lower.contains('in stock') ||
        lower.contains('win')) {
      return isDark
          ? (fg: AppColors.brandMint, bg: AppColors.brandTeal.withValues(alpha: 0.28))
          : (fg: AppColors.brandMintInk, bg: AppColors.brandMintBg);
    }
    if (lower.contains('hot') ||
        lower.contains('pending') ||
        lower.contains('action') ||
        lower.contains('negotiation') ||
        lower.contains('stagnant') ||
        lower.contains('warning') ||
        lower.contains('progress') ||
        lower.contains('queued') ||
        lower.contains('review') ||
        lower.contains('draft')) {
      return isDark
          ? (fg: AppColors.brandGoldLight, bg: AppColors.brandGold.withValues(alpha: 0.2))
          : (fg: AppColors.brandGoldTextLight, bg: AppColors.brandGold.withValues(alpha: 0.16));
    }
    if (lower.contains('urgent') ||
        lower.contains('high') ||
        lower.contains('critical') ||
        lower.contains('p1') ||
        lower.contains('escalated') ||
        lower.contains('403') ||
        lower.contains('lost') ||
        lower.contains('refused') ||
        lower.contains('suspended') ||
        lower.contains('disabled') ||
        lower.contains('locked') ||
        lower.contains('failed')) {
      return isDark
          ? (fg: AppColors.dangerLightText, bg: AppColors.dangerDarkContainer)
          : (fg: Colors.white, bg: AppColors.danger);
    }
    return isDark
        ? (fg: AppColors.darkTextPrimary, bg: AppColors.darkElevated)
        : (fg: AppColors.brandNavy, bg: AppColors.barIdleLight);
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final resolved = resolveColors(label, isDark);
    final fg = color ?? resolved.fg;
    final bg = backgroundColor ?? resolved.bg;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (showDot) ...[
            Container(
              width: 6,
              height: 6,
              decoration: BoxDecoration(color: fg, shape: BoxShape.circle),
            ),
            const SizedBox(width: 4),
          ],
          Flexible(
            child: Text(
              label,
              style: TextStyle(
                color: fg,
                fontSize: 11,
                fontWeight: FontWeight.w600,
                letterSpacing: 0.3,
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ),
        ],
      ),
    );
  }
}
