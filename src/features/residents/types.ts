export type ResidentStatus = "ACTIVE" | "FORMER" | "PENDING";

export interface ResidentListItem {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  status: ResidentStatus;
  idType: string;
  idLast4: string;
  activeStay: {
    id: string;
    bedId: string;
    bedLabel: string;
    monthlyRent: number;
    startDate: string;
  } | null;
}

export interface StayRecord {
  id: string;
  bedId: string;
  bedLabel: string;
  startDate: string;
  endDate: string | null;
  monthlyRent: number;
  depositAmount: number;
  noticeDate: string | null;
  expectedExitDate: string | null;
  status: "ACTIVE" | "ENDED";
}

export interface ResidentDetailData {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  emergencyName: string;
  emergencyPhone: string;
  idType: string;
  idLast4: string;
  status: ResidentStatus;
  stays: StayRecord[];
}

export interface FreeBedOption {
  id: string;
  roomId: string;
  roomName: string;
  floor: string;
  monthlyRent: number;
  label: string;
}

export interface ResidentsFilters {
  page?: number;
  q?: string;
  status?: ResidentStatus;
}

export interface SettlementDetailsResponse {
  stayId: string;
  stayStatus: "ACTIVE" | "ENDED";
  bedLabel: string;
  resident: { id: string; fullName: string };
  depositHeld: number;
  outstandingDues: number;
  settlement: {
    id: string;
    status: "DRAFT" | "FINALIZED";
    depositHeld: number;
    duesAdjusted: number;
    totalDeductions: number;
    refundable: number;
    finalizedAt: string | null;
    lines: {
      id: string;
      label: string;
      amount: number;
      reason: string;
    }[];
  } | null;
}

export interface ResidentImportRowResult {
  rowNumber: number;
  fullName: string;
  phone: string;
  email: string;
  emergencyName: string;
  emergencyPhone: string;
  idType: string;
  idLast4: string;
  status: "VALID" | "CREATED" | "ERROR";
  errors: string[];
}

export interface ResidentImportResponse {
  mode: "preview" | "commit";
  totalCount: number;
  validCount: number;
  failedCount: number;
  createdCount: number;
  results: ResidentImportRowResult[];
}
