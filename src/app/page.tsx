import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/LandingPage";
import { getSessionUser } from "@/server/auth";

export const metadata: Metadata = {
  title: "Roomkeep — Hostel & PG Operations Register",
  description:
    "One reliable register for bed occupancy, prorated monthly billing, receipts, deposit settlements, expenses, and resident self-service.",
};

export default async function HomePage() {
  let workspaceHref: string | null = null;
  try {
    const user = await getSessionUser();
    workspaceHref = user.role === "RESIDENT" ? "/portal" : "/dashboard";
  } catch {
    workspaceHref = null;
  }

  return <LandingPage workspaceHref={workspaceHref} />;
}
