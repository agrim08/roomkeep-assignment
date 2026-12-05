import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { ResidentsList } from "@/features/residents";

export const metadata: Metadata = {
  title: "Residents",
};

export default function ResidentsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-64 w-full rounded-[8px]" />
        </div>
      }
    >
      <ResidentsList />
    </Suspense>
  );
}
