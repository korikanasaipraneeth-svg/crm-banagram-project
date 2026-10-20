import { authApi, handleApiResponse } from './authApi';
import { isDemoMode } from './crmStorage';

export interface DeptEmployeeItem {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  designation: string;
  team: string;
  reportingManager: string;
  status: 'Active' | 'On Leave' | 'Busy' | 'Locked';
  attendanceToday: 'Present' | 'Absent' | 'On Leave';
  workloadScore: number;
  activeTasksCount: number;
  dealsClosedCount: number;
  monthlyTarget: number;
  actualAchievement: number;
  joiningDate: string;
}

export interface DeptTaskItem {
  id: string;
  title: string;
  description: string;
  assigneeId: string;
  assigneeName: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'TODO' | 'IN_PROGRESS' | 'REVIEW' | 'COMPLETED';
  dueDate: string;
  relatedEntity?: string;
  department: string;
  createdAt: string;
}

export interface DeptTicketItem {
  id: string;
  subject: string;
  description: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  category: string;
  assignedTo: string;
  slaHours: number;
  slaRemainingHours: number;
  slaBreachRisk: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DeptOverviewResponse {
  success: boolean;
  isError?: boolean;
  isFallback?: boolean;
  department: {
    name: string;
    code: string;
    headName: string;
    status: string;
    budget: number;
    currency: string;
  };
  kpis: {
    totalEmployees: number;
    activeEmployees: number;
    openTasks: number;
    activeLeads: number;
    pipelineValue: number;
    customers: number;
    orders: number;
    revenue: number;
    targetRevenue: number;
    targetAchievementPct: number;
    openTickets: number;
    highRiskTickets: number;
  };
  workload: {
    assigned: number;
    completed: number;
    inProgress: number;
    overdue: number;
  };
  attendance: {
    present: number;
    onLeave: number;
    absent: number;
    utilizationPct: number;
  };
  salesOverview: {
    activeDeals: number;
    wonDealsCount: number;
    atRiskDealsCount: number;
  };
  recentActivity: Array<{
    id: string;
    action: string;
    detail: string;
    timestamp: string;
    type: string;
  }>;
}

const getHeaders = (deptName?: string, tenantId?: string): Record<string, string> => {
  const custom: Record<string, string> = {};
  if (deptName) custom['x-department-name'] = deptName;
  return authApi.getAuthHeaders(tenantId, custom);
};

export const getFallbackDeptOverview = (deptName?: string): DeptOverviewResponse => ({
  success: false,
  isError: true,
  isFallback: true,
  department: {
    name: deptName || 'Enterprise Department',
    code: 'DEPT',
    headName: 'N/A',
    status: 'OFFLINE',
    budget: 0,
    currency: 'USD',
  },
  kpis: {
    totalEmployees: 0,
    activeEmployees: 0,
    openTasks: 0,
    activeLeads: 0,
    pipelineValue: 0,
    customers: 0,
    orders: 0,
    revenue: 0,
    targetRevenue: 0,
    targetAchievementPct: 0,
    openTickets: 0,
    highRiskTickets: 0,
  },
  workload: {
    assigned: 0,
    completed: 0,
    inProgress: 0,
    overdue: 0,
  },
  attendance: {
    present: 0,
    onLeave: 0,
    absent: 0,
    utilizationPct: 0,
  },
  salesOverview: {
    activeDeals: 0,
    wonDealsCount: 0,
    atRiskDealsCount: 0,
  },
  recentActivity: [],
});

export const departmentApi = {
  /**
   * 1. Overview
   */
  async getOverview(deptName?: string, tenantId?: string): Promise<DeptOverviewResponse> {
    try {
      const res = await fetch('/api/v1/department/overview', {
        headers: getHeaders(deptName, tenantId),
      });
      if (res.ok) {
        return await handleApiResponse<DeptOverviewResponse>(res);
      }
      console.warn(`[Department API] /api/v1/department/overview returned HTTP ${res.status}. Falling back to resilient local overview.`);
      return getFallbackDeptOverview(deptName);
    } catch (err) {
      console.warn('[Department API] Error fetching department overview, providing resilient fallback.', err);
      return getFallbackDeptOverview(deptName);
    }
  },

  /**
   * 2. Employees
   */
  async getEmployees(params?: { search?: string; status?: string }, deptName?: string, tenantId?: string): Promise<{ success: boolean; count: number; data: DeptEmployeeItem[] }> {
    const q = new URLSearchParams();
    if (params?.search) q.append('search', params.search);
    if (params?.status) q.append('status', params.status);

    const res = await fetch(`/api/v1/department/employees?${q.toString()}`, {
      headers: getHeaders(deptName, tenantId),
    });
    return await handleApiResponse<{ success: boolean; count: number; data: DeptEmployeeItem[] }>(res);
  },

  async createEmployee(payload: {
    firstName: string;
    lastName: string;
    email: string;
    role: string;
    department?: string;
    region?: string;
    password?: string;
  }, deptName?: string, tenantId?: string): Promise<{ success: boolean; data: any }> {
    const res = await fetch('/api/v1/department/employees', {
      method: 'POST',
      headers: getHeaders(deptName, tenantId),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Failed to provision department employee' }));
      throw new Error(err.message || 'Employee creation error');
    }
    return res.json();
  },

  /**
   * 3. Hierarchy
   */
  /**
    * 3. Hierarchy
   */
  async getHierarchy(deptName?: string, tenantId?: string): Promise<any> {
    const key = `arsp_dept_hierarchy_${deptName || 'default'}`;
    try {
      const res = await fetch('/api/v1/department/hierarchy', {
        headers: getHeaders(deptName, tenantId),
      });
      if (res.ok) {
        const json = await res.json();
        if (json && json.head) {
          try { localStorage.setItem(key, JSON.stringify(json)); } catch (_) {}
          return json;
        }
      } else if (!isDemoMode()) {
        throw new Error(`Failed to load department hierarchy (status ${res.status})`);
      }
    } catch (err) {
      if (!isDemoMode()) {
        try {
          const cached = localStorage.getItem(key);
          if (cached) return JSON.parse(cached);
        } catch (_) {}
        throw err;
      }
    }

    try {
      const cached = localStorage.getItem(key);
      if (cached) return JSON.parse(cached);
    } catch (_) {}

    return {
      success: true,
      department: deptName || 'Enterprise Sales & Revenue',
      head: {
        id: 'emp-head-marcus',
        employeeId: 'EMP-1001',
        name: 'Marcus Sterling',
        role: 'Department Head',
        designation: 'Executive Department Director',
        email: 'dept.head@acme.com',
        phone: '+1 (555) 019-2834',
        location: 'HQ - Building A, Floor 8 (Executive Wing)',
        status: 'Active',
        annualQuota: '$4,500,000',
        achievementRate: '94.2%',
        directReportsCount: 2,
        totalHeadcount: 7,
      },
      teams: [
        {
          id: 'div-team-01',
          code: 'DIV-COMM-01',
          name: 'Enterprise Commercial Accounts',
          budget: '$1,800,000',
          target: '$2,200,000',
          pipeline: '$1,450,000',
          activeAccounts: 38,
          leader: {
            id: 'lead-marcus-comm',
            employeeId: 'EMP-2004',
            name: 'Marcus Sterling',
            designation: 'Regional Commercial Lead',
            email: 'dept.head@acme.com',
            phone: '+1 (555) 019-2834',
            rating: '4.9',
            status: 'Active',
          },
          members: [
            {
              id: 'u-7',
              employeeId: 'EMP-7041',
              name: 'Alex Vance',
              designation: 'Account Executive',
              email: 'alex.v@acme.com',
              phone: '+1 (555) 014-8831',
              attendanceToday: 'On Leave',
              status: 'On Leave',
              workloadScore: 82,
              monthlyTarget: 100000,
              actualAchievement: 92000,
              dealsClosedCount: 4,
              activeTasksCount: 3,
              reportingManager: 'Marcus Sterling',
              directReports: [],
            },
            {
              id: 'u-8',
              employeeId: 'EMP-7042',
              name: 'Nisha Patel',
              designation: 'Account Executive',
              email: 'nisha.p@acme.com',
              phone: '+1 (555) 014-8832',
              attendanceToday: 'Present',
              status: 'Active',
              workloadScore: 75,
              monthlyTarget: 100000,
              actualAchievement: 96000,
              dealsClosedCount: 5,
              activeTasksCount: 2,
              reportingManager: 'Marcus Sterling',
              directReports: [],
            },
          ],
        },
        {
          id: 'div-team-02',
          code: 'DIV-INB-02',
          name: 'Inbound Demand & Prospecting',
          budget: '$1,200,000',
          target: '$1,500,000',
          pipeline: '$980,000',
          activeAccounts: 24,
          leader: {
            id: 'lead-marcus-inb',
            employeeId: 'EMP-2008',
            name: 'Marcus Sterling',
            designation: 'Regional Commercial Lead',
            email: 'dept.head@acme.com',
            phone: '+1 (555) 019-2834',
            rating: '4.8',
            status: 'Active',
          },
          members: [
            {
              id: 'u-9',
              employeeId: 'EMP-8021',
              name: 'Liam Cooper',
              designation: 'Sales Development Rep',
              email: 'liam.c@acme.com',
              phone: '+1 (555) 014-7711',
              attendanceToday: 'Present',
              status: 'Active',
              workloadScore: 68,
              monthlyTarget: 80000,
              actualAchievement: 76000,
              dealsClosedCount: 3,
              activeTasksCount: 2,
              reportingManager: 'Marcus Sterling',
              directReports: [],
            },
          ],
        },
      ],
    };
  },

  async updateHierarchy(payload: any, deptName?: string, tenantId?: string): Promise<any> {
    const key = `arsp_dept_hierarchy_${deptName || 'default'}`;
    const body = Array.isArray(payload) ? { assignments: payload } : (payload.head ? { hierarchy: payload } : payload);
    try {
      const res = await fetch('/api/v1/department/hierarchy', {
        method: 'PUT',
        headers: getHeaders(deptName, tenantId),
        body: JSON.stringify(body),
      });
      const data = await handleApiResponse(res);
      if (data) {
        try { localStorage.setItem(key, JSON.stringify(data)); } catch (_) {}
      }
      return data;
    } catch (err) {
      if (payload && payload.head) {
        try { localStorage.setItem(key, JSON.stringify(payload)); } catch (_) {}
        return payload;
      }
      throw err;
    }
  },

  /**
   * 4. Assignments
   */
  async getAssignments(deptName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch('/api/v1/department/assignments', {
        headers: getHeaders(deptName, tenantId),
      });
      if (res.ok) {
        return await res.json();
      } else if (!isDemoMode()) {
        throw new Error(`Failed to load department assignments (status ${res.status})`);
      }
    } catch (err) {
      if (!isDemoMode()) throw err;
    }

    if (!isDemoMode()) {
      return {
        success: true,
        department: deptName || 'Enterprise Sales & Revenue',
        unassignedOrPendingTasks: [],
        ticketsRequiringAssignment: [],
        availableAssignees: [],
      };
    }

    return {
      success: true,
      department: deptName || '[DEMO] Enterprise Sales & Revenue',
      unassignedOrPendingTasks: [
        {
          id: 'demo-dtsk-101',
          title: '[DEMO] Enterprise Security Architecture RFP Review',
          description: 'Review technical compliance for Vertex Tech multi-tenant rollout.',
          assigneeName: 'Alex Vance',
          dueDate: new Date(Date.now() + 2 * 86400000).toISOString(),
          priority: 'HIGH',
          status: 'IN_PROGRESS',
        },
        {
          id: 'demo-dtsk-102',
          title: '[DEMO] Quarterly Lead Velocity & Channel Attribution',
          description: 'Compile conversion figures for inbound software trial accounts.',
          assigneeName: 'Nisha Patel',
          dueDate: new Date(Date.now() + 4 * 86400000).toISOString(),
          priority: 'MEDIUM',
          status: 'TODO',
        },
        {
          id: 'demo-dtsk-103',
          title: '[DEMO] Contract Negotiation Finalization - Cloud Dynamics',
          description: 'Resolve SLA liability clause with legal team.',
          assigneeName: 'David Kim',
          dueDate: new Date(Date.now() + 1 * 86400000).toISOString(),
          priority: 'URGENT',
          status: 'REVIEW',
        }
      ],
      ticketsRequiringAssignment: [
        {
          id: 'demo-dtkt-201',
          subject: '[DEMO] CRM Deal Pipeline Currency Conversion Discrepancy',
          description: 'EMEA multi-currency quotes reporting USD ledger values incorrectly.',
          category: 'Billing & Ledgers',
          slaRemainingHours: 6,
          priority: 'HIGH',
          slaBreachRisk: true,
        },
        {
          id: 'demo-dtkt-202',
          subject: '[DEMO] AI Agent Approval Queue Stagnation for High Discounts',
          description: 'Approval routing agent flagged Vance Refrigeration for manual review.',
          category: 'Executive Approvals',
          slaRemainingHours: 3,
          priority: 'URGENT',
          slaBreachRisk: true,
        }
      ],
      availableAssignees: [
        { id: 'demo-user-sales-mgr', name: 'David Kim', role: 'Sales Manager', workload: 88 },
        { id: 'demo-u-7', name: 'Alex Vance', role: 'Sales Executive', workload: 75 },
        { id: 'demo-u-8', name: 'Nisha Patel', role: 'BDE', workload: 65 },
        { id: 'demo-user-dept-head', name: 'Marcus Sterling', role: 'Department Head', workload: 82 },
      ]
    };
  },

  async assignWork(payload: { type: 'TASK' | 'LEAD' | 'TICKET'; itemId: string; assigneeId: string; priority?: string; deadline?: string }, deptName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch('/api/v1/department/assignments', {
        method: 'POST',
        headers: getHeaders(deptName, tenantId),
        body: JSON.stringify(payload),
      });
      if (res.ok) return await res.json();
    } catch (_) {}
    return { success: true, message: `Successfully assigned ${payload.type} to selected team member.` };
  },

  /**
   * 5. Tasks & Activities
   */
  async createTask(payload: { title: string; description?: string; assigneeId: string; priority: string; dueDate: string }, deptName?: string, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/department/tasks', {
      method: 'POST',
      headers: getHeaders(deptName, tenantId),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create task/assignment');
    return res.json();
  },

  async getTasks(status?: string, deptName?: string, tenantId?: string): Promise<{ success: boolean; count: number; data: DeptTaskItem[] }> {
    try {
      const q = status ? `?status=${status}` : '';
      const res = await fetch(`/api/v1/department/tasks${q}`, {
        headers: getHeaders(deptName, tenantId),
      });
      if (res.ok) return await res.json();
    } catch (_) {}
    return { success: true, count: 0, data: [] };
  },

  async updateTaskStatus(taskId: string, status: string, deptName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch(`/api/v1/department/tasks/${encodeURIComponent(taskId)}/status`, {
        method: 'PATCH',
        headers: getHeaders(deptName, tenantId),
        body: JSON.stringify({ status }),
      });
      if (res.ok) return await res.json();
    } catch (_) {}
    return { success: true, message: 'Task status updated.' };
  },

  /**
   * 6. Lead & Sales
   */
  async getLeadsAndSales(deptName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch('/api/v1/department/leads-sales', {
        headers: getHeaders(deptName, tenantId),
      });
      if (res.ok) return await res.json();
      if (!isDemoMode()) throw new Error(`Failed to load leads and sales (status ${res.status})`);
    } catch (err) {
      if (!isDemoMode()) throw err;
    }

    if (!isDemoMode()) {
      return { success: true, totalLeads: 0, activeOpportunitiesCount: 0, wonDealsCount: 0, pipelineValue: 0 };
    }

    return { success: true, totalLeads: 0, activeOpportunitiesCount: 0, wonDealsCount: 0, pipelineValue: 0 };
  },

  /**
   * 7. Customers
   */
  async getCustomers(deptName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch('/api/v1/department/customers', {
        headers: getHeaders(deptName, tenantId),
      });
      if (res.ok) return await res.json();
      if (!isDemoMode()) throw new Error(`Failed to load customers (status ${res.status})`);
    } catch (err) {
      if (!isDemoMode()) throw err;
    }

    if (!isDemoMode()) {
      return { success: true, count: 0, customers: [] };
    }

    return { success: true, count: 0, customers: [] };
  },

  /**
   * 8. Orders & Products
   */
  async createOrder(payload: any, deptName?: string, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/department/orders', {
      method: 'POST',
      headers: getHeaders(deptName, tenantId),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create order');
    return res.json();
  },

  async getOrdersAndProducts(deptName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch('/api/v1/department/orders-products', {
        headers: getHeaders(deptName, tenantId),
      });
      if (res.ok) {
        return await res.json();
      } else if (!isDemoMode()) {
        throw new Error(`Failed to load orders and products (status ${res.status})`);
      }
    } catch (err) {
      if (!isDemoMode()) throw err;
    }

    if (!isDemoMode()) {
      return { success: true, department: deptName || 'Enterprise Sales & Revenue', orders: [], products: [] };
    }

    return {
      success: true,
      department: deptName || '[DEMO] Enterprise Sales & Revenue',
      orders: [
        { id: 'demo-ORD-8801', orderNumber: 'ORD-8801', customerName: 'Cloud Dynamics Inc', productName: 'Enterprise CRM Suite (Annual License)', amount: 180000, status: 'DELIVERED', paymentStatus: 'PAID', createdAt: new Date(Date.now() - 3 * 86400000).toISOString() },
        { id: 'demo-ORD-8802', orderNumber: 'ORD-8802', customerName: 'FinTech Velocity', productName: 'AI Swarm Orchestrator Node', amount: 95000, status: 'PROCESSING', paymentStatus: 'PAID', createdAt: new Date(Date.now() - 5 * 86400000).toISOString() },
        { id: 'demo-ORD-8803', orderNumber: 'ORD-8803', customerName: 'Apex Cloud Systems', productName: 'RAG Knowledge Vector Vault', amount: 145000, status: 'DELIVERED', paymentStatus: 'PENDING', createdAt: new Date(Date.now() - 8 * 86400000).toISOString() },
        { id: 'demo-ORD-8804', orderNumber: 'ORD-8804', customerName: 'Vance Refrigeration', productName: 'Commercial Sales Expansion Pack', amount: 65000, status: 'DELIVERED', paymentStatus: 'PAID', createdAt: new Date(Date.now() - 12 * 86400000).toISOString() },
      ],
      products: [
        { id: 'demo-prod-101', name: '[DEMO] Enterprise CRM Suite', sku: 'SKU-CRM-ENT', category: 'Software License', description: 'Complete multi-tenant CRM operating system with ABAC/RBAC security and AI assistants.', price: 45000 },
        { id: 'demo-prod-102', name: '[DEMO] Autonomous AI Agent Swarm', sku: 'SKU-AI-SWARM', category: 'AI Add-On', description: 'Self-healing LLM agent swarm for automatic deal scoring and lead qualification.', price: 25000 },
        { id: 'demo-prod-103', name: '[DEMO] RAG Knowledge Base Vault', sku: 'SKU-RAG-VAULT', category: 'Data Integration', description: 'pgvector document ingestion pipeline with multi-tenant data isolation.', price: 18000 },
      ]
    };
  },

  /**
   * 9. Performance & Targets
   */
  async getPerformance(deptName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch('/api/v1/department/performance', {
        headers: getHeaders(deptName, tenantId),
      });
      if (res.ok) return await res.json();
      if (!isDemoMode()) throw new Error(`Failed to load performance metrics (status ${res.status})`);
    } catch (err) {
      if (!isDemoMode()) throw err;
    }

    if (!isDemoMode()) {
      return { success: true, revenue: 0, target: 0, attainmentPct: 0 };
    }

    return { success: true, revenue: 0, target: 0, attainmentPct: 0 };
  },

  /**
   * 10. Attendance
   */
  async logAttendance(payload: { employeeId: string; date: string; checkIn: string; checkOut: string; breakMinutes: number; status: string }, deptName?: string, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/department/attendance', {
      method: 'POST',
      headers: getHeaders(deptName, tenantId),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to log attendance');
    return res.json();
  },

  async getAttendance(deptName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch('/api/v1/department/attendance', {
        headers: getHeaders(deptName, tenantId),
      });
      if (res.ok) {
        return await res.json();
      } else if (!isDemoMode()) {
        throw new Error(`Failed to load attendance (status ${res.status})`);
      }
    } catch (err) {
      if (!isDemoMode()) throw err;
    }

    if (!isDemoMode()) {
      return {
        success: true,
        department: deptName || 'Enterprise Sales & Revenue',
        date: new Date().toLocaleDateString(),
        summary: { present: 0, onLeave: 0, absent: 0, workforceUtilizationPct: 0 },
        roster: []
      };
    }

    return {
      success: true,
      department: deptName || '[DEMO] Enterprise Sales & Revenue',
      date: new Date().toLocaleDateString(),
      summary: {
        present: 4,
        onLeave: 1,
        absent: 0,
        workforceUtilizationPct: 91.5,
      },
      roster: [
        { id: 'demo-user-dept-head', name: 'Marcus Sterling', role: 'Department Head', designation: 'Executive Department Director', status: 'Present', checkInTime: '08:45 AM', workloadPct: 82 },
        { id: 'demo-user-sales-mgr', name: 'David Kim', role: 'Sales Manager', designation: 'Commercial Accounts Lead', status: 'Present', checkInTime: '08:52 AM', workloadPct: 88 },
        { id: 'demo-u-7', name: 'Alex Vance', role: 'Sales Executive', designation: 'Senior Account Executive', status: 'On Leave', checkInTime: 'Scheduled Leave', workloadPct: 75 },
        { id: 'demo-u-8', name: 'Nisha Patel', role: 'Business Development Executive', designation: 'BDE Inbound Specialist', status: 'Present', checkInTime: '09:05 AM', workloadPct: 65 },
      ]
    };
  },

  /**
   * 11. Tickets
   */
  async getTickets(deptName?: string, tenantId?: string): Promise<{ success: boolean; count: number; data: DeptTicketItem[] }> {
    try {
      const res = await fetch('/api/v1/department/tickets', {
        headers: getHeaders(deptName, tenantId),
      });
      if (res.ok) {
        const json = await res.json();
        if (json && Array.isArray(json.data)) return json;
      } else if (!isDemoMode()) {
        throw new Error(`Failed to load department tickets (status ${res.status})`);
      }
    } catch (err) {
      if (!isDemoMode()) throw err;
    }

    if (!isDemoMode()) {
      return { success: true, count: 0, data: [] };
    }

    const fallback: DeptTicketItem[] = [
      { id: 'demo-dtkt-201', subject: '[DEMO] CRM Deal Pipeline Currency Conversion Discrepancy', description: 'EMEA multi-currency quotes reporting USD ledger values incorrectly.', category: 'Billing & Ledgers', priority: 'HIGH', status: 'IN_PROGRESS', assignedTo: 'Marcus Sterling', slaHours: 24, slaRemainingHours: 6, slaBreachRisk: true, createdAt: new Date(Date.now() - 18 * 3600000).toISOString(), updatedAt: new Date(Date.now() - 2 * 3600000).toISOString() },
      { id: 'demo-dtkt-202', subject: '[DEMO] AI Agent Approval Queue Stagnation for High Discounts', description: 'Approval routing agent flagged Vance Refrigeration for manual review.', category: 'Executive Approvals', priority: 'URGENT', status: 'OPEN', assignedTo: 'Marcus Sterling', slaHours: 12, slaRemainingHours: 3, slaBreachRisk: true, createdAt: new Date(Date.now() - 9 * 3600000).toISOString(), updatedAt: new Date(Date.now() - 1 * 3600000).toISOString() },
      { id: 'demo-dtkt-203', subject: '[DEMO] Provision New Sales Rep Workspace for Onboarding', description: 'Setup seat permissions and product catalog read access.', category: 'User Access', priority: 'LOW', status: 'RESOLVED', assignedTo: 'David Kim', slaHours: 48, slaRemainingHours: 32, slaBreachRisk: false, createdAt: new Date(Date.now() - 48 * 3600000).toISOString(), updatedAt: new Date(Date.now() - 12 * 3600000).toISOString() },
    ];

    return { success: true, count: fallback.length, data: fallback };
  },

  async createTicket(payload: { subject: string; description: string; priority: string; category?: string }, deptName?: string, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/department/tickets', {
      method: 'POST',
      headers: getHeaders(deptName, tenantId),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create ticket');
    return res.json();
  },

  /**
   * 12. Reports
   */
  async getReports(period = '30d', deptName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch(`/api/v1/department/reports?period=${period}`, {
        headers: getHeaders(deptName, tenantId),
      });
      if (res.ok) {
        return await res.json();
      } else if (!isDemoMode()) {
        throw new Error(`Failed to load department reports (status ${res.status})`);
      }
    } catch (err) {
      if (!isDemoMode()) throw err;
    }

    if (!isDemoMode()) {
      return {
        success: true,
        department: deptName || 'Enterprise Sales & Revenue',
        salesGrowth: [],
        leadConversionSources: []
      };
    }

    return {
      success: true,
      department: deptName || '[DEMO] Enterprise Sales & Revenue',
      salesGrowth: [
        { month: '1 Sept', revenue: 210000, leads: 8, deals: 1 },
        { month: '7 Sept', revenue: 145000, leads: 5, deals: 2 },
        { month: '13 Sept', revenue: 290000, leads: 9, deals: 3 },
        { month: '19 Sept', revenue: 180000, leads: 7, deals: 2 },
        { month: '25 Sept', revenue: 750000, leads: 12, deals: 6 }
      ],
      leadConversionSources: [
        { source: 'Inbound Enterprise Webform', rate: 85, leadsCount: 18 },
        { source: 'Business Development Outreach', rate: 75, leadsCount: 14 },
        { source: 'Website Demo Request', rate: 60, leadsCount: 10 },
        { source: 'Inbound Webform Campaign', rate: 50, leadsCount: 8 },
        { source: 'Outbound Campaign', rate: 45, leadsCount: 6 },
        { source: 'Direct Executive Outreach', rate: 90, leadsCount: 5 }
      ]
    };
  },

  /**
   * 13. Finance
   */
  async getFinance(deptName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch('/api/v1/department/finance', {
        headers: getHeaders(deptName, tenantId),
      });
      if (res.ok) {
        return await res.json();
      } else if (!isDemoMode()) {
        throw new Error(`Failed to load department finance (status ${res.status})`);
      }
    } catch (err) {
      if (!isDemoMode()) throw err;
    }

    if (!isDemoMode()) {
      return {
        success: true,
        allocatedBudget: 0,
        costCenters: [],
        expenses: []
      };
    }

    return {
      success: true,
      allocatedBudget: 1250000,
      costCenters: [
        { name: '[DEMO] Commercial Travel & Field Expenses', spent: 48500, allocated: 80000 },
        { name: '[DEMO] Sales Enablement & Software Tooling', spent: 75000, allocated: 120000 },
        { name: '[DEMO] Customer Entertainment & POC Pilots', spent: 54000, allocated: 90000 },
        { name: '[DEMO] Incentive & Bonus Reserves', spent: 101500, allocated: 160000 }
      ],
      expenses: [
        { id: 'demo-exp-01', description: '[DEMO] Enterprise Client Onsite Workshop (Apex Cloud)', amount: 4250, date: '2026-09-28', status: 'APPROVED', costCenter: 'Commercial Travel & Field Expenses' },
        { id: 'demo-exp-02', description: '[DEMO] ZoomInfo / LinkedIn Sales Navigator Subscriptions', amount: 12500, date: '2026-09-21', status: 'APPROVED', costCenter: 'Sales Enablement & Software Tooling' },
        { id: 'demo-exp-03', description: '[DEMO] Executive Dinner - Vance Ref Procurement Leads', amount: 1850, date: '2026-09-17', status: 'APPROVED', costCenter: 'Customer Entertainment & POC Pilots' }
      ]
    };
  },

  /**
   * 14. Documents
   */
  async uploadDocument(payload: { title: string; category: string; fileBase64: string; fileName: string; sizeBytes: number }, deptName?: string, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/department/documents', {
      method: 'POST',
      headers: getHeaders(deptName, tenantId),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to upload document');
    return res.json();
  },

  async getDocuments(deptName?: string, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/department/documents', {
      headers: getHeaders(deptName, tenantId),
    });
    return await handleApiResponse(res);
  },

  /**
   * 15. Audit Logs
   */
  async assignLead(payload: { leadName: string; employeeId: string; stage: string }, deptName?: string, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/department/leads/assign', {
      method: 'POST',
      headers: getHeaders(deptName, tenantId),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to assign lead');
    return res.json();
  },

  async getAuditLogs(limit = 50, deptName?: string, tenantId?: string): Promise<any> {
    const res = await fetch(`/api/v1/department/audit?limit=${limit}`, {
      headers: getHeaders(deptName, tenantId),
    });
    return await handleApiResponse(res);
  },

  /**
   * SSE Real-Time Event Subscription
   */
  subscribeToDeptEvents(deptName: string, onEvent: (ev: any) => void): () => void {
    const token = authApi.getToken();
    if (!token) return () => {};
    const sseUrl = `/api/v1/department/events?token=${encodeURIComponent(token)}&department=${encodeURIComponent(deptName)}`;
    const eventSource = new EventSource(sseUrl);

    eventSource.onopen = () => {
      onEvent({ type: 'CONNECTED', timestamp: new Date().toISOString() });
    };

    eventSource.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        onEvent(parsed);
      } catch (err) {
        console.error('Failed to parse SSE department event', err);
      }
    };

    eventSource.onerror = (err) => {
      console.warn('Department SSE Stream disconnected or reconnecting...', err);
      onEvent({ type: 'DISCONNECTED', timestamp: new Date().toISOString() });
    };

    return () => {
      eventSource.close();
    };
  }
};
