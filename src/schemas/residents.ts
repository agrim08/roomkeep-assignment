import { z } from "zod";
import {
  MAX_BACKDATE_DAYS,
  MAX_DEPOSIT_PAISE,
  MAX_RENT_PAISE,
  boundedDateSchema,
  phoneSchema,
} from "./common";

export const ID_TYPES = ["PAN", "PASSPORT", "DL", "VOTER_ID", "OTHER"] as const;

export const createResidentSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(120),
  phone: phoneSchema,
  email: z.string().trim().email("Enter a valid email.").max(120).optional().or(z.literal("")),
  emergencyName: z.string().trim().min(2, "Emergency contact name is required.").max(120),
  emergencyPhone: phoneSchema,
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
  startDate: boundedDateSchema({
    minDaysOffset: -MAX_BACKDATE_DAYS,
    maxDaysOffset: 30,
    label: "Check-in date",
  }),
  monthlyRent: z.coerce
    .number()
    .int("Monthly rent must be an integer in paise.")
    .positive("Monthly rent must be greater than 0.")
    .max(MAX_RENT_PAISE, "Monthly rent cannot exceed ₹1,00,000.")
    .optional(),
  depositAmount: z.coerce
    .number()
    .int("Deposit must be an integer in paise.")
    .min(0, "Deposit cannot be negative.")
    .max(MAX_DEPOSIT_PAISE, "Security deposit cannot exceed ₹10,00,000."),
  depositMethod: z.enum(["CASH", "UPI", "BANK_TRANSFER"]).default("UPI"),
});

export const transferStaySchema = z.object({
  newBedId: z.string().trim().min(1, "Target bed is required."),
  transferDate: boundedDateSchema({
    minDaysOffset: -MAX_BACKDATE_DAYS,
    maxDaysOffset: 30,
    label: "Transfer date",
  }),
  monthlyRent: z.coerce
    .number()
    .int("Monthly rent must be an integer in paise.")
    .positive("Monthly rent must be greater than 0.")
    .max(MAX_RENT_PAISE, "Monthly rent cannot exceed ₹1,00,000.")
    .optional(),
});

export const noticeStaySchema = z
  .object({
    noticeDate: boundedDateSchema({
      minDaysOffset: -30,
      maxDaysOffset: 30,
      label: "Notice date",
    }),
    expectedExitDate: boundedDateSchema({
      minDaysOffset: -30,
      maxDaysOffset: 180,
      label: "Expected exit date",
    }),
  })
  .refine((data) => data.expectedExitDate >= data.noticeDate, {
    message: "Expected exit date cannot be before notice date.",
    path: ["expectedExitDate"],
  });

export const importResidentRowSchema = z.object({
  fullName: z.string().default(""),
  phone: z.string().default(""),
  email: z.string().optional().default(""),
  emergencyName: z.string().default(""),
  emergencyPhone: z.string().default(""),
  idType: z.string().default(""),
  idLast4: z.string().default(""),
});

export const importResidentsSchema = z.object({
  mode: z.enum(["preview", "commit"]).default("preview"),
  rows: z
    .array(importResidentRowSchema)
    .min(1, "Include at least one resident row to import.")
    .max(200, "Cannot import more than 200 residents at once."),
});

export type CreateResidentInput = z.infer<typeof createResidentSchema>;
export type UpdateResidentInput = z.infer<typeof updateResidentSchema>;
export type ListResidentsQuery = z.infer<typeof listResidentsQuerySchema>;
export type CheckInInput = z.infer<typeof checkInSchema>;
export type TransferStayInput = z.infer<typeof transferStaySchema>;
export type NoticeStayInput = z.infer<typeof noticeStaySchema>;
export type ImportResidentRowInput = z.infer<typeof importResidentRowSchema>;
export type ImportResidentsInput = z.infer<typeof importResidentsSchema>;
