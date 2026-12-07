import { ComplaintEventType, ComplaintPriority, ComplaintStatus, StayStatus } from "@prisma/client";
import type { CreateComplaintInput, ReopenComplaintInput } from "@/schemas/complaints";
import { db } from "@/server/db";
import { ERROR_CODES } from "@/server/http/error-codes";
import { ConflictError, NotFoundError } from "@/server/http/errors";
import { getPaymentById, getResidentLedger } from "./payments.service";

async function getResidentForUser(userId: string) {
  const resident = await db.resident.findFirst({
    where: { userId },
    include: {
      property: { select: { id: true, name: true, code: true, address: true } },
    },
  });

  if (!resident) {
    throw new NotFoundError("Resident profile not found for this account.");
  }

  return resident;
}

export async function getMyStay(userId: string) {
  const resident = await getResidentForUser(userId);

  const activeStay = await db.stay.findFirst({
    where: {
      residentId: resident.id,
      propertyId: resident.propertyId,
      status: StayStatus.ACTIVE,
    },
    include: {
      bed: {
        select: {
          label: true,
          room: { select: { id: true, name: true, floor: true, type: true } },
        },
      },
    },
  });

  return {
    resident: {
      id: resident.id,
      fullName: resident.fullName,
      phone: resident.phone,
      status: resident.status,
    },
    property: resident.property,
    activeStay: activeStay
      ? {
          id: activeStay.id,
          roomId: activeStay.bed.room.id,
          roomName: activeStay.bed.room.name,
          floor: activeStay.bed.room.floor,
          roomType: activeStay.bed.room.type,
          bedLabel: `${activeStay.bed.room.name}/${activeStay.bed.label}`,
          startDate: activeStay.startDate.toISOString().slice(0, 10),
          monthlyRent: activeStay.monthlyRent,
          depositAmount: activeStay.depositAmount,
          noticeDate: activeStay.noticeDate?.toISOString().slice(0, 10) ?? null,
          expectedExitDate: activeStay.expectedExitDate?.toISOString().slice(0, 10) ?? null,
        }
      : null,
  };
}

export async function getMyLedger(userId: string) {
  const resident = await getResidentForUser(userId);
  return getResidentLedger(
    { organizationId: resident.organizationId, propertyId: resident.propertyId },
    resident.id
  );
}

export async function listMyComplaints(userId: string) {
  const resident = await getResidentForUser(userId);

  const rows = await db.complaint.findMany({
    where: { residentId: resident.id, propertyId: resident.propertyId },
    orderBy: [{ updatedAt: "desc" }],
    include: {
      assignedTo: { select: { id: true, name: true } },
      events: {
        orderBy: { createdAt: "asc" },
        include: {
          actor: { select: { id: true, name: true, role: true } },
        },
      },
    },
  });

  return rows.map((c) => ({
    id: c.id,
    category: c.category,
    title: c.title,
    description: c.description,
    priority: c.priority,
    status: c.status,
    assignedTo: c.assignedTo,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
    events: c.events.map((e) => ({
      id: e.id,
      type: e.type,
      fromStatus: e.fromStatus,
      toStatus: e.toStatus,
      note: e.note,
      actor: e.actor,
      createdAt: e.createdAt.toISOString(),
    })),
  }));
}

export async function createMyComplaint(userId: string, input: CreateComplaintInput) {
  const resident = await getResidentForUser(userId);

  const activeStay = await db.stay.findFirst({
    where: {
      residentId: resident.id,
      propertyId: resident.propertyId,
      status: StayStatus.ACTIVE,
    },
    select: { bed: { select: { roomId: true } } },
  });

  return db.complaint.create({
    data: {
      propertyId: resident.propertyId,
      residentId: resident.id,
      roomId: activeStay?.bed.roomId ?? null,
      category: input.category,
      title: input.title,
      description: input.description,
      priority: input.priority as ComplaintPriority,
      status: ComplaintStatus.OPEN,
      events: {
        create: {
          actorId: userId,
          type: ComplaintEventType.CREATED,
          toStatus: ComplaintStatus.OPEN,
          note: "Complaint filed by resident",
        },
      },
    },
  });
}

export async function reopenMyComplaint(
  userId: string,
  complaintId: string,
  input: ReopenComplaintInput
) {
  const resident = await getResidentForUser(userId);

  const complaint = await db.complaint.findFirst({
    where: { id: complaintId, residentId: resident.id, propertyId: resident.propertyId },
    select: { id: true, status: true },
  });

  if (!complaint) {
    throw new NotFoundError("Complaint not found.");
  }

  if (
    complaint.status !== ComplaintStatus.RESOLVED &&
    complaint.status !== ComplaintStatus.CLOSED
  ) {
    throw new ConflictError(
      ERROR_CODES.INVALID_STATE_TRANSITION,
      "Only resolved or closed complaints can be reopened."
    );
  }

  return db.$transaction(async (tx) => {
    const updated = await tx.complaint.update({
      where: { id: complaint.id },
      data: { status: ComplaintStatus.REOPENED },
    });

    await tx.complaintEvent.create({
      data: {
        complaintId: complaint.id,
        actorId: userId,
        type: ComplaintEventType.STATUS_CHANGED,
        fromStatus: complaint.status,
        toStatus: ComplaintStatus.REOPENED,
        note: input.note,
      },
    });

    return updated;
  });
}

export async function getMyPaymentById(userId: string, paymentId: string) {
  const resident = await getResidentForUser(userId);
  const receipt = await getPaymentById(
    { organizationId: resident.organizationId, propertyId: resident.propertyId },
    paymentId
  );
  if (receipt.resident.id !== resident.id) {
    throw new NotFoundError("Payment not found.");
  }
  return receipt;
}
