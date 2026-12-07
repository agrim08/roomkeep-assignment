import { z } from "zod";
import { MAX_RENT_PAISE } from "./common";

export const createPropertySchema = z.object({
  name: z.string().trim().min(2, "Property name is required.").max(120),
  code: z
    .string()
    .trim()
    .min(2, "Code must be at least 2 characters.")
    .max(20)
    .regex(/^[A-Za-z0-9-]+$/, "Code may only contain letters, numbers, and hyphens.")
    .transform((v) => v.toUpperCase()),
  address: z.string().trim().min(5, "Address is required.").max(250),
  dueDaysAfterPeriodStart: z.coerce.number().int().min(1).max(28).default(5),
});

export const updatePropertySchema = createPropertySchema.partial();

export const createRoomSchema = z.object({
  name: z.string().trim().min(1, "Room name is required.").max(40),
  floor: z.string().trim().min(1, "Floor is required.").max(20),
  type: z.string().trim().min(1, "Room type is required.").max(40),
  monthlyRent: z.coerce
    .number()
    .int("Monthly rent must be an integer in paise.")
    .positive("Monthly rent must be greater than 0.")
    .max(MAX_RENT_PAISE, "Monthly rent cannot exceed ₹1,00,000."),
});

export const updateRoomSchema = createRoomSchema.partial();

export const createBedSchema = z.object({
  label: z.string().trim().min(1, "Bed label is required.").max(20),
});

export const updateBedSchema = z.object({
  label: z.string().trim().min(1, "Bed label is required.").max(20),
});

export const blockBedSchema = z.object({
  reason: z.string().trim().min(3, "Please provide a reason for blocking.").max(200),
});

export const listRoomsQuerySchema = z.object({
  q: z.string().trim().optional(),
  floor: z.string().trim().optional(),
  status: z.enum(["AVAILABLE", "BLOCKED"]).optional(),
  occupancy: z.enum(["OCCUPIED", "FREE"]).optional(),
});

export const listBedsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
  q: z.string().trim().optional(),
  roomId: z.string().trim().optional(),
  status: z.enum(["AVAILABLE", "BLOCKED"]).optional(),
  occupancy: z.enum(["OCCUPIED", "FREE"]).optional(),
});

export type CreatePropertyInput = z.infer<typeof createPropertySchema>;
export type UpdatePropertyInput = z.infer<typeof updatePropertySchema>;
export type CreateRoomInput = z.infer<typeof createRoomSchema>;
export type UpdateRoomInput = z.infer<typeof updateRoomSchema>;
export type CreateBedInput = z.infer<typeof createBedSchema>;
export type UpdateBedInput = z.infer<typeof updateBedSchema>;
export type BlockBedInput = z.infer<typeof blockBedSchema>;
export type ListRoomsQuery = z.infer<typeof listRoomsQuerySchema>;
export type ListBedsQuery = z.infer<typeof listBedsQuerySchema>;
