import { describe, expect, it } from "vitest";
import { prorateStaySegment } from "@/lib/proration";

describe("prorateStaySegment", () => {
  it.each([
    // Full months (28, 29, 30, 31 days)
    {
      name: "full 31-day month (Dec 2026)",
      monthlyRent: 950000,
      startDate: "2026-12-01",
      endDate: null,
      period: "2026-12",
      expectedDays: 31,
      expectedAmount: 950000,
    },
    {
      name: "full 30-day month (Nov 2026)",
      monthlyRent: 900000,
      startDate: "2026-10-15",
      endDate: null,
      period: "2026-11",
      expectedDays: 30,
      expectedAmount: 900000,
    },
    {
      name: "full 28-day Feb (Feb 2026)",
      monthlyRent: 840000,
      startDate: "2026-01-01",
      endDate: null,
      period: "2026-02",
      expectedDays: 28,
      expectedAmount: 840000,
    },
    {
      name: "full 29-day leap Feb (Feb 2028)",
      monthlyRent: 870000,
      startDate: "2028-02-01",
      endDate: null,
      period: "2028-02",
      expectedDays: 29,
      expectedAmount: 870000,
    },
    // Mid-month join
    {
      name: "mid-month join on 16th of 30-day month (15 days)",
      monthlyRent: 900000,
      startDate: "2026-11-16",
      endDate: null,
      period: "2026-11",
      expectedDays: 15,
      expectedAmount: 450000,
    },
    {
      name: "mid-month join on 15th of leap Feb 2028 (15/29 days)",
      monthlyRent: 870000,
      startDate: "2028-02-15",
      endDate: null,
      period: "2028-02",
      expectedDays: 15,
      expectedAmount: 450000,
    },
    {
      name: "join on last day of month (1 day)",
      monthlyRent: 930000,
      startDate: "2026-12-31",
      endDate: null,
      period: "2026-12",
      expectedDays: 1,
      expectedAmount: 30000,
    },
    // Mid-month exit
    {
      name: "mid-month exit on 10th of 30-day month (10 days)",
      monthlyRent: 900000,
      startDate: "2026-09-01",
      endDate: "2026-11-10",
      period: "2026-11",
      expectedDays: 10,
      expectedAmount: 300000,
    },
    {
      name: "exit on 1st of month (1 day)",
      monthlyRent: 930000,
      startDate: "2026-11-01",
      endDate: "2026-12-01",
      period: "2026-12",
      expectedDays: 1,
      expectedAmount: 30000,
    },
    // Join and exit in same month
    {
      name: "join 5th and exit 14th in 30-day month (10 days)",
      monthlyRent: 900000,
      startDate: "2026-11-05",
      endDate: "2026-11-14",
      period: "2026-11",
      expectedDays: 10,
      expectedAmount: 300000,
    },
    {
      name: "same-day join and exit (1 day)",
      monthlyRent: 620000,
      startDate: "2026-12-12",
      endDate: "2026-12-12",
      period: "2026-12",
      expectedDays: 1,
      expectedAmount: 20000,
    },
    // Transfer segments inside a month
    {
      name: "transfer segment 1: Dec 1-9 at 8,000",
      monthlyRent: 800000,
      startDate: "2026-12-01",
      endDate: "2026-12-09",
      period: "2026-12",
      expectedDays: 9,
      expectedAmount: 232258,
    },
    {
      name: "transfer segment 2: Dec 10-31 at 9,500",
      monthlyRent: 950000,
      startDate: "2026-12-10",
      endDate: null,
      period: "2026-12",
      expectedDays: 22,
      expectedAmount: 674194,
    },
    // Non-overlapping stays
    {
      name: "stay ended before period",
      monthlyRent: 900000,
      startDate: "2026-10-01",
      endDate: "2026-11-30",
      period: "2026-12",
      expectedDays: 0,
      expectedAmount: 0,
    },
    {
      name: "stay starts after period",
      monthlyRent: 900000,
      startDate: "2027-01-01",
      endDate: null,
      period: "2026-12",
      expectedDays: 0,
      expectedAmount: 0,
    },
    // Half-up rounding check: 101 paise * 1 / 2 = 50.5 -> 51
    {
      name: "rounds half-up in paise",
      monthlyRent: 31,
      startDate: "2026-12-01",
      endDate: "2026-12-15",
      period: "2026-12",
      expectedDays: 15,
      expectedAmount: 15,
    },
  ])("$name", ({ monthlyRent, startDate, endDate, period, expectedDays, expectedAmount }) => {
    const result = prorateStaySegment({ monthlyRent, startDate, endDate, period });
    expect(result.days).toBe(expectedDays);
    expect(result.amount).toBe(expectedAmount);
  });
});
