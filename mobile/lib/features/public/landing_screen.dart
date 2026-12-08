import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';
import '../../services/authentication/auth_service.dart';
import '../../shared/widgets/executive_hero_banner.dart';
import '../../shared/widgets/status_badge.dart';
import '../authentication/login_screen.dart';
import '../authentication/signup_screen.dart';
import '../sales/sales_desk_and_cross_tenant_screens.dart';
import 'enterprise_info_screens.dart';

class LandingScreen extends StatelessWidget {
  final AuthService authService;

  const LandingScreen({super.key, required this.authService});

  void _goToLogin(BuildContext context) {
    Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => LoginScreen(authService: authService)),
    );
  }

  void _goToSignup(BuildContext context) {
    Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => SignupScreen(authService: authService)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return Scaffold(
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Image.asset(
                      'assets/images/hrx-logo.png',
                      height: 32,
                      errorBuilder: (_, _, _) => Text(
                        'HRX CRM',
                        style: TextStyle(color: c.textPrimary, fontWeight: FontWeight.w700, fontSize: 16),
                      ),
                    ),
                    const SizedBox(width: 8),
                    const StatusBadge(label: 'Live'),
                  ],
                ),
                OutlinedButton(
                  style: OutlinedButton.styleFrom(
                    minimumSize: const Size(0, 38),
                    padding: const EdgeInsets.symmetric(horizontal: 14),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
                  ),
                  onPressed: () => _goToLogin(context),
                  child: const Text('Login'),
                ),
              ],
            ),
            const SizedBox(height: 20),
            Container(
              decoration: BoxDecoration(
                color: AppColors.brandNavy,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: c.border),
              ),
              clipBehavior: Clip.antiAlias,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const ExecutiveHeroBanner(
                    height: 248,
                    borderRadius: BorderRadius.zero,
                  ),
                  Padding(
                    padding: const EdgeInsets.all(18),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const StatusBadge(label: 'TENANTHRX ENTERPRISE CRM'),
                        const SizedBox(height: 10),
                        const Text(
                          'Unified Revenue, Operations & Workforce Platform',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 22,
                            fontWeight: FontWeight.w700,
                            height: 1.22,
                          ),
                        ),
                        const SizedBox(height: 8),
                        const Text(
                          '9-tier RBAC governance, multi-tenant RLS isolation, AI sales intelligence, and real-time mobile operations.',
                          style: TextStyle(color: Colors.white70, fontSize: 13, height: 1.45),
                        ),
                        const SizedBox(height: 16),
                        Row(
                          children: [
                            Expanded(
                              child: ElevatedButton(
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: AppColors.brandTeal,
                                  foregroundColor: Colors.white,
                                ),
                                onPressed: () => _goToLogin(context),
                                child: const Text('Sign In'),
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: OutlinedButton(
                                style: OutlinedButton.styleFrom(
                                  foregroundColor: Colors.white,
                                  side: const BorderSide(color: Colors.white38),
                                  minimumSize: const Size(0, 48),
                                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                                ),
                                onPressed: () => _goToSignup(context),
                                child: const Text('Create Workspace'),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),
            Text(
              'PLATFORM CAPABILITIES',
              style: TextStyle(
                color: c.accent,
                fontSize: 11,
                fontWeight: FontWeight.w600,
                letterSpacing: 0.55,
              ),
            ),
            const SizedBox(height: 10),
            GridView(
              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 2,
                crossAxisSpacing: 10,
                mainAxisSpacing: 10,
                mainAxisExtent: 106,
              ),
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              children: const [
                _CapabilityTile(
                  icon: Icons.security_outlined,
                  title: '9-Tier RBAC + RLS',
                  subtitle: 'Strict tenant & role isolation',
                ),
                _CapabilityTile(
                  icon: Icons.auto_awesome_outlined,
                  title: 'AI Sales Studio',
                  subtitle: 'BANT scoring & HITL approvals',
                ),
                _CapabilityTile(
                  icon: Icons.account_balance_wallet_outlined,
                  title: 'Quotes & SecurePay',
                  subtitle: 'Orders, invoices & checkout',
                ),
                _CapabilityTile(
                  icon: Icons.badge_outlined,
                  title: 'HR & Attendance',
                  subtitle: 'Check-in, timesheets & leave',
                ),
              ],
            ),
            const SizedBox(height: 18),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: context.hrx3dCard(radius: 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Enterprise Resources', style: Theme.of(context).textTheme.titleMedium),
                  const SizedBox(height: 6),
                  Wrap(
                    spacing: 8,
                    runSpacing: 4,
                    children: [
                      TextButton(
                        onPressed: () => Navigator.of(context).push(
                          MaterialPageRoute(builder: (_) => const AboutHrxScreen()),
                        ),
                        child: const Text('About'),
                      ),
                      TextButton(
                        onPressed: () => Navigator.of(context).push(
                          MaterialPageRoute(builder: (_) => const CareersScreen()),
                        ),
                        child: const Text('Careers'),
                      ),
                      TextButton(
                        onPressed: () => Navigator.of(context).push(
                          MaterialPageRoute(builder: (_) => const PrivacyTermsScreen()),
                        ),
                        child: const Text('Privacy'),
                      ),
                      TextButton(
                        onPressed: () => Navigator.of(context).push(
                          MaterialPageRoute(builder: (_) => const PublicSupportDeskScreen()),
                        ),
                        child: const Text('Support Desk'),
                      ),
                      TextButton(
                        onPressed: () => Navigator.of(context).push(
                          MaterialPageRoute(builder: (_) => const ContactSalesScreen()),
                        ),
                        child: const Text('Contact Sales'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
            Center(
              child: Text(
                'HRX Tech Solutions • HITL Governed CRM',
                style: TextStyle(color: c.textSecondary, fontSize: 13),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _CapabilityTile extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;

  const _CapabilityTile({
    required this.icon,
    required this.title,
    required this.subtitle,
  });

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: context.hrx3dCard(radius: 16, tint: c.accent),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(icon, color: c.accent, size: 20),
          const SizedBox(height: 8),
          Text(
            title,
            style: TextStyle(color: c.textPrimary, fontSize: 13, fontWeight: FontWeight.w700),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
          const SizedBox(height: 2),
          Text(
            subtitle,
            style: TextStyle(color: c.textSecondary, fontSize: 11),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
        ],
      ),
    );
  }
}
