import { z } from "zod";
import { parseDateOnly } from "@/lib/dates";

const dateOnlySchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format.")
  .refine((val) => {
    try {
      parseDateOnly(val);
      return true;
    } catch {
      return false;
    }
  }, "Invalid calendar date.");

export const ID_TYPES = ["PAN", "PASSPORT", "DL", "VOTER_ID", "OTHER"] as const;

export const createResidentSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(120),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{8,15}$/, "Enter a valid phone number."),
  email: z.string().trim().email("Enter a valid email.").optional().or(z.literal("")),
  emergencyName: z.string().trim().min(2, "Emergency contact name is required.").max(120),
  emergencyPhone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{8,15}$/, "Enter a valid emergency phone number."),
  idType: z.enum(ID_TYPES),
  idLast4: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9]{4}$/, "Enter the last 4 characters of the ID."),
});

export const updateResidentSchema = createResidentSchema.partial();

export const listResidentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().optional(),
  status: z.enum(["ACTIVE", "FORMER", "PENDING"]).optional(),
});

export const checkInSchema = z.object({
  residentId: z.string().trim().min(1, "Resident is required."),
  bedId: z.string().trim().min(1, "Bed is required."),
  startDate: dateOnlySchema,
  monthlyRent: z.coerce.number().int().positive("Monthly rent must be greater than 0.").optional(),
  depositAmount: z.coerce.number().int().min(0, "Deposit cannot be negative."),
  depositMethod: z.enum(["CASH", "UPI", "BANK_TRANSFER"]).default("UPI"),
});

export const transferStaySchema = z.object({
  newBedId: z.string().trim().min(1, "Target bed is required."),
  transferDate: dateOnlySchema,
  monthlyRent: z.coerce.number().int().positive("Monthly rent must be greater than 0.").optional(),
});

export const noticeStaySchema = z
  .object({
    noticeDate: dateOnlySchema,
    expectedExitDate: dateOnlySchema,
  })
  .refine((data) => data.expectedExitDate >= data.noticeDate, {
    message: "Expected exit date cannot be before notice date.",
    path: ["expectedExitDate"],
  });

export type CreateResidentInput = z.infer<typeof createResidentSchema>;
export type UpdateResidentInput = z.infer<typeof updateResidentSchema>;
export type ListResidentsQuery = z.infer<typeof listResidentsQuerySchema>;
export type CheckInInput = z.infer<typeof checkInSchema>;
export type TransferStayInput = z.infer<typeof transferStaySchema>;
export type NoticeStayInput = z.infer<typeof noticeStaySchema>;
