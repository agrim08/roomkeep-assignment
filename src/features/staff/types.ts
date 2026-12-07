export type StaffRole = "OWNER" | "ADMIN" | "ACCOUNTANT" | "MAINTENANCE";

export interface StaffPropertySummary {
  id: string;
  name: string;
  code: string;
}

export interface StaffMemberItem {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  isActive: boolean;
  createdAt: string;
  properties: StaffPropertySummary[];
}

export interface StaffFilters {
  page?: number;
  pageSize?: number;
  role?: StaffRole;
  status?: "ACTIVE" | "INACTIVE";
  q?: string;
}
