import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { ComplaintsView } from "@/features/complaints";

export const metadata: Metadata = {
  title: "Complaints",
};

export default function ComplaintsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-64 w-full rounded-[8px]" />
        </div>
      }
    >
      <ComplaintsView />
    </Suspense>
  );
}
