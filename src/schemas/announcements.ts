import { z } from "zod";

export const createAnnouncementSchema = z.object({
  title: z.string().trim().min(3, "Title is required.").max(120),
  body: z.string().trim().min(5, "Message is required.").max(2000),
  audience: z.enum(["ALL", "RESIDENTS", "STAFF"]).default("ALL"),
});

export const listAnnouncementsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
  audience: z.enum(["ALL", "RESIDENTS", "STAFF"]).optional(),
});

export type CreateAnnouncementInput = z.infer<typeof createAnnouncementSchema>;
export type ListAnnouncementsQuery = z.infer<typeof listAnnouncementsQuerySchema>;
