import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { testDb } from "../helpers/db";

const mockGetSessionUser = vi.fn();

vi.mock("@/server/auth/session", () => ({
  getSessionUser: () => mockGetSessionUser(),
}));

describe("cross-property isolation (404)", () => {
  let orgId = "";
  let propertyAId = "";
  let propertyBId = "";
  let propertyBRoomId = "";
  let propertyBPaymentId = "";
  let adminUser: {
    id: string;
    organizationId: string;
    email: string;
    name: string;
    role: "ADMIN";
    isActive: boolean;
  };
  let ownerUser: {
    id: string;
    organizationId: string;
    email: string;
    name: string;
    role: "OWNER";
    isActive: boolean;
  };

  beforeAll(async () => {
    const org = await testDb.organization.create({
      data: { name: "Isolation Test Org" },
    });
    orgId = org.id;

    const propA = await testDb.property.create({
      data: {
        organizationId: org.id,
        name: "Property Alpha",
        code: `ALP-${Date.now()}`,
        address: "Sector 1",
      },
    });
    propertyAId = propA.id;

    const propB = await testDb.property.create({
      data: {
        organizationId: org.id,
        name: "Property Beta",
        code: `BET-${Date.now()}`,
        address: "Sector 2",
      },
    });
    propertyBId = propB.id;

    const roomB = await testDb.room.create({
      data: {
        propertyId: propB.id,
        name: "B-101",
        floor: "1",
        type: "Twin",
        monthlyRent: 800000,
      },
    });
    propertyBRoomId = roomB.id;

    const admin = await testDb.user.create({
      data: {
        organizationId: org.id,
        email: `admin-iso-${Date.now()}@roomkeep.test`,
        name: "Alpha Admin",
        passwordHash: "hash",
        role: "ADMIN",
        isActive: true,
        staffProperties: {
          create: { propertyId: propA.id },
        },
      },
    });
    adminUser = {
      id: admin.id,
      organizationId: org.id,
      email: admin.email,
      name: admin.name,
      role: "ADMIN",
      isActive: true,
    };

    const owner = await testDb.user.create({
      data: {
        organizationId: org.id,
        email: `owner-iso-${Date.now()}@roomkeep.test`,
        name: "Org Owner",
        passwordHash: "hash",
        role: "OWNER",
        isActive: true,
      },
    });
    ownerUser = {
      id: owner.id,
      organizationId: org.id,
      email: owner.email,
      name: owner.name,
      role: "OWNER",
      isActive: true,
    };

    const residentB = await testDb.resident.create({
      data: {
        organizationId: org.id,
        propertyId: propB.id,
        fullName: "Beta Resident",
        phone: "9877665544",
        emergencyName: "Parent",
        emergencyPhone: "9877665545",
        idType: "PAN",
        idLast4: "3322",
        status: "ACTIVE",
      },
    });

    const paymentB = await testDb.payment.create({
      data: {
        propertyId: propB.id,
        residentId: residentB.id,
        amount: 800000,
        method: "UPI",
        receivedOn: new Date("2026-12-05T00:00:00.000Z"),
        receiptNumber: `RCP-ISO-${Date.now()}`,
        idempotencyKey: `iso-pay-${Date.now()}`,
        requestHash: `iso-hash-${Date.now()}`,
        recordedById: owner.id,
      },
    });
    propertyBPaymentId = paymentB.id;
  });

  afterAll(async () => {
    if (orgId) {
      await testDb.payment.deleteMany({ where: { property: { organizationId: orgId } } });
      await testDb.resident.deleteMany({ where: { organizationId: orgId } });
      await testDb.room.deleteMany({ where: { property: { organizationId: orgId } } });
      await testDb.staffProperty.deleteMany({ where: { property: { organizationId: orgId } } });
      await testDb.user.deleteMany({ where: { organizationId: orgId } });
      await testDb.property.deleteMany({ where: { organizationId: orgId } });
      await testDb.organization.delete({ where: { id: orgId } });
    }
    await testDb.$disconnect();
  });

  it("returns 404 when staff of property A requests property B via x-property-id or roomId", async () => {
    const { GET: listRoomsHandler } = await import("@/app/api/v1/rooms/route");
    const { PATCH: patchRoomHandler } = await import("@/app/api/v1/rooms/[id]/route");

    mockGetSessionUser.mockResolvedValue(adminUser);

    // 1. Header points to Property B (not assigned to Alpha Admin) -> 404
    const resHeader = await listRoomsHandler(
      new NextRequest("http://localhost:3000/api/v1/rooms", {
        headers: { "x-property-id": propertyBId },
      })
    );
    expect(resHeader.status).toBe(404);
    const bodyHeader = (await resHeader.json()) as { error: { code: string } };
    expect(bodyHeader.error.code).toBe("NOT_FOUND");

    // 2. Header points to Property A, but path ID belongs to Property B -> 404
    const resRoom = await patchRoomHandler(
      new NextRequest(`http://localhost:3000/api/v1/rooms/${propertyBRoomId}`, {
        method: "PATCH",
        headers: {
          "x-property-id": propertyAId,
          "content-type": "application/json",
        },
        body: JSON.stringify({ floor: "2" }),
      }),
      { params: Promise.resolve({ id: propertyBRoomId }) }
    );
    expect(resRoom.status).toBe(404);

    // 3. OWNER can access Property B -> 200
    mockGetSessionUser.mockResolvedValue(ownerUser);
    const resOwner = await listRoomsHandler(
      new NextRequest("http://localhost:3000/api/v1/rooms", {
        headers: { "x-property-id": propertyBId },
      })
    );
    expect(resOwner.status).toBe(200);
  });

  it("blocks cross-property access on GET /api/v1/payments/[id] with 404", async () => {
    const { GET: getPaymentHandler } = await import("@/app/api/v1/payments/[id]/route");

    // 1. Alpha Admin tries with Property A header -> 404
    mockGetSessionUser.mockResolvedValue(adminUser);
    const resAdminPropA = await getPaymentHandler(
      new NextRequest(`http://localhost:3000/api/v1/payments/${propertyBPaymentId}`, {
        headers: { "x-property-id": propertyAId },
      }),
      { params: Promise.resolve({ id: propertyBPaymentId }) }
    );
    expect(resAdminPropA.status).toBe(404);

    // 2. Alpha Admin tries with Property B header -> 404
    const resAdminPropB = await getPaymentHandler(
      new NextRequest(`http://localhost:3000/api/v1/payments/${propertyBPaymentId}`, {
        headers: { "x-property-id": propertyBId },
      }),
      { params: Promise.resolve({ id: propertyBPaymentId }) }
    );
    expect(resAdminPropB.status).toBe(404);

    // 3. Owner scoped to Property A -> 404; scoped to Property B -> 200
    mockGetSessionUser.mockResolvedValue(ownerUser);
    const resOwnerPropA = await getPaymentHandler(
      new NextRequest(`http://localhost:3000/api/v1/payments/${propertyBPaymentId}`, {
        headers: { "x-property-id": propertyAId },
      }),
      { params: Promise.resolve({ id: propertyBPaymentId }) }
    );
    expect(resOwnerPropA.status).toBe(404);

    const resOwnerPropB = await getPaymentHandler(
      new NextRequest(`http://localhost:3000/api/v1/payments/${propertyBPaymentId}`, {
        headers: { "x-property-id": propertyBId },
      }),
      { params: Promise.resolve({ id: propertyBPaymentId }) }
    );
    expect(resOwnerPropB.status).toBe(200);
  });
});
