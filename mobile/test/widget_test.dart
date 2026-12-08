import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hrx_crm/app.dart';
import 'package:hrx_crm/core/network/api_client.dart';
import 'package:hrx_crm/core/security/rbac.dart';
import 'package:hrx_crm/core/theme/app_theme.dart';
import 'package:hrx_crm/data/models/crm_models.dart';
import 'package:hrx_crm/data/models/user_model.dart';
import 'package:hrx_crm/features/admin/system_monitoring_screen.dart';
import 'package:hrx_crm/features/ai/ai_copilot_screen.dart';
import 'package:hrx_crm/features/apps/app_catalog_screen.dart';
import 'package:hrx_crm/features/apps/workspace_extensions_screen.dart';
import 'package:hrx_crm/features/authentication/forgot_password_screen.dart';
import 'package:hrx_crm/features/authentication/login_screen.dart';
import 'package:hrx_crm/features/authentication/signup_screen.dart';
import 'package:hrx_crm/features/customer_portal/customer_portal_screen.dart';
import 'package:hrx_crm/features/customers/customer_360_screen.dart';
import 'package:hrx_crm/features/customers/customer_360_sections_screen.dart';
import 'package:hrx_crm/features/leads/bant_qualification_screen.dart';
import 'package:hrx_crm/features/notifications/notifications_screen.dart';
import 'package:hrx_crm/features/profile/profile_screen.dart';
import 'package:hrx_crm/features/public/enterprise_info_screens.dart';
import 'package:hrx_crm/features/search/global_search_screen.dart';
import 'package:hrx_crm/features/tasks/tasks_screen.dart';
import 'package:hrx_crm/features/tickets/tickets_screen.dart';
import 'package:hrx_crm/navigation/app_shell.dart';
import 'package:hrx_crm/shared/widgets/analytics_3d_screen.dart';
import 'package:hrx_crm/services/api/crm_api_service.dart';
import 'package:hrx_crm/services/authentication/auth_service.dart';
import 'package:hrx_crm/services/storage/secure_storage_service.dart';

class _FakeAuthService extends AuthService {
  final UserModel? _fakeUser;
  bool _dark = false;

  _FakeAuthService({UserModel? user})
      : _fakeUser = user,
        super(apiClient: ApiClient(), storage: SecureStorageService()) {
    if (user != null) {
      apiClient.setAuthToken('test-jwt-token');
    }
  }

  @override
  bool get isInitialized => true;

  @override
  bool get isAuthenticated => _fakeUser != null;

  @override
  UserModel? get currentUser => _fakeUser;

  @override
  bool get isDarkMode => _dark;

  @override
  Future<void> toggleTheme() async {
    _dark = !_dark;
    notifyListeners();
  }
}

class _FakeCrmApiService extends CrmApiService {
  _FakeCrmApiService() : super(ApiClient());

  @override
  Future<Map<String, dynamic>> getAnalyticsSummary({String period = '30d'}) async => {
        'totalPipeline': 148200,
        'totalRevenue': 94500,
        'totalLeads': 24,
        'activeDeals': 14,
        'winRate': 78,
      };

  @override
  Future<Map<String, dynamic>> getRoleOverview(String endpoint) async => {'success': true, 'data': {}};

  @override
  Future<Map<String, dynamic>> fetchModuleObject(String path, {Map<String, String>? query}) async => {
        'success': true,
        'data': {
          'activeTenants': 18,
          'totalUsers': 1420,
          'apiUptime': '99.98%',
          'openTickets': 4,
          'totalEmployees': 42,
          'totalRevenue': '\$480K',
          'totalLeads': 64,
        },
      };

  @override
  Future<List<LeadModel>> getLeads({String? search, String? status}) async => [
        const LeadModel(
          id: 'ld-1',
          name: 'Dr. Ananya Rao',
          contactPerson: 'Dr. Ananya Rao',
          email: 'ananya@horizon.io',
          company: 'Horizon BioLabs Pvt Ltd',
          status: 'Qualified',
          source: 'Inbound',
          value: 150000,
          score: 92,
        ),
      ];

  @override
  Future<List<CustomerModel>> getCustomers({String? search}) async => [
        const CustomerModel(
          id: 'cust-1',
          name: 'Apex Logistics Ltd.',
          email: 'nisha@apex.in',
          industry: 'Enterprise',
          tier: 'Enterprise',
          status: 'Active',
          location: 'Mumbai, IN',
          lifetimeValue: 48000,
          healthScore: 94,
        ),
      ];

  @override
  Future<List<DealModel>> getDeals({String? stage, String? search}) async => [
        const DealModel(
          id: 'deal-1',
          title: 'Apex Enterprise Suite',
          customerName: 'Apex Logistics Ltd.',
          stage: 'Proposal',
          value: 48000,
          probability: 75,
          riskScore: 8,
        ),
      ];

  @override
  Future<List<TicketModel>> getTickets({String? status, String? search}) async => [
        const TicketModel(
          id: 'tkt-1',
          subject: 'SSO Token Refresh',
          description: 'Need SAML cert rotation',
          priority: 'Urgent',
          status: 'Open',
        ),
      ];

  @override
  Future<List<NotificationModel>> getNotifications() async => [
        const NotificationModel(
          id: 'n-1',
          title: 'Deal Stage Updated',
          message: 'Apex Enterprise Suite moved to Proposal',
          read: false,
          createdAt: '2026-12-06',
        ),
      ];

  @override
  Future<Map<String, dynamic>> getCustomerPortalOverview() async => {'plan': 'Enterprise'};

  @override
  Future<List<Map<String, dynamic>>> getCustomerPortalTickets() async => [
        {'id': 't-1', 'subject': 'TK-904 • SSO Provisioning', 'priority': 'High', 'status': 'In Progress'},
      ];

  @override
  Future<List<Map<String, dynamic>>> getCustomerPortalInvoices() async => [
        {'id': 'INV-2026-412', 'amount': 57600, 'status': 'Unpaid', 'dueDate': '2027-01-01'},
      ];

  @override
  Future<List<Map<String, dynamic>>> getCustomerPortalOrders() async => [];

  @override
  Future<List<Map<String, dynamic>>> getAttendance() async => [];

  @override
  Future<List<TimesheetModel>> getTimesheets() async => [];

  @override
  Future<List<TimeOffModel>> getTimeOffRequests() async => [];

  @override
  Future<List<Map<String, dynamic>>> fetchModuleList(
    String path, {
    Map<String, String>? query,
    List<String> keys = const ['data', 'items'],
  }) async =>
      [];
}

void main() {
  group('Authentication & Public Flow Tests', () {
    testWidgets('Unauthenticated app renders LandingScreen and navigates to LoginScreen with validation',
        (tester) async {
      await tester.pumpWidget(HrxCrmApp(authServiceOverride: _FakeAuthService()));
      await tester.pumpAndSettle();

      expect(find.text('Unified Revenue, Operations & Workforce Platform'), findsOneWidget);
      await tester.ensureVisible(find.text('Sign In'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Sign In'));
      await tester.pumpAndSettle();

      expect(find.text('Welcome Back'), findsOneWidget);
      expect(find.text('Login'), findsOneWidget);

      await tester.ensureVisible(find.text('Login'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Login'));
      await tester.pump();
      expect(find.text('Work email is required'), findsOneWidget);
      expect(find.text('Password is required'), findsOneWidget);
    });

    testWidgets('SignupScreen renders and validates required fields', (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.lightTheme,
          home: SignupScreen(authService: _FakeAuthService()),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Create Account'), findsOneWidget);
      await tester.ensureVisible(find.text('Create Workspace'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Create Workspace'));
      await tester.pump();
      expect(find.text('Company is required'), findsOneWidget);
    });
  });

  group('All 9 Canonical Role Workspaces & Theme Switching', () {
    for (final role in CanonicalRoles.allRoles) {
      testWidgets('Renders AppShell cleanly for $role without overflow', (tester) async {
        final user = UserModel.fromJson({
          'id': 'u-$role',
          'email': 'user@hrx.com',
          'firstName': 'Test',
          'lastName': role,
          'role': role,
        });
        final auth = _FakeAuthService(user: user);
        final api = _FakeCrmApiService();

        await tester.pumpWidget(
          MaterialApp(
            theme: AppTheme.lightTheme,
            darkTheme: AppTheme.darkTheme,
            home: AppShell(
              authService: auth,
              crmApi: api,
              isDarkMode: false,
              onToggleTheme: () => auth.toggleTheme(),
            ),
          ),
        );
        await tester.pumpAndSettle();
        expect(find.text('Live'), findsWidgets);
      });
    }
  });

  group('Responsive Width Matrix (320, 360, 375, 390, 412, 430, 768)', () {
    const sizes = [
      Size(320, 568),
      Size(360, 800),
      Size(375, 812),
      Size(390, 884),
      Size(412, 915),
      Size(430, 932),
      Size(768, 1024),
    ];

    for (final sz in sizes) {
      testWidgets('Zero overflow on ${sz.width.toInt()}x${sz.height.toInt()} across key Figma screens',
          (tester) async {
        tester.view.physicalSize = sz;
        tester.view.devicePixelRatio = 1.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        final user = UserModel.fromJson({
          'id': 'u-se',
          'email': 'se@hrx.com',
          'firstName': 'Lokesh',
          'lastName': 'Executive',
          'role': CanonicalRoles.salesExecutive,
        });
        final auth = _FakeAuthService(user: user);
        final api = _FakeCrmApiService();

        // 1. Login Screen
        await tester.pumpWidget(MaterialApp(theme: AppTheme.lightTheme, home: LoginScreen(authService: auth)));
        await tester.pumpAndSettle();
        expect(tester.takeException(), isNull);

        // 2. AppShell Dark Mode
        await tester.pumpWidget(
          MaterialApp(
            theme: AppTheme.darkTheme,
            home: AppShell(authService: auth, crmApi: api, isDarkMode: true, onToggleTheme: () {}),
          ),
        );
        await tester.pumpAndSettle();
        expect(tester.takeException(), isNull);

        // 3. App Catalog (29 modules)
        await tester.pumpWidget(
          MaterialApp(
            theme: AppTheme.darkTheme,
            home: Scaffold(
              body: AppCatalogScreen(
                user: user,
                authService: auth,
                crmApi: api,
                isDarkMode: true,
                onToggleTheme: () {},
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();
        expect(find.text('Suggestions'), findsOneWidget);
        expect(tester.takeException(), isNull);
        await tester.scrollUntilVisible(
          find.textContaining('App catalog (29)'),
          300,
          scrollable: find.byType(Scrollable).first,
        );
        await tester.pumpAndSettle();
        expect(find.textContaining('App catalog (29)'), findsOneWidget);
        expect(tester.takeException(), isNull);

        // 4. Customer 360
        await tester.pumpWidget(
          MaterialApp(
            theme: AppTheme.lightTheme,
            home: Customer360Screen(
              crmApi: api,
              customer: const CustomerModel(
                id: 'c-1',
                name: 'Apex Logistics Ltd.',
                email: 'nisha@apex.in',
                industry: 'Logistics',
                tier: 'Enterprise',
                status: 'Active',
                lifetimeValue: 48000,
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();
        expect(tester.takeException(), isNull);

        // 5. BANT Qualification
        await tester.pumpWidget(
          MaterialApp(
            theme: AppTheme.darkTheme,
            home: BantQualificationScreen(
              crmApi: api,
              lead: const LeadModel(
                id: 'LD-2048',
                name: 'Dr. Ananya Rao',
                email: 'ananya@horizon.io',
                company: 'Horizon BioLabs Pvt Ltd',
                status: 'Qualified',
                source: 'Inbound',
                value: 150000,
                score: 92,
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();
        expect(tester.takeException(), isNull);

        // 6. SecurePay Checkout
        await tester.pumpWidget(
          MaterialApp(
            theme: AppTheme.darkTheme,
            home: SecurePayScreen(
              crmApi: api,
              invoice: const InvoiceModel(id: 'INV-2026-412', amount: 57600, status: 'Unpaid'),
            ),
          ),
        );
        await tester.pumpAndSettle();
        expect(tester.takeException(), isNull);
      });
    }
  });

  group('Figma Profile, Edit Profile, Settings & Shared Workspace Screens', () {
    testWidgets('Profile, Edit Profile, Settings render cleanly in Dark and Light themes', (tester) async {
      tester.view.physicalSize = const Size(390, 884);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final user = UserModel(
        id: 'u-1',
        email: 'sai@hrxtechsolutions.com',
        firstName: 'Sai',
        lastName: 'Korikana',
        role: 'Platform Admin',
        phone: '+91 98490 42110',
        department: 'Platform Ops',
        region: 'Hyderabad HQ',
        jobTitle: 'Platform & Workspace Lead',
        employeeId: 'HRX-001-ADMIN',
      );
      final auth = _FakeAuthService(user: user);

      // Profile Screen (Dark)
      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.darkTheme,
          home: Scaffold(
            body: ProfileScreen(authService: auth, isDarkMode: true, onToggleTheme: () {}),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Sai Korikana'), findsOneWidget);
      expect(find.text('HRX-001-ADMIN'), findsOneWidget);
      expect(tester.takeException(), isNull);

      // Tap Edit Profile -> verify Figma 94:35404 form elements
      await tester.tap(find.text('Edit Profile'));
      await tester.pumpAndSettle();
      expect(find.text('Profile Photo'), findsOneWidget);
      expect(find.text('Full Name'), findsOneWidget);
      expect(find.text('Role & Title'), findsOneWidget);
      expect(find.text('Save Changes'), findsOneWidget);
      expect(tester.takeException(), isNull);
      await tester.tap(find.text('Cancel'));
      await tester.pumpAndSettle();

      // Settings Screen (Light)
      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.lightTheme,
          home: SettingsScreen(authService: auth, isDarkMode: false, onToggleTheme: () {}),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('ACCOUNT & APP PREFERENCES'), findsOneWidget);
      expect(find.text('Language & Region'), findsOneWidget);
      await tester.scrollUntilVisible(
        find.text('Sign Out of All Devices'),
        200,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.pumpAndSettle();
      expect(find.text('Active Sessions'), findsOneWidget);
      expect(find.text('Sign Out of All Devices'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('GlobalSearch, Tasks, Tickets, AiCopilot, Notifications & ForgotPassword render without overflow at 320px', (tester) async {
      tester.view.physicalSize = const Size(320, 568);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final user = UserModel(
        id: 'u-1',
        email: 'sai@hrxtechsolutions.com',
        firstName: 'Sai',
        lastName: 'Korikana',
        role: 'Platform Admin',
      );
      final auth = _FakeAuthService(user: user);
      final api = CrmApiService(ApiClient());

      await tester.pumpWidget(MaterialApp(theme: AppTheme.darkTheme, home: GlobalSearchScreen(crmApi: api)));
      await tester.pumpAndSettle();
      expect(find.text('Quick Searches'), findsOneWidget);
      expect(tester.takeException(), isNull);

      await tester.pumpWidget(MaterialApp(theme: AppTheme.darkTheme, home: Scaffold(body: TasksScreen(crmApi: api))));
      await tester.pumpAndSettle();
      expect(find.text('To-Do'), findsOneWidget);
      expect(tester.takeException(), isNull);

      await tester.pumpWidget(MaterialApp(theme: AppTheme.lightTheme, home: Scaffold(body: TicketsScreen(crmApi: api))));
      await tester.pumpAndSettle();
      expect(find.text('Tickets & Escalations'), findsOneWidget);
      expect(tester.takeException(), isNull);

      await tester.pumpWidget(MaterialApp(theme: AppTheme.darkTheme, home: AiCopilotScreen(crmApi: api)));
      await tester.pumpAndSettle();
      expect(find.text('AI Studio'), findsOneWidget);
      expect(tester.takeException(), isNull);

      await tester.pumpWidget(MaterialApp(theme: AppTheme.darkTheme, home: Scaffold(body: NotificationsScreen(crmApi: api))));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);

      await tester.pumpWidget(MaterialApp(theme: AppTheme.lightTheme, home: ForgotPasswordScreen(authService: auth)));
      await tester.pumpAndSettle();
      expect(find.text('SECURITY RECOVERY'), findsOneWidget);
      expect(tester.takeException(), isNull);

      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.darkTheme,
          home: Analytics3dScreen(
            crmApi: api,
            title: 'Analytics & Reports',
            endpoint: '/api/v1/reports/saved',
            titleBuilder: (m) => (m['name'] ?? 'Report').toString(),
            subtitleBuilder: (m) => (m['type'] ?? '').toString(),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Revenue Realized'), findsOneWidget);
      await tester.scrollUntilVisible(
        find.text('30-Day Revenue & Throughput Trend'),
        300,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.pumpAndSettle();
      expect(find.text('30-Day Revenue & Throughput Trend'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  });

  group('Figma 123:* Mobile Screens & Navigation Flows', () {
    testWidgets('PlatformSystemMonitoringScreen renders and navigates to View real-time events at 320px',
        (tester) async {
      await tester.binding.setSurfaceSize(const Size(320, 740));
      addTearDown(() => tester.binding.setSurfaceSize(null));

      final api = _FakeCrmApiService();
      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.darkTheme,
          home: PlatformSystemMonitoringScreen(crmApi: api),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('System monitoring'), findsOneWidget);
      expect(find.text('Core REST API'), findsOneWidget);
      expect(find.text('PostgreSQL pool'), findsOneWidget);
      expect(find.text('Event stream'), findsOneWidget);

      await tester.scrollUntilVisible(
        find.text('View real-time events'),
        250,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.tap(find.text('View real-time events'));
      await tester.pumpAndSettle();

      expect(find.text('Shared Audit Logs'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('Public enterprise pages navigate cleanly from LandingScreen', (tester) async {
      await tester.pumpWidget(HrxCrmApp(authServiceOverride: _FakeAuthService()));
      await tester.pumpAndSettle();

      await tester.scrollUntilVisible(
        find.text('Support Desk'),
        250,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.tap(find.text('Support Desk'));
      await tester.pumpAndSettle();

      expect(find.text('Knowledge Base'), findsOneWidget);
      expect(find.text('Contact support'), findsOneWidget);

      await tester.scrollUntilVisible(
        find.text('Submit ticket'),
        200,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.ensureVisible(find.text('Submit ticket'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Submit ticket'));
      await tester.pumpAndSettle();

      expect(find.text('Message sent'), findsOneWidget);
      expect(tester.takeException(), isNull);

      await tester.pumpWidget(
        MaterialApp(
          key: const ValueKey('about-hrx'),
          theme: AppTheme.darkTheme,
          home: const AboutHrxScreen(),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('About HRX Tech Solutions'), findsOneWidget);

      await tester.scrollUntilVisible(
        find.text('Explore careers'),
        200,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.ensureVisible(find.text('Explore careers'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Explore careers'));
      await tester.pumpAndSettle();
      expect(find.text('Careers at HRX'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('WorkspaceExtensions, TeamResources, AI Command Center, and Customer 360 Sections work cleanly',
        (tester) async {
      final api = _FakeCrmApiService();
      final user = UserModel.fromJson({
        'id': 'u-lead',
        'email': 'lead@hrx.com',
        'firstName': 'Sai',
        'lastName': 'Lead',
        'role': 'Team Lead',
      });

      await tester.pumpWidget(
        MaterialApp(
          key: const ValueKey('ext-hub'),
          theme: AppTheme.darkTheme,
          home: WorkspaceExtensionsScreen(user: user, crmApi: api),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Workspace extensions'), findsOneWidget);
      expect(find.text('Platform system monitoring'), findsOneWidget);

      await tester.pumpWidget(
        MaterialApp(
          key: const ValueKey('team-resources'),
          theme: AppTheme.darkTheme,
          home: TeamResourcesScreen(crmApi: api),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Team Resources & Documents'), findsOneWidget);
      await tester.scrollUntilVisible(
        find.text('View in light mode'),
        200,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.ensureVisible(find.text('View in light mode'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('View in light mode'));
      await tester.pumpAndSettle();
      await tester.scrollUntilVisible(
        find.text('View in dark mode'),
        200,
        scrollable: find.byType(Scrollable).first,
      );
      expect(find.text('View in dark mode'), findsOneWidget);

      await tester.pumpWidget(
        MaterialApp(
          key: const ValueKey('ai-cmd-center'),
          theme: AppTheme.darkTheme,
          home: AiCommandCenterScreen(crmApi: api),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('AI Command Center'), findsOneWidget);
      await tester.tap(find.text('Review & adjudicate'));
      await tester.pumpAndSettle();
      expect(find.text('AI Agents'), findsOneWidget);
      await tester.scrollUntilVisible(
        find.text('Approve preview'),
        200,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.ensureVisible(find.text('Approve preview'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Approve preview'));
      await tester.pumpAndSettle();
      expect(find.text('Review recorded'), findsOneWidget);

      final customer = CustomerModel.fromJson({
        'id': 'c-apex',
        'name': 'Apex Logistics Ltd.',
        'email': 'nisha.patel@apexlogistics.com',
        'tier': 'Enterprise',
        'industry': 'Logistics',
        'healthScore': 94,
        'lifetimeValue': 48000,
      });
      await tester.pumpWidget(
        MaterialApp(
          key: const ValueKey('c360-sections'),
          theme: AppTheme.lightTheme,
          home: Customer360SectionsScreen(crmApi: api, customer: customer),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Account sections'), findsOneWidget);
      await tester.scrollUntilVisible(
        find.text('Health'),
        200,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.ensureVisible(find.text('Health'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Health'));
      await tester.pumpAndSettle();
      expect(find.text('Health index'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  });
}
