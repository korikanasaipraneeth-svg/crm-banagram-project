export type AgentRoleType =
  | 'SALES_INTELLIGENCE'
  | 'FOLLOW_UP'
  | 'SUPPORT'
  | 'DATA_QUALITY';

export interface AIAgentInfo {
  id: string;
  name: string;
  roleType: AgentRoleType;
  description: string;
  status: 'RUNNING' | 'IDLE' | 'PROCESSING' | 'ERROR';
  tasksProcessed: number;
  lastExecution: string;
  confidenceAverage: number;
  badgeColor: string;
}

export interface HITLApproval {
  id: string;
  tenantId: string;
  agentType: AgentRoleType;
  agentName: string;
  triggerEvent: string;
  proposedAction: string;
  entityType: 'LEAD' | 'DEAL' | 'CUSTOMER' | 'SUPPORT_TICKET' | 'COMMUNICATION';
  entityId: string;
  entityName: string;
  reasoning: string;
  confidenceScore: number;
  sourceReferences: string[];
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'MODIFIED';
  requestedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNotes?: string;
}

export interface RAGDocument {
  id: string;
  tenantId: string;
  title: string;
  sourceType: 'PDF' | 'DOCX' | 'KB_ARTICLE' | 'POLICY' | 'PRODUCT_DOC';
  chunkCount: number;
  aclRoles: string[];
  departmentScope: string;
  indexedAt: string;
  previewExcerpt: string;
  status: 'INDEXED' | 'PROCESSING';
}

export interface AIAuditRecord {
  id: string;
  tenantId: string;
  timestamp: string;
  agentId: string;
  agentName: string;
  triggeringUserId: string;
  triggeringUserName: string;
  proposedAction: string;
  reasoning: string;
  sourceDataRefs: string[];
  confidenceScore: number;
  reviewerId?: string;
  reviewerName?: string;
  decision: 'APPROVED' | 'REJECTED' | 'MODIFIED' | 'AUTO_EXECUTED';
  executedAction: string;
  systemResult: 'SUCCESS' | 'FAILED' | 'ROLLED_BACK';
}

export interface DailyPerformance {
  userId: string;
  userName: string;
  role: string;
  date: string;
  callsTarget: number;
  callsActual: number;
  followUpsTarget: number;
  followUpsActual: number;
  meetingsTarget: number;
  meetingsActual: number;
  leadsContactedTarget: number;
  leadsContactedActual: number;
  leadsQualifiedTarget: number;
  leadsQualifiedActual: number;
  leadsShortlistedActual: number;
  leadsForwardedActual: number;
  opportunitiesCreatedTarget: number;
  opportunitiesCreatedActual: number;
  dealsClosedTarget: number;
  dealsClosedActual: number;
}
