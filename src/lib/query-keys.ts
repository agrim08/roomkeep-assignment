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
};
