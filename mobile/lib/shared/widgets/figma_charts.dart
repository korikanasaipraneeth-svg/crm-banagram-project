import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';

class FigmaBarItem {
  final String label;
  final double value;
  final bool highlightTeal;
  final bool highlightGold;

  const FigmaBarItem({
    required this.label,
    required this.value,
    this.highlightTeal = false,
    this.highlightGold = false,
  });
}

/// Interactive 3D Beveled Column Chart Card with dashed gridlines and active value tooltip.
class FigmaBarChartCard extends StatefulWidget {
  final String title;
  final String subtitle;
  final String trailingMetric;
  final List<FigmaBarItem> bars;

  const FigmaBarChartCard({
    super.key,
    required this.title,
    required this.subtitle,
    required this.trailingMetric,
    required this.bars,
  });

  @override
  State<FigmaBarChartCard> createState() => _FigmaBarChartCardState();
}

class _FigmaBarChartCardState extends State<FigmaBarChartCard> {
  int? _selectedIndex;

  @override
  void initState() {
    super.initState();
    _selectedIndex = _defaultHighlightIndex();
  }

  int? _defaultHighlightIndex() {
    if (widget.bars.isEmpty) return null;
    final tealIdx = widget.bars.indexWhere((b) => b.highlightTeal);
    if (tealIdx != -1) return tealIdx;
    var bestIdx = 0;
    for (var i = 1; i < widget.bars.length; i++) {
      if (widget.bars[i].value > widget.bars[bestIdx].value) bestIdx = i;
    }
    return bestIdx;
  }

  String _formatVal(double v) {
    if (v >= 1000) return '${(v / 1000).toStringAsFixed(1)}K';
    if (v == v.roundToDouble()) return v.round().toString();
    return v.toStringAsFixed(1);
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final isDark = context.isDarkMode;
    final maxVal = widget.bars.fold<double>(1, (m, b) => b.value > m ? b.value : m);

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: context.hrx3dCard(radius: 18, tint: c.accent),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      widget.title,
                      style: TextStyle(
                        color: c.textPrimary,
                        fontSize: 15,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      widget.subtitle,
                      style: TextStyle(
                        color: c.textSecondary,
                        fontSize: 12,
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                decoration: BoxDecoration(
                  color: c.accent.withValues(alpha: isDark ? 0.16 : 0.10),
                  borderRadius: BorderRadius.circular(999),
                  border: Border.all(
                    color: c.accent.withValues(alpha: isDark ? 0.35 : 0.25),
                  ),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 6,
                      height: 6,
                      decoration: BoxDecoration(
                        color: c.accent,
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 5),
                    Text(
                      widget.trailingMetric,
                      style: TextStyle(
                        color: c.accent,
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          SizedBox(
            height: 148,
            child: Stack(
              children: [
                Positioned.fill(
                  bottom: 24,
                  child: CustomPaint(
                    painter: _ChartGridPainter(
                      lineColor: c.border.withValues(alpha: isDark ? 0.45 : 0.5),
                    ),
                  ),
                ),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: List.generate(widget.bars.length, (i) {
                    final b = widget.bars[i];
                    final isSelected = _selectedIndex == i;
                    final ratio = (b.value / maxVal).clamp(0.18, 1.0);
                    final baseColor = b.highlightTeal
                        ? AppColors.brandTeal
                        : b.highlightGold
                            ? AppColors.brandGold
                            : isSelected
                                ? AppColors.brandTeal
                                : (isDark
                                    ? const Color(0xFF2B4166)
                                    : const Color(0xFFBAC8EC));
                    final topColor = Color.lerp(baseColor, Colors.white, isDark ? 0.24 : 0.32)!;
                    final deepColor = Color.lerp(baseColor, Colors.black, isDark ? 0.30 : 0.16)!;
                    final labelColor = (b.highlightTeal || isSelected)
                        ? c.accent
                        : b.highlightGold
                            ? c.goldText
                            : c.textSecondary;

                    return Expanded(
                      child: GestureDetector(
                        behavior: HitTestBehavior.opaque,
                        onTap: () => setState(() => _selectedIndex = i),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 4),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.end,
                            children: [
                              SizedBox(
                                height: 18,
                                child: isSelected
                                    ? Center(
                                        child: Container(
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 5,
                                            vertical: 1,
                                          ),
                                          decoration: BoxDecoration(
                                            color: baseColor,
                                            borderRadius: BorderRadius.circular(6),
                                            boxShadow: [
                                              BoxShadow(
                                                color: baseColor.withValues(alpha: 0.35),
                                                blurRadius: 6,
                                                offset: const Offset(0, 2),
                                              ),
                                            ],
                                          ),
                                          child: Text(
                                            _formatVal(b.value),
                                            style: const TextStyle(
                                              color: Colors.white,
                                              fontSize: 9.5,
                                              fontWeight: FontWeight.w700,
                                            ),
                                          ),
                                        ),
                                      )
                                    : null,
                              ),
                              const SizedBox(height: 3),
                              Expanded(
                                child: Align(
                                  alignment: Alignment.bottomCenter,
                                  child: FractionallySizedBox(
                                    heightFactor: ratio,
                                    widthFactor: 0.92,
                                    child: Container(
                                      decoration: BoxDecoration(
                                        borderRadius: const BorderRadius.vertical(
                                          top: Radius.circular(8),
                                          bottom: Radius.circular(4),
                                        ),
                                        gradient: LinearGradient(
                                          begin: Alignment.topCenter,
                                          end: Alignment.bottomCenter,
                                          colors: [topColor, baseColor, deepColor],
                                        ),
                                        border: Border.all(
                                          color: Colors.white.withValues(alpha: 0.26),
                                          width: 0.9,
                                        ),
                                        boxShadow: [
                                          BoxShadow(
                                            color: baseColor.withValues(
                                              alpha: (b.highlightTeal || b.highlightGold || isSelected)
                                                  ? 0.36
                                                  : 0.14,
                                            ),
                                            blurRadius: isSelected ? 10 : 6,
                                            offset: const Offset(0, 4),
                                          ),
                                        ],
                                      ),
                                      child: Align(
                                        alignment: Alignment.topCenter,
                                        child: Container(
                                          height: 2.5,
                                          margin: const EdgeInsets.symmetric(horizontal: 3, vertical: 2),
                                          decoration: BoxDecoration(
                                            color: Colors.white.withValues(alpha: 0.42),
                                            borderRadius: BorderRadius.circular(999),
                                          ),
                                        ),
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                              const SizedBox(height: 6),
                              Text(
                                b.label,
                                style: TextStyle(
                                  color: labelColor,
                                  fontSize: 11,
                                  fontWeight: (isSelected || b.highlightTeal || b.highlightGold)
                                      ? FontWeight.w700
                                      : FontWeight.w600,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    );
                  }),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// Smooth 3D Spline Area Chart Card for weekly revenue / pipeline velocity trends.
class FigmaTrendAreaChartCard extends StatelessWidget {
  final String title;
  final String subtitle;
  final String trailingMetric;
  final List<(String label, double value)> points;
  final Color? lineColor;

  const FigmaTrendAreaChartCard({
    super.key,
    required this.title,
    required this.subtitle,
    required this.trailingMetric,
    required this.points,
    this.lineColor,
  });

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final isDark = context.isDarkMode;
    final accent = lineColor ?? c.accent;

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: context.hrx3dCard(radius: 18, tint: accent),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: TextStyle(
                        color: c.textPrimary,
                        fontSize: 15,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      subtitle,
                      style: TextStyle(color: c.textSecondary, fontSize: 12),
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                decoration: BoxDecoration(
                  color: accent.withValues(alpha: isDark ? 0.16 : 0.10),
                  borderRadius: BorderRadius.circular(999),
                  border: Border.all(
                    color: accent.withValues(alpha: isDark ? 0.35 : 0.25),
                  ),
                ),
                child: Text(
                  trailingMetric,
                  style: TextStyle(
                    color: accent,
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          SizedBox(
            height: 112,
            child: CustomPaint(
              painter: _SplineAreaPainter(
                values: points.map((e) => e.$2).toList(),
                lineColor: accent,
                gridColor: c.border.withValues(alpha: isDark ? 0.45 : 0.5),
                cardBg: c.card,
              ),
              child: const SizedBox.expand(),
            ),
          ),
          const SizedBox(height: 6),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: points
                .map(
                  (p) => Text(
                    p.$1,
                    style: TextStyle(
                      color: c.textSecondary,
                      fontSize: 10.5,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                )
                .toList(),
          ),
        ],
      ),
    );
  }
}

class _ChartGridPainter extends CustomPainter {
  final Color lineColor;

  const _ChartGridPainter({required this.lineColor});

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = lineColor
      ..strokeWidth = 0.8;

    for (final frac in [0.15, 0.52, 0.88]) {
      final y = size.height * frac;
      var x = 0.0;
      while (x < size.width) {
        canvas.drawLine(Offset(x, y), Offset((x + 4).clamp(0, size.width), y), paint);
        x += 8;
      }
    }
    canvas.drawLine(
      Offset(0, size.height),
      Offset(size.width, size.height),
      Paint()
        ..color = lineColor.withValues(alpha: 0.8)
        ..strokeWidth = 1.0,
    );
  }

  @override
  bool shouldRepaint(covariant _ChartGridPainter oldDelegate) =>
      oldDelegate.lineColor != lineColor;
}

class _SplineAreaPainter extends CustomPainter {
  final List<double> values;
  final Color lineColor;
  final Color gridColor;
  final Color cardBg;

  const _SplineAreaPainter({
    required this.values,
    required this.lineColor,
    required this.gridColor,
    required this.cardBg,
  });

  @override
  void paint(Canvas canvas, Size size) {
    if (values.length < 2) return;
    _ChartGridPainter(lineColor: gridColor).paint(canvas, size);

    final maxVal = values.fold<double>(1, (m, v) => v > m ? v : m);
    final minVal = values.fold<double>(double.infinity, (m, v) => v < m ? v : m);
    final range = (maxVal - minVal).abs() < 0.001 ? 1.0 : (maxVal - minVal);
    final stepX = size.width / (values.length - 1);

    Offset pt(int i) {
      final norm = (values[i] - minVal) / range;
      final y = size.height - 12 - norm * (size.height - 26);
      return Offset(i * stepX, y);
    }

    final path = Path();
    final area = Path();
    final first = pt(0);
    path.moveTo(first.dx, first.dy);
    area.moveTo(first.dx, size.height);
    area.lineTo(first.dx, first.dy);

    for (var i = 0; i < values.length - 1; i++) {
      final curr = pt(i);
      final next = pt(i + 1);
      final cx = (curr.dx + next.dx) / 2;
      path.cubicTo(cx, curr.dy, cx, next.dy, next.dx, next.dy);
      area.cubicTo(cx, curr.dy, cx, next.dy, next.dx, next.dy);
    }

    final last = pt(values.length - 1);
    area.lineTo(last.dx, size.height);
    area.close();

    canvas.drawPath(
      area,
      Paint()
        ..shader = LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [
            lineColor.withValues(alpha: 0.34),
            lineColor.withValues(alpha: 0.02),
          ],
        ).createShader(Rect.fromLTWH(0, 0, size.width, size.height)),
    );

    canvas.drawPath(
      path,
      Paint()
        ..color = lineColor.withValues(alpha: 0.25)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 5.0
        ..strokeCap = StrokeCap.round,
    );

    canvas.drawPath(
      path,
      Paint()
        ..color = lineColor
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.4
        ..strokeCap = StrokeCap.round,
    );

    for (var i = 0; i < values.length; i++) {
      final p = pt(i);
      canvas.drawCircle(p, 4.5, Paint()..color = cardBg);
      canvas.drawCircle(p, 3.0, Paint()..color = lineColor);
    }
  }

  @override
  bool shouldRepaint(covariant _SplineAreaPainter oldDelegate) =>
      oldDelegate.lineColor != lineColor || oldDelegate.values != values;
}

class StageProgressRow extends StatelessWidget {
  final String label;
  final String trailing;
  final double progress;
  final Color color;

  const StageProgressRow({
    super.key,
    required this.label,
    required this.trailing,
    required this.progress,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final isDark = context.isDarkMode;
    final pct = progress.clamp(0.0, 1.0);
    final lightTone = Color.lerp(color, Colors.white, isDark ? 0.22 : 0.28)!;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                label,
                style: TextStyle(
                  color: c.textPrimary,
                  fontSize: 13,
                  fontWeight: FontWeight.w500,
                ),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ),
            const SizedBox(width: 8),
            Text(
              trailing,
              style: TextStyle(
                color: c.textPrimary,
                fontSize: 13,
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
        const SizedBox(height: 6),
        Container(
          height: 9,
          width: double.infinity,
          decoration: BoxDecoration(
            color: c.elevated,
            borderRadius: BorderRadius.circular(999),
            border: Border.all(
              color: c.border.withValues(alpha: 0.6),
              width: 0.7,
            ),
          ),
          child: Align(
            alignment: Alignment.centerLeft,
            child: FractionallySizedBox(
              widthFactor: pct,
              child: Container(
                height: 9,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(999),
                  gradient: LinearGradient(
                    colors: [color, lightTone],
                  ),
                  boxShadow: [
                    BoxShadow(
                      color: color.withValues(alpha: 0.35),
                      blurRadius: 6,
                      offset: const Offset(0, 2),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}
