import { beforeEach, describe, expect, it } from "vitest";
import { escapeCsvCell } from "@/lib/csv";
import { addDays, addMonths, todayIST } from "@/lib/dates";
import { adjustInvoiceSchema, runBillingSchema } from "@/schemas/billing";
import {
  MAX_ADJUSTMENT_PAISE,
  MAX_DEPOSIT_PAISE,
  MAX_EXPENSE_PAISE,
  MAX_PAYMENT_PAISE,
  MAX_RENT_PAISE,
} from "@/schemas/common";
import { createExpenseSchema } from "@/schemas/expenses";
import { createRoomSchema } from "@/schemas/inventory";
import { recordPaymentSchema } from "@/schemas/payments";
import { checkInSchema, createResidentSchema } from "@/schemas/residents";
import { upsertSettlementDraftSchema } from "@/schemas/settlements";
import { clearAllRateLimits, consumeRateLimit, resetRateLimit } from "@/server/http/rate-limit";

describe("schema bounds & date/amount validation", () => {
  const today = todayIST();
  const currentMonth = today.slice(0, 7);

  it("restricts billing period to [todayMonth - 12, todayMonth + 1]", () => {
    expect(runBillingSchema.safeParse({ period: currentMonth }).success).toBe(true);
    expect(runBillingSchema.safeParse({ period: addMonths(currentMonth, 1) }).success).toBe(true);
    expect(runBillingSchema.safeParse({ period: addMonths(currentMonth, -12) }).success).toBe(true);

    expect(runBillingSchema.safeParse({ period: "2030-01" }).success).toBe(false);
    expect(runBillingSchema.safeParse({ period: addMonths(currentMonth, 2) }).success).toBe(false);
    expect(runBillingSchema.safeParse({ period: addMonths(currentMonth, -13) }).success).toBe(
      false
    );
  });

  it("rejects out-of-range and calendar-invalid dates on payments, check-ins, and expenses", () => {
    const paymentBase = {
      residentId: "res_1",
      amount: 500000,
      method: "UPI" as const,
      receivedOn: today,
    };
    expect(recordPaymentSchema.safeParse(paymentBase).success).toBe(true);
    expect(
      recordPaymentSchema.safeParse({ ...paymentBase, receivedOn: "2031-01-01" }).success
    ).toBe(false);
    expect(
      recordPaymentSchema.safeParse({ ...paymentBase, receivedOn: addDays(today, 1) }).success
    ).toBe(false);
    expect(
      recordPaymentSchema.safeParse({ ...paymentBase, receivedOn: addDays(today, -91) }).success
    ).toBe(false);

    const checkInBase = {
      residentId: "res_1",
      bedId: "bed_1",
      startDate: today,
      depositAmount: 1000000,
      depositMethod: "UPI" as const,
    };
    expect(checkInSchema.safeParse(checkInBase).success).toBe(true);
    expect(checkInSchema.safeParse({ ...checkInBase, startDate: "2020-01-01" }).success).toBe(
      false
    );

    const expenseBase = {
      category: "UTILITIES" as const,
      amount: 12000,
      spentOn: today,
    };
    expect(createExpenseSchema.safeParse(expenseBase).success).toBe(true);
    expect(createExpenseSchema.safeParse({ ...expenseBase, spentOn: "2026-02-31" }).success).toBe(
      false
    );
    expect(createExpenseSchema.safeParse({ ...expenseBase, spentOn: "2031-01-01" }).success).toBe(
      false
    );
  });

  it("enforces money upper bounds below PostgreSQL INT4 overflow", () => {
    const huge = 99_999_999_999;

    expect(
      createRoomSchema.safeParse({
        name: "R-101",
        floor: "1",
        type: "Single",
        monthlyRent: MAX_RENT_PAISE + 1,
      }).success
    ).toBe(false);

    expect(
      recordPaymentSchema.safeParse({
        residentId: "res_1",
        amount: MAX_PAYMENT_PAISE + 1,
        method: "UPI",
        receivedOn: today,
      }).success
    ).toBe(false);

    expect(
      checkInSchema.safeParse({
        residentId: "res_1",
        bedId: "bed_1",
        startDate: today,
        depositAmount: MAX_DEPOSIT_PAISE + 1,
        depositMethod: "UPI",
      }).success
    ).toBe(false);

    expect(
      createExpenseSchema.safeParse({
        category: "REPAIRS",
        amount: MAX_EXPENSE_PAISE + 1,
        spentOn: today,
      }).success
    ).toBe(false);

    expect(
      adjustInvoiceSchema.safeParse({
        description: "Discount",
        amount: -(MAX_ADJUSTMENT_PAISE + 1),
      }).success
    ).toBe(false);

    expect(
      upsertSettlementDraftSchema.safeParse({
        duesAdjusted: 0,
        lines: [{ label: "Damages", amount: huge }],
      }).success
    ).toBe(false);

    expect(
      upsertSettlementDraftSchema.safeParse({
        duesAdjusted: 0,
        lines: Array.from({ length: 21 }, (_, idx) => ({
          label: `Item ${idx}`,
          amount: 100,
        })),
      }).success
    ).toBe(false);
  });

  it("requires actual phone digits rather than punctuation-only strings", () => {
    const valid = createResidentSchema.safeParse({
      fullName: "Aarav Verma",
      phone: "+91 98100 12345",
      emergencyName: "Meera Verma",
      emergencyPhone: "9810099999",
      idType: "PAN",
      idLast4: "1234",
    });
    expect(valid.success).toBe(true);

    const invalid = createResidentSchema.safeParse({
      fullName: "Aarav Verma",
      phone: "--------",
      emergencyName: "Meera Verma",
      emergencyPhone: "9810099999",
      idType: "PAN",
      idLast4: "1234",
    });
    expect(invalid.success).toBe(false);
  });
});

describe("sliding-window login rate limiter", () => {
  beforeEach(() => {
    clearAllRateLimits();
  });

  it("blocks requests exceeding limit within window and resets properly", () => {
    const key = "login:ip:127.0.0.1";
    const opts = { limit: 3, windowMs: 60_000, now: 1_000_000 };

    expect(consumeRateLimit(key, opts).allowed).toBe(true);
    expect(consumeRateLimit(key, { ...opts, now: 1_005_000 }).allowed).toBe(true);
    expect(consumeRateLimit(key, { ...opts, now: 1_010_000 }).allowed).toBe(true);

    const blocked = consumeRateLimit(key, { ...opts, now: 1_015_000 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    // After sliding window expires
    expect(consumeRateLimit(key, { ...opts, now: 1_061_000 }).allowed).toBe(true);

    // Explicit reset clears key
    resetRateLimit(key);
    expect(consumeRateLimit(key, { ...opts, now: 1_062_000 }).remaining).toBe(2);
  });
});

describe("CSV formula injection escaping", () => {
  it("neutralizes leading formula trigger characters including tabs and carriage returns", () => {
    expect(escapeCsvCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(escapeCsvCell("+SUM(A1:A2)")).toBe("'+SUM(A1:A2)");
    expect(escapeCsvCell("-1+1")).toBe("'-1+1");
    expect(escapeCsvCell("@SUM(1,2)")).toBe('"\'@SUM(1,2)"');
    expect(escapeCsvCell("\t=1+1")).toBe("'\t=1+1");
    expect(escapeCsvCell("\r=1+1")).toBe('"\'\r=1+1"');
    expect(escapeCsvCell("Normal Name")).toBe("Normal Name");
  });
});
