import 'package:flutter/material.dart';

import 'core/config/app_config.dart';
import 'core/network/api_client.dart';
import 'core/theme/app_theme.dart';
import 'features/public/landing_screen.dart';
import 'navigation/app_shell.dart';
import 'services/api/crm_api_service.dart';
import 'services/authentication/auth_service.dart';
import 'services/storage/secure_storage_service.dart';

class HrxCrmApp extends StatefulWidget {
  final AuthService? authServiceOverride;
  final CrmApiService? crmApiOverride;

  const HrxCrmApp({
    super.key,
    this.authServiceOverride,
    this.crmApiOverride,
  });

  @override
  State<HrxCrmApp> createState() => _HrxCrmAppState();
}

class _HrxCrmAppState extends State<HrxCrmApp> {
  late final ApiClient _apiClient;
  late final AuthService _authService;
  late final CrmApiService _crmApi;

  @override
  void initState() {
    super.initState();
    _apiClient = ApiClient();
    _authService = widget.authServiceOverride ??
        AuthService(apiClient: _apiClient, storage: SecureStorageService());
    _crmApi = widget.crmApiOverride ?? CrmApiService(_apiClient);
    _authService.addListener(_onAuthChanged);
    if (!_authService.isInitialized) {
      _authService.init();
    }
  }

  void _onAuthChanged() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    _authService.removeListener(_onAuthChanged);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isDark = _authService.isDarkMode;
    return MaterialApp(
      title: AppConfig.appName,
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      darkTheme: AppTheme.darkTheme,
      themeMode: isDark ? ThemeMode.dark : ThemeMode.light,
      home: !_authService.isInitialized
          ? const Scaffold(body: Center(child: CircularProgressIndicator()))
          : _authService.isAuthenticated
              ? AppShell(
                  authService: _authService,
                  crmApi: _crmApi,
                  isDarkMode: isDark,
                  onToggleTheme: () => _authService.toggleTheme(),
                )
              : LandingScreen(authService: _authService),
    );
  }
}
