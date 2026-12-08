import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import '../config/app_config.dart';

class ApiException implements Exception {
  final int statusCode;
  final String message;
  final String? code;
  final Map<String, String> fieldErrors;

  ApiException({
    required this.statusCode,
    required this.message,
    this.code,
    this.fieldErrors = const {},
  });

  bool get isUnauthorized => statusCode == 401;
  bool get isForbidden => statusCode == 403;

  @override
  String toString() => 'ApiException($statusCode): $message';
}

class ApiClient {
  final HttpClient _httpClient;
  final String? baseUrlOverride;
  String? _authToken;
  void Function()? onUnauthorized;

  ApiClient({HttpClient? httpClient, this.baseUrlOverride})
      : _httpClient = httpClient ?? HttpClient() {
    _httpClient.connectionTimeout = AppConfig.connectTimeout;
  }

  void setAuthToken(String? token) {
    _authToken = token;
  }

  String? get authToken => _authToken;

  Uri _buildUri(String path, {Map<String, String>? query}) {
    final effectiveBase = baseUrlOverride ?? AppConfig.apiBaseUrl;
    final base = effectiveBase.endsWith('/')
        ? effectiveBase.substring(0, effectiveBase.length - 1)
        : effectiveBase;
    final normalizedPath = path.startsWith('/') ? path : '/$path';
    return Uri.parse('$base$normalizedPath').replace(
      queryParameters: query != null && query.isNotEmpty ? query : null,
    );
  }

  Future<Map<String, dynamic>> get(
    String path, {
    Map<String, String>? query,
    Map<String, String>? headers,
  }) =>
      _request('GET', path, query: query, extraHeaders: headers);

  Future<Map<String, dynamic>> post(
    String path, {
    Map<String, dynamic>? body,
    Map<String, String>? headers,
  }) =>
      _request('POST', path, body: body, extraHeaders: headers);

  Future<Map<String, dynamic>> put(
    String path, {
    Map<String, dynamic>? body,
    Map<String, String>? headers,
  }) =>
      _request('PUT', path, body: body, extraHeaders: headers);

  Future<Map<String, dynamic>> patch(
    String path, {
    Map<String, dynamic>? body,
    Map<String, String>? headers,
  }) =>
      _request('PATCH', path, body: body, extraHeaders: headers);

  Future<Map<String, dynamic>> delete(
    String path, {
    Map<String, String>? headers,
  }) =>
      _request('DELETE', path, extraHeaders: headers);

  Future<Uint8List> getBytes(String path, {Map<String, String>? query}) async {
    final uri = _buildUri(path, query: query);
    try {
      final request = await _httpClient.openUrl('GET', uri).timeout(AppConfig.connectTimeout);
      if (_authToken != null && _authToken!.isNotEmpty) {
        request.headers.set(HttpHeaders.authorizationHeader, 'Bearer $_authToken');
      }
      final response = await request.close().timeout(AppConfig.receiveTimeout);
      if (response.statusCode == 401) {
        onUnauthorized?.call();
      }
      final bytes = await response.fold<BytesBuilder>(BytesBuilder(), (b, d) => b..add(d));
      if (response.statusCode < 200 || response.statusCode >= 300) {
        throw ApiException(statusCode: response.statusCode, message: 'Download failed (${response.statusCode})');
      }
      return bytes.toBytes();
    } on TimeoutException {
      throw ApiException(statusCode: 408, message: 'Download timed out. Please try again.');
    } on SocketException {
      throw ApiException(statusCode: 503, message: 'Network unavailable. Check your connection.');
    }
  }

  Future<Map<String, dynamic>> _request(
    String method,
    String path, {
    Map<String, String>? query,
    Map<String, dynamic>? body,
    Map<String, String>? extraHeaders,
  }) async {
    final uri = _buildUri(path, query: query);

    try {
      final request = await _httpClient
          .openUrl(method, uri)
          .timeout(AppConfig.connectTimeout);
      request.headers.set(HttpHeaders.acceptHeader, 'application/json');
      request.headers.set(HttpHeaders.contentTypeHeader, 'application/json; charset=utf-8');
      if (_authToken != null && _authToken!.isNotEmpty) {
        request.headers.set(HttpHeaders.authorizationHeader, 'Bearer $_authToken');
      }
      if (extraHeaders != null) {
        extraHeaders.forEach((k, v) => request.headers.set(k, v));
      }
      if (body != null) {
        request.write(jsonEncode(body));
      }

      final response = await request.close().timeout(AppConfig.receiveTimeout);
      final rawBody = await response.transform(utf8.decoder).join();
      Map<String, dynamic> decoded = {};
      if (rawBody.isNotEmpty) {
        try {
          final parsed = jsonDecode(rawBody);
          if (parsed is Map<String, dynamic>) {
            decoded = parsed;
          } else {
            decoded = {'data': parsed};
          }
        } catch (_) {
          decoded = {'message': rawBody};
        }
      }

      if (response.statusCode == 401) {
        onUnauthorized?.call();
      }

      if (response.statusCode < 200 || response.statusCode >= 300) {
        final msg = (decoded['message'] ?? decoded['error'] ?? 'Request failed (${response.statusCode})').toString();
        final fieldErrors = <String, String>{};
        if (decoded['errors'] is Map) {
          (decoded['errors'] as Map).forEach((k, v) {
            fieldErrors[k.toString()] = v.toString();
          });
        }
        throw ApiException(
          statusCode: response.statusCode,
          message: msg,
          code: decoded['code']?.toString(),
          fieldErrors: fieldErrors,
        );
      }
      return decoded;
    } on TimeoutException {
      throw ApiException(statusCode: 408, message: 'Request timed out. Please try again.');
    } on SocketException {
      throw ApiException(statusCode: 503, message: 'Network unavailable. Check your connection.');
    }
  }
}
