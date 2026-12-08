import 'package:flutter/foundation.dart';

class AppConfig {
  static const String appName = 'HRX Tech Solutions CRM';
  static const String appSubtitle = 'TENANTHRX Enterprise';

  static const String env = String.fromEnvironment('APP_ENV', defaultValue: 'prod');

  static const String _devAndroidEmulatorUrl = 'http://10.0.2.2:5000';
  static const String _devIosSimulatorUrl = 'http://127.0.0.1:5000';
  static const String _prodUrl = 'https://crm-banagram-backend.onrender.com';

  static String get apiBaseUrl {
    const override = String.fromEnvironment('API_BASE_URL', defaultValue: '');
    if (override.isNotEmpty) return override;
    if (env == 'dev') {
      return !kIsWeb && defaultTargetPlatform == TargetPlatform.iOS
          ? _devIosSimulatorUrl
          : _devAndroidEmulatorUrl;
    }
    return _prodUrl;
  }

  static const Duration connectTimeout = Duration(seconds: 15);
  static const Duration receiveTimeout = Duration(seconds: 25);
}
