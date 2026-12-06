"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { Bell, Check } from "lucide-react";
import { useProperty } from "@/components/providers/AppProviders";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAnnouncementsList } from "@/features/announcements/hooks/use-announcements";
import { useMyAnnouncements } from "@/features/portal/hooks/use-portal";
import { formatDateOnly } from "@/lib/dates";
import { cn } from "@/lib/utils";

interface NoticeBellProps {
  isResident?: boolean;
  buttonClassName?: string;
}

function subscribeToSeen(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("roomkeep:notices-seen", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("roomkeep:notices-seen", callback);
  };
}

export function NoticeBell({ isResident = false, buttonClassName }: NoticeBellProps) {
  const { propertyId, userRole } = useProperty();
  const storageKey = `roomkeep:notices:lastSeen:${isResident ? "resident" : (propertyId ?? "staff")}`;
  const lastSeenAt = useSyncExternalStore(
    subscribeToSeen,
    () => {
      try {
        return window.localStorage.getItem(storageKey);
      } catch {
        return null;
      }
    },
    () => null
  );

  const staffQuery = useAnnouncementsList({ page: 1, pageSize: 10 }, !isResident);
  const residentQuery = useMyAnnouncements(isResident);

  const notices = useMemo(() => {
    if (isResident) {
      return residentQuery.data ?? [];
    }
    const items = staffQuery.data?.data ?? [];
    if (userRole === "OWNER" || userRole === "ADMIN") {
      return items;
    }
    return items.filter((n) => n.audience !== "RESIDENTS");
  }, [isResident, residentQuery.data, staffQuery.data?.data, userRole]);

  const unreadCount = useMemo(() => {
    if (!lastSeenAt) return notices.length;
    const seenMs = Date.parse(lastSeenAt);
    if (Number.isNaN(seenMs)) return notices.length;
    return notices.filter((n) => Date.parse(n.createdAt) > seenMs).length;
  }, [lastSeenAt, notices]);

  function handleMarkAllRead() {
    try {
      window.localStorage.setItem(storageKey, new Date().toISOString());
      window.dispatchEvent(new Event("roomkeep:notices-seen"));
    } catch {
      // ignore storage errors
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={`Notices (${unreadCount} unread)`}
            className={cn("relative rounded-[4px]", buttonClassName)}
          />
        }
      >
        <Bell className="h-4 w-4 text-muted-foreground" />
        {unreadCount > 0 ? (
          <span className="tabular-nums-data absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brass px-1 text-[10px] font-semibold text-navy">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-80 rounded-[8px]">
        <DropdownMenuGroup>
          <div className="flex items-center justify-between px-2 py-1.5">
            <DropdownMenuLabel className="p-0 text-sm font-semibold text-foreground">
              Notices
            </DropdownMenuLabel>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 text-xs font-medium text-brass hover:underline"
              >
                <Check className="h-3 w-3" />
                Mark all read
              </button>
            ) : null}
          </div>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        {notices.length === 0 ? (
          <div className="px-3 py-5 text-center text-xs text-muted-foreground">
            No notices right now.
          </div>
        ) : (
          <div className="max-h-72 overflow-y-auto">
            {notices.slice(0, 5).map((notice) => {
              const isUnread =
                !lastSeenAt || Date.parse(notice.createdAt) > Date.parse(lastSeenAt);
              return (
                <div
                  key={notice.id}
                  className={cn(
                    "border-b border-border/60 px-3 py-2.5 last:border-b-0",
                    isUnread ? "bg-muted/40" : ""
                  )}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-xs font-semibold text-foreground">{notice.title}</p>
                    <span className="shrink-0 text-[11px] text-muted-foreground">
                      {formatDateOnly(notice.createdAt.slice(0, 10))}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                    {notice.body}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {!isResident ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<Link href="/announcements" className="w-full justify-center text-xs font-medium" />}>
              View all announcements
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
