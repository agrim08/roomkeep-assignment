"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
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
import {
  createResidentSchema,
  ID_TYPES,
  type CreateResidentInput,
} from "@/schemas/residents";
import { useCreateResident, useUpdateResident } from "../hooks/use-residents";
import type { ResidentDetailData } from "../types";

interface ResidentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  resident?: ResidentDetailData | null;
}

export function ResidentDialog({ open, onOpenChange, resident }: ResidentDialogProps) {
  const isEditing = Boolean(resident);
  const createResident = useCreateResident();
  const updateResident = useUpdateResident(resident?.id ?? "");

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateResidentInput>({
    resolver: zodResolver(createResidentSchema),
    defaultValues: {
      fullName: "",
      phone: "",
      email: "",
      emergencyName: "",
      emergencyPhone: "",
      idType: "PAN",
      idLast4: "",
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        fullName: resident?.fullName ?? "",
        phone: resident?.phone ?? "",
        email: resident?.email ?? "",
        emergencyName: resident?.emergencyName ?? "",
        emergencyPhone: resident?.emergencyPhone ?? "",
        idType: (resident?.idType as CreateResidentInput["idType"]) ?? "PAN",
        idLast4: resident?.idLast4 ?? "",
      });
    }
  }, [open, resident, reset]);

  const isPending = createResident.isPending || updateResident.isPending;

  async function onSubmit(values: CreateResidentInput) {
    if (resident) {
      await updateResident.mutateAsync(values);
    } else {
      await createResident.mutateAsync(values);
    }
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[8px] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading">
            {isEditing ? "Edit resident" : "Add resident"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update contact and ID details."
              : "Register a resident profile. You can assign a bed immediately after."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="res-name">Full name</Label>
              <Input id="res-name" className="rounded-[4px]" {...register("fullName")} />
              {errors.fullName ? (
                <p className="text-xs text-status-danger">{errors.fullName.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="res-phone">Phone</Label>
              <Input id="res-phone" className="tabular-nums-data rounded-[4px]" {...register("phone")} />
              {errors.phone ? (
                <p className="text-xs text-status-danger">{errors.phone.message}</p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="res-email">Email (optional)</Label>
            <Input id="res-email" type="email" className="rounded-[4px]" {...register("email")} />
            {errors.email ? (
              <p className="text-xs text-status-danger">{errors.email.message}</p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="res-em-name">Emergency contact name</Label>
              <Input id="res-em-name" className="rounded-[4px]" {...register("emergencyName")} />
              {errors.emergencyName ? (
                <p className="text-xs text-status-danger">{errors.emergencyName.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="res-em-phone">Emergency phone</Label>
              <Input
                id="res-em-phone"
                className="tabular-nums-data rounded-[4px]"
                {...register("emergencyPhone")}
              />
              {errors.emergencyPhone ? (
                <p className="text-xs text-status-danger">{errors.emergencyPhone.message}</p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>ID type</Label>
              <Controller
                control={control}
                name="idType"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(val) => field.onChange(val as CreateResidentInput["idType"])}
                  >
                    <SelectTrigger className="w-full rounded-[4px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-[8px]">
                      {ID_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="res-id4">ID last 4 characters</Label>
              <Input
                id="res-id4"
                maxLength={4}
                placeholder="4821"
                className="tabular-nums-data rounded-[4px]"
                {...register("idLast4")}
              />
              {errors.idLast4 ? (
                <p className="text-xs text-status-danger">{errors.idLast4.message}</p>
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
            <Button type="submit" disabled={isPending} className="rounded-[4px]">
              {isPending ? "Saving..." : isEditing ? "Save resident" : "Add resident"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
