import 'dart:typed_data';

import '../../core/network/api_client.dart';
import '../../data/models/crm_models.dart';

class CrmApiService {
  final ApiClient api;

  CrmApiService(this.api);

  List<Map<String, dynamic>> extractList(
    Map<String, dynamic> res, [
    List<String> keys = const ['data', 'items', 'records', 'rows', 'results'],
  ]) {
    for (final k in keys) {
      final v = res[k];
      if (v is List) {
        return v.whereType<Map<String, dynamic>>().toList();
      }
    }
    if (res['data'] is Map<String, dynamic>) {
      final inner = res['data'] as Map<String, dynamic>;
      for (final k in keys) {
        final v = inner[k];
        if (v is List) {
          return v.whereType<Map<String, dynamic>>().toList();
        }
      }
    }
    return [];
  }

  Map<String, dynamic> extractMap(Map<String, dynamic> res) {
    if (res['data'] is Map<String, dynamic>) {
      return res['data'] as Map<String, dynamic>;
    }
    return res;
  }

  // ==================== Analytics & Dashboards ====================
  Future<Map<String, dynamic>> getAnalyticsSummary({String period = '30d'}) =>
      api.get('/api/v1/analytics/summary', query: {'period': period});

  Future<Map<String, dynamic>> getAnalyticsKpis() => api.get('/api/v1/analytics/kpis');

  Future<Map<String, dynamic>> getSalesGrowth() => api.get('/api/v1/analytics/sales-growth');

  Future<Map<String, dynamic>> getLeadFunnel() => api.get('/api/v1/analytics/lead-funnel');

  Future<Map<String, dynamic>> getOperationsAnalytics() => api.get('/api/v1/operations/analytics');

  Future<Map<String, dynamic>> getRoleOverview(String endpoint) => api.get(endpoint);

  // ==================== Global Search ====================
  Future<List<SearchResultModel>> globalSearch(String query, {String category = 'ALL'}) async {
    final res = await api.get('/api/v1/search', query: {
      'q': query.trim(),
      'category': category,
      'limit': '25',
    });
    return extractList(res, ['results', 'data']).map(SearchResultModel.fromJson).toList();
  }

  // ==================== Leads & BANT ====================
  Future<List<LeadModel>> getLeads({String? search, String? status}) async {
    final res = await api.get('/api/v1/leads', query: {
      if (search != null && search.trim().isNotEmpty) 'search': search.trim(),
      if (status != null && status != 'All') 'status': status,
    });
    return extractList(res, ['leads', 'data', 'items']).map(LeadModel.fromJson).toList();
  }

  Future<LeadModel> createLead({
    required String name,
    required String email,
    String? phone,
    required String company,
    String source = 'Mobile',
    String? notes,
  }) async {
    final res = await api.post('/api/v1/leads', body: {
      'name': name.trim(),
      'email': email.trim(),
      if (phone != null && phone.trim().isNotEmpty) 'phone': phone.trim(),
      'company': company.trim(),
      'source': source,
      'notes': ?notes != null && notes.trim().isNotEmpty ? notes.trim() : null,
    });
    return LeadModel.fromJson(extractMap(res));
  }

  Future<LeadModel> updateLead(String id, Map<String, dynamic> updates) async {
    final res = await api.patch('/api/v1/leads/$id', body: updates);
    return LeadModel.fromJson(extractMap(res));
  }

  Future<void> deleteLead(String id) async {
    await api.delete('/api/v1/leads/$id');
  }

  Future<Map<String, dynamic>> forwardLead(
    String id, {
    required String assigneeId,
    String? assigneeName,
    String assigneeRole = 'Sales Executive',
    String? notes,
  }) =>
      api.post('/api/v1/leads/$id/forward', body: {
        'assignedToId': assigneeId,
        'forwardedTo': assigneeId,
        'assigneeName': (assigneeName != null && assigneeName.trim().isNotEmpty) ? assigneeName.trim() : assigneeId,
        'assigneeRole': assigneeRole,
        'notes': ?notes,
      });

  Future<Map<String, dynamic>> convertLead(String id) => api.post('/api/v1/leads/$id/convert');

  Future<Map<String, dynamic>> scoreLead(String id) => api.post('/api/v1/leads/$id/score');

  Future<Map<String, dynamic>> qualifyLeadBant(String leadId, Map<String, dynamic> bantPayload) =>
      api.post('/api/v1/ai/lead-intelligence/leads/$leadId/qualification', body: bantPayload);

  // ==================== Customers & Customer 360 ====================
  Future<List<CustomerModel>> getCustomers({String? search}) async {
    final res = await api.get('/api/v1/customers/accounts', query: {
      if (search != null && search.trim().isNotEmpty) 'search': search.trim(),
    });
    return extractList(res, ['accounts', 'customers', 'data', 'items'])
        .map(CustomerModel.fromJson)
        .toList();
  }

  Future<CustomerModel> createCustomer(Map<String, dynamic> payload) async {
    final res = await api.post('/api/v1/customers/accounts', body: payload);
    return CustomerModel.fromJson(extractMap(res));
  }

  Future<CustomerModel> updateCustomer(String id, Map<String, dynamic> payload) async {
    final res = await api.put('/api/v1/customers/accounts/$id', body: payload);
    return CustomerModel.fromJson(extractMap(res));
  }

  Future<void> deleteCustomer(String id) async {
    await api.delete('/api/v1/customers/accounts/$id');
  }

  Future<Map<String, dynamic>> getCustomerOverview(String id) =>
      api.get('/api/v1/customers/accounts/$id/overview');

  Future<List<Map<String, dynamic>>> getCustomerContacts(String id) async =>
      extractList(await api.get('/api/v1/customers/accounts/$id/contacts'), ['contacts', 'data']);

  Future<List<Map<String, dynamic>>> getCustomerQuotes(String id) async =>
      extractList(await api.get('/api/v1/customers/accounts/$id/quotes'), ['quotes', 'quotations', 'data']);

  Future<List<Map<String, dynamic>>> getCustomerTickets(String id) async =>
      extractList(await api.get('/api/v1/customers/accounts/$id/tickets'), ['tickets', 'data']);

  Future<List<Map<String, dynamic>>> getCustomerActivities(String id) async =>
      extractList(await api.get('/api/v1/customers/accounts/$id/activities'), ['activities', 'data']);

  // ==================== Chatter ====================
  Future<List<Map<String, dynamic>>> getChatterMessages(String entityType, String entityId) async =>
      extractList(await api.get('/api/v1/chatter/$entityType/$entityId/messages'), ['messages', 'data']);

  Future<Map<String, dynamic>> postChatterMessage(String entityType, String entityId, String message) =>
      api.post('/api/v1/chatter/$entityType/$entityId/messages', body: {'message': message, 'body': message});

  // ==================== Deals & Pipeline ====================
  Future<List<DealModel>> getDeals({String? stage, String? search}) async {
    final res = await api.get('/api/v1/deals', query: {
      if (stage != null && stage != 'All') 'stage': stage,
      if (search != null && search.trim().isNotEmpty) 'search': search.trim(),
    });
    return extractList(res, ['deals', 'data', 'items']).map(DealModel.fromJson).toList();
  }

  Future<DealModel> createDeal(Map<String, dynamic> payload) async {
    final res = await api.post('/api/v1/deals', body: payload);
    return DealModel.fromJson(extractMap(res));
  }

  Future<DealModel> updateDeal(String id, Map<String, dynamic> payload) async {
    final res = await api.patch('/api/v1/deals/$id', body: payload);
    return DealModel.fromJson(extractMap(res));
  }

  Future<void> moveDealStage(String dealId, String stage) async {
    try {
      await api.patch('/api/v1/pipeline/deals/$dealId/move', body: {'targetStage': stage, 'stage': stage});
    } on ApiException catch (e) {
      if (e.statusCode == 404) {
        await api.patch('/api/v1/deals/$dealId/stage', body: {'targetStage': stage, 'stage': stage});
      } else {
        rethrow;
      }
    }
  }

  Future<void> deleteDeal(String id) async {
    await api.delete('/api/v1/deals/$id');
  }

  Future<Map<String, dynamic>> aiRescueDeal(String dealId) =>
      api.post('/api/v1/deals/$dealId/ai-rescue');

  // ==================== Tasks & Activities ====================
  Future<List<TaskModel>> getTasks({String? status, String? search}) async {
    final res = await api.get('/api/v1/tasks', query: {
      if (status != null && status != 'All') 'status': status,
      if (search != null && search.trim().isNotEmpty) 'search': search.trim(),
    });
    return extractList(res, ['tasks', 'data', 'items']).map(TaskModel.fromJson).toList();
  }

  Future<TaskModel> createTask({
    required String title,
    String description = '',
    String priority = 'Medium',
    String status = 'Pending',
  }) async {
    final res = await api.post('/api/v1/tasks', body: {
      'title': title.trim(),
      'description': description.trim(),
      'priority': priority,
      'status': status,
    });
    return TaskModel.fromJson(extractMap(res));
  }

  Future<void> updateTaskStatus(String id, String status) async {
    await api.patch('/api/v1/tasks/$id', body: {'status': status});
  }

  Future<void> deleteTask(String id) async {
    await api.delete('/api/v1/tasks/$id');
  }

  // ==================== Tickets ====================
  Future<List<TicketModel>> getTickets({String? status, String? search}) async {
    final res = await api.get('/api/v1/tickets', query: {
      if (status != null && status != 'All') 'status': status,
      if (search != null && search.trim().isNotEmpty) 'search': search.trim(),
    });
    return extractList(res, ['tickets', 'data', 'items']).map(TicketModel.fromJson).toList();
  }

  Future<TicketModel> createTicket({
    required String subject,
    required String description,
    String priority = 'Medium',
    String? customerId,
  }) async {
    final res = await api.post('/api/v1/tickets', body: {
      'subject': subject.trim(),
      'description': description.trim(),
      'priority': priority,
      'customerId': ?customerId,
    });
    return TicketModel.fromJson(extractMap(res));
  }

  Future<void> updateTicket(String id, Map<String, dynamic> updates) async {
    await api.patch('/api/v1/tickets/$id', body: updates);
  }

  Future<void> deleteTicket(String id) async {
    await api.delete('/api/v1/tickets/$id');
  }

  // ==================== HR: Attendance, Timesheets, Time Off ====================
  Future<List<Map<String, dynamic>>> getAttendance() async =>
      extractList(await api.get('/api/v1/hr/attendance'), ['attendance', 'data', 'items']);

  Future<Map<String, dynamic>> checkIn() => api.post('/api/v1/hr/attendance/check-in');

  Future<Map<String, dynamic>> checkOut() => api.post('/api/v1/hr/attendance/check-out');

  Future<List<TimesheetModel>> getTimesheets() async {
    final res = await api.get('/api/v1/hr/timesheets');
    return extractList(res, ['timesheets', 'data', 'entries', 'items'])
        .map(TimesheetModel.fromJson)
        .toList();
  }

  Future<void> logHours({
    required String project,
    required String description,
    required double hours,
    required String date,
    bool billable = true,
  }) async {
    await api.post('/api/v1/hr/timesheets', body: {
      'project': project.trim(),
      'description': description.trim(),
      'hours': hours,
      'date': date,
      'billable': billable,
    });
  }

  Future<void> deleteTimesheet(String id) => api.delete('/api/v1/hr/timesheets/$id');

  Future<List<TimeOffModel>> getTimeOffRequests() async {
    final res = await api.get('/api/v1/hr/time-off');
    return extractList(res, ['requests', 'data', 'timeOff', 'items'])
        .map(TimeOffModel.fromJson)
        .toList();
  }

  Future<void> requestTimeOff({
    required String type,
    required String startDate,
    required String endDate,
    required String reason,
  }) async {
    await api.post('/api/v1/hr/time-off', body: {
      'type': type,
      'startDate': startDate,
      'endDate': endDate,
      'reason': reason.trim(),
    });
  }

  Future<void> approveTimeOff(String id) => api.post('/api/v1/hr/time-off/$id/approve');

  Future<void> refuseTimeOff(String id) => api.post('/api/v1/hr/time-off/$id/refuse');

  // ==================== Commerce, Invoices & Customer Portal ====================
  Future<List<InvoiceModel>> getInvoices({String? customerId}) async {
    final res = await api.get('/api/v1/invoices', query: {
      if (customerId != null && customerId.isNotEmpty) 'customerId': customerId,
    });
    return extractList(res, ['invoices', 'data', 'items']).map(InvoiceModel.fromJson).toList();
  }

  Future<Map<String, dynamic>> payInvoice(String invoiceId, {required String method}) {
    final key = 'mob-pay-$invoiceId-${DateTime.now().millisecondsSinceEpoch}';
    return api.post(
      '/api/v1/invoices/$invoiceId/pay',
      body: {'paymentMethod': method},
      headers: {'Idempotency-Key': key},
    );
  }

  Future<Map<String, dynamic>> getCustomerPortalOverview() => api.get('/api/v1/customer/overview');

  Future<List<Map<String, dynamic>>> getCustomerPortalProducts() async =>
      extractList(await api.get('/api/v1/customer/products'), ['products', 'data']);

  Future<List<Map<String, dynamic>>> getCustomerPortalOrders() async =>
      extractList(await api.get('/api/v1/customer/orders'), ['orders', 'data']);

  Future<List<Map<String, dynamic>>> getCustomerPortalInvoices() async =>
      extractList(await api.get('/api/v1/customer/invoices'), ['invoices', 'data']);

  Future<List<Map<String, dynamic>>> getCustomerPortalTickets() async =>
      extractList(await api.get('/api/v1/customer/tickets'), ['tickets', 'data']);

  Future<List<Map<String, dynamic>>> getCustomerPortalQuotes() async =>
      extractList(await api.get('/api/v1/customer/quotations'), ['quotations', 'quotes', 'data']);

  // ==================== Documents ====================
  Future<Uint8List> downloadDocument(String id) => api.getBytes('/api/v1/documents/$id/download');

  // ==================== Notifications ====================
  Future<List<NotificationModel>> getNotifications() async {
    final res = await api.get('/api/v1/notifications');
    return extractList(res, ['notifications', 'data', 'items'])
        .map(NotificationModel.fromJson)
        .toList();
  }

  Future<void> markNotificationRead(String id) => api.patch('/api/v1/notifications/$id/read');

  Future<void> markAllNotificationsRead() => api.post('/api/v1/notifications/read-all');

  Future<void> deleteNotification(String id) => api.delete('/api/v1/notifications/$id');

  // ==================== AI & Approvals ====================
  Future<Map<String, dynamic>> queryCopilot(String prompt) =>
      api.post('/api/v1/ai/copilot/query', body: {'query': prompt, 'prompt': prompt});

  Future<List<Map<String, dynamic>>> getHitlQueue() async =>
      extractList(await api.get('/api/v1/ai/hitl'), ['queue', 'items', 'data']);

  Future<Map<String, dynamic>> actOnHitl(String id, String action) =>
      api.post('/api/v1/ai/hitl/$id/action', body: {'action': action});

  Future<List<Map<String, dynamic>>> ragSearch(String query) async =>
      extractList(await api.get('/api/v1/ai/rag/search', query: {'q': query}), ['results', 'data']);

  Future<List<Map<String, dynamic>>> getApprovals() async =>
      extractList(await api.get('/api/v1/approvals'), ['approvals', 'data', 'items']);

  Future<Map<String, dynamic>> actOnApproval(String id, String action, {String? comment}) =>
      api.post('/api/v1/approvals/$id/action', body: {
        'action': action,
        'comment': ?comment,
      });

  // ==================== Generic Role & Module Helpers ====================
  Future<List<Map<String, dynamic>>> fetchModuleList(
    String path, {
    Map<String, String>? query,
    List<String> keys = const ['data', 'items', 'records', 'rows', 'users', 'employees', 'organizations', 'tickets', 'orders', 'products', 'quotations', 'documents', 'rules', 'reports', 'logs', 'campaigns', 'messages', 'slots', 'subscriptions', 'branches', 'territories', 'targets', 'approvals', 'escalations', 'followups', 'opportunities'],
  }) async {
    final res = await api.get(path, query: query);
    return extractList(res, keys);
  }

  Future<Map<String, dynamic>> fetchModuleObject(String path, {Map<String, String>? query}) =>
      api.get(path, query: query);

  Future<Map<String, dynamic>> postAction(String path, {Map<String, dynamic>? body}) =>
      api.post(path, body: body);

  Future<Map<String, dynamic>> patchAction(String path, {Map<String, dynamic>? body}) =>
      api.patch(path, body: body);

  Future<Map<String, dynamic>> putAction(String path, {Map<String, dynamic>? body}) =>
      api.put(path, body: body);

  Future<Map<String, dynamic>> deleteAction(String path) => api.delete(path);
}
