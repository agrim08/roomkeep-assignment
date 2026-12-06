"use client";

import { useState } from "react";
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
import { useCreateAnnouncement } from "../hooks/use-announcements";
import type { AnnouncementAudience } from "../types";

interface PostAnnouncementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PostAnnouncementDialog({ open, onOpenChange }: PostAnnouncementDialogProps) {
  const createAnnouncement = useCreateAnnouncement();
  const [title, setTitle] = useState("");
  const [audience, setAudience] = useState<AnnouncementAudience>("ALL");
  const [body, setBody] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (title.trim().length < 3 || body.trim().length < 5) return;
    try {
      await createAnnouncement.mutateAsync({
        title: title.trim(),
        body: body.trim(),
        audience,
      });
      setTitle("");
      setBody("");
      setAudience("ALL");
      onOpenChange(false);
    } catch {
      // toast handled by hook
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[8px] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Post announcement</DialogTitle>
          <DialogDescription>
            Publish a notice to residents and/or staff for the active property.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="announcement-title">Title</Label>
            <Input
              id="announcement-title"
              required
              minLength={3}
              maxLength={120}
              placeholder="e.g. Water tank cleaning on Sunday"
              className="rounded-[4px]"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="announcement-audience">Audience</Label>
            <Select
              value={audience}
              onValueChange={(val) => setAudience(val as AnnouncementAudience)}
            >
              <SelectTrigger id="announcement-audience" className="rounded-[4px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-[8px]">
                <SelectItem value="ALL">Everyone (Residents &amp; Staff)</SelectItem>
                <SelectItem value="RESIDENTS">Residents only</SelectItem>
                <SelectItem value="STAFF">Staff only</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="announcement-body">Message</Label>
            <Textarea
              id="announcement-body"
              required
              minLength={5}
              maxLength={2000}
              rows={4}
              placeholder="Share clear timings, instructions, or rent reminder details..."
              className="rounded-[4px]"
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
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
            <Button
              type="submit"
              className="rounded-[4px]"
              disabled={createAnnouncement.isPending}
            >
              {createAnnouncement.isPending ? "Posting..." : "Post notice"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
