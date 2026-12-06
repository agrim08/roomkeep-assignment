import { noContent, route } from "@/server/http";
import { deleteAnnouncement } from "@/server/services/announcements.service";

export const DELETE = route({
  permission: "announcements:write",
  propertyScoped: true,
  handler: async (ctx) => {
    const { id } = await ctx.params;
    await deleteAnnouncement(
      {
        userId: ctx.user.id,
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId!,
      },
      id
    );
    return noContent();
  },
});
