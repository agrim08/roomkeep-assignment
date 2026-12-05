import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ConflictError } from "@/server/http/errors";
import {
  finalizeSettlement,
  upsertSettlementDraft,
} from "@/server/services/settlements.service";
import { checkIn } from "@/server/services/stays.service";
import { testDb } from "../helpers/db";

describe("settlement integration (10,000 - 2,000 = 8,000, double finalize rejected)", () => {
  let orgId = "";
  let propertyId = "";
  let actorId = "";
  let residentId = "";
  let bedId = "";
  let stayId = "";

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
  });

  afterAll(async () => {
    if (orgId) {
      await testDb.auditLog.deleteMany({ where: { organizationId: orgId } });
      await testDb.settlementLine.deleteMany({ where: { settlement: { stayId } } });
      await testDb.settlement.deleteMany({ where: { stayId } });
      await testDb.depositEntry.deleteMany({ where: { stayId } });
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
        err instanceof ConflictError &&
        err.status === 409 &&
        err.code === "SETTLEMENT_FINALIZED"
    );
  });
});
