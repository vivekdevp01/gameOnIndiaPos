// Pricing + plain-English description for price schedules.
// Shared by the preview endpoint, the live apply/revert and the list screen,
// so what you PREVIEW is exactly what will be applied.

import {
  applyPercentOff,
  deriveVipPrice,
  isActivePercent,
  samePrice,
} from "./vipPrice";
import { zoneLabel, parseYMD } from "./tz";
import { crossesMidnight, normalizeTime } from "./scheduleWindow";

export type DiscountType = "fixed" | "percent";
export type VipMode = "none" | "follow" | "same_percent" | "fixed";

export interface PricingSpec {
  discountType?: DiscountType | null;
  discountPercent?: string | number | null;
  newPrice?: string | number | null;
  newVipPrice?: string | number | null;
  vipMode?: VipMode | null;
}

/** Old rows have no vipMode: a stored newVipPrice meant "set VIP to this". */
export function resolveVipMode(s: PricingSpec): VipMode {
  if (s.vipMode) return s.vipMode;
  return s.newVipPrice != null ? "fixed" : "none";
}

export function resolveDiscountType(s: PricingSpec): DiscountType {
  return s.discountType === "percent" ? "percent" : "fixed";
}

export interface PriceResult {
  /** new regular price, or null when the schedule leaves it alone */
  price: string | null;
  /** new VIP price, or null when the schedule leaves it alone */
  vipPrice: string | null;
  /** why VIP was not touched on this device (shown in the preview) */
  vipNote?: string;
}

/**
 * What a schedule does to ONE device, given the device's current prices and the
 * branch's VIP discount %. Pure function - no database access.
 */
export function computeScheduledPrices(
  s: PricingSpec,
  device: { price: string | number; vipPrice: string | number | null },
  branchVipPercent: string | number | null | undefined,
): PriceResult {
  const type = resolveDiscountType(s);
  const mode = resolveVipMode(s);
  const pct = Number(s.discountPercent);

  let price: string | null = null;
  if (type === "percent") {
    if (isActivePercent(pct) || pct === 100) {
      price = applyPercentOff(device.price, pct).toFixed(2);
    }
  } else if (s.newPrice != null) {
    price = Number(s.newPrice).toFixed(2);
  }

  let vipPrice: string | null = null;
  let vipNote: string | undefined;
  const hasVip = device.vipPrice != null;
  if (mode !== "none") {
    if (!hasVip) {
      vipNote = "No VIP price on this device";
    } else if (mode === "fixed") {
      if (s.newVipPrice != null) vipPrice = Number(s.newVipPrice).toFixed(2);
    } else if (mode === "same_percent") {
      if (type === "percent" && pct > 0) {
        vipPrice = applyPercentOff(device.vipPrice as string, pct).toFixed(2);
      }
    } else if (mode === "follow") {
      if (!isActivePercent(branchVipPercent)) {
        vipNote = "Branch VIP discount is not set";
      } else {
        const base = price ?? String(device.price);
        vipPrice = deriveVipPrice(base, branchVipPercent);
      }
    }
  }

  // Never report a "change" that is not one.
  if (price != null && samePrice(price, device.price)) price = null;
  if (vipPrice != null && samePrice(vipPrice, device.vipPrice)) vipPrice = null;
  return { price, vipPrice, vipNote };
}

// ---------------------------------------------------------------------------
// Plain-English description
// ---------------------------------------------------------------------------

const DAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export function formatTime12(t: string): string {
  const [hStr, mStr] = normalizeTime(t).split(":");
  let h = Number(hStr);
  const m = Number(mStr);
  const suffix = h >= 12 ? "PM" : "AM";
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function describeDays(days: number[]): string {
  const sorted = [...new Set(days)].sort((a, b) => a - b);
  if (sorted.length === 0) return "No days selected";
  if (sorted.length === 7) return "Every day";
  if (sorted.length === 1) return `Every ${DAY_NAMES[sorted[0]]}`;
  const consecutive = sorted.every(
    (d, i) => i === 0 || d === sorted[i - 1] + 1,
  );
  if (consecutive && sorted.length >= 3) {
    return `Every ${DAY_NAMES[sorted[0]]} to ${DAY_NAMES[sorted[sorted.length - 1]]}`;
  }
  const names = sorted.map((d) => DAY_NAMES[d]);
  const last = names.pop();
  return `Every ${names.join(", ")} and ${last}`;
}

function money(v: string | number | null | undefined): string {
  const n = Number(v);
  if (!Number.isFinite(n)) return "-";
  return `₹${Number.isInteger(n) ? n : n.toFixed(2)}`;
}

function pctText(v: string | number | null | undefined): string {
  const n = Number(v);
  return `${Number.isInteger(n) ? n : n.toFixed(2)}%`;
}

function fmtInstant(d: Date | string, tz: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: tz,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(new Date(d))
    .replace(/\bam\b/, "AM")
    .replace(/\bpm\b/, "PM");
}

function fmtDateOnly(ymd: string): string {
  const p = parseYMD(ymd);
  if (!p) return ymd;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(Date.UTC(p.year, p.month - 1, p.day)));
}

export interface DescribeInput extends PricingSpec {
  ruleType: "one_off" | "recurring";
  daysOfWeek?: number[] | null;
  startTime?: string | null;
  endTime?: string | null;
  effectiveAt?: Date | string | null;
  revertAt?: Date | string | null;
  validFrom?: string | null;
  validUntil?: string | null;
  timezone: string;
}

export function describeSchedule(
  s: DescribeInput,
  branchVipPercent?: string | number | null,
): { when: string; what: string; vip: string; full: string } {
  const zone = zoneLabel(s.timezone);

  let when: string;
  if (s.ruleType === "one_off") {
    when = s.effectiveAt
      ? `On ${fmtInstant(s.effectiveAt, s.timezone)} (${zone})`
      : "One time";
    when += s.revertAt
      ? `, returns to normal at ${fmtInstant(s.revertAt, s.timezone)}`
      : ", stays until you change it again";
  } else {
    const st = normalizeTime(s.startTime);
    const en = normalizeTime(s.endTime);
    const overnight = crossesMidnight(st, en);
    when = `${describeDays(s.daysOfWeek || [])}, ${formatTime12(st)} to ${formatTime12(en)}${
      overnight ? " the next day" : ""
    } (${zone})`;
    if (s.validFrom && s.validUntil) {
      when += `, only from ${fmtDateOnly(s.validFrom)} to ${fmtDateOnly(s.validUntil)}`;
    } else if (s.validFrom) {
      when += `, starting ${fmtDateOnly(s.validFrom)}`;
    } else if (s.validUntil) {
      when += `, until ${fmtDateOnly(s.validUntil)}`;
    }
  }

  const type = resolveDiscountType(s);
  let what = "";
  if (type === "percent") {
    what = `${pctText(s.discountPercent)} off the regular price`;
  } else if (s.newPrice != null) {
    what = `Regular price set to ${money(s.newPrice)}`;
  }

  const mode = resolveVipMode(s);
  let vip: string;
  if (mode === "follow") {
    vip = isActivePercent(branchVipPercent)
      ? `VIP price follows the branch VIP discount (${pctText(branchVipPercent)} off the new price)`
      : "VIP price follows the branch VIP discount";
  } else if (mode === "same_percent") {
    vip = `VIP price also ${pctText(s.discountPercent)} off`;
  } else if (mode === "fixed" && s.newVipPrice != null) {
    vip = `VIP price set to ${money(s.newVipPrice)}`;
  } else {
    vip = "VIP prices unchanged";
  }

  const parts = [what, vip].filter(Boolean).join(". ");
  return { when, what, vip, full: `${when}: ${parts}.` };
}
