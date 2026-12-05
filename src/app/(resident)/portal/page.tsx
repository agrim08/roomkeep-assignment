import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { KeyRound } from "lucide-react";
import { EmptyState } from "@/components/common";
import { SignOutButton } from "@/features/auth";
import { getSessionUser } from "@/server/auth";

export const metadata: Metadata = {
  title: "Resident portal",
};

export default async function ResidentPortalPage() {
  let user;
  try {
    user = await getSessionUser();
  } catch {
    redirect("/login");
  }

  if (user.role !== "RESIDENT") {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-navy text-brass">
              <KeyRound className="h-4 w-4" />
            </div>
            <span className="font-heading text-base font-semibold text-foreground">
              Roomkeep Portal
            </span>
          </div>
          <SignOutButton className="h-10 rounded-[4px]" />
        </div>
      </header>

      <main className="mx-auto max-w-xl space-y-5 px-4 py-6">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-foreground">My stay</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Your room details, balance due, receipts, and complaints will appear here in Phase 6.
          </p>
        </div>

        <EmptyState
          icon={<KeyRound className="h-5 w-5" />}
          title="Resident portal ready"
          description={`Signed in as ${user.name} (${user.role}). Full self-service views arrive in Phase 6.`}
        />
      </main>
    </div>
  );
}
