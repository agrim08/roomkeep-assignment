"use client";

import { signOut } from "next-auth/react";
import { Building2, ChevronDown, LogOut, Menu, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface TopBarProps {
  onOpenMobileNav: () => void;
  userName?: string;
  userEmail?: string;
  userRole?: string;
}

export function TopBar({
  onOpenMobileNav,
  userName = "Staff user",
  userEmail = "",
  userRole = "STAFF",
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-border bg-surface px-4 sm:px-6">
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="md:hidden rounded-[4px]"
          aria-label="Open navigation menu"
          onClick={onOpenMobileNav}
        >
          <Menu className="h-5 w-5" />
        </Button>

        <div className="flex items-center gap-2 rounded-[4px] border border-border bg-background px-2.5 py-1.5 text-sm text-foreground">
          <Building2 className="h-4 w-4 text-brass" />
          <span className="font-medium">All properties</span>
          <span className="hidden text-xs text-muted-foreground sm:inline">(Phase 2)</span>
        </div>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button type="button" variant="outline" size="sm" className="gap-2 rounded-[4px]" />
          }
        >
          <User className="h-4 w-4 text-muted-foreground" />
          <span className="hidden sm:inline">{userName}</span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56 rounded-[8px]">
          <DropdownMenuLabel className="font-normal">
            <p className="text-sm font-medium text-foreground">{userName}</p>
            {userEmail ? <p className="text-xs text-muted-foreground">{userEmail}</p> : null}
            <p className="mt-0.5 text-xs text-brass">{userRole}</p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => signOut({ callbackUrl: "/login" })}>
            <LogOut className="mr-2 h-4 w-4" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
