import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:hrx_crm/core/network/api_client.dart';
import 'package:hrx_crm/services/api/crm_api_service.dart';
import 'package:hrx_crm/services/authentication/auth_service.dart';
import 'package:hrx_crm/services/storage/secure_storage_service.dart';

class _CapturedRequest {
  final String method;
  final String path;
  final Map<String, String> headers;
  final Map<String, dynamic>? body;

  _CapturedRequest(this.method, this.path, this.headers, this.body);
}

class _StubHttpServer {
  late HttpServer _server;
  final List<_CapturedRequest> requests = [];
  (int status, Map<String, dynamic> body) Function(
      String method, String path, Map<String, String> headers, Map<String, dynamic>? body)? handler;

  Future<String> start() async {
    _server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
    _server.listen((HttpRequest req) async {
      final bodyText = await utf8.decoder.bind(req).join();
      final headers = <String, String>{};
      req.headers.forEach((name, values) => headers[name.toLowerCase()] = values.join(','));
      Map<String, dynamic>? parsedBody;
      if (bodyText.isNotEmpty) {
        parsedBody = jsonDecode(bodyText) as Map<String, dynamic>?;
      }
      requests.add(_CapturedRequest(req.method, req.uri.path, headers, parsedBody));

      final res = handler?.call(req.method, req.uri.path, headers, parsedBody) ?? (200, {'success': true});
      req.response.statusCode = res.$1;
      req.response.headers.contentType = ContentType.json;
      req.response.write(jsonEncode(res.$2));
      await req.response.close();
    });
    return 'http://127.0.0.1:${_server.port}';
  }

  Future<void> stop() => _server.close(force: true);
}

void main() {
  group('End-to-End HTTP API Client, Auth & CRUD Integration', () {
    test('Auth login -> 2FA OTP -> Leads CRUD -> Pipeline Move -> Invoice Pay -> 401 Expiry', () async {
      final server = _StubHttpServer();
      final baseUrl = await server.start();
      addTearDown(server.stop);

      server.handler = (method, path, headers, body) {
        if (path == '/api/v1/auth/login' && method == 'POST') {
          return (
            200,
            {
              'requiresOtp': true,
              'challengeId': 'ch-101',
              'maskedEmail': 'ko******@gmail.com',
            },
          );
        }
        if (path == '/api/v1/auth/otp/verify' && method == 'POST') {
          return (
            200,
            {
              'token': 'jwt-real-token',
              'user': {
                'id': 'u-se-1',
                'email': 'se@hrx.com',
                'firstName': 'Lokesh',
                'lastName': 'Exec',
                'role': 'Sales Executive',
              },
            },
          );
        }
        if (path == '/api/v1/leads' && method == 'GET') {
          if (headers['authorization'] != 'Bearer jwt-real-token') {
            return (401, {'success': false, 'message': 'Unauthorized'});
          }
          return (
            200,
            {
              'success': true,
              'data': [
                {'id': 'ld-1', 'name': 'Horizon', 'company': 'Horizon', 'email': 'a@h.io', 'score': 92},
              ],
            },
          );
        }
        if (path == '/api/v1/leads' && method == 'POST') {
          return (
            201,
            {
              'success': true,
              'data': {'id': 'ld-2', 'name': body?['name'], 'company': body?['company'], 'email': body?['email'], 'score': 80},
            },
          );
        }
        if (path == '/api/v1/pipeline/deals/d-1/move' && method == 'PATCH') {
          return (200, {'success': true, 'data': {'id': 'd-1', 'stage': body?['stage']}});
        }
        if (path == '/api/v1/invoices/inv-1/pay' && method == 'POST') {
          return (
            200,
            {
              'success': true,
              'idempotencyKey': headers['idempotency-key'],
              'status': 'Paid',
            },
          );
        }
        if (path == '/api/v1/platform-admin/organizations' && method == 'GET') {
          return (403, {'success': false, 'code': 'FORBIDDEN', 'message': 'Platform Admin required'});
        }
        if (path == '/api/v1/auth/me') {
          return (401, {'success': false, 'message': 'Token expired'});
        }
        return (200, {'success': true});
      };

      final client = ApiClient(baseUrlOverride: baseUrl);
      final storage = SecureStorageService();
      final auth = AuthService(apiClient: client, storage: storage);
      final api = CrmApiService(client);

      // 1. Login -> OTP challenge
      final loginRes = await auth.login(identifier: 'se@hrx.com', password: 'Password123!');
      expect(loginRes.requiresOtp, true);
      expect(loginRes.challengeId, 'ch-101');

      // 2. Verify OTP -> authenticated
      await auth.verifyOtp(challengeId: 'ch-101', otp: '482910');
      expect(auth.isAuthenticated, true);
      expect(auth.currentUser?.role, 'Sales Executive');

      // 3. Leads Read + Create
      final leads = await api.getLeads();
      expect(leads.length, 1);
      expect(leads.first.score, 92);

      final created = await api.createLead(
        name: 'Ananya Rao',
        email: 'ananya@horizon.io',
        company: 'Horizon BioLabs',
      );
      expect(created.id, 'ld-2');

      // 4. Pipeline Move
      await api.moveDealStage('d-1', 'Negotiation');
      expect(server.requests.last.path, '/api/v1/pipeline/deals/d-1/move');

      // 5. Invoice Pay with Idempotency-Key
      final payRes = await api.payInvoice('inv-1', method: 'Card');
      expect(payRes['status'], 'Paid');
      expect(payRes['idempotencyKey'].toString().startsWith('mob-pay-inv-1-'), true);

      // 6. 403 Forbidden propagation
      await expectLater(
        () => api.fetchModuleList('/api/v1/platform-admin/organizations'),
        throwsA(predicate<ApiException>((e) => e.isForbidden && e.statusCode == 403)),
      );

      // 7. 401 clears session automatically
      await expectLater(
        () => client.get('/api/v1/auth/me'),
        throwsA(predicate<ApiException>((e) => e.isUnauthorized && e.statusCode == 401)),
      );
      expect(auth.isAuthenticated, false);
    });
  });
}
