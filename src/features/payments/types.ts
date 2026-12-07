export type PaymentMethod = "CASH" | "UPI" | "BANK_TRANSFER" | "DEPOSIT_ADJUSTMENT";

export interface PaymentListItem {
  id: string;
  receiptNumber: string;
  amount: number;
  method: PaymentMethod;
  reference: string | null;
  receivedOn: string;
  reversedAt: string | null;
  reverseReason: string | null;
  resident: {
    id: string;
    fullName: string;
  };
}

export interface PaymentReceiptData {
  id: string;
  receiptNumber: string;
  amount: number;
  method: PaymentMethod;
  reference: string | null;
  receivedOn: string;
  reversedAt: string | null;
  reverseReason: string | null;
  property: {
    id: string;
    name: string;
    code: string;
    address: string;
  };
  resident: {
    id: string;
    fullName: string;
    phone: string;
  };
  recordedBy: {
    id: string;
    name: string;
  };
  allocatedAmount?: number;
  advanceCredit?: number;
  allocations: {
    invoiceId: string;
    invoiceNumber: string;
    period: string;
    amount: number;
  }[];
}

export interface ResidentLedgerData {
  resident: { id: string; fullName: string };
  summary: {
    totalBilled: number;
    totalPaid: number;
    balanceDue: number;
    creditBalance: number;
    depositHeld: number;
  };
  invoices: {
    id: string;
    number: string;
    period: string;
    dueDate: string;
    totalAmount: number;
    paidAmount: number;
    balanceDue: number;
    status: "ISSUED" | "PARTIALLY_PAID" | "PAID" | "VOID";
    isOverdue: boolean;
  }[];
  payments: {
    id: string;
    receiptNumber: string;
    amount: number;
    method: PaymentMethod;
    reference: string | null;
    receivedOn: string;
    reversedAt: string | null;
    reverseReason: string | null;
  }[];
  deposits: {
    id: string;
    type: string;
    amount: number;
    method: string | null;
    note: string | null;
    createdAt: string;
  }[];
}

export interface PaymentsFilters {
  page?: number;
  method?: PaymentMethod;
  q?: string;
}
