const fs = require('fs');

// 1. Patch departmentApi.ts
{
  const filePath = 'frontend/src/services/departmentApi.ts';
  let content = fs.readFileSync(filePath, 'utf8');
  const target = content.includes('\r\n') ? '\r\n' : '\n';

  // Add isError?: boolean; isFallback?: boolean; to DeptOverviewResponse interface
  if (!content.includes('isError?: boolean;')) {
    content = content.replace(
      'export interface DeptOverviewResponse {',
      'export interface DeptOverviewResponse {' + target + '  isError?: boolean;' + target + '  isFallback?: boolean;'
    );
  }

  // Replace getFallbackDeptOverview implementation with zeroed numbers
  const oldFallbackStart = 'export const getFallbackDeptOverview = (deptName?: string): DeptOverviewResponse => ({';
  const oldFallbackEnd = '});';
  const idxStart = content.indexOf(oldFallbackStart);
  if (idxStart !== -1) {
    const idxEnd = content.indexOf(oldFallbackEnd, idxStart);
    if (idxEnd !== -1) {
      const newFallback = `export const getFallbackDeptOverview = (deptName?: string): DeptOverviewResponse => ({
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
});`.replace(/\n/g, target);

      content = content.substring(0, idxStart) + newFallback + content.substring(idxEnd + oldFallbackEnd.length);
      fs.writeFileSync(filePath, content, 'utf8');
      console.log('Successfully patched departmentApi.ts fallback');
    }
  }
}

// 2. Patch regionalApi.ts
{
  const filePath = 'frontend/src/services/regionalApi.ts';
  let content = fs.readFileSync(filePath, 'utf8');
  const target = content.includes('\r\n') ? '\r\n' : '\n';

  const oldStart = 'export const getFallbackRegionalOverview = (regionName?: string) => ({';
  const oldEnd = '  recentActivity: [],\n});';
  const oldEndCRLF = '  recentActivity: [],\r\n});';
  
  const idxStart = content.indexOf(oldStart);
  if (idxStart !== -1) {
    let idxEnd = content.indexOf(oldEnd, idxStart);
    let endLen = oldEnd.length;
    if (idxEnd === -1) {
      idxEnd = content.indexOf(oldEndCRLF, idxStart);
      endLen = oldEndCRLF.length;
    }
    // If not found, find closing bracket before export const regionalApi
    if (idxEnd === -1) {
      const regApiIdx = content.indexOf('export const regionalApi = {', idxStart);
      if (regApiIdx !== -1) {
        idxEnd = content.lastIndexOf('});', regApiIdx);
        endLen = 3;
      }
    }

    if (idxEnd !== -1) {
      const newFallback = `export const getFallbackRegionalOverview = (regionName?: string) => ({
  success: false,
  isError: true,
  isFallback: true,
  data: {
    metrics: {
      totalUsers: 0,
      totalDepartments: 0,
      totalBranches: 0,
      totalCustomers: 0,
      totalLeads: 0,
      activeOpportunities: 0,
      activeDeals: 0,
      regionalPipeline: 0,
      regionalRevenue: 0,
      targetRevenue: 0,
      targetAchievementPct: 0,
      openTickets: 0,
      pendingApprovals: 0,
    },
    branches: [],
    teams: [],
    recentActivity: [],
  },
});`.replace(/\n/g, target);

      content = content.substring(0, idxStart) + newFallback + content.substring(idxEnd + endLen);
      fs.writeFileSync(filePath, content, 'utf8');
      console.log('Successfully patched regionalApi.ts fallback');
    }
  }
}

// 3. Patch salesApi.ts
{
  const filePath = 'frontend/src/services/salesApi.ts';
  let content = fs.readFileSync(filePath, 'utf8');
  const target = content.includes('\r\n') ? '\r\n' : '\n';

  const oldStart = 'export const getFallbackSalesOverview = () => ({';
  const salesApiIdx = content.indexOf('export const salesApi = {');
  if (salesApiIdx !== -1) {
    const idxStart = content.indexOf(oldStart);
    if (idxStart !== -1 && idxStart < salesApiIdx) {
      const idxEnd = content.lastIndexOf('});', salesApiIdx);
      if (idxEnd !== -1) {
        const newFallback = `export const getFallbackSalesOverview = () => ({
  success: false,
  isError: true,
  isFallback: true,
  data: {
    totalPipeline: 0,
    wonRevenue: 0,
    activeDeals: [],
    wonDeals: [],
    lostDeals: [],
    deptTarget: {
      targetAmount: 0,
      achievedAmount: 0,
      remainingAmount: 0,
      achievementPct: 0,
    },
    atRiskDeals: [],
    overdueFollowups: [],
    pendingApprovals: [],
    conversionRate: 0,
    teamReps: [],
    stageDistribution: [],
    revenueTrends: [],
    recentActivities: [],
  },
});`.replace(/\n/g, target);

        content = content.substring(0, idxStart) + newFallback + content.substring(idxEnd + 3);
        fs.writeFileSync(filePath, content, 'utf8');
        console.log('Successfully patched salesApi.ts fallback');
      }
    }
  }
}

// 4. Patch teamApi.ts
{
  const filePath = 'frontend/src/services/teamApi.ts';
  let content = fs.readFileSync(filePath, 'utf8');
  const target = content.includes('\r\n') ? '\r\n' : '\n';

  if (!content.includes('isError?: boolean;')) {
    content = content.replace(
      'export interface TeamOverviewData {',
      'export interface TeamOverviewData {' + target + '  isError?: boolean;' + target + '  isFallback?: boolean;'
    );
  }

  const oldStart = 'export const getFallbackTeamOverview = (): TeamOverviewData => ({';
  const teamApiIdx = content.indexOf('export const teamApi = {');
  if (teamApiIdx !== -1) {
    const idxStart = content.indexOf(oldStart);
    if (idxStart !== -1 && idxStart < teamApiIdx) {
      const idxEnd = content.lastIndexOf('});', teamApiIdx);
      if (idxEnd !== -1) {
        const newFallback = `export const getFallbackTeamOverview = (): TeamOverviewData => ({
  teamName: 'Enterprise Sales Team',
  department: 'Sales',
  organizationId: 'tenant-acme',
  isError: true,
  isFallback: true,
  teamLead: {
    id: '',
    name: 'Unassigned',
    email: '',
    role: 'Team Lead',
  },
  manager: {
    id: '',
    name: 'Unassigned',
    email: '',
    role: 'Sales Manager',
  },
  kpis: {
    dailyCalls: { current: 0, target: 0, percentage: 0, subtitle: 'Data unavailable' },
    meetingsToday: { total: 0, completed: 0, pending: 0, subtitle: 'Data unavailable' },
    pendingFollowups: { total: 0, overdue: 0, subtitle: 'Data unavailable' },
    squadPerformanceIndex: { score: '0%', badge: 'Offline', subtitle: 'Performance data offline', status: 'OFFLINE' },
  },
  members: [],
});`.replace(/\n/g, target);

        content = content.substring(0, idxStart) + newFallback + content.substring(idxEnd + 3);
        fs.writeFileSync(filePath, content, 'utf8');
        console.log('Successfully patched teamApi.ts fallback');
      }
    }
  }
}

// 5. Patch executiveApi.ts
{
  const filePath = 'frontend/src/services/executiveApi.ts';
  let content = fs.readFileSync(filePath, 'utf8');
  const target = content.includes('\r\n') ? '\r\n' : '\n';

  if (!content.includes('isError?: boolean;')) {
    content = content.replace(
      'export interface ExecOverviewData {',
      'export interface ExecOverviewData {' + target + '  isError?: boolean;' + target + '  isFallback?: boolean;'
    );
  }

  const oldStart = 'export const getFallbackExecOverview = (): ExecOverviewData => ({';
  const execApiIdx = content.indexOf('export const executiveApi = {');
  if (execApiIdx !== -1) {
    const idxStart = content.indexOf(oldStart);
    if (idxStart !== -1 && idxStart < execApiIdx) {
      const idxEnd = content.lastIndexOf('});', execApiIdx);
      if (idxEnd !== -1) {
        const newFallback = `export const getFallbackExecOverview = (): ExecOverviewData => ({
  isError: true,
  isFallback: true,
  salesExecutive: {
    id: '',
    name: 'Executive',
    role: 'Sales Executive',
    email: '',
    team: '',
    department: '',
    status: 'Offline',
  },
  kpis: {
    assignedOpportunities: {
      value: 0,
      change: '0',
      changeType: 'neutral',
      subtitle: 'Data unavailable',
    },
    activePipelineValue: {
      value: '$0',
      rawNumber: 0,
      change: '0%',
      changeType: 'neutral',
      subtitle: 'Pipeline value $0',
    },
    leadsInQualification: {
      value: 0,
      change: '0',
      changeType: 'neutral',
      subtitle: 'Data unavailable',
    },
    salesQuotaTarget: {
      title: 'Sales Quota Target',
      percentage: '0%',
      closedAmount: '$0 Closed',
      targetAmount: '$0 Target',
      subtitle: '$0 Closed / $0 Target',
      status: 'OFFLINE',
    },
  },
  assignedLeads: [],
  activeDeals: [],
  activeOpportunities: [],
  aiInsight: {
    title: 'Offline',
    confidence: '0%',
    explanation: 'AI Insights currently unavailable.',
    signal: 'Neutral',
    recommendedAction: 'Retry when backend connection resumes.',
  },
  todayTasks: [],
});`.replace(/\n/g, target);

        content = content.substring(0, idxStart) + newFallback + content.substring(idxEnd + 3);
        fs.writeFileSync(filePath, content, 'utf8');
        console.log('Successfully patched executiveApi.ts fallback');
      }
    }
  }
}

// 6. Patch platformAdminApi.ts
{
  const filePath = 'frontend/src/services/platformAdminApi.ts';
  let content = fs.readFileSync(filePath, 'utf8');
  const target = content.includes('\r\n') ? '\r\n' : '\n';

  if (!content.includes('isError?: boolean;')) {
    content = content.replace(
      'export interface DashboardOverviewResponse {',
      'export interface DashboardOverviewResponse {' + target + '  isError?: boolean;' + target + '  isFallback?: boolean;'
    );
  }

  const oldStart = 'export const DEFAULT_DASHBOARD_OVERVIEW: DashboardOverviewResponse = {';
  const platformApiIdx = content.indexOf('export const platformAdminApi = {');
  if (platformApiIdx !== -1) {
    const idxStart = content.indexOf(oldStart);
    if (idxStart !== -1 && idxStart < platformApiIdx) {
      const idxEnd = content.lastIndexOf('};', platformApiIdx);
      if (idxEnd !== -1) {
        const newOverview = `export const DEFAULT_DASHBOARD_OVERVIEW: DashboardOverviewResponse = {
  success: false,
  isError: true,
  isFallback: true,
  timestamp: new Date().toISOString(),
  organizations: {
    total: 0,
    active: 0,
    suspended: 0,
    tierBreakdown: {
      ENTERPRISE: 0,
      GROWTH: 0,
      PROFESSIONAL: 0,
    },
    list: [],
  },
  users: {
    total: 0,
    active: 0,
    locked: 0,
    suspended: 0,
    newThisMonth: 0,
  },
  tickets: {
    total: 0,
    open: 0,
    inProgress: 0,
    resolved: 0,
    criticalOpen: 0,
  },
  systemHealth: {
    overallStatus: 'DEGRADED',
    uptimeSeconds: 0,
    cpuUsagePercent: 0,
    memoryUsagePercent: 0,
    activeDbConnections: 0,
    databaseStatus: 'UNAVAILABLE',
    redisStatus: 'UNAVAILABLE',
  },
  security: {
    recentEvents: [],
  },
  audit: [],
  config: [],
};`.replace(/\n/g, target);

        content = content.substring(0, idxStart) + newOverview + content.substring(idxEnd + 2);
        fs.writeFileSync(filePath, content, 'utf8');
        console.log('Successfully patched platformAdminApi.ts fallback');
      }
    }
  }
}

console.log('All fallbacks successfully sanitized with zero fabricated figures.');
