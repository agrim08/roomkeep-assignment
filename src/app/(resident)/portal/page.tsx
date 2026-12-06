import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { KeyRound } from "lucide-react";
import { NoticeBell } from "@/components/layout/NoticeBell";
import { AppProviders } from "@/components/providers/AppProviders";
import { SignOutButton } from "@/features/auth";
import { ResidentPortalView } from "@/features/portal";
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
    <AppProviders properties={[]} userRole={user.role}>
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-20 border-b border-border bg-surface">
          <div className="mx-auto flex h-14 max-w-xl items-center justify-between px-4">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-navy text-brass">
                <KeyRound className="h-4 w-4" />
              </div>
              <span className="font-heading text-base font-semibold text-foreground">
                Roomkeep Portal
              </span>
            </div>
            <div className="flex items-center gap-2">
              <NoticeBell isResident buttonClassName="h-10 w-10" />
              <SignOutButton className="h-10 rounded-[4px]" />
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-xl px-4 py-6">
          <ResidentPortalView />
        </main>
      </div>
    </AppProviders>
  );
}
