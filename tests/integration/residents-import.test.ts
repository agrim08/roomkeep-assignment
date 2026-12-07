import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { parseCsv } from "@/lib/csv";
import { importResidents } from "@/server/services/residents.service";
import { testDb } from "../helpers/db";

describe("bulk resident CSV import (preview, validation, duplicate detection, commit)", () => {
  let orgId = "";
  let propertyId = "";
  let actorId = "";

  beforeAll(async () => {
    const org = await testDb.organization.create({ data: { name: "CSV Import Org" } });
    orgId = org.id;

    const property = await testDb.property.create({
      data: {
        organizationId: org.id,
        name: "CSV Hostel",
        code: `CSV-${Date.now()}`,
        address: "Sector 12",
      },
    });
    propertyId = property.id;

    const user = await testDb.user.create({
      data: {
        organizationId: org.id,
        email: `csv-admin-${Date.now()}@roomkeep.test`,
        name: "CSV Admin",
        passwordHash: "hash",
        role: "ADMIN",
        isActive: true,
      },
    });
    actorId = user.id;

    await testDb.resident.create({
      data: {
        organizationId: org.id,
        propertyId: property.id,
        fullName: "Existing Resident",
        phone: "9900001111",
        emergencyName: "Parent",
        emergencyPhone: "9900001112",
        idType: "PAN",
        idLast4: "1111",
        status: "PENDING",
      },
    });
  });

  afterAll(async () => {
    if (orgId) {
      await testDb.auditLog.deleteMany({ where: { organizationId: orgId } });
      await testDb.resident.deleteMany({ where: { organizationId: orgId } });
      await testDb.user.deleteMany({ where: { organizationId: orgId } });
      await testDb.property.deleteMany({ where: { organizationId: orgId } });
      await testDb.organization.delete({ where: { id: orgId } });
    }
    await testDb.$disconnect();
  });

  it("parses quoted CSV fields cleanly including BOM and escaped quotes", () => {
    const csv = '\uFEFFfullName,phone\r\n"Iyer, ""Ananya""",9876543210\r\nRohan,9811122233\r\n';
    const parsed = parseCsv(csv);
    expect(parsed.headers).toEqual(["fullName", "phone"]);
    expect(parsed.rows).toEqual([
      ['Iyer, "Ananya"', "9876543210"],
      ["Rohan", "9811122233"],
    ]);
  });

  it("previews errors & duplicates, imports valid rows on commit, and logs audit event", async () => {
    const ctx = { organizationId: orgId, propertyId, userId: actorId };
    const rows = [
      // 1. Valid row
      {
        fullName: "Ananya Iyer",
        phone: "9876500001",
        email: "ananya@test.com",
        emergencyName: "Ramesh",
        emergencyPhone: "9876500002",
        idType: "pan",
        idLast4: "ab12",
      },
      // 2. Duplicate in batch
      {
        fullName: "Duplicate Phone",
        phone: "9876500001",
        email: "",
        emergencyName: "Parent",
        emergencyPhone: "9876500003",
        idType: "DL",
        idLast4: "1234",
      },
      // 3. Existing phone in DB + invalid idLast4
      {
        fullName: "Existing Phone Bad ID",
        phone: "9900001111",
        email: "",
        emergencyName: "Parent",
        emergencyPhone: "9876500004",
        idType: "PAN",
        idLast4: "12",
      },
      // 4. Punctuation-only phone
      {
        fullName: "Bad Phone",
        phone: "--------",
        email: "",
        emergencyName: "Parent",
        emergencyPhone: "9876500005",
        idType: "OTHER",
        idLast4: "9999",
      },
    ];

    const preview = await importResidents(ctx, { mode: "preview", rows });
    expect(preview.totalCount).toBe(4);
    expect(preview.validCount).toBe(1);
    expect(preview.failedCount).toBe(3);
    expect(preview.createdCount).toBe(0);
    expect(preview.results[1].errors[0]).toContain("Duplicate phone");
    expect(preview.results[2].errors.join(" ")).toContain("already exists");

    const countBeforeCommit = await testDb.resident.count({ where: { propertyId } });
    expect(countBeforeCommit).toBe(1);

    const committed = await importResidents(ctx, { mode: "commit", rows });
    expect(committed.createdCount).toBe(1);
    expect(committed.failedCount).toBe(3);
    expect(committed.results[0].status).toBe("CREATED");

    const countAfterCommit = await testDb.resident.count({ where: { propertyId } });
    expect(countAfterCommit).toBe(2);

    const audit = await testDb.auditLog.findFirst({
      where: { organizationId: orgId, action: "RESIDENT_BULK_IMPORT" },
    });
    expect(audit).not.toBeNull();
  });
});
