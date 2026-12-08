import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';
import '../../shared/widgets/status_badge.dart';

/// Shared page chrome and reusable 3D cards matching the Figma 123:* mobile suite.
class FigmaPageScaffold extends StatelessWidget {
  final String topRightLabel;
  final String eyebrow;
  final String title;
  final String subtitle;
  final List<Widget> children;
  final String footerText;
  final bool showBackButton;
  final Future<void> Function()? onRefresh;

  const FigmaPageScaffold({
    super.key,
    this.topRightLabel = 'TENANTHRX / CRM',
    required this.eyebrow,
    required this.title,
    required this.subtitle,
    required this.children,
    this.footerText = 'TENANTHRX CRM • Sample workspace',
    this.showBackButton = true,
    this.showAppBar = true,
    this.onRefresh,
  });

  final bool showAppBar;

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final bodyList = ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
      children: [
        Container(
          padding: const EdgeInsets.all(16),
          decoration: context.hrx3dCard(
            radius: 18,
            tint: c.accent,
            borderColor: c.accent.withValues(alpha: 0.28),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                eyebrow.toUpperCase(),
                style: TextStyle(
                  color: c.accent,
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 0.75,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                title,
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontSize: 22,
                      fontWeight: FontWeight.w800,
                      height: 1.18,
                    ),
              ),
              const SizedBox(height: 6),
              Text(
                subtitle,
                style: TextStyle(
                  color: c.textSecondary,
                  fontSize: 13.5,
                  height: 1.4,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        ...children,
        const SizedBox(height: 22),
        Padding(
          padding: const EdgeInsets.only(top: 6),
          child: Text(
            footerText,
            style: TextStyle(
              color: c.textSecondary,
              fontSize: 11,
              fontWeight: FontWeight.w500,
            ),
          ),
        ),
      ],
    );

    final content = onRefresh != null
        ? RefreshIndicator(onRefresh: onRefresh!, child: bodyList)
        : bodyList;

    if (!showAppBar) {
      return content;
    }

    return Scaffold(
      appBar: AppBar(
        toolbarHeight: 52,
        automaticallyImplyLeading: false,
        leadingWidth: showBackButton ? 112 : 0,
        leading: showBackButton
            ? InkWell(
                borderRadius: BorderRadius.circular(10),
                onTap: () => Navigator.of(context).maybePop(),
                child: Padding(
                  padding: const EdgeInsets.only(left: 10, right: 6),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.chevron_left, color: c.accent, size: 20),
                      const SizedBox(width: 2),
                      Flexible(
                        child: Text(
                          'Back',
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            color: c.accent,
                            fontSize: 14,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              )
            : const SizedBox.shrink(),
        title: Row(
          children: [
            const Spacer(),
            Flexible(
              child: Text(
                topRightLabel.toUpperCase(),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  color: c.textSecondary,
                  fontSize: 10.5,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 0.7,
                ),
              ),
            ),
          ],
        ),
        centerTitle: false,
      ),
      body: content,
    );
  }
}

class FigmaSectionHeading extends StatelessWidget {
  final String text;

  const FigmaSectionHeading(this.text, {super.key});

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Text(
        text,
        style: TextStyle(
          color: c.textPrimary,
          fontSize: 16,
          fontWeight: FontWeight.w700,
        ),
      ),
    );
  }
}

class FigmaChevronNavCard extends StatelessWidget {
  final String title;
  final String? subtitle;
  final VoidCallback onTap;
  final Color? tint;

  const FigmaChevronNavCard({
    super.key,
    required this.title,
    this.subtitle,
    required this.onTap,
    this.tint,
  });

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      decoration: context.hrx3dCard(radius: 14, tint: tint),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(14),
        child: InkWell(
          borderRadius: BorderRadius.circular(14),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        title,
                        style: TextStyle(
                          color: c.textPrimary,
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      if (subtitle != null && subtitle!.isNotEmpty) ...[
                        const SizedBox(height: 2),
                        Text(
                          subtitle!,
                          style: TextStyle(color: c.textSecondary, fontSize: 12),
                        ),
                      ],
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Icon(Icons.chevron_right, color: c.accent, size: 18),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class FigmaPrimaryActionCard extends StatelessWidget {
  final String label;
  final VoidCallback? onTap;
  final Color? color;

  const FigmaPrimaryActionCard({
    super.key,
    required this.label,
    required this.onTap,
    this.color,
  });

  @override
  Widget build(BuildContext context) {
    final bg = color ?? AppColors.brandTeal;
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(14),
        gradient: LinearGradient(
          colors: [bg, Color.lerp(bg, Colors.black, 0.14)!],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        boxShadow: [
          BoxShadow(
            color: bg.withValues(alpha: 0.3),
            blurRadius: 12,
            offset: const Offset(0, 5),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(14),
        child: InkWell(
          borderRadius: BorderRadius.circular(14),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    label,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 14.5,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                const Icon(Icons.chevron_right, color: Colors.white, size: 18),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class FigmaBadgeStatusCard extends StatelessWidget {
  final String? badge;
  final String title;
  final String subtitle;
  final String? footer;
  final VoidCallback? onTap;
  final Color? badgeColor;

  const FigmaBadgeStatusCard({
    super.key,
    this.badge,
    required this.title,
    required this.subtitle,
    this.footer,
    this.onTap,
    this.badgeColor,
  });

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      decoration: context.hrx3dCard(radius: 16, tint: badgeColor),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(16),
        child: InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      if (badge != null && badge!.isNotEmpty) ...[
                        StatusBadge(label: badge!),
                        const SizedBox(height: 8),
                      ],
                      Text(
                        title,
                        style: TextStyle(
                          color: c.textPrimary,
                          fontSize: 15,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        subtitle,
                        style: TextStyle(
                          color: c.textSecondary,
                          fontSize: 13,
                          height: 1.35,
                        ),
                      ),
                      if (footer != null && footer!.isNotEmpty) ...[
                        const SizedBox(height: 6),
                        Text(
                          footer!,
                          style: TextStyle(
                            color: c.accent,
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
                if (onTap != null) ...[
                  const SizedBox(width: 8),
                  Icon(Icons.chevron_right, color: c.accent, size: 18),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class FigmaKpiPair extends StatelessWidget {
  final String leftLabel;
  final String leftValue;
  final String rightLabel;
  final String rightValue;
  final Color? leftColor;
  final Color? rightColor;

  const FigmaKpiPair({
    super.key,
    required this.leftLabel,
    required this.leftValue,
    required this.rightLabel,
    required this.rightValue,
    this.leftColor,
    this.rightColor,
  });

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return Row(
      children: [
        Expanded(
          child: _MetricTile(
            label: leftLabel,
            value: leftValue,
            valueColor: leftColor ?? c.accent,
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: _MetricTile(
            label: rightLabel,
            value: rightValue,
            valueColor: rightColor ?? c.textPrimary,
          ),
        ),
      ],
    );
  }
}

class _MetricTile extends StatelessWidget {
  final String label;
  final String value;
  final Color valueColor;

  const _MetricTile({
    required this.label,
    required this.value,
    required this.valueColor,
  });

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: context.hrx3dCard(radius: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              color: c.textSecondary,
              fontSize: 12,
              fontWeight: FontWeight.w500,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            value,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              color: valueColor,
              fontSize: 22,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.4,
            ),
          ),
        ],
      ),
    );
  }
}
