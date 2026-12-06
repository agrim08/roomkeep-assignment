"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDownRight,
  ArrowUpRight,
  Download,
  Lock,
  Plus,
  Receipt,
  Trash2,
  Wallet,
} from "lucide-react";
import { ConfirmDialog, EmptyState, ErrorState, Money } from "@/components/common";
import { PageHeader } from "@/components/layout";
import { useProperty } from "@/components/providers/AppProviders";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { downloadCsv } from "@/lib/csv";
import { formatDateOnly } from "@/lib/dates";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { EXPENSE_CATEGORIES } from "@/schemas/expenses";
import {
  useDeleteExpense,
  useExpenseSummary,
  useExpensesList,
} from "../hooks/use-expenses";
import type { ExpenseListItem, ExpensesFilters } from "../types";
import { AddExpenseDialog } from "./AddExpenseDialog";

export function ExpensesView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [addOpen, setAddOpen] = useState(false);
  const [deleting, setDeleting] = useState<ExpenseListItem | null>(null);

  const filters: ExpensesFilters = {
    page: Number(searchParams.get("page") || "1"),
    period: searchParams.get("period") || undefined,
    category: searchParams.get("category") || undefined,
    q: searchParams.get("q") || undefined,
  };

  const { userRole } = useProperty();
  const canAccessExpenses = userRole === "OWNER" || userRole === "ACCOUNTANT";
  const canDeleteExpense = userRole === "OWNER";

  const { data, isLoading, isError, error, refetch } = useExpensesList(
    filters,
    canAccessExpenses
  );
  const summaryQuery = useExpenseSummary(filters.period, canAccessExpenses);
  const deleteExpense = useDeleteExpense();

  const [searchInput, setSearchInput] = useState(filters.q ?? "");
  const debouncedSearch = useDebouncedValue(searchInput, 450);

  useEffect(() => {
    const currentQ = searchParams.get("q") ?? "";
    const nextQ = debouncedSearch.trim();
    if (currentQ === nextQ) return;
    const next = new URLSearchParams(searchParams.toString());
    if (nextQ) next.set("q", nextQ);
    else next.delete("q");
    next.set("page", "1");
    const qs = next.toString();
    window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
  }, [debouncedSearch, pathname, searchParams]);

  function updateParams(updates: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (!v || v === "ALL") next.delete(k);
      else next.set(k, v);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function handleExportCsv() {
    if (!data || data.data.length === 0) return;
    downloadCsv(
      "expenses.csv",
      ["Date", "Category", "Vendor", "Note", "Recorded by", "Amount (INR)"],
      data.data.map((exp) => [
        formatDateOnly(exp.spentOn),
        exp.category,
        exp.vendor ?? "",
        exp.note ?? "",
        exp.createdBy.name,
        (exp.amount / 100).toFixed(2),
      ])
    );
  }

  async function handleConfirmDelete() {
    if (!deleting) return;
    await deleteExpense.mutateAsync(deleting.id);
    setDeleting(null);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Expenses"
        description="Track property operating expenses and review net cash flow (security deposits excluded)."
        actions={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-[4px]"
              disabled={!canAccessExpenses || !data || data.data.length === 0}
              onClick={handleExportCsv}
            >
              <Download className="mr-1.5 h-4 w-4" />
              Export CSV
            </Button>
            <Button
              type="button"
              className="rounded-[4px]"
              disabled={!canAccessExpenses}
              onClick={() => setAddOpen(true)}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Add expense
            </Button>
          </div>
        }
      />

      {canAccessExpenses ? (
        summaryQuery.isLoading ? (
          <div className="grid gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 rounded-[8px]" />
            ))}
          </div>
        ) : summaryQuery.data ? (
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-[8px] border border-border bg-surface p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Collections {filters.period ? `(${filters.period})` : "(all time)"}</span>
                <ArrowUpRight className="h-4 w-4 text-status-success" />
              </div>
              <Money
                paise={summaryQuery.data.collectionsPaise}
                className="mt-2 block font-heading text-2xl font-semibold text-foreground"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Cash, UPI &amp; bank receipts
              </p>
            </div>

            <div className="rounded-[8px] border border-border bg-surface p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Expenses {filters.period ? `(${filters.period})` : "(all time)"}</span>
                <ArrowDownRight className="h-4 w-4 text-status-danger" />
              </div>
              <Money
                paise={summaryQuery.data.expensesPaise}
                className="mt-2 block font-heading text-2xl font-semibold text-foreground"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Operating outflows
              </p>
            </div>

            <div className="rounded-[8px] border border-border bg-surface p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Net cash flow</span>
                <Wallet className="h-4 w-4 text-brass" />
              </div>
              <Money
                paise={summaryQuery.data.netCashFlowPaise}
                className="mt-2 block font-heading text-2xl font-semibold text-foreground"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Collections minus expenses
              </p>
            </div>
          </div>
        ) : null
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          type="search"
          placeholder="Search category, vendor, or note"
          className="rounded-[4px] bg-surface sm:max-w-xs"
          disabled={!canAccessExpenses}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />

        <Input
          type="month"
          aria-label="Filter by period"
          className="tabular-nums-data w-full rounded-[4px] bg-surface sm:w-44"
          disabled={!canAccessExpenses}
          value={filters.period ?? ""}
          onChange={(e) => updateParams({ period: e.target.value || null, page: "1" })}
        />

        <Select
          value={filters.category ?? "ALL"}
          disabled={!canAccessExpenses}
          onValueChange={(val) => updateParams({ category: val, page: "1" })}
        >
          <SelectTrigger className="w-full rounded-[4px] bg-surface sm:w-44">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent className="rounded-[8px]">
            <SelectItem value="ALL">All categories</SelectItem>
            {EXPENSE_CATEGORIES.map((cat) => (
              <SelectItem key={cat} value={cat}>
                {cat}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {!canAccessExpenses ? (
        <EmptyState
          icon={<Lock className="h-5 w-5" />}
          title="Not allowed"
          description="Only Owner and Accountant roles can view or record expenses."
        />
      ) : isLoading ? (
        <div className="space-y-3 rounded-[8px] border border-border bg-surface p-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-10 w-full rounded-[4px]" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          message={error instanceof Error ? error.message : "Could not load expenses."}
          onRetry={() => void refetch()}
        />
      ) : !data || data.data.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-5 w-5" />}
          title="No expenses found"
          description="Record property utilities, repairs, and vendor bills to track net cash flow."
          action={
            <Button type="button" className="rounded-[4px]" onClick={() => setAddOpen(true)}>
              Add expense
            </Button>
          }
        />
      ) : (
        <div className="rounded-[8px] border border-border bg-surface">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="sticky top-0 bg-surface">
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead>Note</TableHead>
                  <TableHead>Recorded by</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  {canDeleteExpense ? <TableHead className="text-right">Actions</TableHead> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((exp) => (
                  <TableRow key={exp.id}>
                    <TableCell className="tabular-nums-data text-muted-foreground">
                      {formatDateOnly(exp.spentOn)}
                    </TableCell>
                    <TableCell className="font-medium text-foreground">{exp.category}</TableCell>
                    <TableCell className="text-muted-foreground">{exp.vendor ?? "None"}</TableCell>
                    <TableCell className="max-w-xs truncate text-muted-foreground">
                      {exp.note ?? "None"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {exp.createdBy.name}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      <Money paise={exp.amount} />
                    </TableCell>
                    {canDeleteExpense ? (
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          className="rounded-[4px] text-status-danger hover:text-status-danger"
                          onClick={() => setDeleting(exp)}
                        >
                          <Trash2 className="mr-1 h-3 w-3" />
                          Delete
                        </Button>
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
            <span>
              Showing {data.data.length} of {data.meta.total} expenses
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="rounded-[4px]"
                disabled={data.meta.page <= 1}
                onClick={() => updateParams({ page: String(data.meta.page - 1) })}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="rounded-[4px]"
                disabled={data.meta.page * data.meta.pageSize >= data.meta.total}
                onClick={() => updateParams({ page: String(data.meta.page + 1) })}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      )}

      <AddExpenseDialog open={addOpen} onOpenChange={setAddOpen} />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(v) => {
          if (!v) setDeleting(null);
        }}
        title="Delete expense"
        description={
          deleting
            ? `Delete ${deleting.category} expense dated ${formatDateOnly(deleting.spentOn)}? This action is logged.`
            : ""
        }
        confirmLabel="Delete"
        variant="destructive"
        isPending={deleteExpense.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
