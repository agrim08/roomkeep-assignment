import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout";
import { AppProviders } from "@/components/providers/AppProviders";
import { getSessionUser } from "@/server/auth";
import { getMe } from "@/server/services/me.service";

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

  const me = await getMe(user);

  return (
    <AppProviders properties={me.properties} userRole={me.role}>
      <AppShell userName={me.name} userEmail={me.email} userRole={me.role}>
        {children}
      </AppShell>
    </AppProviders>
  );
}
