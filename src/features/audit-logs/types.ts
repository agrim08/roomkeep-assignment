export interface AuditLogItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  reason: string | null;
  before: unknown;
  after: unknown;
  createdAt: string;
  actor: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  property: {
    id: string;
    name: string;
    code: string;
  } | null;
}

export interface AuditLogFilters {
  page?: number;
  pageSize?: number;
  action?: string;
  entityType?: string;
  propertyId?: string;
  q?: string;
  from?: string;
  to?: string;
}
