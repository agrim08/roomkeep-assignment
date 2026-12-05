import { describe, expect, it } from "vitest";
import {
  addDays,
  daysInMonth,
  diffDaysInclusive,
  firstDayOfMonth,
  formatDateOnly,
  lastDayOfMonth,
  parseDateOnly,
  todayIST,
} from "@/lib/dates";

describe("date utilities (Asia/Kolkata date-only)", () => {
  it("formats todayIST in Asia/Kolkata regardless of UTC day boundary", () => {
    const utcEvening = new Date("2026-12-05T19:00:00.000Z");
    expect(todayIST(utcEvening)).toBe("2026-12-06");
  });

  it.each([
    { year: 2026, month: 1, expected: 31 },
    { year: 2026, month: 2, expected: 28 },
    { year: 2028, month: 2, expected: 29 },
    { year: 2100, month: 2, expected: 28 },
    { year: 2026, month: 4, expected: 30 },
    { year: 2026, month: 12, expected: 31 },
  ])("returns $expected days for $year-$month", ({ year, month, expected }) => {
    expect(daysInMonth(year, month)).toBe(expected);
  });

  it("computes firstDayOfMonth and lastDayOfMonth", () => {
    expect(firstDayOfMonth("2028-02")).toBe("2028-02-01");
    expect(lastDayOfMonth("2028-02")).toBe("2028-02-29");
    expect(lastDayOfMonth("2026-12-15")).toBe("2026-12-31");
  });

  it("adds days across month and year boundaries", () => {
    expect(addDays("2026-12-30", 5)).toBe("2027-01-04");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("computes inclusive day differences", () => {
    expect(diffDaysInclusive("2026-12-01", "2026-12-01")).toBe(1);
    expect(diffDaysInclusive("2026-12-01", "2026-12-31")).toBe(31);
  });

  it("formats display date without timezone drift", () => {
    expect(formatDateOnly("2026-12-05")).toBe("05 Dec 2026");
  });

  it("rejects invalid dates and inverted ranges", () => {
    expect(() => parseDateOnly("2026-02-29")).toThrow();
    expect(() => parseDateOnly("2026-13-01")).toThrow();
    expect(() => parseDateOnly("05-12-2026")).toThrow();
    expect(() => diffDaysInclusive("2026-12-10", "2026-12-05")).toThrow();
  });
});
