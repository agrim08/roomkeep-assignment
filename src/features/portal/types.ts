export interface PortalStayData {
  resident: {
    id: string;
    fullName: string;
    phone: string;
    status: string;
  };
  property: {
    id: string;
    name: string;
    code: string;
    address: string;
  };
  activeStay: {
    id: string;
    roomId: string;
    roomName: string;
    floor: string;
    roomType: string;
    bedLabel: string;
    startDate: string;
    monthlyRent: number;
    depositAmount: number;
    noticeDate: string | null;
    expectedExitDate: string | null;
  } | null;
}

export interface PortalComplaintItem {
  id: string;
  category: string;
  title: string;
  description: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED" | "REOPENED";
  assignedTo: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
  events: {
    id: string;
    type: string;
    fromStatus: string | null;
    toStatus: string | null;
    note: string;
    actor: { id: string; name: string; role: string };
    createdAt: string;
  }[];
}
