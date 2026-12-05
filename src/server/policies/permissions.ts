import { UserRole } from "@prisma/client";

export type Permission =
  | "me:read"
  | "properties:read"
  | "properties:write"
  | "rooms:read"
  | "rooms:write"
  | "beds:read"
  | "beds:write"
  | "residents:read"
  | "residents:write"
  | "residents:ledger:read"
  | "stays:write"
  | "billing:run"
  | "invoices:read"
  | "invoices:adjust"
  | "invoices:void"
  | "payments:read"
  | "payments:write"
  | "payments:reverse"
  | "payments:export"
  | "settlements:read"
  | "settlements:draft"
  | "settlements:finalize"
  | "complaints:read"
  | "complaints:assign"
  | "complaints:status"
  | "complaints:comment"
  | "expenses:read"
  | "expenses:write"
  | "expenses:delete"
  | "reports:finance"
  | "reports:dues"
  | "dashboard:read"
  | "announcements:read"
  | "announcements:write"
  | "staff:read"
  | "staff:write"
  | "audit:read"
  | "resident:portal";

const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  OWNER: [
    "me:read",
    "properties:read",
    "properties:write",
    "rooms:read",
    "rooms:write",
    "beds:read",
    "beds:write",
    "residents:read",
    "residents:write",
    "residents:ledger:read",
    "stays:write",
    "billing:run",
    "invoices:read",
    "invoices:adjust",
    "invoices:void",
    "payments:read",
    "payments:write",
    "payments:reverse",
    "payments:export",
    "settlements:read",
    "settlements:draft",
    "settlements:finalize",
    "complaints:read",
    "complaints:assign",
    "complaints:status",
    "complaints:comment",
    "expenses:read",
    "expenses:write",
    "expenses:delete",
    "reports:finance",
    "reports:dues",
    "dashboard:read",
    "announcements:read",
    "announcements:write",
    "staff:read",
    "staff:write",
    "audit:read",
  ],
  ADMIN: [
    "me:read",
    "rooms:read",
    "rooms:write",
    "beds:read",
    "beds:write",
    "residents:read",
    "residents:write",
    "residents:ledger:read",
    "stays:write",
    "billing:run",
    "invoices:read",
    "payments:read",
    "payments:write",
    "payments:export",
    "settlements:read",
    "settlements:draft",
    "complaints:read",
    "complaints:assign",
    "complaints:status",
    "complaints:comment",
    "reports:dues",
    "dashboard:read",
    "announcements:read",
    "announcements:write",
  ],
  ACCOUNTANT: [
    "me:read",
    "residents:ledger:read",
    "billing:run",
    "invoices:read",
    "payments:read",
    "payments:write",
    "payments:export",
    "settlements:read",
    "settlements:draft",
    "settlements:finalize",
    "expenses:read",
    "expenses:write",
    "reports:finance",
    "reports:dues",
    "dashboard:read",
    "announcements:read",
  ],
  MAINTENANCE: [
    "me:read",
    "complaints:read",
    "complaints:status",
    "complaints:comment",
    "dashboard:read",
    "announcements:read",
  ],
  RESIDENT: ["me:read", "resident:portal"],
};

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function getPermissionsForRole(role: UserRole): readonly Permission[] {
  return ROLE_PERMISSIONS[role];
}
