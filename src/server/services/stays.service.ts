import {
  BedStatus,
  DepositEntryType,
  PaymentMethod,
  Prisma,
  ResidentStatus,
  StayStatus,
  type UserRole,
} from "@prisma/client";
import { addDays } from "@/lib/dates";
import type { CheckInInput, NoticeStayInput, TransferStayInput } from "@/schemas/residents";
import { db } from "@/server/db";
import { assertBackdateAuthorized } from "@/server/http/backdate";
import { ERROR_CODES } from "@/server/http/error-codes";
import { ConflictError, NotFoundError, UnprocessableError } from "@/server/http/errors";

export interface StayContext {
  userId: string;
  organizationId: string;
  propertyId: string;
  userRole?: UserRole;
}

function toDbDate(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

function mapStayConstraintError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    const raw = `${String(error.meta?.target ?? "")} ${error.message}`;
    if (raw.includes("Stay_active_resident_unique") || raw.includes("residentId")) {
      throw new ConflictError(
        ERROR_CODES.RESIDENT_ALREADY_HOUSED,
        "This resident already has an active stay."
      );
    }
    throw new ConflictError(ERROR_CODES.BED_OCCUPIED, "Selected bed already has an active stay.");
  }
  throw error;
}

export async function checkIn(ctx: StayContext, input: CheckInInput) {
  assertBackdateAuthorized({
    dateStr: input.startDate,
    userRole: ctx.userRole,
    fieldLabel: "Check-in date",
    allowFuture: true,
  });

  try {
    return await db.$transaction(async (tx) => {
      const resident = await tx.resident.findFirst({
        where: {
          id: input.residentId,
          organizationId: ctx.organizationId,
          propertyId: ctx.propertyId,
        },
        select: { id: true, fullName: true, status: true },
      });

      if (!resident) {
        throw new NotFoundError("Resident not found.");
      }

      const bed = await tx.bed.findFirst({
        where: {
          id: input.bedId,
          propertyId: ctx.propertyId,
        },
        include: {
          room: { select: { name: true, monthlyRent: true } },
        },
      });

      if (!bed) {
        throw new NotFoundError("Bed not found.");
      }

      if (bed.status === BedStatus.BLOCKED) {
        throw new ConflictError(
          ERROR_CODES.BED_BLOCKED,
          `Bed ${bed.room.name}/${bed.label} is blocked.`
        );
      }

      const monthlyRent = input.monthlyRent ?? bed.room.monthlyRent;

      const stay = await tx.stay.create({
        data: {
          residentId: resident.id,
          bedId: bed.id,
          propertyId: ctx.propertyId,
          startDate: toDbDate(input.startDate),
          monthlyRent,
          depositAmount: input.depositAmount,
          status: StayStatus.ACTIVE,
        },
      });

      if (input.depositAmount > 0) {
        await tx.depositEntry.create({
          data: {
            stayId: stay.id,
            type: DepositEntryType.COLLECTED,
            amount: input.depositAmount,
            method: input.depositMethod as PaymentMethod,
            note: `Security deposit collected at check-in (${bed.room.name}/${bed.label})`,
            createdById: ctx.userId,
          },
        });
      }

      await tx.resident.update({
        where: { id: resident.id },
        data: { status: ResidentStatus.ACTIVE },
      });

      await tx.auditLog.create({
        data: {
          organizationId: ctx.organizationId,
          propertyId: ctx.propertyId,
          actorId: ctx.userId,
          action: "STAY_CHECK_IN",
          entityType: "Stay",
          entityId: stay.id,
          after: {
            residentId: resident.id,
            bedId: bed.id,
            startDate: input.startDate,
            monthlyRent,
            depositAmount: input.depositAmount,
          },
        },
      });

      return stay;
    });
  } catch (error) {
    mapStayConstraintError(error);
  }
}

export async function transferStay(ctx: StayContext, stayId: string, input: TransferStayInput) {
  assertBackdateAuthorized({
    dateStr: input.transferDate,
    userRole: ctx.userRole,
    fieldLabel: "Transfer date",
    allowFuture: true,
  });

  try {
    return await db.$transaction(async (tx) => {
      const currentStay = await tx.stay.findFirst({
        where: {
          id: stayId,
          propertyId: ctx.propertyId,
        },
        select: {
          id: true,
          residentId: true,
          bedId: true,
          startDate: true,
          depositAmount: true,
          status: true,
        },
      });

      if (!currentStay) {
        throw new NotFoundError("Stay not found.");
      }

      if (currentStay.status !== StayStatus.ACTIVE) {
        throw new ConflictError(
          ERROR_CODES.INVALID_STATE_TRANSITION,
          "Only an active stay can be transferred."
        );
      }

      if (currentStay.bedId === input.newBedId) {
        throw new UnprocessableError(
          ERROR_CODES.VALIDATION_ERROR,
          "Select a different bed for transfer."
        );
      }

      const startStr = currentStay.startDate.toISOString().slice(0, 10);
      if (input.transferDate < startStr) {
        throw new UnprocessableError(
          ERROR_CODES.VALIDATION_ERROR,
          `Transfer date cannot be before check-in date (${startStr}).`
        );
      }

      const newBed = await tx.bed.findFirst({
        where: {
          id: input.newBedId,
          propertyId: ctx.propertyId,
        },
        include: {
          room: { select: { name: true, monthlyRent: true } },
        },
      });

      if (!newBed) {
        throw new NotFoundError("Target bed not found.");
      }

      if (newBed.status === BedStatus.BLOCKED) {
        throw new ConflictError(
          ERROR_CODES.BED_BLOCKED,
          `Bed ${newBed.room.name}/${newBed.label} is blocked.`
        );
      }

      const oldEndStr =
        input.transferDate > startStr ? addDays(input.transferDate, -1) : input.transferDate;

      await tx.stay.update({
        where: { id: currentStay.id },
        data: {
          status: StayStatus.ENDED,
          endDate: toDbDate(oldEndStr),
        },
      });

      const nextRent = input.monthlyRent ?? newBed.room.monthlyRent;

      const nextStay = await tx.stay.create({
        data: {
          residentId: currentStay.residentId,
          bedId: newBed.id,
          propertyId: ctx.propertyId,
          startDate: toDbDate(input.transferDate),
          monthlyRent: nextRent,
          depositAmount: currentStay.depositAmount,
          status: StayStatus.ACTIVE,
        },
      });

      await tx.auditLog.create({
        data: {
          organizationId: ctx.organizationId,
          propertyId: ctx.propertyId,
          actorId: ctx.userId,
          action: "STAY_TRANSFER",
          entityType: "Stay",
          entityId: nextStay.id,
          before: { stayId: currentStay.id, bedId: currentStay.bedId },
          after: {
            stayId: nextStay.id,
            bedId: newBed.id,
            transferDate: input.transferDate,
            monthlyRent: nextRent,
          },
        },
      });

      return nextStay;
    });
  } catch (error) {
    mapStayConstraintError(error);
  }
}

export async function recordNotice(ctx: StayContext, stayId: string, input: NoticeStayInput) {
  assertBackdateAuthorized({
    dateStr: input.noticeDate,
    userRole: ctx.userRole,
    fieldLabel: "Notice date",
    allowFuture: true,
  });

  const stay = await db.stay.findFirst({
    where: {
      id: stayId,
      propertyId: ctx.propertyId,
    },
    select: { id: true, status: true },
  });

  if (!stay) {
    throw new NotFoundError("Stay not found.");
  }

  if (stay.status !== StayStatus.ACTIVE) {
    throw new ConflictError(
      ERROR_CODES.INVALID_STATE_TRANSITION,
      "Notice can only be recorded on an active stay."
    );
  }

  return db.$transaction(async (tx) => {
    const updated = await tx.stay.update({
      where: { id: stay.id },
      data: {
        noticeDate: toDbDate(input.noticeDate),
        expectedExitDate: toDbDate(input.expectedExitDate),
      },
    });

    await tx.auditLog.create({
      data: {
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId,
        actorId: ctx.userId,
        action: "STAY_NOTICE",
        entityType: "Stay",
        entityId: stay.id,
        after: {
          noticeDate: input.noticeDate,
          expectedExitDate: input.expectedExitDate,
        },
      },
    });

    return updated;
  });
}
