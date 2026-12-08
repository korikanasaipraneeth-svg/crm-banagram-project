import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';

/// Figma-aligned dark navy hero illustration card (`#0B1F3A`) that frames
/// `executive-partnership.png` with full headroom and full handshake visibility
/// (no `BoxFit.cover` cropping of heads or hands).
class ExecutiveHeroBanner extends StatelessWidget {
  final double height;
  final BorderRadius borderRadius;
  final BoxBorder? border;

  const ExecutiveHeroBanner({
    super.key,
    this.height = 225,
    this.borderRadius = const BorderRadius.all(Radius.circular(16)),
    this.border,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      height: height,
      width: double.infinity,
      decoration: BoxDecoration(
        color: AppColors.brandNavy,
        borderRadius: borderRadius,
        border: border,
        gradient: const RadialGradient(
          center: Alignment(0, -0.1),
          radius: 1.05,
          colors: [
            Color(0xFF15345E),
            AppColors.brandNavy,
          ],
        ),
      ),
      clipBehavior: Clip.antiAlias,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(12, 12, 12, 0),
        child: Image.asset(
          'assets/images/executive-partnership.png',
          fit: BoxFit.contain,
          alignment: Alignment.bottomCenter,
          errorBuilder: (_, _, _) => const Center(
            child: Icon(Icons.handshake_outlined, color: Colors.white54, size: 48),
          ),
        ),
      ),
    );
  }
}
