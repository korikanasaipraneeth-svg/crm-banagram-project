import 'package:flutter/material.dart';

import '../../core/network/api_client.dart';
import '../../core/security/rbac.dart';
import '../../core/theme/app_theme.dart';
import '../../services/authentication/auth_service.dart';
import '../../shared/widgets/status_badge.dart';

/// Figma nodes `94:35176` (Profile), `94:35404` (Edit Profile), `94:34880` (Settings)
class ProfileScreen extends StatelessWidget {
  final AuthService authService;
  final bool isDarkMode;
  final VoidCallback onToggleTheme;

  const ProfileScreen({
    super.key,
    required this.authService,
    required this.isDarkMode,
    required this.onToggleTheme,
  });

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: authService,
      builder: (context, _) {
        final c = context.hrx;
        final isDark = Theme.of(context).brightness == Brightness.dark;
        final user = authService.currentUser!;
        final role = CanonicalRoles.normalize(user.role);
        final rank = CanonicalRoles.rankOf(user.role);
        final handle = user.email.contains('@')
            ? user.email.split('@').first
            : user.firstName.toLowerCase();
        final displayTitle =
            (user.jobTitle != null && user.jobTitle!.trim().isNotEmpty)
                ? user.jobTitle!.trim()
                : role;
        final bioText = (user.bio != null && user.bio!.trim().isNotEmpty)
            ? user.bio!.trim()
            : 'Overseeing multi-tenant CRM operations, 9-tier governance, and AI Studio automation across ${user.organizationName ?? 'HRX Tech Solutions'}.';
        final employeeId =
            (user.employeeId != null && user.employeeId!.trim().isNotEmpty)
                ? user.employeeId!.trim()
                : 'HRX-${rank.toString().padLeft(2, '0')}-${user.initials}';

        return ListView(
          padding: const EdgeInsets.all(16),
          children: [
            // Hero Profile Card (Figma 94:35176 / 94:35290)
            Container(
              padding: const EdgeInsets.all(18),
              decoration: context.hrx3dCard(radius: 18, tint: AppColors.brandTeal),
              child: Column(
                children: [
                  CircleAvatar(
                    radius: 36,
                    backgroundColor: isDark
                        ? const Color(0xFF0A5C4D)
                        : AppColors.brandTeal.withValues(alpha: 0.14),
                    child: Text(
                      user.initials,
                      style: TextStyle(
                        color: isDark ? AppColors.brandMintBg : AppColors.brandTeal,
                        fontSize: 24,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Wrap(
                    alignment: WrapAlignment.center,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    spacing: 8,
                    runSpacing: 4,
                    children: [
                      Text(
                        user.fullName,
                        style: Theme.of(context).textTheme.titleLarge,
                        textAlign: TextAlign.center,
                      ),
                      const StatusBadge(label: 'Verified'),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(
                    '@$handle · $displayTitle',
                    style: TextStyle(
                      color: c.accent,
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                    ),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 8),
                  Text(
                    bioText,
                    style: TextStyle(
                      color: c.textSecondary,
                      fontSize: 12.5,
                      height: 1.4,
                    ),
                    textAlign: TextAlign.center,
                    maxLines: 3,
                    overflow: TextOverflow.ellipsis,
                  ),
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      Expanded(
                        child: ElevatedButton.icon(
                          style: ElevatedButton.styleFrom(
                            backgroundColor: AppColors.brandTeal,
                            foregroundColor: Colors.white,
                            minimumSize: const Size(0, 44),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(14),
                            ),
                          ),
                          onPressed: () => Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) =>
                                  EditProfileScreen(authService: authService),
                            ),
                          ),
                          icon: const Icon(Icons.edit_outlined, size: 17),
                          label: const Text('Edit Profile'),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: OutlinedButton.icon(
                          style: OutlinedButton.styleFrom(
                            backgroundColor: c.elevated,
                            foregroundColor: c.textPrimary,
                            side: BorderSide(color: c.border),
                            minimumSize: const Size(0, 44),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(14),
                            ),
                          ),
                          onPressed: () => Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) => SettingsScreen(
                                authService: authService,
                                isDarkMode: isDarkMode,
                                onToggleTheme: onToggleTheme,
                              ),
                            ),
                          ),
                          icon: const Icon(Icons.settings_outlined, size: 17),
                          label: const Text('Settings'),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: _ProfileStatBox(
                    label: 'Live Apps',
                    value: '29',
                    accentColor: c.textPrimary,
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: _ProfileStatBox(
                    label: 'Access Tier',
                    value: 'Tier $rank',
                    accentColor: c.textPrimary,
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: _ProfileStatBox(
                    label: 'SLA Score',
                    value: '99.9%',
                    accentColor: c.accent,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),

            // Contact & Organization Card
            Text(
              'Contact & Organization',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 8),
            Container(
              decoration: context.hrx3dCard(radius: 16),
              child: Column(
                children: [
                  _InfoRow(label: 'Work Email', value: user.email),
                  const Divider(height: 1),
                  _InfoRow(
                    label: 'Phone',
                    value: (user.phone != null && user.phone!.trim().isNotEmpty)
                        ? user.phone!
                        : 'Not configured',
                  ),
                  const Divider(height: 1),
                  _InfoRow(
                    label: 'Employee ID',
                    value: employeeId,
                    valueColor: c.accent,
                    monospace: true,
                  ),
                  const Divider(height: 1),
                  _InfoRow(
                    label: 'Department',
                    value: (user.department != null &&
                            user.department!.trim().isNotEmpty)
                        ? user.department!
                        : 'Enterprise Operations',
                  ),
                  const Divider(height: 1),
                  _InfoRow(
                    label: 'Location',
                    value: (user.region != null && user.region!.trim().isNotEmpty)
                        ? user.region!
                        : (user.tenantId ?? 'Global Workspace'),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),

            // 9-Tier Governance Card (Figma 94:35176)
            Container(
              padding: const EdgeInsets.all(14),
              decoration: context.hrx3dCard(radius: 16, tint: AppColors.brandGold),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '9-TIER GOVERNANCE',
                          style: TextStyle(
                            color: c.goldText,
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.45,
                          ),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          'Tier $rank · $role',
                          style: TextStyle(
                            color: c.textPrimary,
                            fontSize: 15,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ],
                    ),
                  ),
                  StatusBadge(label: rank >= 8 ? 'Full Access' : 'Scoped'),
                ],
              ),
            ),
          ],
        );
      },
    );
  }
}

class _ProfileStatBox extends StatelessWidget {
  final String label;
  final String value;
  final Color accentColor;

  const _ProfileStatBox({
    required this.label,
    required this.value,
    required this.accentColor,
  });

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 12),
      decoration: context.hrx3dCard(radius: 14, tint: accentColor),
      child: Column(
        children: [
          Text(
            value,
            style: TextStyle(
              color: accentColor,
              fontSize: 18,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            label,
            style: TextStyle(color: c.textSecondary, fontSize: 11),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
        ],
      ),
    );
  }
}

class _InfoRow extends StatelessWidget {
  final String label;
  final String value;
  final Color? valueColor;
  final bool monospace;

  const _InfoRow({
    required this.label,
    required this.value,
    this.valueColor,
    this.monospace = false,
  });

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
      child: Row(
        children: [
          Text(label, style: TextStyle(color: c.textSecondary, fontSize: 13)),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              value,
              textAlign: TextAlign.end,
              style: TextStyle(
                color: valueColor ?? c.textPrimary,
                fontSize: 13,
                fontWeight: FontWeight.w600,
                fontFamily: monospace ? 'monospace' : null,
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

/// Figma node `94:35404` & `94:35483` — Edit Profile (Mobile Dark & Light)
class EditProfileScreen extends StatefulWidget {
  final AuthService authService;

  const EditProfileScreen({super.key, required this.authService});

  @override
  State<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends State<EditProfileScreen> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _fullNameCtrl;
  late final TextEditingController _jobTitleCtrl;
  late final TextEditingController _phoneCtrl;
  late final TextEditingController _deptCtrl;
  late final TextEditingController _regionCtrl;
  late final TextEditingController _bioCtrl;
  String? _avatarPreset;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    final u = widget.authService.currentUser!;
    _fullNameCtrl = TextEditingController(text: u.fullName);
    _jobTitleCtrl = TextEditingController(
      text: (u.jobTitle != null && u.jobTitle!.trim().isNotEmpty)
          ? u.jobTitle!
          : CanonicalRoles.normalize(u.role),
    );
    _phoneCtrl = TextEditingController(text: u.phone ?? '');
    _deptCtrl = TextEditingController(text: u.department ?? '');
    _regionCtrl = TextEditingController(text: u.region ?? '');
    _bioCtrl = TextEditingController(text: u.bio ?? '');
    _avatarPreset = u.profilePicture;
  }

  @override
  void dispose() {
    _fullNameCtrl.dispose();
    _jobTitleCtrl.dispose();
    _phoneCtrl.dispose();
    _deptCtrl.dispose();
    _regionCtrl.dispose();
    _bioCtrl.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    final parts = _fullNameCtrl.text
        .trim()
        .split(RegExp(r'\s+'))
        .where((e) => e.isNotEmpty)
        .toList();
    final firstName = parts.isNotEmpty ? parts.first : '';
    final lastName = parts.length > 1 ? parts.sublist(1).join(' ') : '';

    setState(() => _saving = true);
    try {
      await widget.authService.updateProfile(
        firstName: firstName,
        lastName: lastName,
        phone: _phoneCtrl.text,
        department: _deptCtrl.text,
        region: _regionCtrl.text,
        profilePicture: _avatarPreset,
        jobTitle: _jobTitleCtrl.text,
        bio: _bioCtrl.text,
      );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Profile updated.')),
        );
        Navigator.of(context).pop();
      }
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(e.message)),
        );
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  void _openAvatarPicker() {
    final c = context.hrx;
    final presets = <(String label, Color bg)>[
      ('Teal Executive', const Color(0xFF0A5C4D)),
      ('Navy Slate', AppColors.brandNavy),
      ('Gold Reserve', AppColors.brandGold),
    ];
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (ctx) => Padding(
        padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text('Profile Avatar Badge', style: Theme.of(ctx).textTheme.titleLarge),
            const SizedBox(height: 4),
            Text(
              'Select monogram theme color synced across HRX workspaces.',
              style: TextStyle(color: c.textSecondary, fontSize: 12.5),
            ),
            const SizedBox(height: 14),
            ...presets.map(
              (p) => ListTile(
                leading: CircleAvatar(backgroundColor: p.$2, radius: 16),
                title: Text(p.$1),
                trailing: _avatarPreset == p.$1
                    ? Icon(Icons.check_circle, color: c.accent)
                    : const Icon(Icons.chevron_right),
                onTap: () {
                  setState(() => _avatarPreset = p.$1);
                  Navigator.pop(ctx);
                },
              ),
            ),
          ],
        ),
      ),
    );
  }

  Color _avatarBg(bool isDark) {
    switch (_avatarPreset) {
      case 'Navy Slate':
        return AppColors.brandNavy;
      case 'Gold Reserve':
        return AppColors.brandGold;
      default:
        return isDark
            ? const Color(0xFF0A5C4D)
            : AppColors.brandTeal.withValues(alpha: 0.14);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final u = widget.authService.currentUser!;

    InputDecoration fieldDecoration(String hint, {Widget? suffixIcon}) {
      return InputDecoration(
        hintText: hint,
        filled: true,
        fillColor: c.card,
        suffixIcon: suffixIcon,
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: c.border),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: c.border),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: c.accent, width: 1.5),
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: const Text('Edit Profile'),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 12),
            child: FilledButton.icon(
              style: FilledButton.styleFrom(
                backgroundColor: AppColors.brandTeal,
                foregroundColor: Colors.white,
                minimumSize: const Size(0, 36),
                padding: const EdgeInsets.symmetric(horizontal: 14),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              onPressed: _saving ? null : _save,
              icon: const Icon(Icons.check, size: 16),
              label: Text(_saving ? 'Saving' : 'Save'),
            ),
          ),
        ],
      ),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
          children: [
            // Profile Photo Card (Figma 94:35404)
            Container(
              padding: const EdgeInsets.all(14),
              decoration: context.hrx3dCard(radius: 16, tint: AppColors.brandTeal),
              child: Row(
                children: [
                  CircleAvatar(
                    radius: 26,
                    backgroundColor: _avatarBg(isDark),
                    child: Text(
                      u.initials,
                      style: TextStyle(
                        color: (_avatarPreset == 'Navy Slate' ||
                                _avatarPreset == 'Gold Reserve' ||
                                isDark)
                            ? Colors.white
                            : AppColors.brandTeal,
                        fontSize: 17,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Profile Photo',
                          style: TextStyle(
                            color: c.textPrimary,
                            fontSize: 14,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          _avatarPreset ?? 'PNG or JPG up to 5 MB',
                          style: TextStyle(color: c.textSecondary, fontSize: 12),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  OutlinedButton(
                    style: OutlinedButton.styleFrom(
                      backgroundColor: c.elevated,
                      foregroundColor: c.textPrimary,
                      side: BorderSide(color: c.border),
                      minimumSize: const Size(0, 38),
                      padding: const EdgeInsets.symmetric(horizontal: 14),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                    ),
                    onPressed: _openAvatarPicker,
                    child: const Text('Change'),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 18),

            const _FieldLabel('Full Name'),
            TextFormField(
              controller: _fullNameCtrl,
              decoration: fieldDecoration('Enter full name'),
              validator: (v) =>
                  (v == null || v.trim().isEmpty) ? 'Full name required' : null,
            ),
            const SizedBox(height: 14),

            const _FieldLabel('Role & Title'),
            TextFormField(
              controller: _jobTitleCtrl,
              decoration: fieldDecoration('Platform & Workspace Lead'),
            ),
            const SizedBox(height: 14),

            const _FieldLabel('Work Email'),
            TextFormField(
              initialValue: u.email,
              readOnly: true,
              style: TextStyle(color: c.textSecondary),
              decoration: fieldDecoration(
                'name@company.com',
                suffixIcon: Icon(Icons.lock_outline, size: 17, color: c.textSecondary),
              ),
            ),
            const SizedBox(height: 14),

            const _FieldLabel('Phone Number'),
            TextFormField(
              controller: _phoneCtrl,
              keyboardType: TextInputType.phone,
              decoration: fieldDecoration('+91 98490 42110'),
            ),
            const SizedBox(height: 14),

            Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const _FieldLabel('Department'),
                      TextFormField(
                        controller: _deptCtrl,
                        decoration: fieldDecoration('Platform Ops'),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const _FieldLabel('Location'),
                      TextFormField(
                        controller: _regionCtrl,
                        decoration: fieldDecoration('Hyderabad HQ'),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 14),

            const _FieldLabel('Bio'),
            TextFormField(
              controller: _bioCtrl,
              maxLines: 3,
              decoration: fieldDecoration(
                'Brief summary of your CRM governance role & workspace focus',
              ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: SafeArea(
        child: Container(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
          decoration: BoxDecoration(
            color: c.bg,
            border: Border(top: BorderSide(color: c.border.withValues(alpha: 0.7))),
          ),
          child: Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  style: OutlinedButton.styleFrom(
                    backgroundColor: c.card,
                    foregroundColor: c.textPrimary,
                    side: BorderSide(color: c.border),
                    minimumSize: const Size(0, 48),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                  ),
                  onPressed: _saving ? null : () => Navigator.of(context).pop(),
                  child: const Text('Cancel', style: TextStyle(fontWeight: FontWeight.w600)),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.brandTeal,
                    foregroundColor: Colors.white,
                    minimumSize: const Size(0, 48),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                  ),
                  onPressed: _saving ? null : _save,
                  child: Text(
                    _saving ? 'Saving...' : 'Save Changes',
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _FieldLabel extends StatelessWidget {
  final String text;

  const _FieldLabel(this.text);

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Text(
        text,
        style: TextStyle(
          color: c.textPrimary,
          fontSize: 12.5,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }
}

/// Figma node `94:34880` & `94:35028` — Settings (Mobile Dark & Light)
class SettingsScreen extends StatefulWidget {
  final AuthService authService;
  final bool isDarkMode;
  final VoidCallback onToggleTheme;

  const SettingsScreen({
    super.key,
    required this.authService,
    required this.isDarkMode,
    required this.onToggleTheme,
  });

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  bool _dealAlerts = true;
  bool _dailyDigest = false;
  String _language = 'English (IN)';
  String _timezone = 'IST (UTC+05:30)';

  Future<void> _openLanguageRegionPicker() async {
    final c = context.hrx;
    const options = <(String lang, String tz)>[
      ('English (IN)', 'IST (UTC+05:30)'),
      ('English (US)', 'EST (UTC-05:00)'),
      ('English (UK)', 'GMT (UTC+00:00)'),
      ('English (SG)', 'SGT (UTC+08:00)'),
    ];
    await showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (ctx) => Padding(
        padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text('Language & Region', style: Theme.of(ctx).textTheme.titleLarge),
            const SizedBox(height: 8),
            ...options.map(
              (opt) => ListTile(
                title: Text(opt.$1),
                subtitle: Text(opt.$2),
                trailing: (_language == opt.$1 && _timezone == opt.$2)
                    ? Icon(Icons.check_circle, color: c.accent)
                    : null,
                onTap: () {
                  setState(() {
                    _language = opt.$1;
                    _timezone = opt.$2;
                  });
                  Navigator.pop(ctx);
                },
              ),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _openActiveSessions(String location) async {
    final c = context.hrx;
    await showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (ctx) => Padding(
        padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text('Active Sessions', style: Theme.of(ctx).textTheme.titleLarge),
            const SizedBox(height: 10),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: c.card,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: c.border),
              ),
              child: Row(
                children: [
                  Icon(
                    Theme.of(context).platform == TargetPlatform.iOS
                        ? Icons.phone_iphone_rounded
                        : Icons.phone_android_rounded,
                    color: c.accent,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          Theme.of(context).platform == TargetPlatform.iOS
                              ? 'HRX CRM Mobile · Apple Keychain'
                              : 'HRX CRM Mobile · Android Keystore',
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                        Text(
                          'Active now · $location',
                          style: TextStyle(color: c.textSecondary, fontSize: 12),
                        ),
                      ],
                    ),
                  ),
                  const StatusBadge(label: 'Current'),
                ],
              ),
            ),
            const SizedBox(height: 14),
            OutlinedButton.icon(
              style: OutlinedButton.styleFrom(
                foregroundColor: AppColors.danger,
                side: const BorderSide(color: AppColors.danger),
              ),
              onPressed: () {
                Navigator.pop(ctx);
                Navigator.of(context).popUntil((r) => r.isFirst);
                widget.authService.logout();
              },
              icon: const Icon(Icons.logout, size: 18),
              label: const Text('Sign Out of Session'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _openChangePassword() async {
    final formKey = GlobalKey<FormState>();
    final currCtrl = TextEditingController();
    final newCtrl = TextEditingController();
    var saving = false;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModal) => Padding(
          padding: EdgeInsets.fromLTRB(
            16,
            4,
            16,
            MediaQuery.of(ctx).viewInsets.bottom + 20,
          ),
          child: Form(
            key: formKey,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text('Change Password', style: Theme.of(ctx).textTheme.titleLarge),
                const SizedBox(height: 12),
                TextFormField(
                  controller: currCtrl,
                  obscureText: true,
                  decoration: const InputDecoration(labelText: 'Current Password *'),
                  validator: (v) => (v == null || v.isEmpty) ? 'Required' : null,
                ),
                const SizedBox(height: 10),
                TextFormField(
                  controller: newCtrl,
                  obscureText: true,
                  decoration: const InputDecoration(
                    labelText: 'New Password (min 8 chars) *',
                  ),
                  validator: (v) =>
                      (v == null || v.length < 8) ? 'Minimum 8 characters' : null,
                ),
                const SizedBox(height: 14),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.brandTeal,
                    foregroundColor: Colors.white,
                  ),
                  onPressed: saving
                      ? null
                      : () async {
                          if (!formKey.currentState!.validate()) return;
                          setModal(() => saving = true);
                          try {
                            final msg = await widget.authService.changePassword(
                              currentPassword: currCtrl.text,
                              newPassword: newCtrl.text,
                            );
                            if (ctx.mounted) Navigator.pop(ctx);
                            if (mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(content: Text(msg)),
                              );
                            }
                          } on ApiException catch (e) {
                            setModal(() => saving = false);
                            if (ctx.mounted) {
                              ScaffoldMessenger.of(ctx).showSnackBar(
                                SnackBar(content: Text(e.message)),
                              );
                            }
                          }
                        },
                  child: Text(saving ? 'Updating...' : 'Update Password'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.authService,
      builder: (context, _) {
        final c = context.hrx;
        final isDark = Theme.of(context).brightness == Brightness.dark;
        final user = widget.authService.currentUser!;
        final role = CanonicalRoles.normalize(user.role);
        final locationLabel =
            (user.region != null && user.region!.trim().isNotEmpty)
                ? user.region!
                : 'Workspace';

        return Scaffold(
          appBar: AppBar(title: const Text('Settings')),
          body: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'ACCOUNT & APP PREFERENCES',
                          style: TextStyle(
                            color: c.accent,
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.55,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          'Settings',
                          style: Theme.of(context).textTheme.headlineSmall,
                        ),
                      ],
                    ),
                  ),
                  const StatusBadge(label: 'v4.2 OS'),
                ],
              ),
              const SizedBox(height: 12),

              // Account Summary Card with emerald Profile > pill (Figma 94:34880)
              Container(
                padding: const EdgeInsets.all(14),
                decoration: context.hrx3dCard(radius: 16, tint: AppColors.brandTeal),
                child: Row(
                  children: [
                    CircleAvatar(
                      radius: 22,
                      backgroundColor: isDark
                          ? const Color(0xFF0A5C4D)
                          : AppColors.brandTeal.withValues(alpha: 0.14),
                      child: Text(
                        user.initials,
                        style: TextStyle(
                          color: isDark
                              ? AppColors.brandMintBg
                              : AppColors.brandTeal,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            user.fullName,
                            style: TextStyle(
                              color: c.textPrimary,
                              fontWeight: FontWeight.w700,
                              fontSize: 14.5,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                          Text(
                            '$role · ${user.email}',
                            style: TextStyle(color: c.textSecondary, fontSize: 12),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 8),
                    FilledButton(
                      style: FilledButton.styleFrom(
                        backgroundColor: AppColors.brandTeal,
                        foregroundColor: Colors.white,
                        minimumSize: const Size(0, 36),
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                      onPressed: () {
                        if (Navigator.of(context).canPop()) {
                          Navigator.of(context).pop();
                        } else {
                          Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) => Scaffold(
                                appBar: AppBar(title: const Text('Profile')),
                                body: ProfileScreen(
                                  authService: widget.authService,
                                  isDarkMode: widget.isDarkMode,
                                  onToggleTheme: widget.onToggleTheme,
                                ),
                              ),
                            ),
                          );
                        }
                      },
                      child: const Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            'Profile',
                            style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600),
                          ),
                          SizedBox(width: 2),
                          Icon(Icons.chevron_right, size: 16),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),

              Text(
                'Appearance & Display',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              const SizedBox(height: 8),
              Material(
                color: c.card,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(16),
                  side: BorderSide(color: c.border),
                ),
                clipBehavior: Clip.antiAlias,
                child: Column(
                  children: [
                    SwitchListTile(
                      secondary: Icon(Icons.dark_mode_outlined, color: c.accent),
                      title: const Text('Dark Theme'),
                      subtitle: const Text('High-contrast navy surface'),
                      value: widget.isDarkMode,
                      onChanged: (_) => widget.onToggleTheme(),
                    ),
                    const Divider(height: 1),
                    ListTile(
                      leading: Icon(Icons.language_outlined, color: c.accent),
                      title: const Text('Language & Region'),
                      subtitle: Text('$_language · $_timezone'),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: _openLanguageRegionPicker,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),

              Text(
                'Notifications',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              const SizedBox(height: 8),
              Material(
                color: c.card,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(16),
                  side: BorderSide(color: c.border),
                ),
                clipBehavior: Clip.antiAlias,
                child: Column(
                  children: [
                    SwitchListTile(
                      secondary: Icon(Icons.notifications_active_outlined, color: c.accent),
                      title: const Text('Deal & SLA Alerts'),
                      subtitle: const Text('Instant push for urgent tickets'),
                      value: _dealAlerts,
                      onChanged: (v) => setState(() => _dealAlerts = v),
                    ),
                    const Divider(height: 1),
                    SwitchListTile(
                      secondary: Icon(Icons.mail_outline, color: c.goldText),
                      title: const Text('Daily Digest Email'),
                      subtitle: const Text('08:30 AM executive summary'),
                      value: _dailyDigest,
                      onChanged: (v) => setState(() => _dailyDigest = v),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),

              Text(
                'Security & Privacy',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              const SizedBox(height: 8),
              Material(
                color: c.card,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(16),
                  side: BorderSide(color: c.border),
                ),
                clipBehavior: Clip.antiAlias,
                child: Column(
                  children: [
                    ListTile(
                      leading: Icon(Icons.shield_outlined, color: c.accent),
                      title: const Text('Two-Factor Auth (2FA)'),
                      subtitle: const Text('Email OTP challenge enforced'),
                      trailing: const StatusBadge(label: 'Enforced'),
                    ),
                    const Divider(height: 1),
                    ListTile(
                      leading: Icon(Icons.devices_outlined, color: c.textSecondary),
                      title: const Text('Active Sessions'),
                      subtitle: Text('Current device signed in · $locationLabel'),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: () => _openActiveSessions(locationLabel),
                    ),
                    const Divider(height: 1),
                    ListTile(
                      leading: Icon(Icons.lock_reset, color: c.textSecondary),
                      title: const Text('Change Password'),
                      subtitle: const Text('Update your workspace credentials'),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: _openChangePassword,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),

              ElevatedButton.icon(
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.dangerDarkContainer,
                  foregroundColor: Colors.white,
                  minimumSize: const Size(double.infinity, 48),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
                onPressed: () {
                  Navigator.of(context).popUntil((r) => r.isFirst);
                  widget.authService.logout();
                },
                icon: const Icon(Icons.logout, size: 18),
                label: const Text(
                  'Sign Out of All Devices',
                  style: TextStyle(fontWeight: FontWeight.w700),
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}
