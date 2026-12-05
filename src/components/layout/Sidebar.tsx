"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BedDouble,
  ClipboardList,
  CreditCard,
  FileText,
  KeyRound,
  LayoutDashboard,
  Megaphone,
  Receipt,
  ShieldCheck,
  Users,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Rooms and beds", href: "/rooms", icon: BedDouble },
  { label: "Residents", href: "/residents", icon: Users },
  { label: "Billing", href: "/billing", icon: FileText },
  { label: "Payments", href: "/payments", icon: CreditCard },
  { label: "Expenses", href: "/expenses", icon: Receipt },
  { label: "Complaints", href: "/complaints", icon: Wrench },
  { label: "Announcements", href: "/announcements", icon: Megaphone },
  { label: "Staff", href: "/staff", icon: ShieldCheck },
  { label: "Audit log", href: "/audit-log", icon: ClipboardList },
];

interface SidebarProps {
  onNavigate?: () => void;
}

export function Sidebar({ onNavigate }: SidebarProps) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-14 items-center gap-2.5 border-b border-sidebar-border px-4">
        <div className="flex h-7 w-7 items-center justify-center rounded-[4px] border border-brass/60 bg-sidebar-accent text-brass">
          <KeyRound className="h-4 w-4" />
        </div>
        <span className="font-heading text-lg font-semibold tracking-tight text-sidebar-foreground">
          Roomkeep
        </span>
      </div>

      <nav aria-label="Primary navigation" className="flex-1 space-y-0.5 overflow-y-auto px-2 py-3">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-2.5 rounded-[4px] border-l-2 px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "border-brass bg-sidebar-accent text-sidebar-accent-foreground"
                  : "border-transparent text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
              )}
            >
              <Icon className={cn("h-4 w-4 shrink-0", isActive ? "text-brass" : "opacity-80")} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-sidebar-border px-4 py-3 text-xs text-sidebar-foreground/60">
        Hostel register
      </div>
    </div>
  );
}
