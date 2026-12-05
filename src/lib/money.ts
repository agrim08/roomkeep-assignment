const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function assertSafeIntegerPaise(paise: number): void {
  if (!Number.isSafeInteger(paise)) {
    throw new Error(`Money amount must be a safe integer in paise, received: ${paise}`);
  }
}

/**
 * Formats integer paise as INR currency (e.g., 1250000 -> "₹12,500.00").
 */
export function formatINR(paise: number): string {
  assertSafeIntegerPaise(paise);
  return inrFormatter.format(paise / 100);
}

/**
 * Converts integer paise to numeric rupees for display/export edges only.
 */
export function paiseToRupees(paise: number): number {
  assertSafeIntegerPaise(paise);
  return paise / 100;
}

/**
 * Converts a finite rupee amount to integer paise (rounded half-away-from-zero).
 */
export function rupeesToPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) {
    throw new Error(`Rupee amount must be a finite number, received: ${rupees}`);
  }
  const paise = Math.round(rupees * 100);
  assertSafeIntegerPaise(paise);
  return paise;
}

/**
 * Parses a user-entered INR string (e.g., "12,500.50" or "₹500") into integer paise.
 */
export function parseINRInput(input: string): number {
  const cleaned = input.trim().replace(/[₹,\s]/g, "");
  if (!/^-?\d+(\.\d{1,2})?$/.test(cleaned)) {
    throw new Error(`Invalid INR amount: "${input}"`);
  }
  const negative = cleaned.startsWith("-");
  const unsigned = negative ? cleaned.slice(1) : cleaned;
  const [wholePart, fracPart = ""] = unsigned.split(".");
  const paise = Number(wholePart) * 100 + Number(fracPart.padEnd(2, "0"));
  const signed = negative ? -paise : paise;
  assertSafeIntegerPaise(signed);
  return signed;
}
