class LeadModel {
  final String id;
  final String name;
  final String contactPerson;
  final String email;
  final String? phone;
  final String company;
  final String status;
  final String source;
  final double value;
  final int score;
  final String? assignedTo;
  final String? notes;
  final String? createdAt;

  const LeadModel({
    required this.id,
    required this.name,
    this.contactPerson = '',
    required this.email,
    this.phone,
    required this.company,
    required this.status,
    required this.source,
    required this.value,
    required this.score,
    this.assignedTo,
    this.notes,
    this.createdAt,
  });

  factory LeadModel.fromJson(Map<String, dynamic> json) {
    return LeadModel(
      id: (json['id'] ?? '').toString(),
      name: (json['name'] ?? json['company'] ?? json['full_name'] ?? 'Unnamed Lead').toString(),
      contactPerson: (json['contactPerson'] ?? json['contact_person'] ?? '').toString(),
      email: (json['email'] ?? '').toString(),
      phone: json['phone']?.toString(),
      company: (json['company'] ?? json['organization'] ?? json['name'] ?? '').toString(),
      status: (json['status'] ?? 'New').toString(),
      source: (json['source'] ?? 'Direct').toString(),
      value: double.tryParse((json['value'] ?? json['estimated_value'] ?? 0).toString()) ?? 0,
      score: int.tryParse((json['aiScore'] ?? json['score'] ?? json['lead_score'] ?? 0).toString()) ?? 0,
      assignedTo: (json['assignedToName'] ?? json['assignedTo'] ?? json['assigned_to'] ?? json['forwardedTo'])?.toString(),
      notes: json['notes']?.toString(),
      createdAt: (json['createdAt'] ?? json['created_at'])?.toString(),
    );
  }
}

class CustomerModel {
  final String id;
  final String name;
  final String email;
  final String? phone;
  final String industry;
  final String tier;
  final String status;
  final String? location;
  final double lifetimeValue;
  final int healthScore;

  const CustomerModel({
    required this.id,
    required this.name,
    required this.email,
    this.phone,
    required this.industry,
    required this.tier,
    required this.status,
    this.location,
    required this.lifetimeValue,
    this.healthScore = 90,
  });

  factory CustomerModel.fromJson(Map<String, dynamic> json) {
    return CustomerModel(
      id: (json['id'] ?? '').toString(),
      name: (json['name'] ?? json['company_name'] ?? json['companyName'] ?? 'Customer').toString(),
      email: (json['email'] ?? '').toString(),
      phone: json['phone']?.toString(),
      industry: (json['industry'] ?? 'Enterprise').toString(),
      tier: (json['tier'] ?? json['account_tier'] ?? 'Enterprise').toString(),
      status: (json['status'] ?? 'Active').toString(),
      location: (json['location'] ?? json['region'] ?? json['city'])?.toString(),
      lifetimeValue: double.tryParse((json['lifetimeValue'] ?? json['lifetime_value'] ?? json['arr'] ?? json['totalRevenue'] ?? 0).toString()) ?? 0,
      healthScore: int.tryParse((json['healthScore'] ?? json['health_score'] ?? 92).toString()) ?? 92,
    );
  }
}

class DealModel {
  final String id;
  final String title;
  final String customerName;
  final String? customerId;
  final String stage;
  final String status;
  final double value;
  final int probability;
  final int riskScore;
  final String? owner;
  final String? expectedClose;

  const DealModel({
    required this.id,
    required this.title,
    required this.customerName,
    this.customerId,
    required this.stage,
    this.status = 'ACTIVE',
    required this.value,
    required this.probability,
    this.riskScore = 10,
    this.owner,
    this.expectedClose,
  });

  factory DealModel.fromJson(Map<String, dynamic> json) {
    return DealModel(
      id: (json['id'] ?? '').toString(),
      title: (json['title'] ?? json['name'] ?? 'Untitled Deal').toString(),
      customerName: (json['customerName'] ?? json['customer_name'] ?? json['company'] ?? '').toString(),
      customerId: (json['customerId'] ?? json['customer_id'])?.toString(),
      stage: (json['stage'] ?? 'Discovery').toString(),
      status: (json['status'] ?? 'ACTIVE').toString(),
      value: double.tryParse((json['value'] ?? json['amount'] ?? 0).toString()) ?? 0,
      probability: int.tryParse((json['probability'] ?? json['winProbability'] ?? 65).toString()) ?? 65,
      riskScore: int.tryParse((json['riskScore'] ?? json['risk_score'] ?? 12).toString()) ?? 12,
      owner: (json['ownerName'] ?? json['owner_name'] ?? json['owner'])?.toString(),
      expectedClose: (json['expectedClose'] ?? json['expected_close'])?.toString(),
    );
  }
}

class TaskModel {
  final String id;
  final String title;
  final String description;
  final String priority;
  final String status;
  final String? dueDate;
  final String? assigneeName;

  const TaskModel({
    required this.id,
    required this.title,
    this.description = '',
    required this.priority,
    required this.status,
    this.dueDate,
    this.assigneeName,
  });

  factory TaskModel.fromJson(Map<String, dynamic> json) {
    return TaskModel(
      id: (json['id'] ?? '').toString(),
      title: (json['title'] ?? 'Untitled Task').toString(),
      description: (json['description'] ?? '').toString(),
      priority: (json['priority'] ?? 'Medium').toString(),
      status: (json['status'] ?? 'Pending').toString(),
      dueDate: (json['dueDate'] ?? json['due_date'])?.toString(),
      assigneeName: (json['assigneeName'] ?? json['assignee_name'])?.toString(),
    );
  }
}

class TicketModel {
  final String id;
  final String subject;
  final String description;
  final String priority;
  final String status;
  final String? category;
  final String? assignedTo;
  final String? createdAt;

  const TicketModel({
    required this.id,
    required this.subject,
    this.description = '',
    required this.priority,
    required this.status,
    this.category,
    this.assignedTo,
    this.createdAt,
  });

  factory TicketModel.fromJson(Map<String, dynamic> json) {
    return TicketModel(
      id: (json['id'] ?? '').toString(),
      subject: (json['subject'] ?? json['title'] ?? 'Support Ticket').toString(),
      description: (json['description'] ?? '').toString(),
      priority: (json['priority'] ?? 'Medium').toString(),
      status: (json['status'] ?? 'Open').toString(),
      category: json['category']?.toString(),
      assignedTo: (json['assignedTo'] ?? json['assigned_to'])?.toString(),
      createdAt: (json['createdAt'] ?? json['created_at'])?.toString(),
    );
  }
}

class TimesheetModel {
  final String id;
  final String project;
  final String description;
  final double hours;
  final String date;
  final bool billable;

  const TimesheetModel({
    required this.id,
    required this.project,
    required this.description,
    required this.hours,
    required this.date,
    required this.billable,
  });

  factory TimesheetModel.fromJson(Map<String, dynamic> json) {
    return TimesheetModel(
      id: (json['id'] ?? '').toString(),
      project: (json['project'] ?? json['task_name'] ?? 'General').toString(),
      description: (json['description'] ?? '').toString(),
      hours: double.tryParse((json['hours'] ?? 0).toString()) ?? 0,
      date: (json['date'] ?? json['work_date'] ?? '').toString(),
      billable: json['billable'] == true || json['is_billable'] == true,
    );
  }
}

class TimeOffModel {
  final String id;
  final String type;
  final String startDate;
  final String endDate;
  final String status;
  final String reason;
  final String? employeeName;

  const TimeOffModel({
    required this.id,
    required this.type,
    required this.startDate,
    required this.endDate,
    required this.status,
    required this.reason,
    this.employeeName,
  });

  factory TimeOffModel.fromJson(Map<String, dynamic> json) {
    return TimeOffModel(
      id: (json['id'] ?? '').toString(),
      type: (json['type'] ?? json['leave_type'] ?? 'PTO').toString(),
      startDate: (json['startDate'] ?? json['start_date'] ?? '').toString(),
      endDate: (json['endDate'] ?? json['end_date'] ?? '').toString(),
      status: (json['status'] ?? 'Pending').toString(),
      reason: (json['reason'] ?? '').toString(),
      employeeName: (json['employeeName'] ?? json['userName'] ?? json['employee_name'])?.toString(),
    );
  }
}

class NotificationModel {
  final String id;
  final String title;
  final String message;
  final String type;
  final bool read;
  final String createdAt;

  const NotificationModel({
    required this.id,
    required this.title,
    required this.message,
    this.type = 'info',
    required this.read,
    required this.createdAt,
  });

  factory NotificationModel.fromJson(Map<String, dynamic> json) {
    return NotificationModel(
      id: (json['id'] ?? '').toString(),
      title: (json['title'] ?? 'Notification').toString(),
      message: (json['message'] ?? json['body'] ?? '').toString(),
      type: (json['type'] ?? 'info').toString(),
      read: json['read'] == true || json['is_read'] == true,
      createdAt: (json['createdAt'] ?? json['created_at'] ?? '').toString(),
    );
  }
}

class InvoiceModel {
  final String id;
  final String? orderId;
  final String? customerId;
  final double amount;
  final String status;
  final String? dueDate;
  final String? createdAt;

  const InvoiceModel({
    required this.id,
    this.orderId,
    this.customerId,
    required this.amount,
    required this.status,
    this.dueDate,
    this.createdAt,
  });

  bool get isPaid => status.toLowerCase() == 'paid';

  factory InvoiceModel.fromJson(Map<String, dynamic> json) {
    return InvoiceModel(
      id: (json['id'] ?? '').toString(),
      orderId: (json['orderId'] ?? json['order_id'])?.toString(),
      customerId: (json['customerId'] ?? json['customer_id'])?.toString(),
      amount: double.tryParse((json['amount'] ?? json['totalAmount'] ?? json['total_amount'] ?? 0).toString()) ?? 0,
      status: (json['status'] ?? json['paymentStatus'] ?? 'Pending').toString(),
      dueDate: (json['dueDate'] ?? json['due_date'])?.toString(),
      createdAt: (json['createdAt'] ?? json['created_at'])?.toString(),
    );
  }
}

class SearchResultModel {
  final String id;
  final String type;
  final String typeLabel;
  final String title;
  final String subtitle;
  final String details;
  final String? status;
  final String? badge;
  final String targetUrl;

  const SearchResultModel({
    required this.id,
    required this.type,
    required this.typeLabel,
    required this.title,
    required this.subtitle,
    required this.details,
    this.status,
    this.badge,
    required this.targetUrl,
  });

  factory SearchResultModel.fromJson(Map<String, dynamic> json) {
    return SearchResultModel(
      id: (json['id'] ?? json['entityId'] ?? '').toString(),
      type: (json['type'] ?? 'RECORD').toString(),
      typeLabel: (json['typeLabel'] ?? json['type'] ?? 'Record').toString(),
      title: (json['title'] ?? '').toString(),
      subtitle: (json['subtitle'] ?? '').toString(),
      details: (json['details'] ?? '').toString(),
      status: json['status']?.toString(),
      badge: json['badge']?.toString(),
      targetUrl: (json['targetUrl'] ?? '').toString(),
    );
  }
}
