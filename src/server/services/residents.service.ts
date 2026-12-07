import { Prisma, StayStatus } from "@prisma/client";
import {
  createResidentSchema,
  type CreateResidentInput,
  type ImportResidentsInput,
  type ListResidentsQuery,
  type UpdateResidentInput,
} from "@/schemas/residents";
import { db } from "@/server/db";
import { NotFoundError } from "@/server/http/errors";

export interface TenantPropertyContext {
  organizationId: string;
  propertyId: string;
}

export async function listResidents(ctx: TenantPropertyContext, query: ListResidentsQuery) {
  const where: Prisma.ResidentWhereInput = {
    organizationId: ctx.organizationId,
    propertyId: ctx.propertyId,
    ...(query.status ? { status: query.status } : {}),
    ...(query.q
      ? {
          OR: [
            { fullName: { contains: query.q, mode: "insensitive" } },
            { phone: { contains: query.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [total, rows] = await Promise.all([
    db.resident.count({ where }),
    db.resident.findMany({
      where,
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      orderBy: [{ status: "asc" }, { fullName: "asc" }],
      include: {
        stays: {
          where: { status: StayStatus.ACTIVE },
          take: 1,
          select: {
            id: true,
            monthlyRent: true,
            startDate: true,
            bed: {
              select: {
                id: true,
                label: true,
                room: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
    }),
  ]);

  const data = rows.map((r) => {
    const activeStay = r.stays[0] ?? null;
    return {
      id: r.id,
      fullName: r.fullName,
      phone: r.phone,
      email: r.email,
      status: r.status,
      idType: r.idType,
      idLast4: r.idLast4,
      activeStay: activeStay
        ? {
            id: activeStay.id,
            bedId: activeStay.bed.id,
            bedLabel: `${activeStay.bed.room.name}/${activeStay.bed.label}`,
            monthlyRent: activeStay.monthlyRent,
            startDate: activeStay.startDate.toISOString().slice(0, 10),
          }
        : null,
    };
  });

  return {
    data,
    meta: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    },
  };
}

export async function getResidentById(ctx: TenantPropertyContext, residentId: string) {
  const resident = await db.resident.findFirst({
    where: {
      id: residentId,
      organizationId: ctx.organizationId,
      propertyId: ctx.propertyId,
    },
    include: {
      stays: {
        orderBy: [{ status: "asc" }, { startDate: "desc" }],
        include: {
          bed: {
            select: {
              id: true,
              label: true,
              room: { select: { id: true, name: true } },
            },
          },
        },
      },
    },
  });

  if (!resident) {
    throw new NotFoundError("Resident not found.");
  }

  return {
    id: resident.id,
    fullName: resident.fullName,
    phone: resident.phone,
    email: resident.email,
    emergencyName: resident.emergencyName,
    emergencyPhone: resident.emergencyPhone,
    idType: resident.idType,
    idLast4: resident.idLast4,
    status: resident.status,
    stays: resident.stays.map((s) => ({
      id: s.id,
      bedId: s.bedId,
      bedLabel: `${s.bed.room.name}/${s.bed.label}`,
      startDate: s.startDate.toISOString().slice(0, 10),
      endDate: s.endDate ? s.endDate.toISOString().slice(0, 10) : null,
      monthlyRent: s.monthlyRent,
      depositAmount: s.depositAmount,
      noticeDate: s.noticeDate ? s.noticeDate.toISOString().slice(0, 10) : null,
      expectedExitDate: s.expectedExitDate ? s.expectedExitDate.toISOString().slice(0, 10) : null,
      status: s.status,
    })),
  };
}

export async function createResident(ctx: TenantPropertyContext, input: CreateResidentInput) {
  return db.resident.create({
    data: {
      organizationId: ctx.organizationId,
      propertyId: ctx.propertyId,
      fullName: input.fullName,
      phone: input.phone,
      email: input.email || null,
      emergencyName: input.emergencyName,
      emergencyPhone: input.emergencyPhone,
      idType: input.idType,
      idLast4: input.idLast4.toUpperCase(),
      status: "PENDING",
    },
  });
}

export async function updateResident(
  ctx: TenantPropertyContext,
  residentId: string,
  input: UpdateResidentInput
) {
  const existing = await db.resident.findFirst({
    where: {
      id: residentId,
      organizationId: ctx.organizationId,
      propertyId: ctx.propertyId,
    },
    select: { id: true },
  });

  if (!existing) {
    throw new NotFoundError("Resident not found.");
  }

  return db.resident.update({
    where: { id: existing.id },
    data: {
      ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.email !== undefined ? { email: input.email || null } : {}),
      ...(input.emergencyName !== undefined ? { emergencyName: input.emergencyName } : {}),
      ...(input.emergencyPhone !== undefined ? { emergencyPhone: input.emergencyPhone } : {}),
      ...(input.idType !== undefined ? { idType: input.idType } : {}),
      ...(input.idLast4 !== undefined ? { idLast4: input.idLast4.toUpperCase() } : {}),
    },
  });
}

export interface ResidentImportRowResult {
  rowNumber: number;
  fullName: string;
  phone: string;
  email: string;
  emergencyName: string;
  emergencyPhone: string;
  idType: string;
  idLast4: string;
  status: "VALID" | "CREATED" | "ERROR";
  errors: string[];
}

export async function importResidents(
  ctx: TenantPropertyContext & { userId?: string },
  input: ImportResidentsInput
) {
  const normalizedRows = input.rows.map((r) => ({
    fullName: r.fullName.trim(),
    phone: r.phone.trim(),
    email: r.email.trim(),
    emergencyName: r.emergencyName.trim(),
    emergencyPhone: r.emergencyPhone.trim(),
    idType: r.idType.trim().toUpperCase(),
    idLast4: r.idLast4.trim().toUpperCase(),
  }));

  const candidatePhones = Array.from(
    new Set(normalizedRows.map((r) => r.phone).filter((p) => p.length > 0))
  );

  const existingResidents =
    candidatePhones.length > 0
      ? await db.resident.findMany({
          where: {
            propertyId: ctx.propertyId,
            phone: { in: candidatePhones },
          },
          select: { phone: true },
        })
      : [];

  const existingPhoneSet = new Set(existingResidents.map((r) => r.phone));
  const seenBatchPhones = new Set<string>();

  const validRecords: CreateResidentInput[] = [];
  const results: ResidentImportRowResult[] = [];

  normalizedRows.forEach((raw, idx) => {
    const rowNumber = idx + 1;
    const errors: string[] = [];

    const parsed = createResidentSchema.safeParse(raw);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        errors.push(issue.message);
      }
    }

    if (raw.phone) {
      if (existingPhoneSet.has(raw.phone)) {
        errors.push("Phone number already exists in this property.");
      } else if (seenBatchPhones.has(raw.phone)) {
        errors.push("Duplicate phone number in this CSV file.");
      }
      seenBatchPhones.add(raw.phone);
    }

    if (errors.length > 0 || !parsed.success) {
      results.push({
        rowNumber,
        ...raw,
        status: "ERROR",
        errors: Array.from(new Set(errors)),
      });
    } else {
      validRecords.push(parsed.data);
      results.push({
        rowNumber,
        ...raw,
        status: "VALID",
        errors: [],
      });
    }
  });

  if (input.mode === "commit" && validRecords.length > 0) {
    await db.$transaction(async (tx) => {
      await tx.resident.createMany({
        data: validRecords.map((r) => ({
          organizationId: ctx.organizationId,
          propertyId: ctx.propertyId,
          fullName: r.fullName,
          phone: r.phone,
          email: r.email || null,
          emergencyName: r.emergencyName,
          emergencyPhone: r.emergencyPhone,
          idType: r.idType,
          idLast4: r.idLast4.toUpperCase(),
          status: "PENDING",
        })),
      });

      if (ctx.userId) {
        await tx.auditLog.create({
          data: {
            organizationId: ctx.organizationId,
            propertyId: ctx.propertyId,
            actorId: ctx.userId,
            action: "RESIDENT_BULK_IMPORT",
            entityType: "Resident",
            entityId: ctx.propertyId,
            after: {
              createdCount: validRecords.length,
              failedCount: results.length - validRecords.length,
            },
          },
        });
      }
    });

    for (const row of results) {
      if (row.status === "VALID") {
        row.status = "CREATED";
      }
    }
  }

  const failedCount = results.filter((r) => r.status === "ERROR").length;
  const createdCount = input.mode === "commit" ? validRecords.length : 0;

  return {
    mode: input.mode,
    totalCount: results.length,
    validCount: validRecords.length,
    failedCount,
    createdCount,
    results,
  };
}
