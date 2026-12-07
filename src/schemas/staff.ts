import { z } from "zod";

export const ASSIGNABLE_STAFF_ROLES = ["ADMIN", "ACCOUNTANT", "MAINTENANCE"] as const;
export const STAFF_FILTER_ROLES = ["OWNER", ...ASSIGNABLE_STAFF_ROLES] as const;

export const listStaffQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  role: z.enum(STAFF_FILTER_ROLES).optional(),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
  q: z.string().trim().optional(),
});

export const inviteStaffSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120),
  email: z.string().trim().email("Enter a valid email address.").max(120),
  role: z.enum(ASSIGNABLE_STAFF_ROLES),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(72, "Password cannot exceed 72 characters."),
  propertyIds: z.array(z.string().trim().min(1)).min(1, "Assign at least one property.").max(50),
});

export const updateStaffSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120).optional(),
    role: z.enum(ASSIGNABLE_STAFF_ROLES).optional(),
    isActive: z.boolean().optional(),
    propertyIds: z
      .array(z.string().trim().min(1))
      .min(1, "Assign at least one property.")
      .max(50)
      .optional(),
    reason: z.string().trim().max(200).optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.role !== undefined ||
      data.isActive !== undefined ||
      data.propertyIds !== undefined,
    { message: "Provide at least one field to update." }
  );

export type ListStaffQuery = z.infer<typeof listStaffQuerySchema>;
export type InviteStaffInput = z.infer<typeof inviteStaffSchema>;
export type UpdateStaffInput = z.infer<typeof updateStaffSchema>;
