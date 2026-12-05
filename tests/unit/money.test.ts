import { describe, expect, it } from "vitest";
import { formatINR, paiseToRupees, parseINRInput, rupeesToPaise } from "@/lib/money";

describe("money utilities", () => {
  it.each([
    { paise: 0, expected: "₹0.00" },
    { paise: 50, expected: "₹0.50" },
    { paise: 100, expected: "₹1.00" },
    { paise: 500000, expected: "₹5,000.00" },
    { paise: 1250050, expected: "₹12,500.50" },
    { paise: 10000000, expected: "₹1,00,000.00" },
    { paise: -200000, expected: "-₹2,000.00" },
  ])("formats $paise paise as $expected", ({ paise, expected }) => {
    expect(formatINR(paise)).toBe(expected);
  });

  it.each([
    { rupees: 0, paise: 0 },
    { rupees: 12.34, paise: 1234 },
    { rupees: 8500, paise: 850000 },
    { rupees: 19.999, paise: 2000 },
  ])("converts $rupees rupees to $paise paise", ({ rupees, paise }) => {
    expect(rupeesToPaise(rupees)).toBe(paise);
  });

  it.each([
    { input: "5000", expected: 500000 },
    { input: "₹12,500.50", expected: 1250050 },
    { input: " 850.5 ", expected: 85050 },
    { input: "-100.25", expected: -10025 },
  ])("parses INR input '$input' to $expected paise", ({ input, expected }) => {
    expect(parseINRInput(input)).toBe(expected);
  });

  it("converts paise to rupees at the edge", () => {
    expect(paiseToRupees(1250050)).toBe(12500.5);
  });

  it("rejects non-integer paise and invalid inputs", () => {
    expect(() => formatINR(12.5)).toThrow();
    expect(() => formatINR(Number.NaN)).toThrow();
    expect(() => rupeesToPaise(Number.POSITIVE_INFINITY)).toThrow();
    expect(() => parseINRInput("12.345")).toThrow();
    expect(() => parseINRInput("abc")).toThrow();
  });
});
