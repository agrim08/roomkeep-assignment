import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { OccupancyBoard } from "@/features/inventory";

export const metadata: Metadata = {
  title: "Rooms and beds",
};

export default function RoomsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-48 w-full rounded-[8px]" />
        </div>
      }
    >
      <OccupancyBoard />
    </Suspense>
  );
}
