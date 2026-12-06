"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { SearchableSelect } from "@/components/common";
import { useProperty } from "@/components/providers/AppProviders";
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
import { apiFetchList } from "@/lib/api-client";
import { todayIST } from "@/lib/dates";
import { rupeesToPaise } from "@/lib/money";
import { queryKeys } from "@/lib/query-keys";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { useRecordPayment } from "../hooks/use-payments";

const paymentFormSchema = z.object({
  residentId: z.string().min(1, "Select a resident."),
  amountRupees: z.coerce.number().positive("Amount must be greater than 0."),
  method: z.enum(["CASH", "UPI", "BANK_TRANSFER"]),
  reference: z.string().trim().max(100).optional(),
  receivedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date."),
});

type PaymentFormValues = z.input<typeof paymentFormSchema>;

interface RecordPaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultResidentId?: string;
}

export function RecordPaymentDialog({
  open,
  onOpenChange,
  defaultResidentId,
}: RecordPaymentDialogProps) {
  const { propertyId } = useProperty();
  const recordPayment = useRecordPayment();
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [residentSearch, setResidentSearch] = useState("");
  const debouncedResidentSearch = useDebouncedValue(residentSearch.trim(), 250);
  const [cachedResidentLabel, setCachedResidentLabel] = useState<string | undefined>(undefined);

  const { data: residentsData, isFetching: residentsLoading } = useQuery({
    queryKey: queryKeys.residents.list(propertyId, {
      pageSize: 50,
      q: debouncedResidentSearch,
    }),
    queryFn: () => {
      const params = new URLSearchParams({ pageSize: "50" });
      if (debouncedResidentSearch) params.set("q", debouncedResidentSearch);
      return apiFetchList<{ id: string; fullName: string; phone: string }>(
        `/api/v1/residents?${params.toString()}`
      );
    },
    enabled: open && Boolean(propertyId) && !defaultResidentId,
  });

  const residents = residentsData?.data ?? [];

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentFormSchema),
    defaultValues: {
      residentId: defaultResidentId ?? "",
      amountRupees: 0,
      method: "UPI",
      reference: "",
      receivedOn: todayIST(),
    },
  });

  const selectedResidentId = useWatch({ control, name: "residentId" });
  const selectedResident = residents.find((r) => r.id === selectedResidentId);

  useEffect(() => {
    if (open) {
      const firstResident = residents[0];
      reset({
        residentId: defaultResidentId ?? firstResident?.id ?? "",
        amountRupees: 0,
        method: "UPI",
        reference: "",
        receivedOn: todayIST(),
      });
    }
  }, [open, defaultResidentId, !debouncedResidentSearch && residents.length > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setResidentSearch("");
      setCachedResidentLabel(undefined);
    }
    onOpenChange(nextOpen);
  }

  async function onSubmit(raw: PaymentFormValues) {
    const parsed = paymentFormSchema.parse(raw);
    try {
      await recordPayment.mutateAsync({
        input: {
          residentId: parsed.residentId,
          amount: rupeesToPaise(parsed.amountRupees),
          method: parsed.method,
          reference: parsed.reference || undefined,
          receivedOn: parsed.receivedOn,
        },
        idempotencyKey,
      });
      setIdempotencyKey(crypto.randomUUID());
      onOpenChange(false);
    } catch {
      // Error toast is handled by useRecordPayment's onError; keep input on failure.
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="rounded-[8px] sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading">Record payment</DialogTitle>
          <DialogDescription>
            Payments allocate oldest due invoice first (FIFO) and reject overpayments.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {!defaultResidentId ? (
            <div className="space-y-1.5">
              <Label>Resident</Label>
              <Controller
                control={control}
                name="residentId"
                render={({ field }) => (
                  <SearchableSelect
                    value={field.value}
                    selectedLabel={
                      selectedResident
                        ? `${selectedResident.fullName} (${selectedResident.phone})`
                        : cachedResidentLabel
                    }
                    onValueChange={(val, opt) => {
                      field.onChange(val);
                      setCachedResidentLabel(opt.label);
                    }}
                    options={residents.map((r) => ({
                      value: r.id,
                      label: `${r.fullName} (${r.phone})`,
                    }))}
                    placeholder={residentsLoading ? "Loading residents..." : "Select a resident"}
                    searchPlaceholder="Search resident name or phone..."
                    searchValue={residentSearch}
                    onSearchChange={setResidentSearch}
                    isLoading={residentsLoading}
                    emptyText="No matching residents."
                  />
                )}
              />
              {errors.residentId ? (
                <p className="text-xs text-status-danger">{errors.residentId.message}</p>
              ) : null}
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="pay-amt">Amount (INR)</Label>
              <Input
                id="pay-amt"
                type="number"
                step="0.01"
                min="0.01"
                className="tabular-nums-data rounded-[4px]"
                {...register("amountRupees")}
              />
              {errors.amountRupees ? (
                <p className="text-xs text-status-danger">{errors.amountRupees.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label>Method</Label>
              <Controller
                control={control}
                name="method"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(val) =>
                      field.onChange(val as "CASH" | "UPI" | "BANK_TRANSFER")
                    }
                  >
                    <SelectTrigger className="w-full rounded-[4px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-[8px]">
                      <SelectItem value="UPI">UPI</SelectItem>
                      <SelectItem value="CASH">Cash</SelectItem>
                      <SelectItem value="BANK_TRANSFER">Bank transfer</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="pay-date">Received on</Label>
              <Input
                id="pay-date"
                type="date"
                className="tabular-nums-data rounded-[4px]"
                {...register("receivedOn")}
              />
              {errors.receivedOn ? (
                <p className="text-xs text-status-danger">{errors.receivedOn.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pay-ref">Reference (optional)</Label>
              <Input
                id="pay-ref"
                placeholder="UPI ref / UTR"
                className="rounded-[4px]"
                {...register("reference")}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="rounded-[4px]"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={recordPayment.isPending} className="rounded-[4px]">
              {recordPayment.isPending ? "Recording..." : "Record payment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
