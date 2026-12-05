"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addDays, todayIST } from "@/lib/dates";
import { noticeStaySchema, type NoticeStayInput } from "@/schemas/residents";
import { useRecordNotice } from "../hooks/use-residents";

interface NoticeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stayId: string;
  initialNoticeDate?: string | null;
  initialExitDate?: string | null;
}

export function NoticeDialog({
  open,
  onOpenChange,
  stayId,
  initialNoticeDate,
  initialExitDate,
}: NoticeDialogProps) {
  const recordNotice = useRecordNotice();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<NoticeStayInput>({
    resolver: zodResolver(noticeStaySchema),
    defaultValues: {
      noticeDate: todayIST(),
      expectedExitDate: addDays(todayIST(), 30),
    },
  });

  useEffect(() => {
    if (open) {
      const today = todayIST();
      reset({
        noticeDate: initialNoticeDate ?? today,
        expectedExitDate: initialExitDate ?? addDays(today, 30),
      });
    }
  }, [open, initialNoticeDate, initialExitDate, reset]);

  async function onSubmit(values: NoticeStayInput) {
    await recordNotice.mutateAsync({ stayId, input: values });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[8px] sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-heading">Record notice</DialogTitle>
          <DialogDescription>
            Log the resident&apos;s notice date and expected checkout date.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="nt-date">Notice date</Label>
            <Input
              id="nt-date"
              type="date"
              className="tabular-nums-data rounded-[4px]"
              {...register("noticeDate")}
            />
            {errors.noticeDate ? (
              <p className="text-xs text-status-danger">{errors.noticeDate.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="nt-exit">Expected exit date</Label>
            <Input
              id="nt-exit"
              type="date"
              className="tabular-nums-data rounded-[4px]"
              {...register("expectedExitDate")}
            />
            {errors.expectedExitDate ? (
              <p className="text-xs text-status-danger">{errors.expectedExitDate.message}</p>
            ) : null}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="rounded-[4px]"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={recordNotice.isPending} className="rounded-[4px]">
              {recordNotice.isPending ? "Saving..." : "Record notice"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
