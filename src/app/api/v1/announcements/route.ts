import { createAnnouncementSchema, listAnnouncementsQuerySchema } from "@/schemas/announcements";
import { created, list, route } from "@/server/http";
import { createAnnouncement, listAnnouncements } from "@/server/services/announcements.service";

export const GET = route({
  permission: "announcements:read",
  propertyScoped: true,
  querySchema: listAnnouncementsQuerySchema,
  handler: async (ctx) => {
    const result = await listAnnouncements({ propertyId: ctx.propertyId! }, ctx.query);
    return list(result.data, result.meta);
  },
});

export const POST = route({
  permission: "announcements:write",
  propertyScoped: true,
  bodySchema: createAnnouncementSchema,
  handler: async (ctx) => {
    const announcement = await createAnnouncement(
      {
        userId: ctx.user.id,
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId!,
      },
      ctx.body
    );
    return created(announcement, `/api/v1/announcements/${announcement.id}`);
  },
});
