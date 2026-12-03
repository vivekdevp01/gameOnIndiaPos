// Recurring-window maths for price schedules.
//
// A recurring rule is: "on these weekdays, from START to END (wall-clock time
// at the branch's time zone)". The weekday is the day the window STARTS on.
// If END is not later than START the window runs overnight and ends on the
// following day - e.g. Friday 22:00 -> 02:00 starts Friday night and ends
// Saturday 02:00. That is what makes "same day" vs "next day" explicit.

import {
  YMD,
  addDaysYMD,
  compareYMD,
  parseYMD,
  zonedParts,
  zonedTimeToUtc,
} from "./tz";

export interface RecurringSpec {
  daysOfWeek: number[]; // 0 = Monday ... 6 = Sunday (day the window starts)
  startTime: string; // "HH:MM" or "HH:MM:SS"
  endTime: string;
  validFrom?: string | null; // "YYYY-MM-DD" in the schedule's time zone
  validUntil?: string | null;
  timezone: string;
}

export interface ScheduleWindow {
  start: Date;
  end: Date;
  startDay: YMD;
  crossesMidnight: boolean;
}

export function toMinutes(t: string): number {
  const [h, m] = String(t).split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** "17:00:00" -> "17:00" */
export function normalizeTime(t: string | null | undefined): string {
  return String(t ?? "").slice(0, 5);
}

/** End is not later than start -> the window finishes the next day. */
export function crossesMidnight(startTime: string, endTime: string): boolean {
  return toMinutes(endTime) <= toMinutes(startTime);
}

/**
 * Every window of `spec` whose start day falls in [today-1 .. today+days],
 * where "today" is the day of `from` in the spec's time zone. Starting one
 * day back catches an overnight window that began yesterday and is still
 * running now.
 */
export function windowsFrom(
  spec: RecurringSpec,
  from: Date,
  days: number,
): ScheduleWindow[] {
  const tz = spec.timezone;
  const startM = toMinutes(spec.startTime);
  const endM = toMinutes(spec.endTime);
  const overnight = endM <= startM;
  const t = zonedParts(from, tz);
  const today: YMD = { year: t.year, month: t.month, day: t.day };
  const vf = parseYMD(spec.validFrom);
  const vu = parseYMD(spec.validUntil);
  const out: ScheduleWindow[] = [];

  for (let offset = -1; offset <= days; offset++) {
    const day = addDaysYMD(today, offset);
    if (!spec.daysOfWeek.includes(day.weekday)) continue;
    if (vf && compareYMD(day, vf) < 0) continue;
    if (vu && compareYMD(day, vu) > 0) continue;
    const start = zonedTimeToUtc(
      day.year,
      day.month,
      day.day,
      Math.floor(startM / 60),
      startM % 60,
      tz,
    );
    const endDay = overnight ? addDaysYMD(day, 1) : day;
    const end = zonedTimeToUtc(
      endDay.year,
      endDay.month,
      endDay.day,
      Math.floor(endM / 60),
      endM % 60,
      tz,
    );
    out.push({
      start,
      end,
      startDay: { year: day.year, month: day.month, day: day.day },
      crossesMidnight: overnight,
    });
  }
  return out;
}

/** The window running at `now`, if any. */
export function activeWindowAt(
  spec: RecurringSpec,
  now: Date,
): ScheduleWindow | null {
  return (
    windowsFrom(spec, now, 1).find(
      (w) =>
        w.start.getTime() <= now.getTime() && now.getTime() < w.end.getTime(),
    ) ?? null
  );
}

export function isInsideWindow(spec: RecurringSpec, now: Date): boolean {
  return activeWindowAt(spec, now) !== null;
}

/**
 * The next moment something has to happen: "apply" at a window's start (when
 * outside a window) or "revert" at its end (when inside one). null when the
 * rule has no windows left (its validUntil date has passed).
 */
export function nextBoundary(
  spec: RecurringSpec,
  now: Date,
): { at: Date; action: "apply" | "revert" } | null {
  // A rule that only starts in the future: look from its first valid day.
  let ref = now;
  const vf = parseYMD(spec.validFrom);
  if (vf) {
    const firstDay = zonedTimeToUtc(
      vf.year,
      vf.month,
      vf.day,
      0,
      0,
      spec.timezone,
    );
    if (firstDay.getTime() > now.getTime()) ref = firstDay;
  }
  const windows = windowsFrom(spec, ref, 9);
  for (const w of windows) {
    if (now.getTime() < w.end.getTime()) {
      return w.start.getTime() > now.getTime()
        ? { at: w.start, action: "apply" }
        : { at: w.end, action: "revert" };
    }
  }
  return null;
}

/** The next `count` windows that have not finished yet (for previews). */
export function upcomingWindows(
  spec: RecurringSpec,
  now: Date,
  count: number,
): ScheduleWindow[] {
  let ref = now;
  const vf = parseYMD(spec.validFrom);
  if (vf) {
    const firstDay = zonedTimeToUtc(
      vf.year,
      vf.month,
      vf.day,
      0,
      0,
      spec.timezone,
    );
    if (firstDay.getTime() > now.getTime()) ref = firstDay;
  }
  return windowsFrom(spec, ref, 70)
    .filter((w) => w.end.getTime() > now.getTime())
    .slice(0, count);
}

/** Do two recurring rules ever run at the same time (next ~8 weeks)? */
export function recurringOverlaps(
  a: RecurringSpec,
  b: RecurringSpec,
  now: Date,
): boolean {
  const wa = upcomingWindows(a, now, 60);
  const wb = upcomingWindows(b, now, 60);
  for (const x of wa) {
    for (const y of wb) {
      if (x.start < y.end && y.start < x.end) return true;
    }
  }
  return false;
}
