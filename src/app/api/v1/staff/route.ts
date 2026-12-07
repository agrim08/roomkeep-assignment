import { inviteStaffSchema, listStaffQuerySchema } from "@/schemas/staff";
import { created, list, route } from "@/server/http";
import { inviteStaff, listStaff } from "@/server/services/staff.service";

export const GET = route({
  permission: "staff:read",
  querySchema: listStaffQuerySchema,
  handler: async (ctx) => {
    const result = await listStaff(
      { userId: ctx.user.id, organizationId: ctx.organizationId },
      ctx.query
    );
    return list(result.data, result.meta);
  },
});

export const POST = route({
  permission: "staff:write",
  bodySchema: inviteStaffSchema,
  handler: async (ctx) => {
    const staff = await inviteStaff(
      { userId: ctx.user.id, organizationId: ctx.organizationId },
      ctx.body
    );
    return created(staff, `/api/v1/staff/${staff.id}`);
  },
});
