import 'dart:convert';

import 'package:flutter/services.dart';

/// Encrypted session storage backed by Android Keystore AES-GCM (`MainActivity.kt`)
/// with an isolated in-memory fallback for widget tests and non-Android hosts.
/// Never writes sensitive tokens to world-readable temp directories.
class SecureStorageService {
  static const MethodChannel _channel = MethodChannel('com.hrxtech.hrx_crm/secure_storage');
  static const String _sessionKey = 'hrx_crm_auth_session_v1';

  String? _memoryToken;
  String? _memoryUserJson;
  bool _darkThemePreference = false;

  Future<void> saveSession({required String token, required Map<String, dynamic> userJson}) async {
    _memoryToken = token;
    _memoryUserJson = jsonEncode(userJson);
    final payload = jsonEncode({'token': token, 'user': userJson});
    try {
      await _channel.invokeMethod('write', {'key': _sessionKey, 'value': payload});
    } on MissingPluginException {
      // Headless widget test or host without native channel: keep strictly in-memory.
    } catch (_) {
      // Keep in-memory session if platform keystore temporarily unavailable.
    }
  }

  Future<({String? token, Map<String, dynamic>? user})> readSession() async {
    if (_memoryToken != null && _memoryUserJson != null) {
      return (token: _memoryToken, user: jsonDecode(_memoryUserJson!) as Map<String, dynamic>);
    }
    try {
      final raw = await _channel.invokeMethod<String>('read', {'key': _sessionKey});
      if (raw != null && raw.isNotEmpty) {
        final decoded = jsonDecode(raw) as Map<String, dynamic>;
        _memoryToken = decoded['token']?.toString();
        final user = decoded['user'] as Map<String, dynamic>?;
        if (user != null) _memoryUserJson = jsonEncode(user);
        return (token: _memoryToken, user: user);
      }
    } on MissingPluginException {
      // Headless test environment
    } catch (_) {
      // Corrupt or unreadable encrypted blob — treat as signed out.
    }
    return (token: null, user: null);
  }

  Future<void> clearSession() async {
    _memoryToken = null;
    _memoryUserJson = null;
    try {
      await _channel.invokeMethod('delete', {'key': _sessionKey});
    } on MissingPluginException {
      // Ignore in test environment
    } catch (_) {}
  }

  Future<void> saveThemePreference(bool isDark) async {
    _darkThemePreference = isDark;
    try {
      await _channel.invokeMethod('write', {'key': 'hrx_theme_dark', 'value': isDark ? '1' : '0'});
    } catch (_) {}
  }

  Future<bool> readThemePreference() async {
    try {
      final val = await _channel.invokeMethod<String>('read', {'key': 'hrx_theme_dark'});
      if (val != null) {
        _darkThemePreference = val == '1';
      }
    } catch (_) {}
    return _darkThemePreference;
  }
}
