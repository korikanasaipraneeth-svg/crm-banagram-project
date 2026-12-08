/// Canonical 9-role RBAC & permission guard aligned with
/// `CRM/backend/src/security/authorizationPolicy.ts` and `CRM/frontend/src/App.tsx`.
class CanonicalRoles {
  static const String platformAdmin = 'Platform Admin';
  static const String orgAdmin = 'Organization Admin';
  static const String regionalManager = 'Regional Manager';
  static const String departmentHead = 'Department Head';
  static const String salesManager = 'Sales Manager';
  static const String teamLead = 'Team Lead';
  static const String salesExecutive = 'Sales Executive';
  static const String bde = 'Business Development Executive';
  static const String customer = 'Customer';

  static const List<String> allRoles = [
    platformAdmin,
    orgAdmin,
    regionalManager,
    departmentHead,
    salesManager,
    teamLead,
    salesExecutive,
    bde,
    customer,
  ];

  static const Map<String, int> hierarchy = {
    platformAdmin: 9,
    orgAdmin: 8,
    regionalManager: 7,
    departmentHead: 6,
    salesManager: 5,
    teamLead: 4,
    salesExecutive: 3,
    bde: 2,
    customer: 1,
  };

  static String normalize(String? rawRole) {
    final cleaned = (rawRole ?? '')
        .trim()
        .toLowerCase()
        .replaceAll(RegExp(r'[\s_-]+'), ' ');
    switch (cleaned) {
      case 'platform admin':
      case 'platformadmin':
      case 'super admin':
        return platformAdmin;
      case 'organization admin':
      case 'org admin':
      case 'orgadmin':
      case 'organization administrator':
      case 'agency admin':
        return orgAdmin;
      case 'regional manager':
      case 'regional admin':
      case 'regionalmanager':
        return regionalManager;
      case 'department head':
      case 'department manager':
      case 'dept head':
      case 'depthead':
        return departmentHead;
      case 'sales manager':
      case 'salesmanager':
        return salesManager;
      case 'team lead':
      case 'team manager':
      case 'teamlead':
      case 'teammanager':
        return teamLead;
      case 'sales executive':
      case 'sales representative':
      case 'sales rep':
      case 'salesrep':
      case 'salesexecutive':
        return salesExecutive;
      case 'business development executive':
      case 'bde':
      case 'business development':
        return bde;
      case 'customer':
      case 'customer / client':
      case 'customer/client':
      case 'customer account':
      case 'client':
        return customer;
      default:
        return rawRole?.trim().isNotEmpty == true ? rawRole!.trim() : customer;
    }
  }

  static bool isCustomer(String? role) => normalize(role) == customer;

  static int rankOf(String? role) => hierarchy[normalize(role)] ?? 0;

  static bool isPlatformAdmin(String? role) => normalize(role) == platformAdmin;

  static bool isOrgAdmin(String? role) {
    final r = normalize(role);
    return r == platformAdmin || r == orgAdmin;
  }

  static bool canAccessPlatformAdmin(String? role) => isPlatformAdmin(role);

  static bool canAccessOrgAdmin(String? role) => isOrgAdmin(role);

  static bool canAccessDepartment(String? role) {
    final r = normalize(role);
    return r == platformAdmin || r == orgAdmin || r == departmentHead;
  }

  static bool canAccessRegional(String? role) {
    final r = normalize(role);
    return r == platformAdmin ||
        r == orgAdmin ||
        r == departmentHead ||
        r == regionalManager;
  }

  static bool canAccessSalesManager(String? role) {
    final r = normalize(role);
    return r == platformAdmin ||
        r == orgAdmin ||
        r == departmentHead ||
        r == regionalManager ||
        r == salesManager;
  }

  static bool canAccessTeamLead(String? role) {
    final r = normalize(role);
    return r == platformAdmin ||
        r == orgAdmin ||
        r == departmentHead ||
        r == regionalManager ||
        r == salesManager ||
        r == teamLead;
  }

  static bool canAccessEmployees(String? role) {
    final r = normalize(role);
    return r == platformAdmin || r == orgAdmin || r == departmentHead;
  }

  static bool canAccessWorkflows(String? role) {
    final r = normalize(role);
    return r == platformAdmin ||
        r == orgAdmin ||
        r == departmentHead ||
        r == salesManager;
  }

  static bool canAccessAuditLogs(String? role) {
    final r = normalize(role);
    return r == platformAdmin || r == orgAdmin || r == departmentHead;
  }

  static bool canAccessFinanceAndQuotes(String? role) {
    final r = normalize(role);
    return r == platformAdmin ||
        r == orgAdmin ||
        r == departmentHead ||
        r == salesManager ||
        r == salesExecutive ||
        r == bde;
  }

  static bool canApproveTimeOff(String? role) => rankOf(role) >= 4;

  static bool canAccessRoute(String? role, List<String>? allowedRoles, {bool disallowCustomer = false}) {
    if (disallowCustomer && isCustomer(role)) return false;
    if (allowedRoles == null || allowedRoles.isEmpty) return true;
    final norm = normalize(role);
    if (norm == platformAdmin) return true;
    return allowedRoles.map(normalize).contains(norm);
  }
}
