export type ComplaintStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED" | "REOPENED";
export type ComplaintPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface ComplaintListItem {
  id: string;
  category: string;
  title: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  resident: { id: string; fullName: string };
  room: { id: string; name: string } | null;
  assignedTo: { id: string; name: string; role: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface ComplaintEventItem {
  id: string;
  type: "CREATED" | "ASSIGNED" | "STATUS_CHANGED" | "COMMENT";
  fromStatus: ComplaintStatus | null;
  toStatus: ComplaintStatus | null;
  note: string;
  actor: { id: string; name: string; role: string };
  createdAt: string;
}

export interface ComplaintDetailData extends ComplaintListItem {
  description: string;
  resident: { id: string; fullName: string; phone: string };
  events: ComplaintEventItem[];
}

export interface ComplaintAssignee {
  id: string;
  name: string;
  role: string;
}

export interface ComplaintsFilters {
  page?: number;
  status?: ComplaintStatus;
  q?: string;
}
