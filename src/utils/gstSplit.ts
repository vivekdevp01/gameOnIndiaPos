/**
 * GST that is already INSIDE an amount (inclusive pricing), split 50/50 into
 * CGST and SGST. Works in whole paise so nothing drifts, and
 * taxable + cgst + sgst always equals the amount exactly.
 *
 *   amount 1180.00 at 18%  ->  taxable 1000.00, CGST 90.00, SGST 90.00
 *
 * If the GST in paise is odd, the extra paisa goes to SGST (CGST is rounded down).
 */
export interface GstSplitPaise {
  gross: number;
  taxable: number;
  cgst: number;
  sgst: number;
}

export function splitInclusiveGst(
  grossPaise: number,
  ratePercent: number,
): GstSplitPaise {
  const gross = Math.round(Number(grossPaise) || 0);
  const rate = Number(ratePercent) || 0;
  if (gross === 0 || rate <= 0) {
    return { gross, taxable: gross, cgst: 0, sgst: 0 };
  }
  // tax part of an inclusive amount = gross * rate / (100 + rate)
  const tax = Math.round((gross * rate) / (100 + rate));
  const cgst = Math.floor(tax / 2);
  const sgst = tax - cgst;
  return { gross, taxable: gross - tax, cgst, sgst };
}

export const paiseToMoney = (p: number): string => (p / 100).toFixed(2);
