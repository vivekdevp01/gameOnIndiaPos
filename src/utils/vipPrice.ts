// VIP price maths - the ONE place a "VIP discount %" is turned into a rupee
// amount, so Manage Device, "Apply to all devices" and the scheduler can
// never disagree by a paisa.

/** Rounds to 2 decimals using integer paise (avoids 0.1 + 0.2 style drift). */
export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** A percent is "on" only when it is a real number strictly between 0 and 100. */
export function isActivePercent(p: unknown): p is number {
  const n = Number(p);
  return (
    p !== null &&
    p !== undefined &&
    p !== "" &&
    Number.isFinite(n) &&
    n > 0 &&
    n < 100
  );
}

/** price after `percent` off, 2 decimals, never negative. */
export function applyPercentOff(
  price: number | string,
  percent: number,
): number {
  const base = Number(price);
  if (!Number.isFinite(base)) return 0;
  // Work in whole paise so 19.99 at 50% off is exactly 10.00, not 9.99.
  const paise = Math.round(base * 100);
  return Math.max(0, Math.round((paise * (100 - percent)) / 100) / 100);
}

/**
 * VIP price derived from a regular price and a branch VIP discount percent.
 * Returns null when the percent is blank / 0 (= VIP switched off).
 */
export function deriveVipPrice(
  regularPrice: number | string,
  vipPercent: number | string | null | undefined,
): string | null {
  if (!isActivePercent(vipPercent)) return null;
  return applyPercentOff(regularPrice, Number(vipPercent)).toFixed(2);
}

/** Decimal-safe equality for values that come back from MySQL as strings. */
export function samePrice(
  a: number | string | null | undefined,
  b: number | string | null | undefined,
): boolean {
  if (a == null || b == null) return a == null && b == null;
  return Math.abs(Number(a) - Number(b)) < 0.005;
}
