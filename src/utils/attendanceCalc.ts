// /**
//  * Attendance rules in one place (pure functions - no database).
//  *
//  *  - which statuses exist and which of them are PAID
//  *  - the per-branch settings (which features are switched on)
//  *  - the automatic WEEK OFF / HOLIDAY rule
//  *  - late / early-exit / worked-hours / overtime from in & out times
//  *  - the summary (counts + payable days) used by the register, the reports
//  *    and the employee profile, so every screen and every export agrees
//  *
//  * Dates are plain "YYYY-MM-DD" strings (the shop's calendar day), times are
//  * "HH:mm" or "HH:mm:ss" strings in the shop's local time. Nothing here uses
//  * the server's time zone, except istToday() which asks for India time.
//  */

// export const ATTENDANCE_STATUS_LIST = [
//   "present",
//   "half_day",
//   "absent",
//   "week_off",
//   "holiday",
//   "paid_leave",
//   "sick_leave",
//   "casual_leave",
// ] as const;
// export type AttStatus = (typeof ATTENDANCE_STATUS_LIST)[number];

// export const LEAVE_STATUSES: AttStatus[] = [
//   "paid_leave",
//   "sick_leave",
//   "casual_leave",
// ];

// export const STATUS_LABEL: Record<AttStatus, string> = {
//   present: "Present",
//   half_day: "Half Day",
//   absent: "Absent",
//   week_off: "Week Off",
//   holiday: "Holiday",
//   paid_leave: "Paid Leave",
//   sick_leave: "Sick Leave",
//   casual_leave: "Casual Leave",
// };

// /** Short codes used in the monthly register grid (like the paper/Excel sheet). */
// export const STATUS_CODE: Record<AttStatus, string> = {
//   present: "P",
//   half_day: "HD",
//   absent: "A",
//   week_off: "WO",
//   holiday: "H",
//   paid_leave: "PL",
//   sick_leave: "SL",
//   casual_leave: "CL",
// };

// export interface AttendanceFeatures {
//   /** Week Off status + the automatic weekly-off rule. */
//   weekOff: boolean;
//   /** Public / company holidays calendar. */
//   holidays: boolean;
//   /** Paid / Sick / Casual leave statuses. */
//   leaves: boolean;
//   /** In / Out time columns (and late / early-exit). */
//   inOutTime: boolean;
//   /** Shifts (start, end, grace) - needed for late / early-exit. */
//   shifts: boolean;
//   /** Hours worked + overtime fields. */
//   hoursOvertime: boolean;
//   /** Remarks / notes on each day. */
//   remarks: boolean;
// }

// export interface AttendanceConfig {
//   features: AttendanceFeatures;
//   /** Fill the weekly off automatically for employees who have one set. */
//   autoWeekOff: boolean;
//   /** Week Off counts as a paid day in "payable days". */
//   weekOffPaid: boolean;
//   /** Holiday counts as a paid day in "payable days". */
//   holidayPaid: boolean;
//   /** Overtime hours = time after shift end (when in/out time + shift exist). */
//   autoOvertime: boolean;
// }

// export const DEFAULT_CONFIG: AttendanceConfig = {
//   features: {
//     weekOff: true,
//     // Off by default so the screen stays simple: Present / Half Day /
//     // Week Off / Absent. The manager switches the rest on in
//     // Attendance > Settings.
//     holidays: false,
//     leaves: false,
//     inOutTime: false,
//     shifts: false,
//     hoursOvertime: true,
//     remarks: true,
//   },
//   autoWeekOff: true,
//   weekOffPaid: true,
//   holidayPaid: true,
//   autoOvertime: true,
// };

// const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);

// /** Merge a stored / partial config over the defaults; unknown keys dropped. */
// export function mergeConfig(...parts: any[]): AttendanceConfig {
//   let cfg: AttendanceConfig = {
//     ...DEFAULT_CONFIG,
//     features: { ...DEFAULT_CONFIG.features },
//   };
//   for (const p of parts) {
//     if (!p || typeof p !== "object") continue;
//     const f = p.features && typeof p.features === "object" ? p.features : {};
//     cfg = {
//       features: {
//         weekOff: bool(f.weekOff, cfg.features.weekOff),
//         holidays: bool(f.holidays, cfg.features.holidays),
//         leaves: bool(f.leaves, cfg.features.leaves),
//         inOutTime: bool(f.inOutTime, cfg.features.inOutTime),
//         shifts: bool(f.shifts, cfg.features.shifts),
//         hoursOvertime: bool(f.hoursOvertime, cfg.features.hoursOvertime),
//         remarks: bool(f.remarks, cfg.features.remarks),
//       },
//       autoWeekOff: bool(p.autoWeekOff, cfg.autoWeekOff),
//       weekOffPaid: bool(p.weekOffPaid, cfg.weekOffPaid),
//       holidayPaid: bool(p.holidayPaid, cfg.holidayPaid),
//       autoOvertime: bool(p.autoOvertime, cfg.autoOvertime),
//     };
//   }
//   return cfg;
// }

// /* ---------------------------------------------------------------- dates */

// const IST_FMT = new Intl.DateTimeFormat("en-CA", {
//   timeZone: "Asia/Kolkata",
//   year: "numeric",
//   month: "2-digit",
//   day: "2-digit",
// });

// /** Today's calendar day in India, "YYYY-MM-DD". */
// export function istToday(now: Date = new Date()): string {
//   return IST_FMT.format(now);
// }

// export function isDateStr(s: unknown): s is string {
//   return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
// }

// function toUtc(date: string): Date {
//   const [y, m, d] = date.split("-").map(Number);
//   return new Date(Date.UTC(y, m - 1, d));
// }

// export function addDays(date: string, n: number): string {
//   const dt = toUtc(date);
//   dt.setUTCDate(dt.getUTCDate() + n);
//   return dt.toISOString().slice(0, 10);
// }

// /** Inclusive list of days between two dates. */
// export function eachDate(start: string, end: string): string[] {
//   const out: string[] = [];
//   if (start > end) return out;
//   let cur = start;
//   let guard = 0;
//   while (cur <= end && guard++ < 800) {
//     out.push(cur);
//     cur = addDays(cur, 1);
//   }
//   return out;
// }

// /** 0 = Sunday ... 6 = Saturday */
// export function dayOfWeek(date: string): number {
//   return toUtc(date).getUTCDay();
// }

// export function monthRange(year: number, month: number) {
//   const start = `${year}-${String(month).padStart(2, "0")}-01`;
//   const end = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
//   return { start, end };
// }

// /* ---------------------------------------------------------------- times */

// /** "HH:mm" or "HH:mm:ss" -> minutes since midnight (null when invalid). */
// export function timeToMin(t: string | null | undefined): number | null {
//   if (!t) return null;
//   const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(String(t).trim());
//   if (!m) return null;
//   const h = Number(m[1]);
//   const mi = Number(m[2]);
//   if (h > 23 || mi > 59) return null;
//   return h * 60 + mi;
// }

// /** Normalise to "HH:mm:ss" for the TIME column (null when invalid / empty). */
// export function normTime(t: string | null | undefined): string | null {
//   const mins = timeToMin(t);
//   if (mins == null) return null;
//   const h = String(Math.floor(mins / 60)).padStart(2, "0");
//   const m = String(mins % 60).padStart(2, "0");
//   return `${h}:${m}:00`;
// }

// export interface ShiftLike {
//   startTime: string;
//   endTime: string;
//   graceMinutes: number;
// }

// export interface TimeResult {
//   lateMinutes: number;
//   earlyExitMinutes: number;
//   /** worked hours worked out from in/out (null when either time is missing). */
//   workedHours: number | null;
//   /** overtime hours after the shift end (null when it can't be worked out). */
//   overtimeHours: number | null;
// }

// /**
//  * In/out time -> late, early exit, worked hours, overtime.
//  * A night shift (out earlier than in) rolls over midnight.
//  */
// export function computeTimes(
//   checkIn: string | null | undefined,
//   checkOut: string | null | undefined,
//   shift: ShiftLike | null,
// ): TimeResult {
//   const inM = timeToMin(checkIn);
//   const outM = timeToMin(checkOut);
//   const startM = shift ? timeToMin(shift.startTime) : null;
//   const endM = shift ? timeToMin(shift.endTime) : null;

//   let inAbs = inM;
//   let endAbs: number | null = null;
//   if (startM != null && endM != null) {
//     const night = endM < startM; // shift crosses midnight
//     endAbs = night ? endM + 1440 : endM;
//     // clocked in after midnight on a night shift
//     if (night && inM != null && inM < endM) inAbs = inM + 1440;
//   }

//   let late = 0;
//   if (inAbs != null && startM != null && shift) {
//     const diff = inAbs - startM;
//     late = diff > (shift.graceMinutes ?? 0) ? diff : 0;
//   }

//   let early = 0;
//   let worked: number | null = null;
//   let ot: number | null = null;
//   if (inAbs != null && outM != null) {
//     let outAbs = outM;
//     if (outAbs < inAbs) outAbs += 1440; // out is on the next day
//     worked = Math.round(((outAbs - inAbs) / 60) * 100) / 100;
//     if (endAbs != null) {
//       if (outAbs < endAbs) early = endAbs - outAbs;
//       else ot = Math.round(((outAbs - endAbs) / 60) * 100) / 100;
//     }
//   }
//   return {
//     lateMinutes: late,
//     earlyExitMinutes: early,
//     workedHours: worked,
//     overtimeHours: ot,
//   };
// }

// /* ------------------------------------------------------- day resolution */

// export interface DayRecord {
//   id?: string;
//   status: AttStatus;
//   source?: "manual" | "auto" | "device";
//   checkInTime?: string | null;
//   checkOutTime?: string | null;
//   lateMinutes?: number;
//   earlyExitMinutes?: number;
//   hoursWorked?: string | number | null;
//   overtimeHours?: string | number | null;
//   remarks?: string | null;
//   editRemarks?: string | null;
//   editedAt?: Date | string | null;
// }

// export type DayKind =
//   | "record" // saved in the database
//   | "virtual" // automatic week off / holiday not saved yet (today & future)
//   | "unmarked" // a past working day nobody marked
//   | "future" // not reached yet
//   | "before_joining";

// export interface ResolvedDay {
//   date: string;
//   kind: DayKind;
//   status: AttStatus | null;
//   source: "manual" | "auto" | "device" | null;
//   holidayName?: string | null;
//   record?: DayRecord | null;
// }

// export interface EmployeeRule {
//   dateOfJoining: string;
//   weeklyOffDays: number[] | null; // 0-6
//   weeklyOffFrom: string | null;
// }

// /** Is `date` an automatic week-off day for this employee? */
// export function isWeekOffDay(rule: EmployeeRule, date: string): boolean {
//   const days = rule.weeklyOffDays;
//   if (!days || days.length === 0) return false;
//   if (rule.weeklyOffFrom && date < rule.weeklyOffFrom) return false;
//   return days.includes(dayOfWeek(date));
// }

// /**
//  * What a single day is for one employee.
//  * Order: a saved record always wins; otherwise holiday, then week off;
//  * otherwise "unmarked" (past) or "future".
//  */
// export function resolveDay(args: {
//   date: string;
//   today: string;
//   rule: EmployeeRule;
//   record: DayRecord | null;
//   holidays: Map<string, string>; // date -> name
//   config: AttendanceConfig;
// }): ResolvedDay {
//   const { date, today, rule, record, holidays, config } = args;
//   if (record) {
//     return {
//       date,
//       kind: "record",
//       status: record.status,
//       source: record.source ?? "manual",
//       record,
//       holidayName: holidays.get(date) ?? null,
//     };
//   }
//   if (date < rule.dateOfJoining) {
//     return { date, kind: "before_joining", status: null, source: null };
//   }
//   if (config.features.holidays && holidays.has(date)) {
//     return {
//       date,
//       kind: "virtual",
//       status: "holiday",
//       source: "auto",
//       holidayName: holidays.get(date),
//     };
//   }
//   if (
//     config.features.weekOff &&
//     config.autoWeekOff &&
//     isWeekOffDay(rule, date)
//   ) {
//     return { date, kind: "virtual", status: "week_off", source: "auto" };
//   }
//   return {
//     date,
//     kind: date > today ? "future" : "unmarked",
//     status: null,
//     source: null,
//   };
// }

// /* -------------------------------------------------------------- summary */

// export interface AttendanceSummary {
//   /** days in the period that belong to the employee (after joining). */
//   totalDays: number;
//   /** days up to today that are counted. */
//   elapsedDays: number;
//   present: number;
//   halfDay: number;
//   absent: number;
//   weekOff: number;
//   holiday: number;
//   paidLeave: number;
//   sickLeave: number;
//   casualLeave: number;
//   /** past working days nobody marked. */
//   unmarked: number;
//   lateCount: number;
//   lateMinutes: number;
//   earlyExitCount: number;
//   earlyExitMinutes: number;
//   hoursWorked: number;
//   overtimeHours: number;
//   /** present + half-day/2 + paid leave types + (paid) week off & holidays */
//   payableDays: number;
//   /** days the employee was expected to work (elapsed - week off - holiday). */
//   workingDays: number;
//   /** present + half-day/2 as a share of workingDays (0-100). */
//   attendancePercent: number | null;
// }

// const num = (v: unknown) => {
//   const n = typeof v === "number" ? v : parseFloat(String(v ?? "0"));
//   return Number.isFinite(n) ? n : 0;
// };
// const r2 = (n: number) => Math.round(n * 100) / 100;

// export function emptySummary(): AttendanceSummary {
//   return {
//     totalDays: 0,
//     elapsedDays: 0,
//     present: 0,
//     halfDay: 0,
//     absent: 0,
//     weekOff: 0,
//     holiday: 0,
//     paidLeave: 0,
//     sickLeave: 0,
//     casualLeave: 0,
//     unmarked: 0,
//     lateCount: 0,
//     lateMinutes: 0,
//     earlyExitCount: 0,
//     earlyExitMinutes: 0,
//     hoursWorked: 0,
//     overtimeHours: 0,
//     payableDays: 0,
//     workingDays: 0,
//     attendancePercent: null,
//   };
// }

// /** Summary of resolved days. Only days up to `today` are counted. */
// export function summarize(
//   days: ResolvedDay[],
//   today: string,
//   config: AttendanceConfig,
// ): AttendanceSummary {
//   const s = emptySummary();
//   for (const d of days) {
//     if (d.kind === "before_joining") continue;
//     s.totalDays += 1;
//     if (d.date > today) continue;
//     s.elapsedDays += 1;
//     switch (d.status) {
//       case "present":
//         s.present += 1;
//         break;
//       case "half_day":
//         s.halfDay += 1;
//         break;
//       case "absent":
//         s.absent += 1;
//         break;
//       case "week_off":
//         s.weekOff += 1;
//         break;
//       case "holiday":
//         s.holiday += 1;
//         break;
//       case "paid_leave":
//         s.paidLeave += 1;
//         break;
//       case "sick_leave":
//         s.sickLeave += 1;
//         break;
//       case "casual_leave":
//         s.casualLeave += 1;
//         break;
//       default:
//         s.unmarked += 1;
//     }
//     const r = d.record;
//     if (r) {
//       if ((r.lateMinutes ?? 0) > 0) {
//         s.lateCount += 1;
//         s.lateMinutes += r.lateMinutes ?? 0;
//       }
//       if ((r.earlyExitMinutes ?? 0) > 0) {
//         s.earlyExitCount += 1;
//         s.earlyExitMinutes += r.earlyExitMinutes ?? 0;
//       }
//       s.hoursWorked += num(r.hoursWorked);
//       s.overtimeHours += num(r.overtimeHours);
//     }
//   }
//   s.hoursWorked = r2(s.hoursWorked);
//   s.overtimeHours = r2(s.overtimeHours);
//   s.payableDays = payableDays(s, config);
//   s.workingDays = Math.max(0, s.elapsedDays - s.weekOff - s.holiday);
//   s.attendancePercent =
//     s.workingDays > 0
//       ? r2(((s.present + s.halfDay / 2) / s.workingDays) * 100)
//       : null;
//   return s;
// }

// /** Days that are paid for (a half day counts 0.5). */
// export function payableDays(
//   s: Pick<
//     AttendanceSummary,
//     | "present"
//     | "halfDay"
//     | "weekOff"
//     | "holiday"
//     | "paidLeave"
//     | "sickLeave"
//     | "casualLeave"
//   >,
//   config: AttendanceConfig,
// ): number {
//   return r2(
//     s.present +
//       s.halfDay * 0.5 +
//       s.paidLeave +
//       s.sickLeave +
//       s.casualLeave +
//       (config.weekOffPaid ? s.weekOff : 0) +
//       (config.holidayPaid ? s.holiday : 0),
//   );
// }

// /** Add one summary into another (for branch / report totals). */
// export function addSummary(
//   a: AttendanceSummary,
//   b: AttendanceSummary,
// ): AttendanceSummary {
//   const out = { ...a };
//   (Object.keys(b) as (keyof AttendanceSummary)[]).forEach((k) => {
//     if (k === "attendancePercent") return;
//     (out as any)[k] = r2(num((a as any)[k]) + num((b as any)[k]));
//   });
//   out.attendancePercent =
//     out.workingDays > 0
//       ? r2(((out.present + out.halfDay / 2) / out.workingDays) * 100)
//       : null;
//   return out;
// }

/**
 * Attendance rules in one place (pure functions - no database).
 *
 *  - which statuses exist and which of them are PAID
 *  - the per-branch settings (which features are switched on)
 *  - the automatic WEEK OFF / HOLIDAY rule
 *  - late / early-exit / worked-hours / overtime from in & out times
 *  - the summary (counts + payable days) used by the register, the reports
 *    and the employee profile, so every screen and every export agrees
 *
 * Dates are plain "YYYY-MM-DD" strings (the shop's calendar day), times are
 * "HH:mm" or "HH:mm:ss" strings in the shop's local time. Nothing here uses
 * the server's time zone, except istToday() which asks for India time.
 */

export const ATTENDANCE_STATUS_LIST = [
  "present",
  "half_day",
  "absent",
  "week_off",
  "holiday",
  "paid_leave",
  "sick_leave",
  "casual_leave",
] as const;
export type AttStatus = (typeof ATTENDANCE_STATUS_LIST)[number];

export const LEAVE_STATUSES: AttStatus[] = [
  "paid_leave",
  "sick_leave",
  "casual_leave",
];

export const STATUS_LABEL: Record<AttStatus, string> = {
  present: "Present",
  half_day: "Half Day",
  absent: "Absent",
  week_off: "Week Off",
  holiday: "Holiday",
  paid_leave: "Paid Leave",
  sick_leave: "Sick Leave",
  casual_leave: "Casual Leave",
};

/** Short codes used in the monthly register grid (like the paper/Excel sheet). */
export const STATUS_CODE: Record<AttStatus, string> = {
  present: "P",
  half_day: "HD",
  absent: "A",
  week_off: "WO",
  holiday: "H",
  paid_leave: "PL",
  sick_leave: "SL",
  casual_leave: "CL",
};

export interface AttendanceFeatures {
  /** Week Off status + the automatic weekly-off rule. */
  weekOff: boolean;
  /** Public / company holidays calendar. */
  holidays: boolean;
  /** Paid / Sick / Casual leave statuses. */
  leaves: boolean;
  /** In / Out time columns (and late / early-exit). */
  inOutTime: boolean;
  /** Shifts (start, end, grace) - needed for late / early-exit. */
  shifts: boolean;
  /** Hours worked + overtime fields. */
  hoursOvertime: boolean;
  /** Remarks / notes on each day. */
  remarks: boolean;
}

export interface AttendanceConfig {
  features: AttendanceFeatures;
  /** Fill the weekly off automatically for employees who have one set. */
  autoWeekOff: boolean;
  /** Week Off counts as a paid day in "payable days". */
  weekOffPaid: boolean;
  /** Holiday counts as a paid day in "payable days". */
  holidayPaid: boolean;
  /** Overtime hours = time after shift end (when in/out time + shift exist). */
  autoOvertime: boolean;
}

export const DEFAULT_CONFIG: AttendanceConfig = {
  features: {
    weekOff: true,
    // Off by default so the screen stays simple: Present / Half Day /
    // Week Off / Absent. The manager switches the rest on in
    // Attendance > Settings.
    holidays: false,
    leaves: false,
    inOutTime: false,
    shifts: false,
    hoursOvertime: true,
    remarks: true,
  },
  // Off by default: the manager taps Week Off himself. Switch on in Settings
  // to have each person's fixed weekly-off day filled in automatically.
  autoWeekOff: false,
  weekOffPaid: true,
  holidayPaid: true,
  autoOvertime: true,
};

const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);

/** Merge a stored / partial config over the defaults; unknown keys dropped. */
export function mergeConfig(...parts: any[]): AttendanceConfig {
  let cfg: AttendanceConfig = {
    ...DEFAULT_CONFIG,
    features: { ...DEFAULT_CONFIG.features },
  };
  for (const p of parts) {
    if (!p || typeof p !== "object") continue;
    const f = p.features && typeof p.features === "object" ? p.features : {};
    cfg = {
      features: {
        weekOff: bool(f.weekOff, cfg.features.weekOff),
        holidays: bool(f.holidays, cfg.features.holidays),
        leaves: bool(f.leaves, cfg.features.leaves),
        inOutTime: bool(f.inOutTime, cfg.features.inOutTime),
        shifts: bool(f.shifts, cfg.features.shifts),
        hoursOvertime: bool(f.hoursOvertime, cfg.features.hoursOvertime),
        remarks: bool(f.remarks, cfg.features.remarks),
      },
      autoWeekOff: bool(p.autoWeekOff, cfg.autoWeekOff),
      weekOffPaid: bool(p.weekOffPaid, cfg.weekOffPaid),
      holidayPaid: bool(p.holidayPaid, cfg.holidayPaid),
      autoOvertime: bool(p.autoOvertime, cfg.autoOvertime),
    };
  }
  return cfg;
}

/* ---------------------------------------------------------------- dates */

const IST_FMT = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Today's calendar day in India, "YYYY-MM-DD". */
export function istToday(now: Date = new Date()): string {
  return IST_FMT.format(now);
}

export function isDateStr(s: unknown): s is string {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
}

function toUtc(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function addDays(date: string, n: number): string {
  const dt = toUtc(date);
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
}

/** Inclusive list of days between two dates. */
export function eachDate(start: string, end: string): string[] {
  const out: string[] = [];
  if (start > end) return out;
  let cur = start;
  let guard = 0;
  while (cur <= end && guard++ < 800) {
    out.push(cur);
    cur = addDays(cur, 1);
  }
  return out;
}

/** 0 = Sunday ... 6 = Saturday */
export function dayOfWeek(date: string): number {
  return toUtc(date).getUTCDay();
}

export function monthRange(year: number, month: number) {
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const end = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
  return { start, end };
}

/* ---------------------------------------------------------------- times */

/** "HH:mm" or "HH:mm:ss" -> minutes since midnight (null when invalid). */
export function timeToMin(t: string | null | undefined): number | null {
  if (!t) return null;
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(String(t).trim());
  if (!m) return null;
  const h = Number(m[1]);
  const mi = Number(m[2]);
  if (h > 23 || mi > 59) return null;
  return h * 60 + mi;
}

/** Normalise to "HH:mm:ss" for the TIME column (null when invalid / empty). */
export function normTime(t: string | null | undefined): string | null {
  const mins = timeToMin(t);
  if (mins == null) return null;
  const h = String(Math.floor(mins / 60)).padStart(2, "0");
  const m = String(mins % 60).padStart(2, "0");
  return `${h}:${m}:00`;
}

export interface ShiftLike {
  startTime: string;
  endTime: string;
  graceMinutes: number;
}

export interface TimeResult {
  lateMinutes: number;
  earlyExitMinutes: number;
  /** worked hours worked out from in/out (null when either time is missing). */
  workedHours: number | null;
  /** overtime hours after the shift end (null when it can't be worked out). */
  overtimeHours: number | null;
}

/**
 * In/out time -> late, early exit, worked hours, overtime.
 * A night shift (out earlier than in) rolls over midnight.
 */
export function computeTimes(
  checkIn: string | null | undefined,
  checkOut: string | null | undefined,
  shift: ShiftLike | null,
): TimeResult {
  const inM = timeToMin(checkIn);
  const outM = timeToMin(checkOut);
  const startM = shift ? timeToMin(shift.startTime) : null;
  const endM = shift ? timeToMin(shift.endTime) : null;

  let inAbs = inM;
  let endAbs: number | null = null;
  if (startM != null && endM != null) {
    const night = endM < startM; // shift crosses midnight
    endAbs = night ? endM + 1440 : endM;
    // clocked in after midnight on a night shift
    if (night && inM != null && inM < endM) inAbs = inM + 1440;
  }

  let late = 0;
  if (inAbs != null && startM != null && shift) {
    const diff = inAbs - startM;
    late = diff > (shift.graceMinutes ?? 0) ? diff : 0;
  }

  let early = 0;
  let worked: number | null = null;
  let ot: number | null = null;
  if (inAbs != null && outM != null) {
    let outAbs = outM;
    if (outAbs < inAbs) outAbs += 1440; // out is on the next day
    worked = Math.round(((outAbs - inAbs) / 60) * 100) / 100;
    if (endAbs != null) {
      if (outAbs < endAbs) early = endAbs - outAbs;
      else ot = Math.round(((outAbs - endAbs) / 60) * 100) / 100;
    }
  }
  return {
    lateMinutes: late,
    earlyExitMinutes: early,
    workedHours: worked,
    overtimeHours: ot,
  };
}

/* ------------------------------------------------------- day resolution */

export interface DayRecord {
  id?: string;
  status: AttStatus;
  source?: "manual" | "auto" | "device";
  checkInTime?: string | null;
  checkOutTime?: string | null;
  lateMinutes?: number;
  earlyExitMinutes?: number;
  hoursWorked?: string | number | null;
  overtimeHours?: string | number | null;
  remarks?: string | null;
  editRemarks?: string | null;
  editedAt?: Date | string | null;
}

export type DayKind =
  | "record" // saved in the database
  | "virtual" // automatic week off / holiday not saved yet (today & future)
  | "unmarked" // a past working day nobody marked
  | "future" // not reached yet
  | "before_joining";

export interface ResolvedDay {
  date: string;
  kind: DayKind;
  status: AttStatus | null;
  source: "manual" | "auto" | "device" | null;
  holidayName?: string | null;
  record?: DayRecord | null;
}

export interface EmployeeRule {
  dateOfJoining: string;
  weeklyOffDays: number[] | null; // 0-6
  weeklyOffFrom: string | null;
}

/** Is `date` an automatic week-off day for this employee? */
export function isWeekOffDay(rule: EmployeeRule, date: string): boolean {
  const days = rule.weeklyOffDays;
  if (!days || days.length === 0) return false;
  if (rule.weeklyOffFrom && date < rule.weeklyOffFrom) return false;
  return days.includes(dayOfWeek(date));
}

/**
 * What a single day is for one employee.
 * Order: a saved record always wins; otherwise holiday, then week off;
 * otherwise "unmarked" (past) or "future".
 */
export function resolveDay(args: {
  date: string;
  today: string;
  rule: EmployeeRule;
  record: DayRecord | null;
  holidays: Map<string, string>; // date -> name
  config: AttendanceConfig;
}): ResolvedDay {
  const { date, today, rule, record, holidays, config } = args;
  if (record) {
    return {
      date,
      kind: "record",
      status: record.status,
      source: record.source ?? "manual",
      record,
      holidayName: holidays.get(date) ?? null,
    };
  }
  if (date < rule.dateOfJoining) {
    return { date, kind: "before_joining", status: null, source: null };
  }
  if (config.features.holidays && holidays.has(date)) {
    return {
      date,
      kind: "virtual",
      status: "holiday",
      source: "auto",
      holidayName: holidays.get(date),
    };
  }
  if (
    config.features.weekOff &&
    config.autoWeekOff &&
    isWeekOffDay(rule, date)
  ) {
    return { date, kind: "virtual", status: "week_off", source: "auto" };
  }
  return {
    date,
    kind: date > today ? "future" : "unmarked",
    status: null,
    source: null,
  };
}

/* -------------------------------------------------------------- summary */

export interface AttendanceSummary {
  /** days in the period that belong to the employee (after joining). */
  totalDays: number;
  /** days up to today that are counted. */
  elapsedDays: number;
  present: number;
  halfDay: number;
  absent: number;
  weekOff: number;
  holiday: number;
  paidLeave: number;
  sickLeave: number;
  casualLeave: number;
  /** past working days nobody marked. */
  unmarked: number;
  lateCount: number;
  lateMinutes: number;
  earlyExitCount: number;
  earlyExitMinutes: number;
  hoursWorked: number;
  overtimeHours: number;
  /** present + half-day/2 + paid leave types + (paid) week off & holidays */
  payableDays: number;
  /** days the employee was expected to work (elapsed - week off - holiday). */
  workingDays: number;
  /** present + half-day/2 as a share of workingDays (0-100). */
  attendancePercent: number | null;
}

const num = (v: unknown) => {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? "0"));
  return Number.isFinite(n) ? n : 0;
};
const r2 = (n: number) => Math.round(n * 100) / 100;

export function emptySummary(): AttendanceSummary {
  return {
    totalDays: 0,
    elapsedDays: 0,
    present: 0,
    halfDay: 0,
    absent: 0,
    weekOff: 0,
    holiday: 0,
    paidLeave: 0,
    sickLeave: 0,
    casualLeave: 0,
    unmarked: 0,
    lateCount: 0,
    lateMinutes: 0,
    earlyExitCount: 0,
    earlyExitMinutes: 0,
    hoursWorked: 0,
    overtimeHours: 0,
    payableDays: 0,
    workingDays: 0,
    attendancePercent: null,
  };
}

/** Summary of resolved days. Only days up to `today` are counted. */
export function summarize(
  days: ResolvedDay[],
  today: string,
  config: AttendanceConfig,
): AttendanceSummary {
  const s = emptySummary();
  for (const d of days) {
    if (d.kind === "before_joining") continue;
    s.totalDays += 1;
    if (d.date > today) continue;
    s.elapsedDays += 1;
    switch (d.status) {
      case "present":
        s.present += 1;
        break;
      case "half_day":
        s.halfDay += 1;
        break;
      case "absent":
        s.absent += 1;
        break;
      case "week_off":
        s.weekOff += 1;
        break;
      case "holiday":
        s.holiday += 1;
        break;
      case "paid_leave":
        s.paidLeave += 1;
        break;
      case "sick_leave":
        s.sickLeave += 1;
        break;
      case "casual_leave":
        s.casualLeave += 1;
        break;
      default:
        s.unmarked += 1;
    }
    const r = d.record;
    if (r) {
      if ((r.lateMinutes ?? 0) > 0) {
        s.lateCount += 1;
        s.lateMinutes += r.lateMinutes ?? 0;
      }
      if ((r.earlyExitMinutes ?? 0) > 0) {
        s.earlyExitCount += 1;
        s.earlyExitMinutes += r.earlyExitMinutes ?? 0;
      }
      s.hoursWorked += num(r.hoursWorked);
      s.overtimeHours += num(r.overtimeHours);
    }
  }
  s.hoursWorked = r2(s.hoursWorked);
  s.overtimeHours = r2(s.overtimeHours);
  s.payableDays = payableDays(s, config);
  s.workingDays = Math.max(0, s.elapsedDays - s.weekOff - s.holiday);
  s.attendancePercent =
    s.workingDays > 0
      ? r2(((s.present + s.halfDay / 2) / s.workingDays) * 100)
      : null;
  return s;
}

/** Days that are paid for (a half day counts 0.5). */
export function payableDays(
  s: Pick<
    AttendanceSummary,
    | "present"
    | "halfDay"
    | "weekOff"
    | "holiday"
    | "paidLeave"
    | "sickLeave"
    | "casualLeave"
  >,
  config: AttendanceConfig,
): number {
  return r2(
    s.present +
      s.halfDay * 0.5 +
      s.paidLeave +
      s.sickLeave +
      s.casualLeave +
      (config.weekOffPaid ? s.weekOff : 0) +
      (config.holidayPaid ? s.holiday : 0),
  );
}

/** Add one summary into another (for branch / report totals). */
export function addSummary(
  a: AttendanceSummary,
  b: AttendanceSummary,
): AttendanceSummary {
  const out = { ...a };
  (Object.keys(b) as (keyof AttendanceSummary)[]).forEach((k) => {
    if (k === "attendancePercent") return;
    (out as any)[k] = r2(num((a as any)[k]) + num((b as any)[k]));
  });
  out.attendancePercent =
    out.workingDays > 0
      ? r2(((out.present + out.halfDay / 2) / out.workingDays) * 100)
      : null;
  return out;
}
