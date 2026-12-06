"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { todayIST } from "@/lib/dates";
import { EXPENSE_CATEGORIES } from "@/schemas/expenses";
import { useCreateExpense } from "../hooks/use-expenses";

interface AddExpenseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddExpenseDialog({ open, onOpenChange }: AddExpenseDialogProps) {
  const createExpense = useCreateExpense();
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [vendor, setVendor] = useState("");
  const [amountInr, setAmountInr] = useState("");
  const [spentOn, setSpentOn] = useState(todayIST());
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsedInr = Number(amountInr);
    const amountPaise = Math.round(parsedInr * 100);
    if (!Number.isFinite(parsedInr) || amountPaise <= 0) {
      setError("Enter a valid amount greater than ₹0.");
      return;
    }

    try {
      await createExpense.mutateAsync({
        category,
        vendor: vendor.trim() || undefined,
        amount: amountPaise,
        spentOn,
        note: note.trim() || undefined,
      });
      setVendor("");
      setAmountInr("");
      setNote("");
      onOpenChange(false);
    } catch {
      // toast handled by hook
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[8px] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record expense</DialogTitle>
          <DialogDescription>
            Log property operating expenses such as utilities, repairs, or supplies.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="expense-category">Category</Label>
            <Select
              value={category}
              onValueChange={(val) => {
                if (val) setCategory(val);
              }}
            >
              <SelectTrigger id="expense-category" className="rounded-[4px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-[8px]">
                {EXPENSE_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="expense-amount">Amount (₹)</Label>
              <Input
                id="expense-amount"
                type="number"
                step="0.01"
                min="1"
                required
                placeholder="1500"
                className="tabular-nums-data rounded-[4px]"
                value={amountInr}
                onChange={(e) => setAmountInr(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="expense-date">Spent on</Label>
              <Input
                id="expense-date"
                type="date"
                required
                className="tabular-nums-data rounded-[4px]"
                value={spentOn}
                onChange={(e) => setSpentOn(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="expense-vendor">Vendor (optional)</Label>
            <Input
              id="expense-vendor"
              placeholder="e.g. BESCOM / Local Electrician"
              className="rounded-[4px]"
              value={vendor}
              onChange={(e) => setVendor(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="expense-note">Note (optional)</Label>
            <Input
              id="expense-note"
              placeholder="Bill # or brief description"
              className="rounded-[4px]"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          {error ? <p className="text-xs text-status-danger">{error}</p> : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="rounded-[4px]"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="rounded-[4px]"
              disabled={createExpense.isPending}
            >
              {createExpense.isPending ? "Saving..." : "Save expense"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
