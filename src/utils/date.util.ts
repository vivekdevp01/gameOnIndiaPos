// src/utils/date.util.ts
//
// Phase D1 - a single, shared source for "what IST calendar day does
// this date string mean". Before this, the same bug was independently
// written (or missing) in a dozen different files:
// `new Date("YYYY-MM-DDT00:00:00")` with no UTC offset is parsed in
// whatever timezone the SERVER happens to run in - UTC on Railway,
// not IST - which silently shifts every "day" by 5 hours 30 minutes.
// A transaction at 12:15 AM IST would land in YESTERDAY's report; a
// transaction at 11:45 PM IST could land in TOMORROW's. The business
// closes at 10pm, so this mostly went unnoticed - but it was never
// correct, and the late-evening hours are exactly when it matters
// most (closing time rush, last recharges of the day).
//
// Every function here is a pure, stateless date computation - no DB
// access, safe to import anywhere.

// "Today", as an IST calendar date string (YYYY-MM-DD) - e.g. for
// defaulting a report's date range to "today" when the caller didn't
// specify one.
export function istTodayISO(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

// The exact instant IST midnight starts for a given calendar date -
// the correct way to build a ">= start of day" filter.
export function istStart(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000+05:30`);
}

// The exact instant IST midnight ends (23:59:59.999) for a given
// calendar date - the correct way to build a "<= end of day" filter.
export function istEnd(dateStr: string): Date {
  return new Date(`${dateStr}T23:59:59.999+05:30`);
}

// Convenience for the common "one day, or a startDate..endDate range"
// case - istDayBounds("2026-10-05") covers just that day;
// istDayBounds("2026-10-01", "2026-10-07") covers that whole week.
export function istDayBounds(
  startDateStr: string,
  endDateStr?: string,
): { start: Date; end: Date } {
  return {
    start: istStart(startDateStr),
    end: istEnd(endDateStr ?? startDateStr),
  };
}

// The IST calendar-date label for an arbitrary Date/timestamp - e.g.
// turning a stored UTC createdAt back into "which IST day was this
// actually on" for display.
export function istDateLabel(d: Date): string {
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}
