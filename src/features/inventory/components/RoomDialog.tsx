"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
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
import { ApiError } from "@/lib/api-client";
import { paiseToRupees, rupeesToPaise } from "@/lib/money";
import { useCreateRoom, useUpdateRoom } from "../hooks/use-inventory";
import type { RoomWithBeds } from "../types";

const roomFormSchema = z.object({
  name: z.string().trim().min(1, "Room name is required.").max(40),
  floor: z.string().trim().min(1, "Floor is required.").max(20),
  type: z.string().trim().min(1, "Room type is required.").max(40),
  monthlyRentRupees: z.coerce.number().positive("Monthly rent must be greater than 0."),
});

type RoomFormValues = z.input<typeof roomFormSchema>;

interface RoomDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  room?: RoomWithBeds | null;
}

export function RoomDialog({ open, onOpenChange, room }: RoomDialogProps) {
  const isEditing = Boolean(room);
  const createRoom = useCreateRoom();
  const updateRoom = useUpdateRoom();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<RoomFormValues>({
    resolver: zodResolver(roomFormSchema),
    defaultValues: {
      name: "",
      floor: "1",
      type: "Twin",
      monthlyRentRupees: 8500,
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        name: room?.name ?? "",
        floor: room?.floor ?? "1",
        type: room?.type ?? "Twin",
        monthlyRentRupees: room ? paiseToRupees(room.monthlyRent) : 8500,
      });
    }
  }, [open, room, reset]);

  const isPending = createRoom.isPending || updateRoom.isPending;

  async function onSubmit(raw: RoomFormValues) {
    const parsed = roomFormSchema.parse(raw);
    const payload = {
      name: parsed.name,
      floor: parsed.floor,
      type: parsed.type,
      monthlyRent: rupeesToPaise(parsed.monthlyRentRupees),
    };

    try {
      if (room) {
        await updateRoom.mutateAsync({ roomId: room.id, input: payload });
      } else {
        await createRoom.mutateAsync(payload);
      }
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiError && err.details) {
        for (const detail of err.details) {
          if (detail.field === "name" || detail.field === "floor" || detail.field === "type") {
            setError(detail.field, { message: detail.message });
          }
        }
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[8px] sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading">
            {isEditing ? `Edit room ${room?.name}` : "Add room"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update room metadata and default monthly rent."
              : "Create a room in the selected property."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="room-name">Room name</Label>
              <Input
                id="room-name"
                placeholder="A-101"
                className="rounded-[4px]"
                {...register("name")}
              />
              {errors.name ? (
                <p className="text-xs text-status-danger">{errors.name.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="room-floor">Floor</Label>
              <Input
                id="room-floor"
                placeholder="1"
                className="rounded-[4px]"
                {...register("floor")}
              />
              {errors.floor ? (
                <p className="text-xs text-status-danger">{errors.floor.message}</p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="room-type">Type</Label>
              <Input
                id="room-type"
                placeholder="Twin / 4-Sharing"
                className="rounded-[4px]"
                {...register("type")}
              />
              {errors.type ? (
                <p className="text-xs text-status-danger">{errors.type.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="room-rent">Monthly rent (INR)</Label>
              <Input
                id="room-rent"
                type="number"
                step="1"
                min="1"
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
            <Button type="submit" disabled={isPending} className="rounded-[4px]">
              {isPending ? "Saving..." : isEditing ? "Save room" : "Add room"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
