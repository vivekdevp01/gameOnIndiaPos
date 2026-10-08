// // // src/utils/date.util.ts
// // //
// // // Phase D1 - a single, shared source for "what IST calendar day does
// // // this date string mean". Before this, the same bug was independently
// // // written (or missing) in a dozen different files:
// // // `new Date("YYYY-MM-DDT00:00:00")` with no UTC offset is parsed in
// // // whatever timezone the SERVER happens to run in - UTC on Railway,
// // // not IST - which silently shifts every "day" by 5 hours 30 minutes.
// // // A transaction at 12:15 AM IST would land in YESTERDAY's report; a
// // // transaction at 11:45 PM IST could land in TOMORROW's. The business
// // // closes at 10pm, so this mostly went unnoticed - but it was never
// // // correct, and the late-evening hours are exactly when it matters
// // // most (closing time rush, last recharges of the day).
// // //
// // // Every function here is a pure, stateless date computation - no DB
// // // access, safe to import anywhere.

// // // "Today", as an IST calendar date string (YYYY-MM-DD) - e.g. for
// // // defaulting a report's date range to "today" when the caller didn't
// // // specify one.
// // export function istTodayISO(): string {
// //   return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
// // }

// // // The exact instant IST midnight starts for a given calendar date -
// // // the correct way to build a ">= start of day" filter.
// // export function istStart(dateStr: string): Date {
// //   return new Date(`${dateStr}T00:00:00.000+05:30`);
// // }

// // // The exact instant IST midnight ends (23:59:59.999) for a given
// // // calendar date - the correct way to build a "<= end of day" filter.
// // export function istEnd(dateStr: string): Date {
// //   return new Date(`${dateStr}T23:59:59.999+05:30`);
// // }

// // // Convenience for the common "one day, or a startDate..endDate range"
// // // case - istDayBounds("2026-10-05") covers just that day;
// // // istDayBounds("2026-10-01", "2026-10-07") covers that whole week.
// // export function istDayBounds(
// //   startDateStr: string,
// //   endDateStr?: string,
// // ): { start: Date; end: Date } {
// //   return {
// //     start: istStart(startDateStr),
// //     end: istEnd(endDateStr ?? startDateStr),
// //   };
// // }

// // // The IST calendar-date label for an arbitrary Date/timestamp - e.g.
// // // turning a stored UTC createdAt back into "which IST day was this
// // // actually on" for display.
// // export function istDateLabel(d: Date): string {
// //   return d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
// // }

// // src/utils/date.util.ts
// //
// // Phase D1 - a single, shared source for "what IST calendar day does
// // this date string mean". Before this, the same bug was independently
// // written (or missing) in a dozen different files:
// // `new Date("YYYY-MM-DDT00:00:00")` with no UTC offset is parsed in
// // whatever timezone the SERVER happens to run in - UTC on Railway,
// // not IST - which silently shifts every "day" by 5 hours 30 minutes.
// // A transaction at 12:15 AM IST would land in YESTERDAY's report; a
// // transaction at 11:45 PM IST could land in TOMORROW's. The business
// // closes at 10pm, so this mostly went unnoticed - but it was never
// // correct, and the late-evening hours are exactly when it matters
// // most (closing time rush, last recharges of the day).
// //
// // Every function here is a pure, stateless date computation - no DB
// // access, safe to import anywhere.

// // "Today", as an IST calendar date string (YYYY-MM-DD) - e.g. for
// // defaulting a report's date range to "today" when the caller didn't
// // specify one.
// export function istTodayISO(): string {
//   return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
// }

// // The exact instant IST midnight starts for a given calendar date -
// // the correct way to build a ">= start of day" filter.
// export function istStart(dateStr: string): Date {
//   return new Date(`${dateStr}T00:00:00.000+05:30`);
// }

// // The exact instant IST midnight ends (23:59:59.999) for a given
// // calendar date - the correct way to build a "<= end of day" filter.
// export function istEnd(dateStr: string): Date {
//   return new Date(`${dateStr}T23:59:59.999+05:30`);
// }

// // Convenience for the common "one day, or a startDate..endDate range"
// // case - istDayBounds("2026-10-05") covers just that day;
// // istDayBounds("2026-10-01", "2026-10-07") covers that whole week.
// export function istDayBounds(
//   startDateStr: string,
//   endDateStr?: string,
// ): { start: Date; end: Date } {
//   return {
//     start: istStart(startDateStr),
//     end: istEnd(endDateStr ?? startDateStr),
//   };
// }

// // The IST calendar-date label for an arbitrary Date/timestamp - e.g.
// // turning a stored UTC createdAt back into "which IST day was this
// // actually on" for display.
// export function istDateLabel(d: Date): string {
//   return d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
// }

// // FIXED - the same class of bug this whole file exists to stop,
// // just hitting the HOUR instead of the DAY: `date.getHours()` reads
// // the hour in the SERVER's own timezone (UTC on Railway), not IST,
// // so every transaction's hour was silently shifted back by 5h30m
// // (a 9:15 PM IST sale was bucketed as 3 PM; anything from 12:00 AM
// // to 5:29 AM IST even rolled onto the WRONG calendar day's hour-0-4
// // buckets). getPeakHoursReport (report.service.ts) is the one place
// // that actually buckets by hour-of-day - this is its correct
// // equivalent of `.getHours()`.
// export function istHour(d: Date): number {
//   return (
//     Number(
//       new Intl.DateTimeFormat("en-GB", {
//         timeZone: "Asia/Kolkata",
//         hour: "numeric",
//         hour12: false,
//       }).format(d),
//     ) % 24
//   ); // Intl's hour12:false can return "24" for midnight - normalize to 0
// }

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

// FIXED - the same class of bug this whole file exists to stop,
// just hitting the HOUR instead of the DAY: `date.getHours()` reads
// the hour in the SERVER's own timezone (UTC on Railway), not IST,
// so every transaction's hour was silently shifted back by 5h30m
// (a 9:15 PM IST sale was bucketed as 3 PM; anything from 12:00 AM
// to 5:29 AM IST even rolled onto the WRONG calendar day's hour-0-4
// buckets). getPeakHoursReport (report.service.ts) is the one place
// that actually buckets by hour-of-day - this is its correct
// equivalent of `.getHours()`.
export function istHour(d: Date): number {
  return (
    Number(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        hour: "numeric",
        hour12: false,
      }).format(d),
    ) % 24
  ); // Intl's hour12:false can return "24" for midnight - normalize to 0
}

// FIXED - the same bug as istHour above, one level up: `date.getDay()`
// also reads in the SERVER's timezone (UTC on Railway), not IST. A
// transaction at, say, 1 AM IST Tuesday is 7:30 PM UTC MONDAY - UTC's
// getDay() would call that Monday, when the person ringing it up
// experienced it as Tuesday. getPeakHoursReport's day-of-week
// breakdown (report.service.ts) is the one place this mattered.
// Derived from istDateLabel rather than its own Intl call, so there
// is exactly one place ("what IST calendar date is this instant")
// this and istDateLabel both build on.
export function istDayOfWeek(d: Date): number {
  // The label is a plain YYYY-MM-DD IST calendar date with no time-of-
  // day component left to be misread - parsing it as UTC midnight and
  // reading getUTCDay() back off it is just extracting the weekday of
  // that calendar date, not a second timezone conversion.
  return new Date(`${istDateLabel(d)}T00:00:00Z`).getUTCDay();
}
