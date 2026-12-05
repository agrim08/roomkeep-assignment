export type InvoiceStatus = "ISSUED" | "PARTIALLY_PAID" | "PAID" | "VOID";

export interface InvoiceListItem {
  id: string;
  number: string;
  period: string;
  dueDate: string;
  resident: {
    id: string;
    fullName: string;
    phone: string;
  };
  voidedAt: string | null;
  voidReason: string | null;
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  status: InvoiceStatus;
  isOverdue: boolean;
}

export interface InvoiceDetailData extends InvoiceListItem {
  lines: {
    id: string;
    kind: "RENT" | "ADJUSTMENT";
    description: string;
    amount: number;
  }[];
  allocations: {
    id: string;
    amount: number;
    paymentId: string;
    receiptNumber: string;
    method: string;
    receivedOn: string;
    reversedAt: string | null;
  }[];
}

export interface InvoicesFilters {
  page?: number;
  period?: string;
  status?: InvoiceStatus | "OVERDUE";
  q?: string;
}
