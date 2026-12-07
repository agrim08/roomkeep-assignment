import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppProviders, type AccessibleProperty } from "@/components/providers/AppProviders";
import { ReceiptView } from "@/features/payments";
import { getSessionUser } from "@/server/auth";
import { hasPermission } from "@/server/policies/permissions";
import { getMe } from "@/server/services/me.service";

export const metadata: Metadata = {
  title: "Payment receipt",
};

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await getSessionUser();
  } catch {
    redirect("/login");
  }

  const { id } = await params;
  const isResident = user.role === "RESIDENT";
  if (!isResident && !hasPermission(user.role, "payments:read")) {
    redirect("/dashboard");
  }

  let properties: AccessibleProperty[] = [];

  if (!isResident) {
    const me = await getMe(user);
    properties = me.properties;
  }

  return (
    <AppProviders properties={properties} userRole={user.role}>
      <ReceiptView paymentId={id} isResident={isResident} />
    </AppProviders>
  );
}
