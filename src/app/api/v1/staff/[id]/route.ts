import { updateStaffSchema } from "@/schemas/staff";
import { ok, route } from "@/server/http";
import { updateStaffMember } from "@/server/services/staff.service";

export const PATCH = route({
  permission: "staff:write",
  bodySchema: updateStaffSchema,
  handler: async (ctx) => {
    const staff = await updateStaffMember(
      { userId: ctx.user.id, organizationId: ctx.organizationId },
      ctx.params.id,
      ctx.body
    );
    return ok(staff);
  },
});
