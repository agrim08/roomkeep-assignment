"use client";

import { signOut } from "next-auth/react";
import { ChevronDown, LogOut, Menu, User } from "lucide-react";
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
import { NoticeBell } from "./NoticeBell";
import { PropertySwitcher } from "./PropertySwitcher";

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
      <div className="flex min-w-0 items-center gap-2">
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

        <PropertySwitcher />
      </div>

      <div className="flex items-center gap-2">
        <NoticeBell />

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
            <DropdownMenuGroup>
              <DropdownMenuLabel className="font-normal">
                <p className="text-sm font-medium text-foreground">{userName}</p>
                {userEmail ? <p className="text-xs text-muted-foreground">{userEmail}</p> : null}
                <p className="mt-0.5 text-xs text-brass">{userRole}</p>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => signOut({ callbackUrl: "/login" })}>
              <LogOut className="mr-2 h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
