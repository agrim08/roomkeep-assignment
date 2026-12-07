import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addDays, addMonths, todayIST } from "@/lib/dates";
import { ForbiddenError, UnprocessableError } from "@/server/http/errors";
import {
  addInvoiceAdjustment,
  runMonthlyBilling,
  voidInvoice,
} from "@/server/services/billing.service";
import { recordPayment } from "@/server/services/payments.service";
import { checkIn } from "@/server/services/stays.service";
import { testDb } from "../helpers/db";

describe("billing re-issue after void & backdating authorization", () => {
  let orgId = "";
  let propertyId = "";
  let accountantId = "";
  let ownerId = "";
  let residentId = "";
  let bedId = "";

  const today = todayIST();
  const currentPeriod = today.slice(0, 7);

  beforeAll(async () => {
    const org = await testDb.organization.create({
      data: { name: "Billing Rules Test Org" },
    });
    orgId = org.id;

    const property = await testDb.property.create({
      data: {
        organizationId: org.id,
        name: "Billing Hostel",
        code: `BL-${Date.now()}`,
        address: "Sector 9",
      },
    });
    propertyId = property.id;

    const accountant = await testDb.user.create({
      data: {
        organizationId: org.id,
        email: `acct-bill-${Date.now()}@roomkeep.test`,
        name: "Accountant",
        passwordHash: "hash",
        role: "ACCOUNTANT",
        isActive: true,
      },
    });
    accountantId = accountant.id;

    const owner = await testDb.user.create({
      data: {
        organizationId: org.id,
        email: `owner-bill-${Date.now()}@roomkeep.test`,
        name: "Owner",
        passwordHash: "hash",
        role: "OWNER",
        isActive: true,
      },
    });
    ownerId = owner.id;

    const room = await testDb.room.create({
      data: {
        propertyId: property.id,
        name: "B-101",
        floor: "1",
        type: "Single",
        monthlyRent: 600000,
      },
    });

    const bed = await testDb.bed.create({
      data: {
        roomId: room.id,
        propertyId: property.id,
        label: "A",
        status: "AVAILABLE",
      },
    });
    bedId = bed.id;

    const resident = await testDb.resident.create({
      data: {
        organizationId: org.id,
        propertyId: property.id,
        fullName: "Billing Reissue Tester",
        phone: "9811223344",
        emergencyName: "Guardian",
        emergencyPhone: "9811223345",
        idType: "PAN",
        idLast4: "9090",
        status: "PENDING",
      },
    });
    residentId = resident.id;

    await checkIn(
      { userId: ownerId, organizationId: orgId, propertyId, userRole: "OWNER" },
      {
        residentId,
        bedId,
        startDate: addDays(today, -3),
        monthlyRent: 600000,
        depositAmount: 500000,
        depositMethod: "UPI",
      }
    );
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

  it("allows re-billing a period after the previous invoice is voided", async () => {
    const ownerCtx = { userId: ownerId, organizationId: orgId, propertyId };

    const firstRun = await runMonthlyBilling(ownerCtx, { period: currentPeriod });
    expect(firstRun.created).toBe(1);

    const firstInvoice = await testDb.invoice.findFirstOrThrow({
      where: { residentId, voidedAt: null },
      include: { lines: true },
    });

    await voidInvoice(ownerCtx, firstInvoice.id, {
      reason: "Incorrect initial rent rate",
    });

    // Running billing again for the same period must create a fresh active invoice.
    const secondRun = await runMonthlyBilling(ownerCtx, { period: currentPeriod });
    expect(secondRun.created).toBe(1);

    const activeInvoices = await testDb.invoice.findMany({
      where: { residentId, voidedAt: null },
    });
    expect(activeInvoices).toHaveLength(1);
    expect(activeInvoices[0].id).not.toBe(firstInvoice.id);
  });

  it("prevents adjustments from making invoice total negative or below paidAmount", async () => {
    const ownerCtx = { userId: ownerId, organizationId: orgId, propertyId };
    const activeInvoice = await testDb.invoice.findFirstOrThrow({
      where: { residentId, voidedAt: null },
      include: { lines: true },
    });
    const initialTotal = activeInvoice.lines.reduce((s, l) => s + l.amount, 0);

    await expect(
      addInvoiceAdjustment(ownerCtx, activeInvoice.id, {
        description: "Excess credit",
        amount: -(initialTotal + 100),
      })
    ).rejects.toSatisfy((err: unknown) => err instanceof UnprocessableError && err.status === 422);

    const partialAmount = Math.min(10000, initialTotal);
    await recordPayment(
      { ...ownerCtx, userRole: "OWNER" },
      {
        residentId,
        invoiceId: activeInvoice.id,
        amount: partialAmount,
        method: "UPI",
        receivedOn: today,
      },
      `pay-adj-${Date.now()}`
    );

    await expect(
      addInvoiceAdjustment(ownerCtx, activeInvoice.id, {
        description: "Would drop below paid",
        amount: -(initialTotal - partialAmount + 100),
      })
    ).rejects.toSatisfy((err: unknown) => err instanceof UnprocessableError && err.status === 422);
  });

  it("rejects out-of-range billing period in runMonthlyBilling", async () => {
    await expect(
      runMonthlyBilling(
        { userId: ownerId, organizationId: orgId, propertyId },
        { period: "2030-01" }
      )
    ).rejects.toSatisfy((err: unknown) => err instanceof UnprocessableError && err.status === 422);
  });

  it("rejects backdating > 7 days by non-Owner while allowing Owner within 90 days", async () => {
    const backdated15 = addDays(today, -15);

    await expect(
      recordPayment(
        {
          userId: accountantId,
          organizationId: orgId,
          propertyId,
          userRole: "ACCOUNTANT",
        },
        {
          residentId,
          amount: 1000,
          method: "CASH",
          receivedOn: backdated15,
        },
        `pay-backdate-acct-${Date.now()}`
      )
    ).rejects.toSatisfy((err: unknown) => err instanceof ForbiddenError && err.status === 403);

    const ownerPayment = await recordPayment(
      {
        userId: ownerId,
        organizationId: orgId,
        propertyId,
        userRole: "OWNER",
      },
      {
        residentId,
        amount: 1000,
        method: "CASH",
        receivedOn: backdated15,
      },
      `pay-backdate-owner-${Date.now()}`
    );
    expect(ownerPayment.payment.amount).toBe(1000);
  });

  it("handles concurrent runMonthlyBilling calls for the same period without duplicates or 500s", async () => {
    const ownerCtx = { userId: ownerId, organizationId: orgId, propertyId };
    const nextPeriod = addMonths(currentPeriod, 1);

    const results = await Promise.all([
      runMonthlyBilling(ownerCtx, { period: nextPeriod }),
      runMonthlyBilling(ownerCtx, { period: nextPeriod }),
      runMonthlyBilling(ownerCtx, { period: nextPeriod }),
    ]);

    const totalCreated = results.reduce((sum, r) => sum + r.created, 0);
    const totalSkipped = results.reduce((sum, r) => sum + r.skipped, 0);

    expect(totalCreated).toBe(1);
    expect(totalSkipped).toBe(2);

    const invoiceCount = await testDb.invoice.count({
      where: {
        residentId,
        period: new Date(`${nextPeriod}-01T00:00:00.000Z`),
        voidedAt: null,
      },
    });
    expect(invoiceCount).toBe(1);
  });
});
