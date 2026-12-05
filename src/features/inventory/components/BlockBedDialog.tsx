"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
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
import { blockBedSchema, type BlockBedInput } from "@/schemas/inventory";
import { useBlockBed } from "../hooks/use-inventory";
import type { BedItem } from "../types";

interface BlockBedDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bed: { item: BedItem; roomName: string } | null;
}

export function BlockBedDialog({ open, onOpenChange, bed }: BlockBedDialogProps) {
  const blockBed = useBlockBed();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BlockBedInput>({
    resolver: zodResolver(blockBedSchema),
    defaultValues: { reason: "" },
  });

  useEffect(() => {
    if (open) {
      reset({ reason: "" });
    }
  }, [open, reset]);

  async function onSubmit(values: BlockBedInput) {
    if (!bed) return;
    await blockBed.mutateAsync({ bedId: bed.item.id, input: values });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[8px] sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-heading">
            Block bed {bed?.roomName}/{bed?.item.label}
          </DialogTitle>
          <DialogDescription>
            Blocked beds are excluded from sellable capacity until unblocked.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="block-reason">Reason</Label>
            <Input
              id="block-reason"
              placeholder="Plumbing repair"
              className="rounded-[4px]"
              {...register("reason")}
            />
            {errors.reason ? (
              <p className="text-xs text-status-danger">{errors.reason.message}</p>
            ) : null}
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
            <Button type="submit" disabled={blockBed.isPending} className="rounded-[4px]">
              {blockBed.isPending ? "Blocking..." : "Block bed"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
