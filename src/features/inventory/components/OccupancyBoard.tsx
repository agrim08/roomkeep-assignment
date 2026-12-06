"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BedDouble, Lock, Pencil, Plus } from "lucide-react";
import { EmptyState, ErrorState, Money } from "@/components/common";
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
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { useRoomsBoard, useUnblockBed } from "../hooks/use-inventory";
import type { BedItem, RoomsFilters, RoomWithBeds } from "../types";
import { BedDialog } from "./BedDialog";
import { BedTile } from "./BedTile";
import { BlockBedDialog } from "./BlockBedDialog";
import { RoomDialog } from "./RoomDialog";

export function OccupancyBoard() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const filters: RoomsFilters = {
    q: searchParams.get("q") || undefined,
    status: (searchParams.get("status") as RoomsFilters["status"]) || undefined,
    occupancy: (searchParams.get("occupancy") as RoomsFilters["occupancy"]) || undefined,
  };

  const { userRole } = useProperty();
  const canAccessRooms = userRole === "OWNER" || userRole === "ADMIN";

  const { data, isLoading, isError, error, refetch } = useRoomsBoard(filters, canAccessRooms);
  const unblockBed = useUnblockBed();

  const [roomDialogOpen, setRoomDialogOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<RoomWithBeds | null>(null);
  const [bedDialogRoom, setBedDialogRoom] = useState<RoomWithBeds | null>(null);
  const [blockingBed, setBlockingBed] = useState<{ item: BedItem; roomName: string } | null>(null);

  const [searchInput, setSearchInput] = useState(filters.q ?? "");
  const debouncedSearch = useDebouncedValue(searchInput, 450);

  useEffect(() => {
    const currentQ = searchParams.get("q") ?? "";
    const nextQ = debouncedSearch.trim();
    if (currentQ === nextQ) return;
    const next = new URLSearchParams(searchParams.toString());
    if (nextQ) {
      next.set("q", nextQ);
    } else {
      next.delete("q");
    }
    const qs = next.toString();
    window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
  }, [debouncedSearch, pathname, searchParams]);

  function updateFilter(key: string, value: string | null) {
    const next = new URLSearchParams(searchParams.toString());
    if (!value || value === "ALL") {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Rooms and beds"
        description="Key-board view of physical capacity, sellable beds, and active occupants."
        actions={
          <Button
            type="button"
            className="rounded-[4px]"
            disabled={!canAccessRooms}
            onClick={() => {
              setEditingRoom(null);
              setRoomDialogOpen(true);
            }}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Add room
          </Button>
        }
      />

      {data ? (
        <div
          aria-label="Property capacity summary"
          className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-[8px] border border-border bg-surface px-4 py-3 text-sm"
        >
          <div>
            <span className="text-muted-foreground">Physical: </span>
            <span className="tabular-nums-data font-semibold">{data.summary.physicalBeds}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Sellable: </span>
            <span className="tabular-nums-data font-semibold">{data.summary.sellableBeds}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Occupied: </span>
            <span className="tabular-nums-data font-semibold text-status-info">
              {data.summary.occupiedBeds}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground">Free: </span>
            <span className="tabular-nums-data font-semibold text-status-success">
              {data.summary.freeBeds}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground">Blocked: </span>
            <span className="tabular-nums-data font-semibold text-status-warning">
              {data.summary.blockedBeds}
            </span>
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          type="search"
          placeholder="Filter by room, bed, or resident"
          className="rounded-[4px] bg-surface sm:max-w-xs"
          disabled={!canAccessRooms}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />

        <Select
          value={filters.status ?? "ALL"}
          disabled={!canAccessRooms}
          onValueChange={(val) => updateFilter("status", val)}
        >
          <SelectTrigger className="w-full rounded-[4px] bg-surface sm:w-44">
            <SelectValue placeholder="Bed status" />
          </SelectTrigger>
          <SelectContent className="rounded-[8px]">
            <SelectItem value="ALL">All statuses</SelectItem>
            <SelectItem value="AVAILABLE">Available only</SelectItem>
            <SelectItem value="BLOCKED">Blocked only</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filters.occupancy ?? "ALL"}
          disabled={!canAccessRooms}
          onValueChange={(val) => updateFilter("occupancy", val)}
        >
          <SelectTrigger className="w-full rounded-[4px] bg-surface sm:w-44">
            <SelectValue placeholder="Occupancy" />
          </SelectTrigger>
          <SelectContent className="rounded-[8px]">
            <SelectItem value="ALL">All occupancy</SelectItem>
            <SelectItem value="FREE">Free beds</SelectItem>
            <SelectItem value="OCCUPIED">Occupied beds</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {!canAccessRooms ? (
        <EmptyState
          icon={<Lock className="h-5 w-5" />}
          title="Not allowed"
          description="Only Owner and Admin roles can view or manage rooms and beds."
        />
      ) : isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-[8px] border border-border bg-surface p-4">
              <Skeleton className="h-5 w-48" />
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[1, 2, 3, 4].map((j) => (
                  <Skeleton key={j} className="h-24 rounded-[4px]" />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          message={error instanceof Error ? error.message : "Could not load rooms and beds."}
          onRetry={() => void refetch()}
        />
      ) : !data || data.rooms.length === 0 ? (
        <EmptyState
          icon={<BedDouble className="h-5 w-5" />}
          title="No rooms match your filter"
          description="Add a room to start placing key tags on the board, or clear your current filters."
          action={
            <Button
              type="button"
              className="rounded-[4px]"
              onClick={() => {
                setEditingRoom(null);
                setRoomDialogOpen(true);
              }}
            >
              Add room
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {data.rooms.map((room) => (
            <section
              key={room.id}
              className="rounded-[8px] border border-border bg-surface p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h2 className="font-heading text-base font-semibold text-foreground">
                    {room.name}
                  </h2>
                  <span className="text-xs text-muted-foreground">
                    Floor {room.floor} — {room.type}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    <Money paise={room.monthlyRent} className="font-medium text-foreground" /> / mo
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    className="rounded-[4px]"
                    onClick={() => {
                      setEditingRoom(room);
                      setRoomDialogOpen(true);
                    }}
                  >
                    <Pencil className="mr-1 h-3 w-3" />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    className="rounded-[4px]"
                    onClick={() => setBedDialogRoom(room)}
                  >
                    <Plus className="mr-1 h-3 w-3" />
                    Add bed
                  </Button>
                </div>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {room.beds.map((bed) => (
                  <BedTile
                    key={bed.id}
                    roomName={room.name}
                    bed={bed}
                    isPending={unblockBed.isPending}
                    onBlock={(item) => setBlockingBed({ item, roomName: room.name })}
                    onUnblock={(item) => void unblockBed.mutate(item.id)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <RoomDialog
        open={roomDialogOpen}
        onOpenChange={setRoomDialogOpen}
        room={editingRoom}
      />

      <BedDialog
        open={Boolean(bedDialogRoom)}
        onOpenChange={(open) => {
          if (!open) setBedDialogRoom(null);
        }}
        room={bedDialogRoom}
      />

      <BlockBedDialog
        open={Boolean(blockingBed)}
        onOpenChange={(open) => {
          if (!open) setBlockingBed(null);
        }}
        bed={blockingBed}
      />
    </div>
  );
}
