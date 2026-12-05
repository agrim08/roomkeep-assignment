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
import { createBedSchema, type CreateBedInput } from "@/schemas/inventory";
import { useCreateBed } from "../hooks/use-inventory";
import type { RoomWithBeds } from "../types";

interface BedDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  room: RoomWithBeds | null;
}

export function BedDialog({ open, onOpenChange, room }: BedDialogProps) {
  const createBed = useCreateBed();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateBedInput>({
    resolver: zodResolver(createBedSchema),
    defaultValues: { label: "" },
  });

  useEffect(() => {
    if (open && room) {
      const nextLabel = String(room.beds.length + 1);
      reset({ label: nextLabel });
    }
  }, [open, room, reset]);

  async function onSubmit(values: CreateBedInput) {
    if (!room) return;
    await createBed.mutateAsync({ roomId: room.id, input: values });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[8px] sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-heading">Add bed to {room?.name}</DialogTitle>
          <DialogDescription>
            Creates a new available key tag in this room.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="bed-label">Bed label</Label>
            <Input
              id="bed-label"
              placeholder="e.g. 1, 2, A"
              className="rounded-[4px]"
              {...register("label")}
            />
            {errors.label ? (
              <p className="text-xs text-status-danger">{errors.label.message}</p>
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
            <Button type="submit" disabled={createBed.isPending} className="rounded-[4px]">
              {createBed.isPending ? "Adding..." : "Add bed"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
