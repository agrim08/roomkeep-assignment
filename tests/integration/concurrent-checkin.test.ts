import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ConflictError } from "@/server/http/errors";
import { checkIn } from "@/server/services/stays.service";
import { testDb } from "../helpers/db";

describe("concurrent check-in to the same bed", () => {
  let orgId = "";
  let propertyId = "";
  let bedId = "";
  let actorId = "";
  const residentIds: string[] = [];

  beforeAll(async () => {
    const org = await testDb.organization.create({
      data: { name: "Concurrency Test Org" },
    });
    orgId = org.id;

    const property = await testDb.property.create({
      data: {
        organizationId: org.id,
        name: "Concurrency Hostel",
        code: `CON-${Date.now()}`,
        address: "Sector 10",
      },
    });
    propertyId = property.id;

    const user = await testDb.user.create({
      data: {
        organizationId: org.id,
        email: `warden-con-${Date.now()}@roomkeep.test`,
        name: "Concurrency Warden",
        passwordHash: "hash",
        role: "ADMIN",
        isActive: true,
      },
    });
    actorId = user.id;

    const room = await testDb.room.create({
      data: {
        propertyId: property.id,
        name: "T-101",
        floor: "1",
        type: "Single",
        monthlyRent: 900000,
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

    for (let i = 1; i <= 5; i += 1) {
      const resident = await testDb.resident.create({
        data: {
          organizationId: org.id,
          propertyId: property.id,
          fullName: `Candidate Resident ${i}`,
          phone: `990000000${i}`,
          emergencyName: "Parent",
          emergencyPhone: `990000001${i}`,
          idType: "PAN",
          idLast4: `100${i}`,
          status: "PENDING",
        },
      });
      residentIds.push(resident.id);
    }
  });

  afterAll(async () => {
    if (orgId) {
      await testDb.auditLog.deleteMany({ where: { organizationId: orgId } });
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

  it("allows exactly 1 of 5 parallel check-ins to succeed and rejects the other 4 with 409 BED_OCCUPIED", async () => {
    const results = await Promise.allSettled(
      residentIds.map((residentId) =>
        checkIn(
          { userId: actorId, organizationId: orgId, propertyId },
          {
            residentId,
            bedId,
            startDate: "2026-12-06",
            depositAmount: 1000000,
            depositMethod: "UPI",
          }
        )
      )
    );

    const successes = results.filter((r) => r.status === "fulfilled");
    const failures = results.filter(
      (r): r is PromiseRejectedResult => r.status === "rejected"
    );

    expect(successes).toHaveLength(1);
    expect(failures).toHaveLength(4);

    for (const failure of failures) {
      expect(failure.reason).toBeInstanceOf(ConflictError);
      const err = failure.reason as ConflictError;
      expect(err.status).toBe(409);
      expect(err.code).toBe("BED_OCCUPIED");
    }

    const activeStays = await testDb.stay.count({
      where: { bedId, status: "ACTIVE" },
    });
    expect(activeStays).toBe(1);
  });
});
