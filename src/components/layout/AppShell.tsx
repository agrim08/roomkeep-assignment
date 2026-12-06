"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

const SIDEBAR_STORAGE_KEY = "roomkeep:sidebar:collapsed";

function subscribeSidebarState(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("roomkeep:sidebar-toggle", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("roomkeep:sidebar-toggle", callback);
  };
}

interface AppShellProps {
  children: ReactNode;
  userName?: string;
  userEmail?: string;
  userRole?: string;
}

export function AppShell({ children, userName, userEmail, userRole }: AppShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const sidebarCollapsed = useSyncExternalStore(
    subscribeSidebarState,
    () => {
      try {
        return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
      } catch {
        return false;
      }
    },
    () => false
  );

  function handleToggleCollapse() {
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(!sidebarCollapsed));
      window.dispatchEvent(new Event("roomkeep:sidebar-toggle"));
    } catch {
      // ignore storage errors
    }
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside
        className={cn(
          "hidden shrink-0 border-r border-sidebar-border transition-[width] duration-200 md:block",
          sidebarCollapsed ? "w-16" : "w-60"
        )}
      >
        <div className="sticky top-0 h-screen">
          <Sidebar collapsed={sidebarCollapsed} onToggleCollapse={handleToggleCollapse} />
        </div>
      </aside>

      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent side="left" className="w-64 border-r border-sidebar-border bg-sidebar p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <Sidebar onNavigate={() => setMobileNavOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          onOpenMobileNav={() => setMobileNavOpen(true)}
          userName={userName}
          userEmail={userEmail}
          userRole={userRole}
        />
        <main className="flex-1 px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
