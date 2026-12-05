import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-sm rounded-[8px] border border-border bg-surface p-6">
        <div className="mb-6 flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-navy text-brass">
            <KeyRound className="h-4 w-4" />
          </div>
          <div>
            <h1 className="font-heading text-xl font-semibold text-foreground">Roomkeep</h1>
            <p className="text-xs text-muted-foreground">Sign in to your hostel register.</p>
          </div>
        </div>

        <form className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="warden@roomkeep.in"
              className="rounded-[4px]"
              disabled
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              className="rounded-[4px]"
              disabled
            />
          </div>

          <Button type="button" className="w-full rounded-[4px]" disabled>
            Sign in (Phase 1)
          </Button>
        </form>

        <div className="mt-5 border-t border-border pt-4 text-center text-xs text-muted-foreground">
          <Link href="/dashboard" className="font-medium text-foreground underline underline-offset-4">
            Return to dashboard shell
          </Link>
        </div>
      </div>
    </main>
  );
}
