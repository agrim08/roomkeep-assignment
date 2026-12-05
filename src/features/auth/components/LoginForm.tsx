"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginSchema, type LoginInput } from "@/schemas/auth";

export function LoginForm() {
  const router = useRouter();
  const [authError, setAuthError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  async function onSubmit(values: LoginInput) {
    setAuthError(null);

    const result = await signIn("credentials", {
      email: values.email,
      password: values.password,
      redirect: false,
    });

    if (!result || result.error) {
      setAuthError("Invalid email or password, or your account is inactive.");
      return;
    }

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
    <div className="w-full max-w-sm rounded-[8px] border border-border bg-surface p-6">
      <div className="mb-6 flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-navy text-brass">
          <KeyRound className="h-4 w-4" />
        </div>
        <div>
          <h1 className="font-heading text-xl font-semibold text-foreground">Roomkeep</h1>
          <p className="text-xs text-muted-foreground">Sign in to your hostel register.</p>
        </div>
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
            aria-invalid={Boolean(errors.password)}
            {...register("password")}
          />
          {errors.password ? (
            <p className="text-xs text-status-danger">{errors.password.message}</p>
          ) : null}
        </div>

        <Button type="submit" disabled={isSubmitting} className="w-full rounded-[4px]">
          {isSubmitting ? "Signing in..." : "Sign in"}
        </Button>
      </form>
    </div>
  );
}
