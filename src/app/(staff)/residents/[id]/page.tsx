import type { Metadata } from "next";
import { ResidentDetail } from "@/features/residents";

export const metadata: Metadata = {
  title: "Resident profile",
};

export default async function ResidentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ResidentDetail residentId={id} />;
}
