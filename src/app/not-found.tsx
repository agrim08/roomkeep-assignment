import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-[8px] border border-border bg-surface p-6 text-center">
        <p className="tabular-nums-data text-sm font-semibold text-brass">404</p>
        <h1 className="mt-1 font-heading text-2xl font-semibold text-foreground">Page not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This record or page does not exist, or you do not have access to it.
        </p>
        <Link href="/dashboard" className={cn(buttonVariants(), "mt-5 rounded-[4px]")}>
          Back to dashboard
        </Link>
      </div>
    </main>
  );
}
