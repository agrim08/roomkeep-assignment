"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { AuditLogItem } from "../types";

interface AuditLogDetailDialogProps {
  entry: AuditLogItem | null;
  onOpenChange: (open: boolean) => void;
}

function formatJson(value: unknown): string {
  if (value === null || value === undefined) return "None";
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

export function AuditLogDetailDialog({ entry, onOpenChange }: AuditLogDetailDialogProps) {
  return (
    <Dialog open={Boolean(entry)} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[8px] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading">{entry?.action ?? "Audit entry"}</DialogTitle>
          <DialogDescription>
            {entry ? `${entry.entityType} (${entry.entityId}) · by ${entry.actor.name}` : ""}
          </DialogDescription>
        </DialogHeader>

        {entry ? (
          <div className="space-y-4 text-sm">
            {entry.reason ? (
              <div className="rounded-[4px] border border-border bg-background/60 px-3 py-2">
                <span className="text-xs font-medium text-muted-foreground">Reason: </span>
                <span className="text-foreground">{entry.reason}</span>
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">Before</p>
                <pre className="max-h-64 overflow-auto rounded-[4px] border border-border bg-background p-2.5 font-mono text-xs text-foreground">
                  {formatJson(entry.before)}
                </pre>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">After</p>
                <pre className="max-h-64 overflow-auto rounded-[4px] border border-border bg-background p-2.5 font-mono text-xs text-foreground">
                  {formatJson(entry.after)}
                </pre>
              </div>
            </div>
          </div>
        ) : null}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            className="rounded-[4px]"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
