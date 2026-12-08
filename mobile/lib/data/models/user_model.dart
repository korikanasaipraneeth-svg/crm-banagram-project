class UserModel {
  final String id;
  final String email;
  final String firstName;
  final String lastName;
  final String name;
  final String role;
  final String? phone;
  final String? department;
  final String? region;
  final String? organizationId;
  final String? organizationName;
  final String? tenantId;
  final String? customerId;
  final String? profilePicture;
  final String? status;
  final String? bio;
  final String? jobTitle;
  final String? employeeId;

  const UserModel({
    required this.id,
    required this.email,
    required this.firstName,
    required this.lastName,
    this.name = '',
    required this.role,
    this.phone,
    this.department,
    this.region,
    this.organizationId,
    this.organizationName,
    this.tenantId,
    this.customerId,
    this.profilePicture,
    this.status,
    this.bio,
    this.jobTitle,
    this.employeeId,
  });

  String get fullName {
    final combined = '$firstName $lastName'.trim();
    if (combined.isNotEmpty) return combined;
    if (name.trim().isNotEmpty) return name.trim();
    return email;
  }

  String get initials {
    final parts = fullName.split(RegExp(r'\s+')).where((p) => p.isNotEmpty).toList();
    if (parts.length >= 2) {
      return '${parts.first[0]}${parts.last[0]}'.toUpperCase();
    }
    if (parts.isNotEmpty) return parts.first[0].toUpperCase();
    return email.isNotEmpty ? email[0].toUpperCase() : 'U';
  }

  factory UserModel.fromJson(Map<String, dynamic> json) {
    final rawName = (json['name'] ?? '').toString().trim();
    var fName = (json['firstName'] ?? json['first_name'] ?? '').toString().trim();
    var lName = (json['lastName'] ?? json['last_name'] ?? '').toString().trim();
    if (fName.isEmpty && rawName.isNotEmpty) {
      final parts = rawName.split(RegExp(r'\s+'));
      fName = parts.first;
      lName = parts.length > 1 ? parts.sublist(1).join(' ') : '';
    }
    return UserModel(
      id: (json['id'] ?? json['userId'] ?? '').toString(),
      email: (json['email'] ?? '').toString(),
      firstName: fName,
      lastName: lName,
      name: rawName,
      role: (json['role'] ?? 'Customer').toString(),
      phone: json['phone']?.toString(),
      department: json['department']?.toString(),
      region: json['region']?.toString(),
      organizationId: (json['organizationId'] ?? json['organization_id'])?.toString(),
      organizationName: (json['organizationName'] ?? json['organization_name'])?.toString(),
      tenantId: (json['tenantId'] ?? json['tenant_id'])?.toString(),
      customerId: (json['customerId'] ?? json['customer_id'])?.toString(),
      profilePicture: (json['profilePicture'] ?? json['profile_picture'])?.toString(),
      status: json['status']?.toString(),
      bio: json['bio']?.toString(),
      jobTitle: (json['jobTitle'] ?? json['job_title'])?.toString(),
      employeeId: (json['employeeId'] ?? json['employee_id'])?.toString(),
    );
  }

  UserModel copyWith({
    String? firstName,
    String? lastName,
    String? name,
    String? phone,
    String? department,
    String? region,
    String? profilePicture,
    String? bio,
    String? jobTitle,
    String? employeeId,
  }) {
    final nextFirst = firstName ?? this.firstName;
    final nextLast = lastName ?? this.lastName;
    return UserModel(
      id: id,
      email: email,
      firstName: nextFirst,
      lastName: nextLast,
      name: name ?? '$nextFirst $nextLast'.trim(),
      role: role,
      phone: phone ?? this.phone,
      department: department ?? this.department,
      region: region ?? this.region,
      organizationId: organizationId,
      organizationName: organizationName,
      tenantId: tenantId,
      customerId: customerId,
      profilePicture: profilePicture ?? this.profilePicture,
      status: status,
      bio: bio ?? this.bio,
      jobTitle: jobTitle ?? this.jobTitle,
      employeeId: employeeId ?? this.employeeId,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'email': email,
        'firstName': firstName,
        'lastName': lastName,
        'name': fullName,
        'role': role,
        if (phone != null) 'phone': phone,
        if (department != null) 'department': department,
        if (region != null) 'region': region,
        if (organizationId != null) 'organizationId': organizationId,
        if (organizationName != null) 'organizationName': organizationName,
        if (tenantId != null) 'tenantId': tenantId,
        if (customerId != null) 'customerId': customerId,
        if (profilePicture != null) 'profilePicture': profilePicture,
        if (status != null) 'status': status,
        if (bio != null) 'bio': bio,
        if (jobTitle != null) 'jobTitle': jobTitle,
        if (employeeId != null) 'employeeId': employeeId,
      };
}
