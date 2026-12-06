import { BedStatus, ComplaintStatus, StayStatus, UserRole } from "@prisma/client";
import { addDays, todayIST } from "@/lib/dates";
import type { SessionUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { computeInvoiceAmounts } from "./billing.service";

export interface DashboardContext {
  user: SessionUser;
  propertyId: string;
}

export async function getDashboardSummary(ctx: DashboardContext) {
  const todayStr = todayIST();
  const in14Days = addDays(todayStr, 14);
  const sevenDaysAgo = addDays(todayStr, -7);

  const [beds, activeStays, invoices, complaints] = await Promise.all([
    db.bed.findMany({
      where: { propertyId: ctx.propertyId },
      select: {
        id: true,
        status: true,
        stays: {
          where: { status: StayStatus.ACTIVE },
          select: { id: true },
        },
      },
    }),
    db.stay.findMany({
      where: { propertyId: ctx.propertyId, status: StayStatus.ACTIVE },
      include: {
        resident: { select: { id: true, fullName: true } },
        bed: { select: { label: true, room: { select: { name: true } } } },
      },
      orderBy: { startDate: "desc" },
    }),
    db.invoice.findMany({
      where: { propertyId: ctx.propertyId, voidedAt: null },
      select: {
        dueDate: true,
        voidedAt: true,
        lines: { select: { amount: true } },
        paymentAllocations: {
          select: {
            amount: true,
            payment: { select: { reversedAt: true } },
          },
        },
      },
    }),
    db.complaint.findMany({
      where: {
        propertyId: ctx.propertyId,
        status: {
          in: [ComplaintStatus.OPEN, ComplaintStatus.IN_PROGRESS, ComplaintStatus.REOPENED],
        },
        ...(ctx.user.role === UserRole.MAINTENANCE ? { assignedToId: ctx.user.id } : {}),
      },
      select: { id: true, status: true },
    }),
  ]);

  let physicalBeds = 0;
  let sellableBeds = 0;
  let occupiedBeds = 0;
  let blockedBeds = 0;

  for (const bed of beds) {
    physicalBeds += 1;
    if (bed.status === BedStatus.BLOCKED) {
      blockedBeds += 1;
    } else {
      sellableBeds += 1;
    }
    if (bed.stays.length > 0) {
      occupiedBeds += 1;
    }
  }

  let totalOutstandingPaise = 0;
  let openInvoicesCount = 0;
  let overdueInvoicesCount = 0;

  for (const inv of invoices) {
    const amounts = computeInvoiceAmounts(inv, todayStr);
    if (amounts.balanceDue > 0) {
      totalOutstandingPaise += amounts.balanceDue;
      openInvoicesCount += 1;
      if (amounts.isOverdue) {
        overdueInvoicesCount += 1;
      }
    }
  }

  const upcomingExits = activeStays
    .filter((s) => {
      if (!s.expectedExitDate) return false;
      const exitStr = s.expectedExitDate.toISOString().slice(0, 10);
      return exitStr >= todayStr && exitStr <= in14Days;
    })
    .map((s) => ({
      stayId: s.id,
      residentId: s.resident.id,
      residentName: s.resident.fullName,
      bedLabel: `${s.bed.room.name}/${s.bed.label}`,
      expectedExitDate: s.expectedExitDate!.toISOString().slice(0, 10),
    }));

  const recentArrivals = activeStays
    .filter((s) => s.startDate.toISOString().slice(0, 10) >= sevenDaysAgo)
    .slice(0, 8)
    .map((s) => ({
      stayId: s.id,
      residentId: s.resident.id,
      residentName: s.resident.fullName,
      bedLabel: `${s.bed.room.name}/${s.bed.label}`,
      startDate: s.startDate.toISOString().slice(0, 10),
    }));

  const openComplaints = complaints.filter((c) => c.status === ComplaintStatus.OPEN).length;
  const inProgressComplaints = complaints.filter(
    (c) => c.status === ComplaintStatus.IN_PROGRESS
  ).length;
  const reopenedComplaints = complaints.filter(
    (c) => c.status === ComplaintStatus.REOPENED
  ).length;

  return {
    occupancy: {
      physicalBeds,
      sellableBeds,
      occupiedBeds,
      freeBeds: Math.max(0, sellableBeds - occupiedBeds),
      blockedBeds,
    },
    dues: {
      totalOutstandingPaise,
      openInvoicesCount,
      overdueInvoicesCount,
    },
    complaints: {
      totalActive: complaints.length,
      openCount: openComplaints,
      inProgressCount: inProgressComplaints,
      reopenedCount: reopenedComplaints,
    },
    upcomingExits,
    recentArrivals,
  };
}
