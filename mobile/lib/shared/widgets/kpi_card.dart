import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';

/// Executive 3D KPI Card with soft surface depth, tinted icon pill, and micro sparkline.
class KpiCard extends StatelessWidget {
  final String label;
  final String value;
  final String? delta;
  final Color? valueColor;
  final Color? deltaColor;
  final IconData? icon;
  final List<double>? sparkline;
  final VoidCallback? onTap;

  const KpiCard({
    super.key,
    required this.label,
    required this.value,
    this.delta,
    this.valueColor,
    this.deltaColor,
    this.icon,
    this.sparkline,
    this.onTap,
  });

  IconData _resolveIcon() {
    if (icon != null) return icon!;
    final l = label.toLowerCase();
    if (l.contains('tenant') || l.contains('org')) return Icons.apartment_rounded;
    if (l.contains('user') || l.contains('workforce') || l.contains('team')) {
      return Icons.groups_2_outlined;
    }
    if (l.contains('uptime') || l.contains('sla') || l.contains('health')) {
      return Icons.verified_user_outlined;
    }
    if (l.contains('ticket') || l.contains('escalat')) {
      return Icons.confirmation_number_outlined;
    }
    if (l.contains('revenue') || l.contains('won') || l.contains('quota')) {
      return Icons.payments_outlined;
    }
    if (l.contains('pipeline') || l.contains('deal')) {
      return Icons.trending_up_rounded;
    }
    if (l.contains('lead') || l.contains('conversion')) {
      return Icons.track_changes_rounded;
    }
    if (l.contains('plan')) return Icons.workspace_premium_outlined;
    if (l.contains('invoice') || l.contains('order')) {
      return Icons.receipt_long_outlined;
    }
    return Icons.insights_rounded;
  }

  List<double> _resolveSparkline() {
    if (sparkline != null && sparkline!.length >= 2) return sparkline!;
    final seed = label.codeUnits.fold<int>(0, (a, b) => a + b);
    final a = 0.32 + (seed % 15) * 0.015;
    final b = 0.48 + (seed % 11) * 0.02;
    final d = 0.42 + (seed % 13) * 0.025;
    return [a, b, d, 0.78, 0.92];
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final isDark = context.isDarkMode;
    final primaryTone = deltaColor ?? valueColor ?? c.accent;
    final resolvedIcon = _resolveIcon();
    final pts = _resolveSparkline();

    return Container(
      decoration: context.hrx3dCard(radius: 16, tint: primaryTone),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(16),
        child: InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        label,
                        style: TextStyle(
                          color: c.textSecondary,
                          fontSize: 11.5,
                          fontWeight: FontWeight.w600,
                          letterSpacing: 0.15,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    const SizedBox(width: 6),
                    Container(
                      width: 24,
                      height: 24,
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(7),
                        gradient: LinearGradient(
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                          colors: [
                            primaryTone.withValues(alpha: isDark ? 0.24 : 0.14),
                            primaryTone.withValues(alpha: isDark ? 0.10 : 0.06),
                          ],
                        ),
                        border: Border.all(
                          color: primaryTone.withValues(alpha: isDark ? 0.35 : 0.22),
                        ),
                      ),
                      child: Icon(resolvedIcon, size: 13.5, color: primaryTone),
                    ),
                  ],
                ),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            value,
                            style: TextStyle(
                              color: valueColor ?? c.textPrimary,
                              fontSize: 21,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.35,
                              height: 1.1,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                          if (delta != null && delta!.isNotEmpty) ...[
                            const SizedBox(height: 5),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 7,
                                vertical: 2,
                              ),
                              decoration: BoxDecoration(
                                color: (deltaColor ?? c.accent).withValues(
                                  alpha: isDark ? 0.16 : 0.10,
                                ),
                                borderRadius: BorderRadius.circular(999),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Container(
                                    width: 5,
                                    height: 5,
                                    decoration: BoxDecoration(
                                      color: deltaColor ?? c.accent,
                                      shape: BoxShape.circle,
                                    ),
                                  ),
                                  const SizedBox(width: 4),
                                  Flexible(
                                    child: Text(
                                      delta!,
                                      style: TextStyle(
                                        color: deltaColor ?? c.accent,
                                        fontSize: 10.5,
                                        fontWeight: FontWeight.w700,
                                      ),
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                    const SizedBox(width: 6),
                    SizedBox(
                      width: 34,
                      height: 18,
                      child: CustomPaint(
                        painter: _KpiSparklinePainter(
                          points: pts,
                          color: primaryTone,
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _KpiSparklinePainter extends CustomPainter {
  final List<double> points;
  final Color color;

  const _KpiSparklinePainter({required this.points, required this.color});

  @override
  void paint(Canvas canvas, Size size) {
    if (points.length < 2) return;
    final path = Path();
    final fillPath = Path();
    final stepX = size.width / (points.length - 1);

    Offset pointAt(int i) {
      final norm = points[i].clamp(0.05, 1.0);
      return Offset(i * stepX, size.height - norm * (size.height - 3) - 1.5);
    }

    final p0 = pointAt(0);
    path.moveTo(p0.dx, p0.dy);
    fillPath.moveTo(p0.dx, size.height);
    fillPath.lineTo(p0.dx, p0.dy);

    for (var i = 0; i < points.length - 1; i++) {
      final curr = pointAt(i);
      final next = pointAt(i + 1);
      final ctrlX = (curr.dx + next.dx) / 2;
      path.cubicTo(ctrlX, curr.dy, ctrlX, next.dy, next.dx, next.dy);
      fillPath.cubicTo(ctrlX, curr.dy, ctrlX, next.dy, next.dx, next.dy);
    }

    final last = pointAt(points.length - 1);
    fillPath.lineTo(last.dx, size.height);
    fillPath.close();

    final fillPaint = Paint()
      ..shader = LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [
          color.withValues(alpha: 0.28),
          color.withValues(alpha: 0.0),
        ],
      ).createShader(Rect.fromLTWH(0, 0, size.width, size.height));
    canvas.drawPath(fillPath, fillPaint);

    final strokePaint = Paint()
      ..color = color.withValues(alpha: 0.85)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.6
      ..strokeCap = StrokeCap.round;
    canvas.drawPath(path, strokePaint);
  }

  @override
  bool shouldRepaint(covariant _KpiSparklinePainter oldDelegate) =>
      oldDelegate.color != color || oldDelegate.points != points;
}
