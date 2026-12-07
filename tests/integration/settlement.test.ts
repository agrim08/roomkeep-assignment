import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ConflictError } from "@/server/http/errors";
import { finalizeSettlement, upsertSettlementDraft } from "@/server/services/settlements.service";
import { checkIn } from "@/server/services/stays.service";
import { testDb } from "../helpers/db";

describe("settlement integration (10,000 - 2,000 = 8,000, double finalize rejected)", () => {
  let orgId = "";
  let propertyId = "";
  let actorId = "";
  let residentId = "";
  let bedId = "";
  let stayId = "";
  let concurrentResidentId = "";
  let concurrentBedId = "";
  let concurrentStayId = "";

  beforeAll(async () => {
    const org = await testDb.organization.create({
      data: { name: "Settlement Test Org" },
    });
    orgId = org.id;

    const property = await testDb.property.create({
      data: {
        organizationId: org.id,
        name: "Settlement Hostel",
        code: `SET-${Date.now()}`,
        address: "Sector 8",
      },
    });
    propertyId = property.id;

    const user = await testDb.user.create({
      data: {
        organizationId: org.id,
        email: `owner-set-${Date.now()}@roomkeep.test`,
        name: "Settlement Owner",
        passwordHash: "hash",
        role: "OWNER",
        isActive: true,
      },
    });
    actorId = user.id;

    const room = await testDb.room.create({
      data: {
        propertyId: property.id,
        name: "S-101",
        floor: "1",
        type: "Single",
        monthlyRent: 800000,
      },
    });

    const bed = await testDb.bed.create({
      data: {
        roomId: room.id,
        propertyId: property.id,
        label: "1",
        status: "AVAILABLE",
      },
    });
    bedId = bed.id;

    const resident = await testDb.resident.create({
      data: {
        organizationId: org.id,
        propertyId: property.id,
        fullName: "Checkout Tester",
        phone: "9811223344",
        emergencyName: "Parent",
        emergencyPhone: "9811223345",
        idType: "PAN",
        idLast4: "7788",
        status: "PENDING",
      },
    });
    residentId = resident.id;

    const stay = await checkIn(
      { userId: actorId, organizationId: orgId, propertyId },
      {
        residentId,
        bedId,
        startDate: "2026-12-01",
        monthlyRent: 800000,
        depositAmount: 1000000, // ₹10,000.00
        depositMethod: "UPI",
      }
    );
    stayId = stay.id;

    const bed2 = await testDb.bed.create({
      data: {
        roomId: room.id,
        propertyId: property.id,
        label: "2",
        status: "AVAILABLE",
      },
    });
    concurrentBedId = bed2.id;

    const resident2 = await testDb.resident.create({
      data: {
        organizationId: orgId,
        propertyId,
        fullName: "Concurrent Settlement Tester",
        phone: "9811223346",
        emergencyName: "Parent",
        emergencyPhone: "9811223347",
        idType: "PAN",
        idLast4: "7789",
        status: "PENDING",
      },
    });
    concurrentResidentId = resident2.id;

    const stay2 = await checkIn(
      { userId: actorId, organizationId: orgId, propertyId },
      {
        residentId: concurrentResidentId,
        bedId: concurrentBedId,
        startDate: "2026-12-01",
        monthlyRent: 800000,
        depositAmount: 1000000,
        depositMethod: "UPI",
      }
    );
    concurrentStayId = stay2.id;
  });

  afterAll(async () => {
    if (orgId) {
      await testDb.auditLog.deleteMany({ where: { organizationId: orgId } });
      await testDb.settlementLine.deleteMany({ where: { settlement: { stay: { propertyId } } } });
      await testDb.settlement.deleteMany({ where: { stay: { propertyId } } });
      await testDb.depositEntry.deleteMany({ where: { stay: { propertyId } } });
      await testDb.stay.deleteMany({ where: { propertyId } });
      await testDb.resident.deleteMany({ where: { organizationId: orgId } });
      await testDb.bed.deleteMany({ where: { propertyId } });
      await testDb.room.deleteMany({ where: { propertyId } });
      await testDb.user.deleteMany({ where: { organizationId: orgId } });
      await testDb.property.deleteMany({ where: { organizationId: orgId } });
      await testDb.organization.delete({ where: { id: orgId } });
    }
    await testDb.$disconnect();
  });

  it("computes 10,000 - 2,000 = 8,000 refundable, releases bed, and rejects double finalize with 409", async () => {
    const ctx = { userId: actorId, organizationId: orgId, propertyId };

    const draft = await upsertSettlementDraft(ctx, stayId, {
      lines: [
        { label: "Room painting", amount: 150000, reason: "Wall scuff marks" },
        { label: "Key replacement", amount: 50000, reason: "Lost brass tag" },
      ],
      adjustDuesAgainstDeposit: false,
    });

    expect(draft.depositHeld).toBe(1000000);
    expect(draft.totalDeductions).toBe(200000);
    expect(draft.refundable).toBe(800000);

    const finalized = await finalizeSettlement(ctx, stayId, {
      endDate: "2026-12-06",
      refundMethod: "BANK_TRANSFER",
    });

    expect(finalized.status).toBe("FINALIZED");
    expect(finalized.refundable).toBe(800000);

    const [stayAfter, residentAfter, activeOnBed] = await Promise.all([
      testDb.stay.findUniqueOrThrow({ where: { id: stayId } }),
      testDb.resident.findUniqueOrThrow({ where: { id: residentId } }),
      testDb.stay.count({ where: { bedId, status: "ACTIVE" } }),
    ]);

    expect(stayAfter.status).toBe("ENDED");
    expect(residentAfter.status).toBe("FORMER");
    expect(activeOnBed).toBe(0);

    await expect(
      finalizeSettlement(ctx, stayId, {
        endDate: "2026-12-06",
        refundMethod: "BANK_TRANSFER",
      })
    ).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof ConflictError && err.status === 409 && err.code === "SETTLEMENT_FINALIZED"
    );
  });

  it("serializes concurrent finalize calls without HTTP 500 or duplicate refund entries", async () => {
    const ctx = { userId: actorId, organizationId: orgId, propertyId };

    const results = await Promise.allSettled([
      finalizeSettlement(ctx, concurrentStayId, {
        endDate: "2026-12-06",
        refundMethod: "UPI",
      }),
      finalizeSettlement(ctx, concurrentStayId, {
        endDate: "2026-12-06",
        refundMethod: "UPI",
      }),
    ]);

    const successes = results.filter((r) => r.status === "fulfilled");
    const failures = results.filter((r): r is PromiseRejectedResult => r.status === "rejected");

    expect(successes).toHaveLength(1);
    expect(failures).toHaveLength(1);
    expect(failures[0].reason).toBeInstanceOf(ConflictError);
    const err = failures[0].reason as ConflictError;
    expect(err.status).toBe(409);
    expect(err.code).toBe("SETTLEMENT_FINALIZED");

    const refundEntriesCount = await testDb.depositEntry.count({
      where: { stayId: concurrentStayId, type: "REFUNDED" },
    });
    expect(refundEntriesCount).toBe(1);
  });
});
