// Small, dependency-free time-zone helpers.
//
// Why this exists: the server (Railway) runs in UTC, so Date#getHours() /
// Date#getDay() / Date#setHours() give UTC wall-clock values. A recurring
// "6:00 PM" price rule must mean 6:00 PM *at the business* (the tenant's
// time zone, Asia/Kolkata by default), not 6:00 PM UTC. Everything that
// needs "what time is it at the branch" goes through these helpers.

export const DEFAULT_TIME_ZONE = "Asia/Kolkata";

export function serverTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export function isValidTimeZone(tz: string | null | undefined): boolean {
  if (!tz) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export interface ZonedParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  hour: number; // 0-23
  minute: number;
  second: number;
  /** 0 = Monday ... 6 = Sunday (same convention as price_schedules.days_of_week) */
  weekday: number;
}

const WEEKDAY_INDEX: Record<string, number> = {
  Mon: 0,
  Tue: 1,
  Wed: 2,
  Thu: 3,
  Fri: 4,
  Sat: 5,
  Sun: 6,
};

const formatterCache = new Map<string, Intl.DateTimeFormat>();

function formatterFor(tz: string): Intl.DateTimeFormat {
  let f = formatterCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      weekday: "short",
    });
    formatterCache.set(tz, f);
  }
  return f;
}

export function zonedParts(date: Date, tz: string): ZonedParts {
  const parts = formatterFor(tz).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    hour: Number(get("hour")) % 24,
    minute: Number(get("minute")),
    second: Number(get("second")),
    weekday: WEEKDAY_INDEX[get("weekday")] ?? 0,
  };
}

// Offset (ms) of `tz` from UTC at the instant `atMs` (positive = ahead of UTC).
function offsetMs(atMs: number, tz: string): number {
  const p = zonedParts(new Date(atMs), tz);
  const asUtc = Date.UTC(
    p.year,
    p.month - 1,
    p.day,
    p.hour,
    p.minute,
    p.second,
  );
  return asUtc - Math.floor(atMs / 1000) * 1000;
}

/** The UTC instant at which the wall clock in `tz` reads y-m-d h:mi. */
export function zonedTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  tz: string,
): Date {
  const guess = Date.UTC(year, month - 1, day, hour, minute, 0);
  const firstOffset = offsetMs(guess, tz);
  let utc = guess - firstOffset;
  const secondOffset = offsetMs(utc, tz);
  if (secondOffset !== firstOffset) utc = guess - secondOffset;
  return new Date(utc);
}

export interface YMD {
  year: number;
  month: number;
  day: number;
}

export function addDaysYMD(base: YMD, days: number): YMD & { weekday: number } {
  const d = new Date(Date.UTC(base.year, base.month - 1, base.day + days));
  const js = d.getUTCDay(); // 0 = Sunday
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    weekday: js === 0 ? 6 : js - 1,
  };
}

export function ymdToString(v: YMD): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${v.year}-${p(v.month)}-${p(v.day)}`;
}

export function parseYMD(s: string | null | undefined): YMD | null {
  if (!s) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s));
  if (!m) return null;
  return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
}

export function compareYMD(a: YMD, b: YMD): number {
  return (
    a.year * 10000 +
    a.month * 100 +
    a.day -
    (b.year * 10000 + b.month * 100 + b.day)
  );
}

/** Short label for a zone, e.g. "IST" for Asia/Kolkata. */
export function zoneLabel(tz: string): string {
  if (tz === "Asia/Kolkata" || tz === "Asia/Calcutta") return "IST";
  if (tz === "UTC" || tz === "Etc/UTC") return "UTC";
  return tz;
}
