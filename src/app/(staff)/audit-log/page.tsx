import { Suspense } from "react";
import { AuditLogView } from "@/features/audit-logs/components/AuditLogView";

export default function AuditLogPage() {
  return (
    <Suspense>
      <AuditLogView />
    </Suspense>
  );
}
