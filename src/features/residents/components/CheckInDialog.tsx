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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { todayIST } from "@/lib/dates";
import { formatINR, paiseToRupees, rupeesToPaise } from "@/lib/money";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { useCheckIn, useFreeBeds } from "../hooks/use-residents";

const checkInFormSchema = z.object({
  bedId: z.string().min(1, "Select a free bed."),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date."),
  monthlyRentRupees: z.coerce.number().positive("Rent must be greater than 0."),
  depositRupees: z.coerce.number().min(0, "Deposit cannot be negative."),
  depositMethod: z.enum(["CASH", "UPI", "BANK_TRANSFER"]),
});

type CheckInFormValues = z.input<typeof checkInFormSchema>;

interface CheckInDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  residentId: string;
  residentName: string;
}

export function CheckInDialog({
  open,
  onOpenChange,
  residentId,
  residentName,
}: CheckInDialogProps) {
  const [bedSearch, setBedSearch] = useState("");
  const debouncedBedSearch = useDebouncedValue(bedSearch.trim(), 250);
  const { data: freeBedsData, isFetching: bedsLoading } = useFreeBeds(
    open,
    debouncedBedSearch || undefined
  );
  const checkIn = useCheckIn();
  const freeBeds = freeBedsData?.data ?? [];
  const [cachedBedLabel, setCachedBedLabel] = useState<string | undefined>(undefined);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<CheckInFormValues>({
    resolver: zodResolver(checkInFormSchema),
    defaultValues: {
      bedId: "",
      startDate: todayIST(),
      monthlyRentRupees: 8500,
      depositRupees: 10000,
      depositMethod: "UPI",
    },
  });

  const selectedBedId = useWatch({ control, name: "bedId" });
  const selectedBed = freeBeds.find((b) => b.id === selectedBedId);

  useEffect(() => {
    if (open) {
      const firstBed = freeBeds[0];
      reset({
        bedId: firstBed?.id ?? "",
        startDate: todayIST(),
        monthlyRentRupees: firstBed ? paiseToRupees(firstBed.monthlyRent) : 8500,
        depositRupees: 10000,
        depositMethod: "UPI",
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
    setValue("bedId", nextBedId);
    if (label) setCachedBedLabel(label);
    const bed = freeBeds.find((b) => b.id === nextBedId);
    if (bed) {
      setValue("monthlyRentRupees", paiseToRupees(bed.monthlyRent));
    }
  }

  async function onSubmit(raw: CheckInFormValues) {
    const parsed = checkInFormSchema.parse(raw);
    await checkIn.mutateAsync({
      residentId,
      bedId: parsed.bedId,
      startDate: parsed.startDate,
      monthlyRent: rupeesToPaise(parsed.monthlyRentRupees),
      depositAmount: rupeesToPaise(parsed.depositRupees),
      depositMethod: parsed.depositMethod,
    });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="rounded-[8px] sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading">Check in {residentName}</DialogTitle>
          <DialogDescription>
            Assign a free bed and record the initial security deposit.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Bed</Label>
            <Controller
              control={control}
              name="bedId"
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
            {errors.bedId ? (
              <p className="text-xs text-status-danger">{errors.bedId.message}</p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="ci-date">Check-in date</Label>
              <Input
                id="ci-date"
                type="date"
                className="tabular-nums-data rounded-[4px]"
                {...register("startDate")}
              />
              {errors.startDate ? (
                <p className="text-xs text-status-danger">{errors.startDate.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ci-rent">Monthly rent (INR)</Label>
              <Input
                id="ci-rent"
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

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="ci-deposit">Deposit (INR)</Label>
              <Input
                id="ci-deposit"
                type="number"
                step="1"
                min="0"
                className="tabular-nums-data rounded-[4px]"
                {...register("depositRupees")}
              />
              {errors.depositRupees ? (
                <p className="text-xs text-status-danger">{errors.depositRupees.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label>Deposit method</Label>
              <Controller
                control={control}
                name="depositMethod"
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
              disabled={checkIn.isPending || freeBeds.length === 0}
              className="rounded-[4px]"
            >
              {checkIn.isPending ? "Checking in..." : "Check in resident"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
