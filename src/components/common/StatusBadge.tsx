import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type StatusVariant = "success" | "warning" | "danger" | "info" | "neutral";

const VARIANT_CLASSES: Record<StatusVariant, string> = {
  success: "border-status-success/30 bg-status-success/10 text-status-success",
  warning: "border-status-warning/30 bg-status-warning/10 text-status-warning",
  danger: "border-status-danger/30 bg-status-danger/10 text-status-danger",
  info: "border-status-info/30 bg-status-info/10 text-status-info",
  neutral: "border-border bg-muted text-muted-foreground",
};

interface StatusBadgeProps {
  label: string;
  variant?: StatusVariant;
  icon?: ReactNode;
  className?: string;
}

export function StatusBadge({ label, variant = "neutral", icon, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 text-xs font-medium",
        VARIANT_CLASSES[variant],
        className
      )}
    >
      {icon ? <span className="shrink-0">{icon}</span> : null}
      <span>{label}</span>
    </span>
  );
}
