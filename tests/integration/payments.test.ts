import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ConflictError, UnprocessableError } from "@/server/http/errors";
import { getInvoiceById, runMonthlyBilling } from "@/server/services/billing.service";
import { recordPayment } from "@/server/services/payments.service";
import { checkIn } from "@/server/services/stays.service";
import { testDb } from "../helpers/db";

describe("payments integration (partial, overpayment, idempotency)", () => {
  let orgId = "";
  let propertyId = "";
  let actorId = "";
  let residentId = "";
  let invoiceId = "";

  beforeAll(async () => {
    const org = await testDb.organization.create({
      data: { name: "Payments Test Org" },
    });
    orgId = org.id;

    const property = await testDb.property.create({
      data: {
        organizationId: org.id,
        name: "Payments Hostel",
        code: `PAY-${Date.now()}`,
        address: "Sector 5",
      },
    });
    propertyId = property.id;

    const user = await testDb.user.create({
      data: {
        organizationId: org.id,
        email: `acct-pay-${Date.now()}@roomkeep.test`,
        name: "Test Accountant",
        passwordHash: "hash",
        role: "ACCOUNTANT",
        isActive: true,
      },
    });
    actorId = user.id;

    const room = await testDb.room.create({
      data: {
        propertyId: property.id,
        name: "P-101",
        floor: "1",
        type: "Single",
        monthlyRent: 500000, // ₹5,000.00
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

    const resident = await testDb.resident.create({
      data: {
        organizationId: org.id,
        propertyId: property.id,
        fullName: "Payment Tester",
        phone: "9899001122",
        emergencyName: "Parent",
        emergencyPhone: "9899001123",
        idType: "PAN",
        idLast4: "4455",
        status: "PENDING",
      },
    });
    residentId = resident.id;

    await checkIn(
      { userId: actorId, organizationId: orgId, propertyId },
      {
        residentId,
        bedId: bed.id,
        startDate: "2026-12-01",
        monthlyRent: 500000,
        depositAmount: 1000000,
        depositMethod: "UPI",
      }
    );

    const run = await runMonthlyBilling(
      { userId: actorId, organizationId: orgId, propertyId },
      { period: "2026-12" }
    );
    expect(run.created).toBe(1);

    const inv = await testDb.invoice.findFirstOrThrow({
      where: { residentId, propertyId },
    });
    invoiceId = inv.id;
  });

  afterAll(async () => {
    if (orgId) {
      await testDb.auditLog.deleteMany({ where: { organizationId: orgId } });
      await testDb.paymentAllocation.deleteMany({ where: { payment: { propertyId } } });
      await testDb.payment.deleteMany({ where: { propertyId } });
      await testDb.invoiceLine.deleteMany({ where: { invoice: { propertyId } } });
      await testDb.invoice.deleteMany({ where: { propertyId } });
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

  it("supports partial payment, rejects overpayment with 422 OVERPAYMENT, and enforces Idempotency-Key", async () => {
    const ctx = { userId: actorId, organizationId: orgId, propertyId };
    const idemKey = `pay-test-${Date.now()}`;
    const payload = {
      residentId,
      amount: 300000, // ₹3,000.00 against ₹5,000.00
      method: "UPI" as const,
      reference: "UTR-12345",
      receivedOn: "2026-12-05",
    };

    // 1. Partial payment
    const first = await recordPayment(ctx, payload, idemKey);
    expect(first.replayed).toBe(false);
    expect(first.payment.amount).toBe(300000);

    const afterPartial = await getInvoiceById({ propertyId }, invoiceId);
    expect(afterPartial.status).toBe("PARTIALLY_PAID");
    expect(afterPartial.balanceDue).toBe(200000);

    // 2. Same Idempotency-Key + same body replays original response (1 row in DB)
    const replay = await recordPayment(ctx, payload, idemKey);
    expect(replay.replayed).toBe(true);
    expect(replay.payment.id).toBe(first.payment.id);
    const countAfterReplay = await testDb.payment.count({ where: { residentId } });
    expect(countAfterReplay).toBe(1);

    // 3. Same Idempotency-Key + different body -> 409 IDEMPOTENCY_KEY_REUSED
    await expect(
      recordPayment(ctx, { ...payload, amount: 100000 }, idemKey)
    ).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof ConflictError &&
        err.status === 409 &&
        err.code === "IDEMPOTENCY_KEY_REUSED"
    );

    // 4. Overpayment (₹6,000 against ₹2,000 remaining) -> 422 OVERPAYMENT
    await expect(
      recordPayment(
        ctx,
        { ...payload, amount: 600000 },
        `pay-over-${Date.now()}`
      )
    ).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof UnprocessableError &&
        err.status === 422 &&
        err.code === "OVERPAYMENT"
    );
  });
});
