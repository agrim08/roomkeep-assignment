"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BedDouble,
  CreditCard,
  FileText,
  History,
  KeyRound,
  LayoutDashboard,
  Megaphone,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  ShieldCheck,
  Users,
  Wrench,
} from "lucide-react";
import { useProperty } from "@/components/providers/AppProviders";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  ownerOnly?: boolean;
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
  { label: "Staff", href: "/staff", icon: ShieldCheck, ownerOnly: true },
  { label: "Audit log", href: "/audit-log", icon: History, ownerOnly: true },
];

interface SidebarProps {
  onNavigate?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function Sidebar({ onNavigate, collapsed = false, onToggleCollapse }: SidebarProps) {
  const pathname = usePathname();
  const { userRole } = useProperty();
  const visibleItems = NAV_ITEMS.filter((item) => !item.ownerOnly || userRole === "OWNER");

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div
        className={cn(
          "flex h-14 items-center border-b border-sidebar-border",
          collapsed ? "justify-center px-2" : "gap-2.5 px-4"
        )}
      >
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] border border-brass/60 bg-sidebar-accent text-brass">
          <KeyRound className="h-4 w-4" />
        </div>
        {!collapsed ? (
          <span className="font-heading text-lg font-semibold tracking-tight text-sidebar-foreground">
            Roomkeep
          </span>
        ) : null}
      </div>

      <nav aria-label="Primary navigation" className="flex-1 space-y-0.5 overflow-y-auto px-2 py-3">
        {visibleItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              onClick={onNavigate}
              className={cn(
                "flex items-center rounded-[4px] border-l-2 py-2 text-sm font-medium transition-colors",
                collapsed ? "justify-center px-2" : "gap-2.5 px-3",
                isActive
                  ? "border-brass bg-sidebar-accent text-sidebar-accent-foreground"
                  : "border-transparent text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
              )}
            >
              <Icon className={cn("h-4 w-4 shrink-0", isActive ? "text-brass" : "opacity-80")} />
              {collapsed ? (
                <span className="sr-only">{item.label}</span>
              ) : (
                <span>{item.label}</span>
              )}
            </Link>
          );
        })}
      </nav>

      <div
        className={cn(
          "flex items-center border-t border-sidebar-border py-2.5 text-xs text-sidebar-foreground/60",
          collapsed ? "justify-center px-2" : "justify-between px-4"
        )}
      >
        {!collapsed ? <span>Hostel register</span> : null}
        {onToggleCollapse ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        ) : collapsed ? (
          <span>RK</span>
        ) : null}
      </div>
    </div>
  );
}
