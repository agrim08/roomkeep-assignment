import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout";
import { getSessionUser } from "@/server/auth";

export default async function StaffLayout({ children }: { children: ReactNode }) {
  let user;
  try {
    user = await getSessionUser();
  } catch {
    redirect("/login");
  }

  if (user.role === "RESIDENT") {
    redirect("/portal");
  }

  return (
    <AppShell userName={user.name} userEmail={user.email} userRole={user.role}>
      {children}
    </AppShell>
  );
}
