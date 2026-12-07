import { afterAll, beforeAll, describe, expect, it } from "vitest";
import bcrypt from "bcryptjs";
import { ConflictError, ForbiddenError, NotFoundError } from "@/server/http/errors";
import { listAuditLogs } from "@/server/services/audit-logs.service";
import { inviteStaff, listStaff, updateStaffMember } from "@/server/services/staff.service";
import { testDb } from "../helpers/db";

describe("staff management & audit log integration", () => {
  let orgId = "";
  let otherOrgId = "";
  let ownerId = "";
  let propAId = "";
  let propBId = "";
  let otherPropId = "";
  let invitedStaffId = "";

  beforeAll(async () => {
    const [org, otherOrg] = await Promise.all([
      testDb.organization.create({ data: { name: "Staff Audit Test Org" } }),
      testDb.organization.create({ data: { name: "Other Org" } }),
    ]);
    orgId = org.id;
    otherOrgId = otherOrg.id;

    const [owner, propA, propB, otherProp] = await Promise.all([
      testDb.user.create({
        data: {
          organizationId: org.id,
          email: `owner-staff-${Date.now()}@roomkeep.test`,
          name: "Test Owner",
          passwordHash: "hash",
          role: "OWNER",
          isActive: true,
        },
      }),
      testDb.property.create({
        data: {
          organizationId: org.id,
          name: "Hostel Alpha",
          code: `SA-${Date.now()}`,
          address: "Road 1",
        },
      }),
      testDb.property.create({
        data: {
          organizationId: org.id,
          name: "Hostel Beta",
          code: `SB-${Date.now()}`,
          address: "Road 2",
        },
      }),
      testDb.property.create({
        data: {
          organizationId: otherOrg.id,
          name: "Foreign Hostel",
          code: `FO-${Date.now()}`,
          address: "Road 9",
        },
      }),
    ]);

    ownerId = owner.id;
    propAId = propA.id;
    propBId = propB.id;
    otherPropId = otherProp.id;
  });

  afterAll(async () => {
    if (orgId) {
      await testDb.auditLog.deleteMany({ where: { organizationId: orgId } });
      await testDb.staffProperty.deleteMany({ where: { propertyId: { in: [propAId, propBId] } } });
      await testDb.user.deleteMany({ where: { organizationId: orgId } });
      await testDb.property.deleteMany({ where: { organizationId: orgId } });
      await testDb.organization.delete({ where: { id: orgId } });
    }
    if (otherOrgId) {
      await testDb.property.deleteMany({ where: { organizationId: otherOrgId } });
      await testDb.organization.delete({ where: { id: otherOrgId } });
    }
    await testDb.$disconnect();
  });

  it("invites staff scoped to org properties, prevents duplicate emails & cross-org props", async () => {
    const email = `priya-${Date.now()}@roomkeep.test`;
    const created = await inviteStaff(
      { userId: ownerId, organizationId: orgId },
      {
        name: "Priya Verma",
        email,
        role: "ADMIN",
        password: "TempPass123!",
        propertyIds: [propAId],
      }
    );

    invitedStaffId = created.id;
    expect(created.email).toBe(email);
    expect(created.role).toBe("ADMIN");
    expect(created.isActive).toBe(true);
    expect(created.properties.map((p) => p.id)).toEqual([propAId]);

    const dbUser = await testDb.user.findUniqueOrThrow({ where: { id: created.id } });
    expect(await bcrypt.compare("TempPass123!", dbUser.passwordHash)).toBe(true);

    // Duplicate email -> 409
    await expect(
      inviteStaff(
        { userId: ownerId, organizationId: orgId },
        {
          name: "Duplicate",
          email,
          role: "ACCOUNTANT",
          password: "TempPass123!",
          propertyIds: [propAId],
        }
      )
    ).rejects.toSatisfy((err: unknown) => err instanceof ConflictError && err.status === 409);

    // Cross-organization property injection -> 404
    await expect(
      inviteStaff(
        { userId: ownerId, organizationId: orgId },
        {
          name: "Cross Org",
          email: `cross-${Date.now()}@roomkeep.test`,
          role: "MAINTENANCE",
          password: "TempPass123!",
          propertyIds: [otherPropId],
        }
      )
    ).rejects.toSatisfy((err: unknown) => err instanceof NotFoundError && err.status === 404);
  });

  it("reassigns properties, revokes & restores staff access, and records audit trail", async () => {
    const reassigned = await updateStaffMember(
      { userId: ownerId, organizationId: orgId },
      invitedStaffId,
      {
        role: "ACCOUNTANT",
        propertyIds: [propAId, propBId],
      }
    );
    expect(reassigned.role).toBe("ACCOUNTANT");
    expect(reassigned.properties).toHaveLength(2);

    const revoked = await updateStaffMember(
      { userId: ownerId, organizationId: orgId },
      invitedStaffId,
      { isActive: false, reason: "Contract ended" }
    );
    expect(revoked.isActive).toBe(false);

    const restored = await updateStaffMember(
      { userId: ownerId, organizationId: orgId },
      invitedStaffId,
      { isActive: true, reason: "Rehired" }
    );
    expect(restored.isActive).toBe(true);

    // Cannot revoke self
    await expect(
      updateStaffMember({ userId: ownerId, organizationId: orgId }, ownerId, { isActive: false })
    ).rejects.toSatisfy((err: unknown) => err instanceof ConflictError && err.status === 409);

    // Cannot alter owner role/access via staff endpoint
    await expect(
      updateStaffMember({ userId: ownerId, organizationId: orgId }, ownerId, { role: "ADMIN" })
    ).rejects.toSatisfy((err: unknown) => err instanceof ForbiddenError && err.status === 403);

    const staffPage = await listStaff(
      { userId: ownerId, organizationId: orgId },
      { page: 1, pageSize: 25 }
    );
    expect(staffPage.data.some((m) => m.id === invitedStaffId)).toBe(true);

    const logs = await listAuditLogs(
      { organizationId: orgId },
      { page: 1, pageSize: 25, action: "STAFF_REVOKE" }
    );
    expect(logs.data).toHaveLength(1);
    expect(logs.data[0].reason).toBe("Contract ended");
    expect(logs.data[0].entityId).toBe(invitedStaffId);
  });
});
