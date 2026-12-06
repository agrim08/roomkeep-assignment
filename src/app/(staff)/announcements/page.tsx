import { Suspense } from "react";
import { AnnouncementsView } from "@/features/announcements/components/AnnouncementsView";

export default function AnnouncementsPage() {
  return (
    <Suspense>
      <AnnouncementsView />
    </Suspense>
  );
}
