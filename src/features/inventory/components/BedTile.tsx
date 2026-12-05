"use client";

import { CheckCircle2, Lock, User } from "lucide-react";
import { StatusBadge } from "@/components/common";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { BedItem } from "../types";

interface BedTileProps {
  roomName: string;
  bed: BedItem;
  onBlock: (bed: BedItem) => void;
  onUnblock: (bed: BedItem) => void;
  isPending?: boolean;
}

export function BedTile({ roomName, bed, onBlock, onUnblock, isPending }: BedTileProps) {
  const isBlocked = bed.status === "BLOCKED";
  const isAvailable = !isBlocked && !bed.isOccupied;

  return (
    <div
      data-testid={`bed-tile-${roomName}-${bed.label}`}
      className={cn(
        "flex flex-col justify-between rounded-[4px] border border-border bg-surface p-3",
        isAvailable && "border-l-2 border-l-brass",
        isBlocked && "bed-hatch"
      )}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="font-heading text-sm font-semibold text-foreground">
            {roomName} / {bed.label}
          </span>
          {isBlocked ? (
            <StatusBadge label="Blocked" variant="warning" icon={<Lock className="h-3 w-3" />} />
          ) : bed.isOccupied ? (
            <StatusBadge label="Occupied" variant="info" icon={<User className="h-3 w-3" />} />
          ) : (
            <StatusBadge
              label="Available"
              variant="success"
              icon={<CheckCircle2 className="h-3 w-3" />}
            />
          )}
        </div>

        <p className="mt-2 truncate text-sm font-medium text-foreground">
          {isBlocked
            ? bed.blockReason || "Maintenance"
            : bed.isOccupied
              ? bed.resident?.fullName
              : "Free"}
        </p>
      </div>

      <div className="mt-3 flex items-center justify-end gap-2">
        {isBlocked ? (
          <Button
            type="button"
            variant="outline"
            size="xs"
            className="rounded-[4px]"
            disabled={isPending}
            onClick={() => onUnblock(bed)}
          >
            Unblock bed
          </Button>
        ) : !bed.isOccupied ? (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            className="rounded-[4px] text-muted-foreground hover:text-foreground"
            disabled={isPending}
            onClick={() => onBlock(bed)}
          >
            Block bed
          </Button>
        ) : null}
      </div>
    </div>
  );
}
