import 'package:flutter/foundation.dart';

import '../../core/network/api_client.dart';
import '../../data/models/user_model.dart';
import '../storage/secure_storage_service.dart';

class LoginResult {
  final bool success;
  final bool requiresOtp;
  final String? challengeId;
  final String? maskedEmail;
  final String? message;

  const LoginResult({
    required this.success,
    this.requiresOtp = false,
    this.challengeId,
    this.maskedEmail,
    this.message,
  });
}

class AuthService extends ChangeNotifier {
  final ApiClient apiClient;
  final SecureStorageService storage;

  UserModel? _currentUser;
  bool _isLoading = false;
  bool _isInitialized = false;
  bool _isDarkMode = false;

  AuthService({required this.apiClient, required this.storage}) {
    apiClient.onUnauthorized = _handleUnauthorized;
  }

  UserModel? get currentUser => _currentUser;
  bool get isAuthenticated => _currentUser != null && (apiClient.authToken?.isNotEmpty ?? false);
  bool get isLoading => _isLoading;
  bool get isInitialized => _isInitialized;
  bool get isDarkMode => _isDarkMode;

  Future<void> init() async {
    _isDarkMode = await storage.readThemePreference();
    final session = await storage.readSession();
    if (session.token != null && session.user != null) {
      apiClient.setAuthToken(session.token);
      _currentUser = UserModel.fromJson(session.user!);
      try {
        final me = await apiClient.get('/api/v1/auth/me');
        if (me['user'] is Map<String, dynamic>) {
          _currentUser = UserModel.fromJson(me['user'] as Map<String, dynamic>);
          await storage.saveSession(token: session.token!, userJson: _currentUser!.toJson());
        }
      } catch (_) {
        // Keep cached session if offline; 401 triggers _handleUnauthorized
      }
    }
    _isInitialized = true;
    notifyListeners();
  }

  Future<void> toggleTheme() async {
    _isDarkMode = !_isDarkMode;
    await storage.saveThemePreference(_isDarkMode);
    notifyListeners();
  }

  Future<void> setDarkMode(bool value) async {
    if (_isDarkMode == value) return;
    _isDarkMode = value;
    await storage.saveThemePreference(_isDarkMode);
    notifyListeners();
  }

  Future<LoginResult> login({required String identifier, required String password}) async {
    _isLoading = true;
    notifyListeners();
    try {
      final res = await apiClient.post('/api/v1/auth/login', body: {
        'identifier': identifier.trim(),
        'email': identifier.trim(),
        'password': password,
      });

      if (res['requiresOtp'] == true) {
        return LoginResult(
          success: true,
          requiresOtp: true,
          challengeId: res['challengeId']?.toString(),
          maskedEmail: res['maskedEmail']?.toString(),
          message: res['message']?.toString(),
        );
      }

      final token = res['token']?.toString();
      final userMap = res['user'] as Map<String, dynamic>?;
      if (token != null && userMap != null) {
        apiClient.setAuthToken(token);
        _currentUser = UserModel.fromJson(userMap);
        await storage.saveSession(token: token, userJson: _currentUser!.toJson());
        notifyListeners();
        return const LoginResult(success: true);
      }
      return LoginResult(success: false, message: res['message']?.toString() ?? 'Login failed');
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<LoginResult> register({
    required String firstName,
    required String lastName,
    required String companyName,
    required String domain,
    required String email,
    required String password,
    String? phone,
    String? role,
  }) async {
    _isLoading = true;
    notifyListeners();
    try {
      final res = await apiClient.post('/api/v1/auth/register', body: {
        'firstName': firstName.trim(),
        'lastName': lastName.trim(),
        'name': '${firstName.trim()} ${lastName.trim()}'.trim(),
        'companyName': companyName.trim(),
        'organizationName': companyName.trim(),
        'domain': domain.trim(),
        'email': email.trim(),
        'password': password,
        if (phone != null && phone.trim().isNotEmpty) 'phone': phone.trim(),
        if (role != null && role.trim().isNotEmpty) 'role': role.trim(),
      });

      final token = res['token']?.toString();
      final userMap = res['user'] as Map<String, dynamic>?;
      if (token != null && userMap != null) {
        apiClient.setAuthToken(token);
        _currentUser = UserModel.fromJson(userMap);
        await storage.saveSession(token: token, userJson: _currentUser!.toJson());
        notifyListeners();
      }
      return LoginResult(
        success: res['success'] == true || token != null,
        requiresOtp: res['requiresOtp'] == true,
        challengeId: res['challengeId']?.toString(),
        maskedEmail: res['maskedEmail']?.toString(),
        message: res['message']?.toString() ?? 'Account registered successfully.',
      );
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> verifyOtp({required String challengeId, required String otp}) async {
    _isLoading = true;
    notifyListeners();
    try {
      final res = await apiClient.post('/api/v1/auth/otp/verify', body: {
        'challengeId': challengeId,
        'otp': otp.trim(),
      });
      final token = res['token']?.toString();
      final userMap = res['user'] as Map<String, dynamic>?;
      if (token != null && userMap != null) {
        apiClient.setAuthToken(token);
        _currentUser = UserModel.fromJson(userMap);
        await storage.saveSession(token: token, userJson: _currentUser!.toJson());
      }
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> resendOtp({required String challengeId}) async {
    await apiClient.post('/api/v1/auth/otp/resend', body: {'challengeId': challengeId});
  }

  Future<String> forgotPassword({required String email}) async {
    final res = await apiClient.post('/api/v1/auth/forgot-password', body: {'email': email.trim()});
    return res['message']?.toString() ?? 'If the email exists, a reset link has been sent.';
  }

  Future<String> resetPassword({
    required String token,
    required String newPassword,
  }) async {
    final res = await apiClient.post('/api/v1/auth/reset-password', body: {
      'token': token.trim(),
      'password': newPassword,
      'newPassword': newPassword,
    });
    return res['message']?.toString() ?? 'Password reset successfully.';
  }

  Future<String> changePassword({
    required String currentPassword,
    required String newPassword,
  }) async {
    final res = await apiClient.post('/api/v1/auth/change-password', body: {
      'currentPassword': currentPassword,
      'newPassword': newPassword,
    });
    return res['message']?.toString() ?? 'Password updated successfully.';
  }

  Future<void> updateProfile({
    required String firstName,
    required String lastName,
    String? phone,
    String? department,
    String? region,
    String? profilePicture,
    String? bio,
    String? jobTitle,
  }) async {
    final res = await apiClient.put('/api/v1/auth/profile', body: {
      'firstName': firstName.trim(),
      'lastName': lastName.trim(),
      'name': '${firstName.trim()} ${lastName.trim()}'.trim(),
      if (phone != null) 'phone': phone.trim(),
      if (department != null) 'department': department.trim(),
      if (region != null) 'region': region.trim(),
      'profilePicture': ?profilePicture,
    });
    if (res['user'] is Map<String, dynamic>) {
      final serverUser = UserModel.fromJson(res['user'] as Map<String, dynamic>);
      _currentUser = serverUser.copyWith(
        department: department?.trim().isNotEmpty == true ? department!.trim() : serverUser.department,
        region: region?.trim().isNotEmpty == true ? region!.trim() : serverUser.region,
        bio: bio?.trim().isNotEmpty == true ? bio!.trim() : _currentUser?.bio,
        jobTitle: jobTitle?.trim().isNotEmpty == true ? jobTitle!.trim() : _currentUser?.jobTitle,
      );
      if (apiClient.authToken != null) {
        await storage.saveSession(token: apiClient.authToken!, userJson: _currentUser!.toJson());
      }
      notifyListeners();
    } else if (_currentUser != null) {
      _currentUser = _currentUser!.copyWith(
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone?.trim(),
        department: department?.trim(),
        region: region?.trim(),
        bio: bio?.trim(),
        jobTitle: jobTitle?.trim(),
      );
      if (apiClient.authToken != null) {
        await storage.saveSession(token: apiClient.authToken!, userJson: _currentUser!.toJson());
      }
      notifyListeners();
    }
  }

  Future<void> logout() async {
    try {
      await apiClient.post('/api/v1/auth/logout');
    } catch (_) {}
    await _handleUnauthorized();
  }

  Future<void> _handleUnauthorized() async {
    apiClient.setAuthToken(null);
    _currentUser = null;
    await storage.clearSession();
    notifyListeners();
  }
}
