export const queryKeys = {
  me: ["me"] as const,
  properties: {
    all: ["properties"] as const,
    list: () => ["properties", "list"] as const,
  },
  rooms: {
    all: (propertyId: string | null) => ["rooms", propertyId] as const,
    list: (propertyId: string | null, filters?: Record<string, unknown>) =>
      ["rooms", propertyId, "list", filters ?? {}] as const,
  },
  beds: {
    all: (propertyId: string | null) => ["beds", propertyId] as const,
    list: (propertyId: string | null, filters?: Record<string, unknown>) =>
      ["beds", propertyId, "list", filters ?? {}] as const,
  },
  residents: {
    all: (propertyId: string | null) => ["residents", propertyId] as const,
    list: (propertyId: string | null, filters?: Record<string, unknown>) =>
      ["residents", propertyId, "list", filters ?? {}] as const,
    detail: (propertyId: string | null, id: string) =>
      ["residents", propertyId, "detail", id] as const,
    ledger: (propertyId: string | null, id: string) =>
      ["residents", propertyId, "ledger", id] as const,
  },
  invoices: {
    all: (propertyId: string | null) => ["invoices", propertyId] as const,
    list: (propertyId: string | null, filters?: Record<string, unknown>) =>
      ["invoices", propertyId, "list", filters ?? {}] as const,
    detail: (propertyId: string | null, id: string) =>
      ["invoices", propertyId, "detail", id] as const,
  },
  payments: {
    all: (propertyId: string | null) => ["payments", propertyId] as const,
    list: (propertyId: string | null, filters?: Record<string, unknown>) =>
      ["payments", propertyId, "list", filters ?? {}] as const,
    detail: (id: string) => ["payments", "detail", id] as const,
  },
  stays: {
    settlement: (propertyId: string | null, stayId: string) =>
      ["stays", propertyId, "settlement", stayId] as const,
  },
  complaints: {
    all: (propertyId: string | null) => ["complaints", propertyId] as const,
    list: (propertyId: string | null, filters?: Record<string, unknown>) =>
      ["complaints", propertyId, "list", filters ?? {}] as const,
    detail: (propertyId: string | null, id: string) =>
      ["complaints", propertyId, "detail", id] as const,
    assignees: (propertyId: string | null, q?: string) =>
      ["complaints", propertyId, "assignees", q ?? ""] as const,
  },
  portal: {
    stay: ["portal", "stay"] as const,
    ledger: ["portal", "ledger"] as const,
    complaints: ["portal", "complaints"] as const,
    announcements: ["portal", "announcements"] as const,
  },
  expenses: {
    all: (propertyId: string | null) => ["expenses", propertyId] as const,
    list: (propertyId: string | null, filters?: Record<string, unknown>) =>
      ["expenses", propertyId, "list", filters ?? {}] as const,
    summary: (propertyId: string | null, period?: string) =>
      ["expenses", propertyId, "summary", period ?? "all"] as const,
  },
  announcements: {
    all: (propertyId: string | null) => ["announcements", propertyId] as const,
    list: (propertyId: string | null, filters?: Record<string, unknown>) =>
      ["announcements", propertyId, "list", filters ?? {}] as const,
  },
  dashboard: {
    summary: (propertyId: string | null) => ["dashboard", propertyId] as const,
  },
  staff: {
    all: ["staff"] as const,
    list: (filters?: Record<string, unknown>) => ["staff", "list", filters ?? {}] as const,
  },
  auditLogs: {
    all: ["auditLogs"] as const,
    list: (filters?: Record<string, unknown>) => ["auditLogs", "list", filters ?? {}] as const,
  },
};
