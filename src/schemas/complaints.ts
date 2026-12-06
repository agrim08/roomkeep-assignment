import { z } from "zod";

export const COMPLAINT_CATEGORIES = [
  "Plumbing",
  "Electrical",
  "Wi-Fi",
  "Cleaning",
  "Furniture",
  "Other",
] as const;

export const createComplaintSchema = z.object({
  category: z.string().trim().min(2, "Category is required.").max(40),
  title: z.string().trim().min(3, "Title is required.").max(120),
  description: z.string().trim().min(5, "Description is required.").max(1000),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
});

export const listComplaintsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED", "REOPENED"]).optional(),
  q: z.string().trim().optional(),
});

export const listComplaintAssigneesQuerySchema = z.object({
  q: z.string().trim().optional(),
});

export const assignComplaintSchema = z.object({
  assignedToId: z.string().trim().min(1, "Select a staff member."),
});

export const updateComplaintStatusSchema = z.object({
  status: z.enum(["IN_PROGRESS", "RESOLVED", "CLOSED", "REOPENED"]),
  note: z.string().trim().min(2, "Please add a status note.").max(500),
});

export const addComplaintCommentSchema = z.object({
  note: z.string().trim().min(2, "Comment cannot be empty.").max(500),
});

export const reopenComplaintSchema = z.object({
  note: z.string().trim().min(3, "Please explain why you are reopening this ticket.").max(500),
});

export type CreateComplaintInput = z.infer<typeof createComplaintSchema>;
export type ListComplaintsQuery = z.infer<typeof listComplaintsQuerySchema>;
export type AssignComplaintInput = z.infer<typeof assignComplaintSchema>;
export type UpdateComplaintStatusInput = z.infer<typeof updateComplaintStatusSchema>;
export type AddComplaintCommentInput = z.infer<typeof addComplaintCommentSchema>;
export type ReopenComplaintInput = z.infer<typeof reopenComplaintSchema>;
