import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ConflictError } from "@/server/http/errors";
import { getInvoiceById, runMonthlyBilling } from "@/server/services/billing.service";
import {
  getPaymentById,
  getResidentLedger,
  recordPayment,
} from "@/server/services/payments.service";
import { checkIn } from "@/server/services/stays.service";
import { testDb } from "../helpers/db";

describe("payments integration (partial, advance credit, idempotency, concurrency)", () => {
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

  it("supports partial payment, advance credit applied to future invoices, and Idempotency-Key", async () => {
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
    await expect(recordPayment(ctx, { ...payload, amount: 100000 }, idemKey)).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof ConflictError && err.status === 409 && err.code === "IDEMPOTENCY_KEY_REUSED"
    );

    // 4. Advance payment (₹6,000 against ₹2,000 remaining) -> settles ₹2,000 + ₹4,000 credit
    const advancePay = await recordPayment(
      ctx,
      { ...payload, amount: 600000 },
      `pay-adv-${Date.now()}`
    );
    expect(advancePay.replayed).toBe(false);
    expect(advancePay.payment.allocations).toHaveLength(1);
    expect(advancePay.payment.allocations[0].amount).toBe(200000);

    const decAfterAdvance = await getInvoiceById({ propertyId }, invoiceId);
    expect(decAfterAdvance.status).toBe("PAID");
    expect(decAfterAdvance.balanceDue).toBe(0);

    const receipt = await getPaymentById(
      { organizationId: orgId, propertyId },
      advancePay.payment.id
    );
    expect(receipt.allocatedAmount).toBe(200000);
    expect(receipt.advanceCredit).toBe(400000);

    const ledgerBeforeJan = await getResidentLedger(
      { organizationId: orgId, propertyId },
      residentId
    );
    expect(ledgerBeforeJan.summary.creditBalance).toBe(400000);
    expect(ledgerBeforeJan.summary.balanceDue).toBe(0);

    // 5. Future billing run (2027-01, ₹5,000) auto-applies ₹4,000 advance credit -> ₹1,000 due
    const janRun = await runMonthlyBilling(ctx, { period: "2027-01" });
    expect(janRun.created).toBe(1);

    const janInv = await testDb.invoice.findFirstOrThrow({
      where: {
        residentId,
        propertyId,
        period: new Date("2027-01-01T00:00:00.000Z"),
        voidedAt: null,
      },
    });
    const janDetail = await getInvoiceById({ propertyId }, janInv.id);
    expect(janDetail.totalAmount).toBe(500000);
    expect(janDetail.paidAmount).toBe(400000);
    expect(janDetail.balanceDue).toBe(100000);
    expect(janDetail.status).toBe("PARTIALLY_PAID");

    const ledgerAfterJan = await getResidentLedger(
      { organizationId: orgId, propertyId },
      residentId
    );
    expect(ledgerAfterJan.summary.creditBalance).toBe(0);
    expect(ledgerAfterJan.summary.balanceDue).toBe(100000);
  });

  it("handles concurrent payments (same and different Idempotency-Key) without 500s or double allocation", async () => {
    const ctx = { userId: actorId, organizationId: orgId, propertyId };
    const sharedKey = `pay-concurrent-same-${Date.now()}`;
    const payload = {
      residentId,
      amount: 100000, // Clears remaining ₹1,000 on 2027-01
      method: "CASH" as const,
      receivedOn: "2026-12-06",
    };

    // Two concurrent requests with the exact same Idempotency-Key
    const sameKeyResults = await Promise.all([
      recordPayment(ctx, payload, sharedKey),
      recordPayment(ctx, payload, sharedKey),
    ]);
    expect(sameKeyResults[0].payment.id).toBe(sameKeyResults[1].payment.id);
    expect(sameKeyResults.filter((r) => !r.replayed)).toHaveLength(1);
    expect(sameKeyResults.filter((r) => r.replayed)).toHaveLength(1);

    // Two concurrent requests with DIFFERENT Idempotency-Keys (both succeed as separate advances)
    const [diffA, diffB] = await Promise.all([
      recordPayment(ctx, { ...payload, amount: 50000 }, `pay-diff-a-${Date.now()}`),
      recordPayment(ctx, { ...payload, amount: 50000 }, `pay-diff-b-${Date.now()}`),
    ]);
    expect(diffA.payment.id).not.toBe(diffB.payment.id);
    expect(diffA.payment.receiptNumber).not.toBe(diffB.payment.receiptNumber);

    const finalLedger = await getResidentLedger({ organizationId: orgId, propertyId }, residentId);
    expect(finalLedger.summary.balanceDue).toBe(0);
    expect(finalLedger.summary.creditBalance).toBe(100000);
  });
});
