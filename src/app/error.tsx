"use client";

import { ErrorState } from "@/components/common";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md">
        <ErrorState
          title="Something went wrong"
          message={error.message || "An unexpected error occurred while loading this view."}
          onRetry={reset}
        />
      </div>
    </main>
  );
}
