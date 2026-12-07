import { Suspense } from "react";
import { StaffView } from "@/features/staff/components/StaffView";

export default function StaffPage() {
  return (
    <Suspense>
      <StaffView />
    </Suspense>
  );
}
