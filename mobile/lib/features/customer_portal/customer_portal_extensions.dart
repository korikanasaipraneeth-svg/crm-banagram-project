import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';
import '../../shared/widgets/figma_page_chrome.dart';

/// Figma node `155:66` — Customer portal · Account not linked
class CustomerAccountNotLinkedScreen extends StatelessWidget {
  const CustomerAccountNotLinkedScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return FigmaPageScaffold(
      eyebrow: 'CUSTOMER PORTAL',
      title: 'Customer account not linked',
      subtitle: 'You’re signed in, but your profile isn’t linked to a customer account.',
      children: [
        const FigmaBadgeStatusCard(
          badge: 'ACCOUNT ACCESS',
          title: 'Account link required',
          subtitle: 'Contact your workspace administrator and ask them to link your user profile to the correct customer account.',
          badgeColor: AppColors.brandGold,
        ),
        const FigmaBadgeStatusCard(
          title: 'What happens next',
          subtitle: 'After your account is linked, sign in again to see your products, orders and support tickets.',
        ),
        FigmaPrimaryActionCard(
          label: 'Back to sign-in',
          onTap: () => Navigator.of(context).pop(),
        ),
      ],
    );
  }
}

/// Figma node `155:70` — Customer portal · Request negotiation
class RequestNegotiationScreen extends StatefulWidget {
  const RequestNegotiationScreen({super.key});

  @override
  State<RequestNegotiationScreen> createState() => _RequestNegotiationScreenState();
}

class _RequestNegotiationScreenState extends State<RequestNegotiationScreen> {
  final _nameCtrl = TextEditingController(text: 'Srinuvasarao Ashapu');
  final _orgCtrl = TextEditingController(text: 'Acme Enterprise');
  final _emailCtrl = TextEditingController(text: 'buyer@acme.example');
  final _phoneCtrl = TextEditingController(text: '+1 415 555 0138');
  final _notesCtrl = TextEditingController(text: 'Add 25 seats for the rollout to our regional sales teams.');

  @override
  void dispose() {
    _nameCtrl.dispose();
    _orgCtrl.dispose();
    _emailCtrl.dispose();
    _phoneCtrl.dispose();
    _notesCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'CUSTOMER PORTAL',
      title: 'Request negotiation',
      subtitle: 'Tell Sales what you need for your enterprise agreement.',
      children: [
        FigmaBadgeStatusCard(
          badge: 'TARGET PRODUCT',
          title: 'HRX CRM Enterprise Suite',
          subtitle: '\$68,000 per year · 125 seats',
          badgeColor: c.accent,
        ),
        Container(
          padding: const EdgeInsets.all(14),
          decoration: context.hrx3dCard(radius: 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              TextField(controller: _nameCtrl, decoration: const InputDecoration(labelText: 'Contact Name')),
              const SizedBox(height: 10),
              TextField(controller: _orgCtrl, decoration: const InputDecoration(labelText: 'Company / Organization')),
              const SizedBox(height: 10),
              TextField(controller: _emailCtrl, decoration: const InputDecoration(labelText: 'Work Email')),
              const SizedBox(height: 10),
              TextField(controller: _phoneCtrl, decoration: const InputDecoration(labelText: 'Phone Number')),
              const SizedBox(height: 10),
              TextField(
                controller: _notesCtrl,
                maxLines: 3,
                decoration: const InputDecoration(labelText: 'Project Requirements & Use Case'),
              ),
              const SizedBox(height: 14),
              FigmaPrimaryActionCard(
                label: 'Submit Request to Sales',
                onTap: () => Navigator.of(context).pushReplacement(
                  MaterialPageRoute(
                    builder: (_) => NegotiationRequestSubmittedScreen(
                      organization: _orgCtrl.text.trim().isEmpty ? 'Acme Enterprise' : _orgCtrl.text.trim(),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

/// Figma node `155:74` — Customer portal · Request submitted
class NegotiationRequestSubmittedScreen extends StatelessWidget {
  final String organization;

  const NegotiationRequestSubmittedScreen({super.key, required this.organization});

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'CUSTOMER PORTAL',
      title: 'Negotiations & Contracts',
      subtitle: 'Your request appears as an open negotiation in this prototype.',
      children: [
        FigmaBadgeStatusCard(
          badge: '✓ OPEN',
          title: 'Negotiation request submitted',
          subtitle: 'HRX CRM Enterprise Suite · $organization',
          badgeColor: c.accent,
        ),
        const FigmaBadgeStatusCard(
          title: 'Next step',
          subtitle: 'Sales reviews the request before putting together a proposal.',
        ),
        FigmaChevronNavCard(
          title: 'Open Negotiations & Contracts',
          tint: c.accent,
          onTap: () => Navigator.of(context).pop(),
        ),
      ],
    );
  }
}

/// Figma node `155:78` — Customer portal · Edit configuration
class EditConfigurationScreen extends StatefulWidget {
  const EditConfigurationScreen({super.key});

  @override
  State<EditConfigurationScreen> createState() => _EditConfigurationScreenState();
}

class _EditConfigurationScreenState extends State<EditConfigurationScreen> {
  final _addrCtrl = TextEditingController(text: '125 Market Street, Suite 400 San Francisco, CA 94105');
  final _taxCtrl = TextEditingController(text: 'US-ACME-1042');

  @override
  void dispose() {
    _addrCtrl.dispose();
    _taxCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return FigmaPageScaffold(
      eyebrow: 'CUSTOMER PORTAL',
      title: 'Edit configuration',
      subtitle: 'Update the organization details used in your account.',
      children: [
        Container(
          padding: const EdgeInsets.all(14),
          decoration: context.hrx3dCard(radius: 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              TextField(controller: _addrCtrl, maxLines: 2, decoration: const InputDecoration(labelText: 'Registered Address')),
              const SizedBox(height: 10),
              TextField(controller: _taxCtrl, decoration: const InputDecoration(labelText: 'Tax ID / VAT Registration')),
              const SizedBox(height: 14),
              FigmaPrimaryActionCard(
                label: 'Save Changes',
                onTap: () => Navigator.of(context).pushReplacement(
                  MaterialPageRoute(
                    builder: (_) => ConfigurationSavedScreen(
                      address: _addrCtrl.text.trim(),
                      taxId: _taxCtrl.text.trim(),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

/// Figma node `155:82` — Customer portal · Configuration saved
class ConfigurationSavedScreen extends StatelessWidget {
  final String address;
  final String taxId;

  const ConfigurationSavedScreen({super.key, required this.address, required this.taxId});

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'CUSTOMER PORTAL',
      title: 'Configuration saved',
      subtitle: 'Review your updated account details.',
      children: [
        FigmaBadgeStatusCard(
          badge: '✓ SAVED',
          title: 'Configuration updated',
          subtitle: 'The changes are shown for this prototype session.',
          badgeColor: c.accent,
        ),
        FigmaBadgeStatusCard(
          title: 'Registered Address',
          subtitle: address,
        ),
        FigmaBadgeStatusCard(
          title: 'Tax ID / VAT Registration',
          subtitle: taxId,
        ),
        FigmaChevronNavCard(
          title: 'Back to account profile',
          tint: c.accent,
          onTap: () => Navigator.of(context).pop(),
        ),
      ],
    );
  }
}

/// Figma node `155:86` — Customer portal · Schedule review
class ScheduleReviewScreen extends StatelessWidget {
  const ScheduleReviewScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'CUSTOMER PORTAL',
      title: 'Schedule review',
      subtitle: 'Meet with David Kim to discuss your account and upcoming plans.',
      children: [
        const FigmaSectionHeading('Available times'),
        FigmaBadgeStatusCard(
          badge: '10:00 AM PST',
          title: 'Next Tuesday',
          subtitle: '30-minute account roadmap sync',
          badgeColor: c.accent,
        ),
        const FigmaBadgeStatusCard(
          badge: '1:30 PM PST',
          title: 'Next Thursday',
          subtitle: '30-minute account roadmap sync',
        ),
        FigmaPrimaryActionCard(
          label: 'Done',
          onTap: () => Navigator.of(context).pop(),
        ),
      ],
    );
  }
}

/// Figma nodes `155:98` & `155:781` — App Library · Organize Home
class OrganizeHomeScreen extends StatefulWidget {
  const OrganizeHomeScreen({super.key});

  @override
  State<OrganizeHomeScreen> createState() => _OrganizeHomeScreenState();
}

class _OrganizeHomeScreenState extends State<OrganizeHomeScreen> {
  bool _calendarPinned = true;

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'APP LIBRARY',
      title: 'Organize Home',
      subtitle: 'Review which shortcuts appear on your Home layout.',
      children: [
        const FigmaSectionHeading('Pinned shortcuts'),
        FigmaBadgeStatusCard(
          badge: 'CORE',
          title: 'CRM',
          subtitle: 'Position 1 · Core',
          badgeColor: c.accent,
        ),
        const FigmaBadgeStatusCard(
          badge: 'PINNED',
          title: 'Leads',
          subtitle: 'Position 2 · Pinned',
        ),
        if (_calendarPinned)
          const FigmaBadgeStatusCard(
            badge: 'PINNED',
            title: 'Calendar',
            subtitle: 'Position 3 · Pinned',
          )
        else
          FigmaBadgeStatusCard(
            badge: 'REMOVED',
            title: 'Calendar shortcut removed',
            subtitle: 'Re-pin anytime from App Library.',
            badgeColor: AppColors.brandGold,
          ),
        if (_calendarPinned)
          FigmaChevronNavCard(
            title: 'Remove Calendar from Home',
            tint: AppColors.brandGold,
            onTap: () => setState(() => _calendarPinned = false),
          ),
        FigmaChevronNavCard(
          title: 'Go to Manage Apps',
          tint: c.accent,
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const ManageAppsScreen()),
          ),
        ),
        FigmaPrimaryActionCard(
          label: 'Done organizing',
          onTap: () => Navigator.of(context).pop(),
        ),
      ],
    );
  }
}

/// Figma nodes `155:102` & `155:106` — App Library · Manage Apps
class ManageAppsScreen extends StatefulWidget {
  const ManageAppsScreen({super.key});

  @override
  State<ManageAppsScreen> createState() => _ManageAppsScreenState();
}

class _ManageAppsScreenState extends State<ManageAppsScreen> {
  bool _helpdeskEnabled = true;

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'APP LIBRARY',
      title: 'Manage Apps',
      subtitle: 'Control which non-core apps are available in this admin preview.',
      children: [
        FigmaBadgeStatusCard(
          badge: 'CORE',
          title: 'CRM',
          subtitle: 'Required workspace module',
          badgeColor: c.accent,
        ),
        FigmaBadgeStatusCard(
          badge: 'CORE',
          title: 'Settings',
          subtitle: 'Required workspace module',
          badgeColor: c.accent,
        ),
        FigmaBadgeStatusCard(
          badge: _helpdeskEnabled ? 'ACTIVE' : 'DISABLED',
          title: 'Helpdesk',
          subtitle: _helpdeskEnabled
              ? 'Non-core module · Tap to toggle availability'
              : 'Disabled in this admin preview',
          badgeColor: _helpdeskEnabled ? c.accent : AppColors.danger,
          onTap: () => setState(() => _helpdeskEnabled = !_helpdeskEnabled),
        ),
      ],
    );
  }
}
