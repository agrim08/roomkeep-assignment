import {
  ComplaintEventType,
  ComplaintStatus,
  UserRole,
  type Prisma,
} from "@prisma/client";
import type {
  AddComplaintCommentInput,
  AssignComplaintInput,
  ListComplaintsQuery,
  UpdateComplaintStatusInput,
} from "@/schemas/complaints";
import type { SessionUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { ERROR_CODES } from "@/server/http/error-codes";
import { ConflictError, NotFoundError } from "@/server/http/errors";

export interface ComplaintContext {
  user: SessionUser;
  organizationId: string;
  propertyId: string;
}

const ALLOWED_TRANSITIONS: Record<ComplaintStatus, readonly ComplaintStatus[]> = {
  OPEN: [ComplaintStatus.IN_PROGRESS, ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED],
  IN_PROGRESS: [ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED],
  RESOLVED: [ComplaintStatus.CLOSED, ComplaintStatus.REOPENED],
  CLOSED: [ComplaintStatus.REOPENED],
  REOPENED: [ComplaintStatus.IN_PROGRESS, ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED],
};

export async function listComplaints(ctx: ComplaintContext, query: ListComplaintsQuery) {
  const where: Prisma.ComplaintWhereInput = {
    propertyId: ctx.propertyId,
    ...(ctx.user.role === UserRole.MAINTENANCE ? { assignedToId: ctx.user.id } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.q
      ? {
          OR: [
            { title: { contains: query.q, mode: "insensitive" } },
            { category: { contains: query.q, mode: "insensitive" } },
            { resident: { fullName: { contains: query.q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const [total, rows] = await Promise.all([
    db.complaint.count({ where }),
    db.complaint.findMany({
      where,
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      orderBy: [{ updatedAt: "desc" }],
      include: {
        resident: { select: { id: true, fullName: true } },
        room: { select: { id: true, name: true } },
        assignedTo: { select: { id: true, name: true, role: true } },
      },
    }),
  ]);

  return {
    data: rows.map((c) => ({
      id: c.id,
      category: c.category,
      title: c.title,
      priority: c.priority,
      status: c.status,
      resident: c.resident,
      room: c.room,
      assignedTo: c.assignedTo,
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
    })),
    meta: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    },
  };
}

export async function getComplaintById(ctx: ComplaintContext, complaintId: string) {
  const complaint = await db.complaint.findFirst({
    where: {
      id: complaintId,
      propertyId: ctx.propertyId,
      ...(ctx.user.role === UserRole.MAINTENANCE ? { assignedToId: ctx.user.id } : {}),
    },
    include: {
      resident: { select: { id: true, fullName: true, phone: true } },
      room: { select: { id: true, name: true } },
      assignedTo: { select: { id: true, name: true, role: true } },
      events: {
        orderBy: { createdAt: "asc" },
        include: {
          actor: { select: { id: true, name: true, role: true } },
        },
      },
    },
  });

  if (!complaint) {
    throw new NotFoundError("Complaint not found.");
  }

  return {
    id: complaint.id,
    category: complaint.category,
    title: complaint.title,
    description: complaint.description,
    priority: complaint.priority,
    status: complaint.status,
    resident: complaint.resident,
    room: complaint.room,
    assignedTo: complaint.assignedTo,
    createdAt: complaint.createdAt.toISOString(),
    updatedAt: complaint.updatedAt.toISOString(),
    events: complaint.events.map((e) => ({
      id: e.id,
      type: e.type,
      fromStatus: e.fromStatus,
      toStatus: e.toStatus,
      note: e.note,
      actor: e.actor,
      createdAt: e.createdAt.toISOString(),
    })),
  };
}

export async function listComplaintAssignees(ctx: {
  organizationId: string;
  propertyId: string;
  q?: string;
}) {
  return db.user.findMany({
    where: {
      organizationId: ctx.organizationId,
      isActive: true,
      role: { in: [UserRole.OWNER, UserRole.ADMIN, UserRole.MAINTENANCE] },
      AND: [
        {
          OR: [
            { role: UserRole.OWNER },
            { staffProperties: { some: { propertyId: ctx.propertyId } } },
          ],
        },
        ...(ctx.q
          ? [
              {
                name: { contains: ctx.q, mode: "insensitive" as const },
              },
            ]
          : []),
      ],
    },
    select: { id: true, name: true, role: true },
    orderBy: [{ role: "asc" }, { name: "asc" }],
  });
}

export async function assignComplaint(
  ctx: ComplaintContext,
  complaintId: string,
  input: AssignComplaintInput
) {
  const [complaint, assignee] = await Promise.all([
    db.complaint.findFirst({
      where: { id: complaintId, propertyId: ctx.propertyId },
      select: { id: true },
    }),
    db.user.findFirst({
      where: {
        id: input.assignedToId,
        organizationId: ctx.organizationId,
        isActive: true,
        role: { in: [UserRole.OWNER, UserRole.ADMIN, UserRole.MAINTENANCE] },
        OR: [
          { role: UserRole.OWNER },
          { staffProperties: { some: { propertyId: ctx.propertyId } } },
        ],
      },
      select: { id: true, name: true },
    }),
  ]);

  if (!complaint) {
    throw new NotFoundError("Complaint not found.");
  }
  if (!assignee) {
    throw new NotFoundError("Assignee not found in this property.");
  }

  return db.$transaction(async (tx) => {
    const updated = await tx.complaint.update({
      where: { id: complaint.id },
      data: { assignedToId: assignee.id },
    });

    await tx.complaintEvent.create({
      data: {
        complaintId: complaint.id,
        actorId: ctx.user.id,
        type: ComplaintEventType.ASSIGNED,
        note: `Assigned to ${assignee.name}`,
      },
    });

    return updated;
  });
}

export async function updateComplaintStatus(
  ctx: ComplaintContext,
  complaintId: string,
  input: UpdateComplaintStatusInput
) {
  const complaint = await db.complaint.findFirst({
    where: {
      id: complaintId,
      propertyId: ctx.propertyId,
      ...(ctx.user.role === UserRole.MAINTENANCE ? { assignedToId: ctx.user.id } : {}),
    },
    select: { id: true, status: true },
  });

  if (!complaint) {
    throw new NotFoundError("Complaint not found.");
  }

  const nextStatus = input.status as ComplaintStatus;
  if (!ALLOWED_TRANSITIONS[complaint.status].includes(nextStatus)) {
    throw new ConflictError(
      ERROR_CODES.INVALID_STATE_TRANSITION,
      `Cannot transition complaint from ${complaint.status} to ${nextStatus}.`
    );
  }

  return db.$transaction(async (tx) => {
    const updated = await tx.complaint.update({
      where: { id: complaint.id },
      data: { status: nextStatus },
    });

    await tx.complaintEvent.create({
      data: {
        complaintId: complaint.id,
        actorId: ctx.user.id,
        type: ComplaintEventType.STATUS_CHANGED,
        fromStatus: complaint.status,
        toStatus: nextStatus,
        note: input.note,
      },
    });

    return updated;
  });
}

export async function addComplaintComment(
  ctx: ComplaintContext,
  complaintId: string,
  input: AddComplaintCommentInput
) {
  const complaint = await db.complaint.findFirst({
    where: {
      id: complaintId,
      propertyId: ctx.propertyId,
      ...(ctx.user.role === UserRole.MAINTENANCE ? { assignedToId: ctx.user.id } : {}),
    },
    select: { id: true },
  });

  if (!complaint) {
    throw new NotFoundError("Complaint not found.");
  }

  return db.complaintEvent.create({
    data: {
      complaintId: complaint.id,
      actorId: ctx.user.id,
      type: ComplaintEventType.COMMENT,
      note: input.note,
    },
  });
}
