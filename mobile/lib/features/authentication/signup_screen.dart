import 'package:flutter/material.dart';

import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../services/authentication/auth_service.dart';
import 'auth_shared.dart';
import 'otp_verification_screen.dart';

/// Figma node `71:66` — Signup / Organization Registration Screen
class SignupScreen extends StatefulWidget {
  final AuthService authService;

  const SignupScreen({super.key, required this.authService});

  @override
  State<SignupScreen> createState() => _SignupScreenState();
}

class _SignupScreenState extends State<SignupScreen> {
  final _formKey = GlobalKey<FormState>();
  final _firstCtrl = TextEditingController();
  final _lastCtrl = TextEditingController();
  final _companyCtrl = TextEditingController();
  final _domainCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  final _confirmCtrl = TextEditingController();
  bool _obscurePassword = true;
  bool _obscureConfirm = true;
  bool _emailValid = false;
  bool _agreed = true;
  String? _error;

  @override
  void dispose() {
    _firstCtrl.dispose();
    _lastCtrl.dispose();
    _companyCtrl.dispose();
    _domainCtrl.dispose();
    _emailCtrl.dispose();
    _phoneCtrl.dispose();
    _passwordCtrl.dispose();
    _confirmCtrl.dispose();
    super.dispose();
  }

  void _onEmailChanged(String value) {
    final trimmed = value.trim();
    final valid = RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(trimmed);
    if (valid != _emailValid) {
      setState(() => _emailValid = valid);
    }
  }

  Future<void> _submit() async {
    setState(() => _error = null);
    if (!_formKey.currentState!.validate()) return;
    try {
      final res = await widget.authService.register(
        firstName: _firstCtrl.text,
        lastName: _lastCtrl.text,
        companyName: _companyCtrl.text,
        domain: _domainCtrl.text,
        email: _emailCtrl.text,
        password: _passwordCtrl.text,
        phone: _phoneCtrl.text,
      );
      if (!mounted) return;
      if (res.requiresOtp && res.challengeId != null) {
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(
            builder: (_) => OtpVerificationScreen(
              authService: widget.authService,
              challengeId: res.challengeId!,
              maskedEmail: res.maskedEmail ?? _emailCtrl.text.trim(),
            ),
          ),
        );
      } else if (res.success && widget.authService.isAuthenticated) {
        Navigator.of(context).popUntil((r) => r.isFirst);
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(res.message ?? 'Workspace created! Please sign in.')),
        );
        Navigator.of(context).pop();
      }
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = 'Registration failed. Please verify your details.');
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final busy = widget.authService.isLoading;
    final primaryBtnBg = context.isDarkMode ? AppColors.brandTeal : AppColors.brandNavy;

    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(16, 18, 16, 24),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 448),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  AuthBrandHeader(onBack: () => Navigator.of(context).pop()),
                  const SizedBox(height: 16),
                  const AuthHeroFrame(height: 196),
                  const SizedBox(height: 16),
                  Text(
                    'Create Account',
                    style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                          fontWeight: FontWeight.w700,
                          letterSpacing: -0.35,
                        ),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'to access CRM and set up your organization',
                    style: TextStyle(color: c.textSecondary, fontSize: 13.5),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 16),
                  Container(
                    padding: const EdgeInsets.all(18),
                    decoration: context.hrx3dCard(radius: 16),
                    child: Form(
                      key: _formKey,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          if (_error != null) ...[
                            Container(
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                color: AppColors.danger.withValues(alpha: 0.1),
                                borderRadius: BorderRadius.circular(10),
                                border: Border.all(
                                  color: AppColors.danger.withValues(alpha: 0.4),
                                ),
                              ),
                              child: Text(
                                _error!,
                                style: const TextStyle(color: AppColors.danger, fontSize: 13),
                              ),
                            ),
                            const SizedBox(height: 12),
                          ],
                          Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Expanded(
                                child: AuthFieldGroup(
                                  label: 'First Name',
                                  child: TextFormField(
                                    controller: _firstCtrl,
                                    textInputAction: TextInputAction.next,
                                    decoration: authFieldDecoration(
                                      context,
                                      hintText: 'First Name',
                                    ),
                                    validator: (v) =>
                                        (v == null || v.trim().isEmpty) ? 'Required' : null,
                                  ),
                                ),
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: AuthFieldGroup(
                                  label: 'Last Name',
                                  child: TextFormField(
                                    controller: _lastCtrl,
                                    textInputAction: TextInputAction.next,
                                    decoration: authFieldDecoration(
                                      context,
                                      hintText: 'Last Name',
                                    ),
                                    validator: (v) =>
                                        (v == null || v.trim().isEmpty) ? 'Required' : null,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 12),
                          AuthFieldGroup(
                            label: 'Company Name',
                            child: TextFormField(
                              controller: _companyCtrl,
                              textInputAction: TextInputAction.next,
                              decoration: authFieldDecoration(
                                context,
                                hintText: 'Company Name',
                                suffixIcon: Icon(
                                  Icons.business_outlined,
                                  size: 18,
                                  color: c.textSecondary,
                                ),
                              ),
                              validator: (v) =>
                                  (v == null || v.trim().isEmpty) ? 'Company is required' : null,
                            ),
                          ),
                          const SizedBox(height: 12),
                          AuthFieldGroup(
                            label: 'Organization Domain',
                            child: TextFormField(
                              controller: _domainCtrl,
                              textInputAction: TextInputAction.next,
                              decoration: authFieldDecoration(
                                context,
                                hintText: 'Domain (e.g. acme.com)',
                                suffixIcon: Icon(
                                  Icons.language_outlined,
                                  size: 18,
                                  color: c.textSecondary,
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(height: 12),
                          AuthFieldGroup(
                            label: 'Corporate Email',
                            child: TextFormField(
                              controller: _emailCtrl,
                              keyboardType: TextInputType.emailAddress,
                              textInputAction: TextInputAction.next,
                              onChanged: _onEmailChanged,
                              decoration: authFieldDecoration(
                                context,
                                hintText: 'Corporate Email',
                                suffixIcon: Icon(
                                  _emailValid
                                      ? Icons.check_circle_outline
                                      : Icons.mail_outline,
                                  size: 18,
                                  color: _emailValid ? c.accent : c.textSecondary,
                                ),
                              ),
                              validator: (v) =>
                                  (v == null || !v.contains('@')) ? 'Valid email required' : null,
                            ),
                          ),
                          const SizedBox(height: 12),
                          AuthFieldGroup(
                            label: 'Phone (Optional)',
                            child: TextFormField(
                              controller: _phoneCtrl,
                              keyboardType: TextInputType.phone,
                              textInputAction: TextInputAction.next,
                              decoration: authFieldDecoration(
                                context,
                                hintText: '+91 98490 42110',
                                suffixIcon: Icon(
                                  Icons.phone_outlined,
                                  size: 18,
                                  color: c.textSecondary,
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(height: 12),
                          AuthFieldGroup(
                            label: 'Password',
                            child: TextFormField(
                              controller: _passwordCtrl,
                              obscureText: _obscurePassword,
                              textInputAction: TextInputAction.next,
                              decoration: authFieldDecoration(
                                context,
                                hintText: 'Password',
                                suffixIcon: IconButton(
                                  icon: Icon(
                                    _obscurePassword
                                        ? Icons.visibility_outlined
                                        : Icons.visibility_off_outlined,
                                    size: 18,
                                    color: c.textSecondary,
                                  ),
                                  onPressed: () =>
                                      setState(() => _obscurePassword = !_obscurePassword),
                                ),
                              ),
                              validator: (v) =>
                                  (v == null || v.length < 8) ? 'Min 8 characters required' : null,
                            ),
                          ),
                          const SizedBox(height: 12),
                          AuthFieldGroup(
                            label: 'Confirm Password',
                            child: TextFormField(
                              controller: _confirmCtrl,
                              obscureText: _obscureConfirm,
                              textInputAction: TextInputAction.done,
                              decoration: authFieldDecoration(
                                context,
                                hintText: 'Confirm Password',
                                suffixIcon: IconButton(
                                  icon: Icon(
                                    _obscureConfirm
                                        ? Icons.visibility_outlined
                                        : Icons.visibility_off_outlined,
                                    size: 18,
                                    color: c.textSecondary,
                                  ),
                                  onPressed: () =>
                                      setState(() => _obscureConfirm = !_obscureConfirm),
                                ),
                              ),
                              validator: (v) {
                                if (v != null && v.isNotEmpty && v != _passwordCtrl.text) {
                                  return 'Passwords do not match';
                                }
                                return null;
                              },
                            ),
                          ),
                          const SizedBox(height: 12),
                          InkWell(
                            borderRadius: BorderRadius.circular(8),
                            onTap: () => setState(() => _agreed = !_agreed),
                            child: Padding(
                              padding: const EdgeInsets.symmetric(vertical: 4),
                              child: Row(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Padding(
                                    padding: const EdgeInsets.only(top: 1),
                                    child: SizedBox(
                                      width: 20,
                                      height: 20,
                                      child: Checkbox(
                                        value: _agreed,
                                        materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
                                        activeColor: AppColors.brandTeal,
                                        shape: const CircleBorder(),
                                        onChanged: (v) => setState(() => _agreed = v ?? true),
                                      ),
                                    ),
                                  ),
                                  const SizedBox(width: 9),
                                  Expanded(
                                    child: Text.rich(
                                      TextSpan(
                                        style: TextStyle(
                                          color: c.textSecondary,
                                          fontSize: 12,
                                          height: 1.4,
                                        ),
                                        children: [
                                          const TextSpan(text: 'I agree to the Tenant CRM '),
                                          TextSpan(
                                            text: 'Master Services Agreement',
                                            style: TextStyle(
                                              color: c.accent,
                                              fontWeight: FontWeight.w600,
                                            ),
                                          ),
                                          const TextSpan(text: ' and '),
                                          TextSpan(
                                            text: 'Privacy Policy',
                                            style: TextStyle(
                                              color: c.accent,
                                              fontWeight: FontWeight.w600,
                                            ),
                                          ),
                                          const TextSpan(text: '.'),
                                        ],
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                          const SizedBox(height: 14),
                          ElevatedButton(
                            style: ElevatedButton.styleFrom(
                              backgroundColor: primaryBtnBg,
                              foregroundColor: Colors.white,
                              minimumSize: const Size(double.infinity, 48),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(10),
                              ),
                            ),
                            onPressed: (busy || !_agreed) ? null : _submit,
                            child: busy
                                ? const SizedBox(
                                    height: 20,
                                    width: 20,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                      color: Colors.white,
                                    ),
                                  )
                                : const Text(
                                    'Create Workspace',
                                    style: TextStyle(
                                      fontSize: 14.5,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                          ),
                          const SizedBox(height: 14),
                          const Divider(height: 1),
                          const SizedBox(height: 12),
                          Wrap(
                            alignment: WrapAlignment.center,
                            crossAxisAlignment: WrapCrossAlignment.center,
                            spacing: 4,
                            children: [
                              Text(
                                'Already have an account?',
                                style: TextStyle(color: c.textSecondary, fontSize: 13),
                              ),
                              InkWell(
                                borderRadius: BorderRadius.circular(6),
                                onTap: () => Navigator.of(context).pop(),
                                child: Padding(
                                  padding: const EdgeInsets.symmetric(horizontal: 2, vertical: 2),
                                  child: Text(
                                    'Sign in now',
                                    style: TextStyle(
                                      color: c.accent,
                                      fontSize: 13,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 20),
                  Text(
                    'HRX Tech Solutions • Multi-Tenant Enterprise CRM',
                    style: TextStyle(color: c.textSecondary, fontSize: 12.5),
                    textAlign: TextAlign.center,
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
