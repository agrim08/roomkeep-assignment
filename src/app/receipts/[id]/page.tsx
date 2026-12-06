import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppProviders } from "@/components/providers/AppProviders";
import { ReceiptView } from "@/features/payments";
import { getSessionUser } from "@/server/auth";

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

  return (
    <AppProviders properties={[]} userRole={user.role}>
      <ReceiptView paymentId={id} isResident={user.role === "RESIDENT"} />
    </AppProviders>
  );
}
