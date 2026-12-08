import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hrx_crm/core/network/api_client.dart';
import 'package:hrx_crm/core/security/rbac.dart';
import 'package:hrx_crm/core/theme/app_theme.dart';
import 'package:hrx_crm/data/models/user_model.dart';
import 'package:hrx_crm/features/apps/app_catalog_screen.dart';
import 'package:hrx_crm/services/api/crm_api_service.dart';
import 'package:hrx_crm/services/authentication/auth_service.dart';
import 'package:hrx_crm/services/storage/secure_storage_service.dart';

void main() {
  group('RBAC & Canonical Role Security', () {
    test('CanonicalRoles normalizes all 9 roles and aliases cleanly', () {
      expect(CanonicalRoles.normalize('platformadmin'), CanonicalRoles.platformAdmin);
      expect(CanonicalRoles.normalize('org_admin'), CanonicalRoles.orgAdmin);
      expect(CanonicalRoles.normalize('regional admin'), CanonicalRoles.regionalManager);
      expect(CanonicalRoles.normalize('depthead'), CanonicalRoles.departmentHead);
      expect(CanonicalRoles.normalize('salesmanager'), CanonicalRoles.salesManager);
      expect(CanonicalRoles.normalize('team manager'), CanonicalRoles.teamLead);
      expect(CanonicalRoles.normalize('sales rep'), CanonicalRoles.salesExecutive);
      expect(CanonicalRoles.normalize('bde'), CanonicalRoles.bde);
      expect(CanonicalRoles.normalize('client'), CanonicalRoles.customer);
    });

    test('Role hierarchy ranks and module access enforcement', () {
      expect(CanonicalRoles.rankOf('Platform Admin'), 9);
      expect(CanonicalRoles.rankOf('Organization Admin'), 8);
      expect(CanonicalRoles.rankOf('Regional Manager'), 7);
      expect(CanonicalRoles.rankOf('Department Head'), 6);
      expect(CanonicalRoles.rankOf('Sales Manager'), 5);
      expect(CanonicalRoles.rankOf('Team Lead'), 4);
      expect(CanonicalRoles.rankOf('Sales Executive'), 3);
      expect(CanonicalRoles.rankOf('BDE'), 2);
      expect(CanonicalRoles.rankOf('Customer'), 1);

      expect(CanonicalRoles.canAccessPlatformAdmin('Organization Admin'), false);
      expect(CanonicalRoles.canAccessPlatformAdmin('Platform Admin'), true);
      expect(CanonicalRoles.canAccessOrgAdmin('Regional Manager'), false);
      expect(CanonicalRoles.canAccessOrgAdmin('Organization Admin'), true);
      expect(CanonicalRoles.canAccessEmployees('Regional Manager'), false);
      expect(CanonicalRoles.canAccessEmployees('Organization Admin'), true);
      expect(CanonicalRoles.canAccessWorkflows('Sales Executive'), false);
      expect(CanonicalRoles.canAccessWorkflows('Sales Manager'), true);
      expect(CanonicalRoles.canApproveTimeOff('Sales Executive'), false);
      expect(CanonicalRoles.canApproveTimeOff('Team Lead'), true);
    });

    test('Customer isolation blocks internal routes', () {
      expect(CanonicalRoles.canAccessRoute('Customer', null, disallowCustomer: true), false);
      expect(
        CanonicalRoles.canAccessRoute('Customer', ['Sales Executive', 'Organization Admin']),
        false,
      );
      expect(CanonicalRoles.canAccessFinanceAndQuotes('Customer'), false);
    });

    test('SecureStorageService does not write plaintext session file to systemTemp', () async {
      final storage = SecureStorageService();
      await storage.saveSession(
        token: 'jwt-secret-test-token',
        userJson: {'id': 'u-1', 'email': 'test@hrx.com', 'role': 'Sales Executive'},
      );
      final legacyTempFile = File('${Directory.systemTemp.path}${Platform.pathSeparator}.hrx_crm_session.dat');
      expect(await legacyTempFile.exists(), false);
      final session = await storage.readSession();
      expect(session.token, 'jwt-secret-test-token');
      await storage.clearSession();
      final cleared = await storage.readSession();
      expect(cleared.token, null);
    });

    testWidgets('Unauthorized workspace tap renders HTTP 403 AccessRestrictedScreen', (tester) async {
      final apiClient = ApiClient();
      final customer = UserModel.fromJson({
        'id': 'u-cust',
        'email': 'client@acme.com',
        'firstName': 'Elena',
        'lastName': 'Client',
        'role': 'Customer',
      });

      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.darkTheme,
          home: RoleWorkspacesScreen(
            currentUser: customer,
            crmApi: CrmApiService(apiClient),
          ),
        ),
      );
      await tester.pumpAndSettle();

      await tester.tap(find.text('Platform Admin'));
      await tester.pumpAndSettle();

      expect(find.text('HTTP 403'), findsOneWidget);
      expect(find.text('Access Restricted by Role'), findsOneWidget);
      expect(find.textContaining('Rank 1'), findsWidgets);
    });

    testWidgets('Restricted module in AppCatalog shows 403 for BDE', (tester) async {
      final apiClient = ApiClient();
      final auth = AuthService(apiClient: apiClient, storage: SecureStorageService());
      final bde = UserModel.fromJson({
        'id': 'u-bde',
        'email': 'nisha@acme.com',
        'firstName': 'Nisha',
        'lastName': 'Patel',
        'role': 'BDE',
      });

      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.lightTheme,
          home: Scaffold(
            body: AppCatalogScreen(
              user: bde,
              authService: auth,
              crmApi: CrmApiService(apiClient),
              isDarkMode: false,
              onToggleTheme: () {},
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Scroll to Automation module (restricted to Platform/Org/Dept/SalesMgr)
      await tester.scrollUntilVisible(
        find.text('Automation'),
        300,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.ensureVisible(find.text('Automation'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Automation'));
      await tester.pumpAndSettle();

      expect(find.text('Access Restricted by Role'), findsOneWidget);
    });
  });
}
