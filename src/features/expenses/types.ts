export interface ExpenseListItem {
  id: string;
  category: string;
  vendor: string | null;
  amount: number;
  spentOn: string;
  note: string | null;
  createdBy: { id: string; name: string };
  createdAt: string;
}

export interface ExpensesFilters {
  page?: number;
  pageSize?: number;
  category?: string;
  period?: string;
  q?: string;
}

export interface ExpenseSummaryData {
  period: string | null;
  collectionsPaise: number;
  expensesPaise: number;
  netCashFlowPaise: number;
}
