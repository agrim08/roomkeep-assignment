"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { SearchableSelect } from "@/components/common";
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
import { todayIST } from "@/lib/dates";
import { formatINR, paiseToRupees, rupeesToPaise } from "@/lib/money";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { useFreeBeds, useTransferStay } from "../hooks/use-residents";

const transferFormSchema = z.object({
  newBedId: z.string().min(1, "Select a target bed."),
  transferDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date."),
  monthlyRentRupees: z.coerce.number().positive("Rent must be greater than 0."),
});

type TransferFormValues = z.input<typeof transferFormSchema>;

interface TransferDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stayId: string;
  currentBedLabel: string;
}

export function TransferDialog({
  open,
  onOpenChange,
  stayId,
  currentBedLabel,
}: TransferDialogProps) {
  const [bedSearch, setBedSearch] = useState("");
  const debouncedBedSearch = useDebouncedValue(bedSearch.trim(), 250);
  const { data: freeBedsData, isFetching: bedsLoading } = useFreeBeds(
    open,
    debouncedBedSearch || undefined
  );
  const transferStay = useTransferStay();
  const freeBeds = freeBedsData?.data ?? [];
  const [cachedBedLabel, setCachedBedLabel] = useState<string | undefined>(undefined);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<TransferFormValues>({
    resolver: zodResolver(transferFormSchema),
    defaultValues: {
      newBedId: "",
      transferDate: todayIST(),
      monthlyRentRupees: 8500,
    },
  });

  const selectedBedId = useWatch({ control, name: "newBedId" });
  const selectedBed = freeBeds.find((b) => b.id === selectedBedId);

  useEffect(() => {
    if (open) {
      const firstBed = freeBeds[0];
      reset({
        newBedId: firstBed?.id ?? "",
        transferDate: todayIST(),
        monthlyRentRupees: firstBed ? paiseToRupees(firstBed.monthlyRent) : 8500,
      });
    }
  }, [open, !debouncedBedSearch && freeBeds.length > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setBedSearch("");
      setCachedBedLabel(undefined);
    }
    onOpenChange(nextOpen);
  }

  function handleBedChange(nextBedId: string, label?: string) {
    if (!nextBedId) return;
    setValue("newBedId", nextBedId);
    if (label) setCachedBedLabel(label);
    const bed = freeBeds.find((b) => b.id === nextBedId);
    if (bed) {
      setValue("monthlyRentRupees", paiseToRupees(bed.monthlyRent));
    }
  }

  async function onSubmit(raw: TransferFormValues) {
    const parsed = transferFormSchema.parse(raw);
    await transferStay.mutateAsync({
      stayId,
      input: {
        newBedId: parsed.newBedId,
        transferDate: parsed.transferDate,
        monthlyRent: rupeesToPaise(parsed.monthlyRentRupees),
      },
    });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="rounded-[8px] sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading">Transfer bed</DialogTitle>
          <DialogDescription>
            Move from {currentBedLabel} to a free bed atomically. Rent snapshot updates from the
            transfer date.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>New bed</Label>
            <Controller
              control={control}
              name="newBedId"
              render={({ field }) => (
                <SearchableSelect
                  value={field.value}
                  selectedLabel={
                    selectedBed
                      ? `${selectedBed.roomName}/${selectedBed.label} (${formatINR(selectedBed.monthlyRent)}/mo)`
                      : cachedBedLabel
                  }
                  onValueChange={(val, opt) => handleBedChange(val, opt.label)}
                  options={freeBeds.map((bed) => ({
                    value: bed.id,
                    label: `${bed.roomName}/${bed.label} (${formatINR(bed.monthlyRent)}/mo)`,
                  }))}
                  placeholder={bedsLoading ? "Loading free beds..." : "Select a bed"}
                  searchPlaceholder="Search room or bed (e.g. A-103)..."
                  searchValue={bedSearch}
                  onSearchChange={setBedSearch}
                  isLoading={bedsLoading}
                  emptyText="No matching free beds."
                />
              )}
            />
            {errors.newBedId ? (
              <p className="text-xs text-status-danger">{errors.newBedId.message}</p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="tr-date">Transfer date</Label>
              <Input
                id="tr-date"
                type="date"
                className="tabular-nums-data rounded-[4px]"
                {...register("transferDate")}
              />
              {errors.transferDate ? (
                <p className="text-xs text-status-danger">{errors.transferDate.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tr-rent">New monthly rent (INR)</Label>
              <Input
                id="tr-rent"
                type="number"
                step="1"
                className="tabular-nums-data rounded-[4px]"
                {...register("monthlyRentRupees")}
              />
              {errors.monthlyRentRupees ? (
                <p className="text-xs text-status-danger">{errors.monthlyRentRupees.message}</p>
              ) : null}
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
            <Button
              type="submit"
              disabled={transferStay.isPending || freeBeds.length === 0}
              className="rounded-[4px]"
            >
              {transferStay.isPending ? "Transferring..." : "Transfer bed"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
