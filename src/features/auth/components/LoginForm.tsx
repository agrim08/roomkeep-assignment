"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ArrowLeft, KeyRound, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginSchema, type LoginInput } from "@/schemas/auth";

const DEMO_ACCOUNTS = [
  { label: "Owner", email: "owner@roomkeep.in" },
  { label: "Admin", email: "admin@roomkeep.in" },
  { label: "Accountant", email: "accountant@roomkeep.in" },
  { label: "Maintenance", email: "maintenance@roomkeep.in" },
  { label: "Resident", email: "resident@roomkeep.in" },
] as const;

export function LoginForm() {
  const router = useRouter();
  const [authError, setAuthError] = useState<string | null>(null);
  const [isRedirecting, setIsRedirecting] = useState(false);

  const {
    register,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const isLoading = isSubmitting || isRedirecting;

  async function onSubmit(values: LoginInput) {
    setAuthError(null);

    let result: Awaited<ReturnType<typeof signIn>> | undefined;
    try {
      result = await signIn("credentials", {
        email: values.email,
        password: values.password,
        redirect: false,
      });
    } catch {
      setAuthError(
        "Too many sign-in attempts or network error. Please wait a minute and try again."
      );
      return;
    }

    if (!result || result.error) {
      if (result?.status === 429 || result?.code === "rate_limited") {
        setAuthError("Too many sign-in attempts. Please wait a minute and try again.");
        return;
      }
      setAuthError("Invalid email or password, or your account is inactive.");
      return;
    }

    setIsRedirecting(true);

    // Fetch /api/v1/me to route RESIDENT to /portal and staff to /dashboard.
    try {
      const meResponse = await fetch("/api/v1/me", { cache: "no-store" });
      if (meResponse.ok) {
        const payload = (await meResponse.json()) as { data?: { role?: string } };
        const target = payload.data?.role === "RESIDENT" ? "/portal" : "/dashboard";
        router.push(target);
        router.refresh();
        return;
      }
    } catch {
      // Fallback to /dashboard; middleware will redirect residents if needed.
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="w-full max-w-sm animate-in fade-in slide-in-from-bottom-2 duration-300 rounded-[8px] border border-border bg-surface p-6 shadow-xs">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-navy text-brass">
            <KeyRound className="h-4 w-4" />
          </div>
          <div>
            <h1 className="font-heading text-xl font-semibold text-foreground">Roomkeep</h1>
            <p className="text-xs text-muted-foreground">Sign in to your hostel register.</p>
          </div>
        </div>
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3 w-3" />
          Home
        </Link>
      </div>

      {authError ? (
        <div
          role="alert"
          aria-live="polite"
          className="mb-4 rounded-[4px] border border-status-danger/30 bg-status-danger/10 px-3 py-2 text-xs text-status-danger"
        >
          {authError}
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="owner@roomkeep.in"
            className="rounded-[4px]"
            disabled={isLoading}
            aria-invalid={Boolean(errors.email)}
            {...register("email")}
          />
          {errors.email ? (
            <p className="text-xs text-status-danger">{errors.email.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            className="rounded-[4px]"
            disabled={isLoading}
            aria-invalid={Boolean(errors.password)}
            {...register("password")}
          />
          {errors.password ? (
            <p className="text-xs text-status-danger">{errors.password.message}</p>
          ) : null}
        </div>

        <Button type="submit" disabled={isLoading} className="w-full rounded-[4px]">
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {isRedirecting ? "Loading workspace..." : "Signing in..."}
            </>
          ) : (
            "Sign in"
          )}
        </Button>
      </form>

      <div className="mt-5 border-t border-border pt-4">
        <p className="text-xs font-medium text-muted-foreground">
          Demo accounts (password: <span className="font-mono text-foreground">Password123!</span>)
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {DEMO_ACCOUNTS.map((acc) => (
            <Button
              key={acc.email}
              type="button"
              variant="outline"
              size="xs"
              className="rounded-[4px]"
              disabled={isLoading}
              onClick={() => {
                setValue("email", acc.email, { shouldValidate: true });
                setValue("password", "Password123!", { shouldValidate: true });
                setAuthError(null);
              }}
            >
              {acc.label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
