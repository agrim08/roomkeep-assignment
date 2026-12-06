"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  COMPLAINT_CATEGORIES,
  createComplaintSchema,
  type CreateComplaintInput,
} from "@/schemas/complaints";
import { useCreateMyComplaint } from "../hooks/use-portal";

type ComplaintFormValues = z.input<typeof createComplaintSchema>;
import type { z } from "zod";

interface FileComplaintDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function FileComplaintDialog({ open, onOpenChange }: FileComplaintDialogProps) {
  const createComplaint = useCreateMyComplaint();

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ComplaintFormValues>({
    resolver: zodResolver(createComplaintSchema),
    defaultValues: {
      category: "Plumbing",
      priority: "MEDIUM",
      title: "",
      description: "",
    },
  });

  async function onSubmit(raw: ComplaintFormValues) {
    const parsed = createComplaintSchema.parse(raw);
    try {
      await createComplaint.mutateAsync(parsed);
      reset();
      onOpenChange(false);
    } catch {
      // toast handled
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[8px] sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading">File complaint</DialogTitle>
          <DialogDescription>
            Report an issue with your room or hostel facilities.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Controller
                control={control}
                name="category"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="h-10 w-full rounded-[4px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-[8px]">
                      {COMPLAINT_CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Controller
                control={control}
                name="priority"
                render={({ field }) => (
                  <Select
                    value={field.value ?? "MEDIUM"}
                    onValueChange={(v) =>
                      field.onChange(v as CreateComplaintInput["priority"])
                    }
                  >
                    <SelectTrigger className="h-10 w-full rounded-[4px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-[8px]">
                      <SelectItem value="LOW">Low</SelectItem>
                      <SelectItem value="MEDIUM">Medium</SelectItem>
                      <SelectItem value="HIGH">High</SelectItem>
                      <SelectItem value="URGENT">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cmp-title">Title</Label>
            <Input
              id="cmp-title"
              placeholder="Short summary of the issue"
              className="h-10 rounded-[4px]"
              {...register("title")}
            />
            {errors.title ? (
              <p className="text-xs text-status-danger">{errors.title.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cmp-desc">Description</Label>
            <Textarea
              id="cmp-desc"
              rows={3}
              placeholder="Describe what happened and where..."
              className="rounded-[4px]"
              {...register("description")}
            />
            {errors.description ? (
              <p className="text-xs text-status-danger">{errors.description.message}</p>
            ) : null}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-[4px]"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createComplaint.isPending}
              className="h-10 rounded-[4px]"
            >
              {createComplaint.isPending ? "Submitting..." : "File complaint"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
