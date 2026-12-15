/**
 * Professional attendance: statuses, automatic week off / holiday (saved once,
 * history never rewritten), in/out time -> late / early / overtime, payable
 * days, feature switches, bulk mark, register, report and the device flow.
 * Throw-away DB only.
 */
import test, { before } from "node:test";
import assert from "node:assert/strict";
import Tenant from "../src/db/models/tenant";
import Location from "../src/db/models/location";
import Employee from "../src/db/models/employee";
import User from "../src/db/models/user";
import Role from "../src/db/models/role";
import EmployeeAttendance from "../src/db/models/employeeAttendance";
import attendanceService from "../src/services/attendance.service";
import employeeService from "../src/services/employee.service";
import {
  addDays,
  computeTimes,
  dayOfWeek,
  istToday,
  mergeConfig,
  payableDays,
  resolveDay,
  summarize,
  eachDate,
} from "../src/utils/attendanceCalc";

let T: any, L: any, SA: any;
const USER = "00000000-0000-4000-8000-0000000000a1";
const ctx = (role = "tenant_super_admin") => ({
  tenantId: T.id,
  userId: USER,
  role,
  locationIds: [L.id],
});
const today = istToday();
const day = (n: number) => addDays(today, n);
const rej = async (p: Promise<any>, re: RegExp) => {
  try {
    await p;
  } catch (e: any) {
    assert.match(String(e?.message), re);
    return;
  }
  assert.fail("expected rejection " + re);
};
const mk = (name: string, extra: any = {}) =>
  Employee.create({
    tenantId: T.id,
    locationId: L.id,
    name,
    category: "other",
    customCategory: "Staff",
    dateOfJoining: day(-40),
    ...extra,
  } as any);

before(async () => {
  T = await Tenant.create({ name: "T", slug: "att" + Date.now() } as any);
  L = await Location.create({
    tenantId: T.id,
    name: "Att Test",
    city: "RSK",
    branchCode: "ATT",
  } as any);
  const [role] = await Role.findOrCreate({
    where: { name: "tenant_super_admin" },
    defaults: { name: "tenant_super_admin", scopeLevel: "tenant" } as any,
  });
  SA = await User.create({
    id: USER,
    tenantId: T.id,
    roleId: role.id,
    name: "Owner",
    username: "own" + Date.now(),
    passwordHash: "x",
    isActive: true,
  } as any);
  // holidays + leaves are off by default; these tests exercise them
  await attendanceService.saveSettings(ctx(), L.id, {
    features: { holidays: true, leaves: true },
  });
});

/* ------------------------------------------------------------ pure maths */

test("late / early exit / worked hours / overtime from in-out time", () => {
  const shift = { startTime: "10:00", endTime: "18:00", graceMinutes: 10 };
  // 5 minutes late is inside the grace, no late mark
  assert.equal(computeTimes("10:05", "18:00", shift).lateMinutes, 0);
  // 25 minutes late is late by the full 25 minutes
  assert.equal(computeTimes("10:25", "18:00", shift).lateMinutes, 25);
  const early = computeTimes("10:00", "17:30", shift);
  assert.equal(early.earlyExitMinutes, 30);
  assert.equal(early.overtimeHours, null);
  const ot = computeTimes("10:00", "20:00", shift);
  assert.equal(ot.overtimeHours, 2);
  assert.equal(ot.workedHours, 10);
  // night shift 22:00 -> 06:00
  const night = { startTime: "22:00", endTime: "06:00", graceMinutes: 10 };
  const n = computeTimes("21:55", "06:30", night);
  assert.equal(n.lateMinutes, 0);
  assert.equal(n.overtimeHours, 0.5);
  assert.equal(n.workedHours, 8.58);
  // no shift = only worked hours
  const free = computeTimes("09:00", "13:30", null);
  assert.equal(free.workedHours, 4.5);
  assert.equal(free.lateMinutes, 0);
});

test("payable days: half day counts 0.5; week off & holiday follow the switches", () => {
  const s = {
    present: 10,
    halfDay: 2,
    weekOff: 4,
    holiday: 1,
    paidLeave: 1,
    sickLeave: 1,
    casualLeave: 0,
  };
  assert.equal(mergeConfig().features.holidays, false); // simple by default
  assert.equal(mergeConfig().features.leaves, false);
  assert.equal(payableDays(s, mergeConfig()), 10 + 1 + 4 + 1 + 1 + 1);
  assert.equal(
    payableDays(s, mergeConfig({ weekOffPaid: false })),
    10 + 1 + 1 + 1 + 1,
  );
  assert.equal(
    payableDays(s, mergeConfig({ weekOffPaid: false, holidayPaid: false })),
    10 + 1 + 1 + 1,
  );
});

test("a saved day always wins; then holiday; then week off; else unmarked / future", () => {
  const cfg = mergeConfig({ features: { holidays: true, leaves: true } });
  const rule = {
    dateOfJoining: "2026-01-01",
    weeklyOffDays: [2],
    weeklyOffFrom: "2026-01-01",
  };
  const tue = "2026-12-15"; // a Tuesday
  assert.equal(dayOfWeek(tue), 2);
  const hol = new Map([[tue, "Diwali"]]);
  const base = { today: "2026-12-20", rule, config: cfg };
  assert.equal(
    resolveDay({
      ...base,
      date: tue,
      record: { status: "present" },
      holidays: hol,
    }).status,
    "present",
  );
  assert.equal(
    resolveDay({ ...base, date: tue, record: null, holidays: hol }).status,
    "holiday",
  );
  assert.equal(
    resolveDay({ ...base, date: tue, record: null, holidays: new Map() })
      .status,
    "week_off",
  );
  assert.equal(
    resolveDay({
      ...base,
      date: "2026-12-16",
      record: null,
      holidays: new Map(),
    }).kind,
    "unmarked",
  );
  assert.equal(
    resolveDay({
      ...base,
      date: "2026-12-25",
      record: null,
      holidays: new Map(),
    }).kind,
    "future",
  );
  assert.equal(
    resolveDay({
      ...base,
      date: "2025-12-16",
      record: null,
      holidays: new Map(),
    }).kind,
    "before_joining",
  );
  // week off switched off for the branch: Tuesday is just an unmarked day
  const off = mergeConfig({ features: { weekOff: false } });
  assert.equal(
    resolveDay({
      ...base,
      config: off,
      date: tue,
      record: null,
      holidays: new Map(),
    }).kind,
    "unmarked",
  );
});

/* ----------------------------------------------------------- with the DB */

test("weekly off is filled in and SAVED once; changing the rule never rewrites history", async () => {
  const wedIdx = 3;
  const e: any = await mk("Mamta", {
    weeklyOffDays: [wedIdx],
    weeklyOffFrom: day(-20),
  });
  const r1 = await attendanceService.getRegister(
    ctx(),
    L.id,
    today.slice(0, 7),
  );
  const row1: any = r1.employees.find((x: any) => x.employee.id === e.id);
  assert.ok(row1);
  const saved1 = await EmployeeAttendance.count({
    where: { employeeId: e.id, status: "week_off", source: "auto" },
  });
  assert.ok(saved1 >= 1, "past week-off days are saved");

  // change the weekly off to Friday starting today
  await employeeService.updateEmployee(ctx(), e.id, {
    weeklyOffDays: [5],
  } as any);
  const after = await EmployeeAttendance.findAll({
    where: { employeeId: e.id, status: "week_off" },
  });
  // every old Wednesday between the old start and yesterday is still a week off
  const expected = eachDate(day(-20), day(-1)).filter(
    (d) => dayOfWeek(d) === wedIdx && d >= e.dateOfJoining,
  );
  for (const d of expected) {
    assert.ok(
      after.some((a: any) => a.attendanceDate === d),
      `Wednesday ${d} stays week off`,
    );
  }
  // and no Friday before today was turned into week off
  const fridaysBefore = after.filter(
    (a: any) => dayOfWeek(a.attendanceDate) === 5 && a.attendanceDate < today,
  );
  assert.equal(fridaysBefore.length, 0);
});

test("holiday applies to everyone, and removing it removes only the automatic days", async () => {
  const a: any = await mk("Holi A");
  const b: any = await mk("Holi B");
  const d = day(-3);
  await attendanceService.createHoliday(ctx(), {
    locationId: L.id,
    date: d,
    name: "Diwali",
  });
  // B was marked present by hand on that day
  await attendanceService.markDay(ctx(), {
    employeeId: b.id,
    date: d,
    status: "present",
  });
  const dayView: any = await attendanceService.getDay(ctx(), L.id, d);
  assert.equal(dayView.holiday, "Diwali");
  const ra = dayView.rows.find((r: any) => r.employee.id === a.id);
  const rb = dayView.rows.find((r: any) => r.employee.id === b.id);
  assert.equal(ra.attendance.status, "holiday");
  assert.equal(rb.attendance.status, "present");
  const h = (await attendanceService.listHolidays(ctx(), L.id)).find(
    (x: any) => x.date === d,
  )!;
  await attendanceService.deleteHoliday(ctx(), h.id);
  assert.equal(
    await EmployeeAttendance.count({
      where: { employeeId: a.id, attendanceDate: d },
    }),
    0,
  );
  assert.equal(
    await EmployeeAttendance.count({
      where: { employeeId: b.id, attendanceDate: d },
    }),
    1,
  );
});

test("leaves, status rules, remarks and future-day guard", async () => {
  const e: any = await mk("Leave Person");
  const d = day(-2);
  await attendanceService.markDay(ctx(), {
    employeeId: e.id,
    date: d,
    status: "sick_leave",
  });
  // changing what a person marked needs a remark
  await rej(
    attendanceService.markDay(ctx(), {
      employeeId: e.id,
      date: d,
      status: "present",
    }),
    /Add a remark/,
  );
  const ok: any = await attendanceService.markDay(ctx(), {
    employeeId: e.id,
    date: d,
    status: "present",
    editRemarks: "Came in after all",
  });
  assert.equal(ok.status, "present");
  // future present is refused, a planned leave is fine
  await rej(
    attendanceService.markDay(ctx(), {
      employeeId: e.id,
      date: day(3),
      status: "present",
    }),
    /future/,
  );
  const planned: any = await attendanceService.markDay(ctx(), {
    employeeId: e.id,
    date: day(3),
    status: "casual_leave",
  });
  assert.equal(planned.status, "casual_leave");
  // before joining
  await rej(
    attendanceService.markDay(ctx(), {
      employeeId: e.id,
      date: day(-60),
      status: "present",
    }),
    /joined/,
  );
  // a manager of another branch can't touch it
  await rej(
    attendanceService.markDay(
      {
        ...ctx("location_admin"),
        locationIds: ["00000000-0000-4000-8000-0000000000ff"],
      },
      { employeeId: e.id, date: d, status: "present" },
    ),
    /own branch/,
  );
});

test("switching a feature off blocks its statuses for that branch", async () => {
  const e: any = await mk("Switch Person");
  await attendanceService.saveSettings(ctx(), L.id, {
    features: { leaves: false },
  });
  await rej(
    attendanceService.markDay(ctx(), {
      employeeId: e.id,
      date: day(-1),
      status: "paid_leave",
    }),
    /switched off/,
  );
  const s: any = await attendanceService.getSettings(ctx(), L.id);
  assert.equal(s.config.features.leaves, false);
  assert.equal(s.config.features.weekOff, true, "other switches untouched");
  assert.equal(s.scope, "branch");
  await attendanceService.saveSettings(ctx(), L.id, {
    features: { leaves: true },
  });
});

test("in/out time with a shift works out late, early exit, hours and overtime", async () => {
  await attendanceService.saveSettings(ctx(), L.id, {
    features: { inOutTime: true, shifts: true },
  });
  const shift: any = await attendanceService.createShift(ctx(), {
    locationId: L.id,
    name: "General",
    startTime: "10:00",
    endTime: "18:00",
    graceMinutes: 10,
  });
  const e: any = await mk("Shift Person", { shiftId: shift.id });
  const rec: any = await attendanceService.markDay(ctx(), {
    employeeId: e.id,
    date: day(-1),
    status: "present",
    checkInTime: "10:30",
    checkOutTime: "19:00",
  });
  assert.equal(rec.lateMinutes, 30);
  assert.equal(Number(rec.hoursWorked), 8.5);
  assert.equal(Number(rec.overtimeHours), 1);
  assert.equal(String(rec.checkInTime).slice(0, 5), "10:30");
  const emp = await attendanceService.getEmployeeRange(
    ctx(),
    e.id,
    day(-3),
    day(-1),
  );
  assert.equal(emp.summary.lateCount, 1);
  assert.equal(emp.summary.overtimeHours, 1);
  // retiring a shift keeps the numbers already worked out
  await attendanceService.deleteShift(ctx(), shift.id);
  assert.equal(
    await EmployeeAttendance.count({
      where: { employeeId: e.id, lateMinutes: 30 },
    }),
    1,
  );
});

test("bulk mark only fills days that have no value", async () => {
  const a: any = await mk("Bulk A");
  const b: any = await mk("Bulk B");
  const d = day(-4);
  await attendanceService.markDay(ctx(), {
    employeeId: a.id,
    date: d,
    status: "absent",
  });
  const r: any = await attendanceService.bulkMark(ctx(), {
    locationId: L.id,
    date: d,
    status: "present",
    employeeIds: [a.id, b.id],
  });
  assert.equal(r.marked, 1);
  const ra = await EmployeeAttendance.findOne({
    where: { employeeId: a.id, attendanceDate: d },
  });
  const rb = await EmployeeAttendance.findOne({
    where: { employeeId: b.id, attendanceDate: d },
  });
  assert.equal(ra!.status, "absent", "never overwritten");
  assert.equal(rb!.status, "present");
});

test("register + report agree on counts and payable days", async () => {
  const e: any = await mk("Report Person", {
    weeklyOffDays: [0],
    weeklyOffFrom: day(-30),
    dateOfJoining: day(-30),
  });
  const start = day(-9);
  for (const [i, st] of [
    "present",
    "present",
    "half_day",
    "absent",
    "paid_leave",
  ].entries()) {
    await attendanceService.markDay(ctx(), {
      employeeId: e.id,
      date: day(-9 + i),
      status: st as any,
    });
  }
  const rep: any = await attendanceService.getReport(ctx(), {
    locationId: L.id,
    startDate: start,
    endDate: day(-1),
    employeeId: e.id,
    includeDetail: true,
  });
  const row = rep.employees[0];
  const s = row.summary;
  assert.equal(s.present, 2);
  assert.equal(s.halfDay, 1);
  assert.equal(s.absent, 1);
  assert.equal(s.paidLeave, 1);
  // days -9..-5 were marked by hand (a manual mark beats the automatic week off); only -4..-1 can be auto
  const sundays = eachDate(day(-4), day(-1)).filter(
    (d) => dayOfWeek(d) === 0,
  ).length;
  assert.equal(s.weekOff, sundays);
  assert.equal(s.payableDays, 2 + 0.5 + 1 + sundays);
  assert.equal(row.days.length, 9);
  assert.equal(rep.totals.present, s.present);
  // the register shows the same numbers for that employee
  const reg: any = await attendanceService.getRegister(
    ctx(),
    L.id,
    start.slice(0, 7),
  );
  const rr = reg.employees.find((x: any) => x.employee.id === e.id);
  assert.ok(rr.summary.present >= 2);
  assert.equal(reg.dates.length, rr.days.length);
});

test("device punches: first = in, last = out; unknown users counted; bad token refused", async (t) => {
  if (!SA) return t.skip("needs a real user row");
  const e: any = await mk("Device Person", { deviceUserId: "77" });
  const dev: any = await attendanceService.createDevice(ctx(), {
    locationId: L.id,
    name: "Front door",
  });
  await rej(
    attendanceService.ingestPunches("wrong", [
      { userId: "77", date: day(-1), time: "09:58" },
    ]),
    /Unknown or disabled/,
  );
  const r: any = await attendanceService.ingestPunches(dev.token, [
    { userId: "77", date: day(-1), time: "09:58" },
    { userId: "77", date: day(-1), time: "18:31" },
    { userId: "999", date: day(-1), time: "09:00" },
  ]);
  assert.equal(r.stored, 3);
  assert.equal(r.unknownUsers, 1);
  const rec: any = await EmployeeAttendance.findOne({
    where: { employeeId: e.id, attendanceDate: day(-1) },
  });
  assert.equal(rec.status, "present");
  assert.equal(rec.source, "device");
  assert.equal(String(rec.checkInTime).slice(0, 5), "09:58");
  assert.equal(String(rec.checkOutTime).slice(0, 5), "18:31");
  // the same punches again change nothing
  const again: any = await attendanceService.ingestPunches(dev.token, [
    { userId: "77", date: day(-1), time: "09:58" },
  ]);
  assert.equal(again.stored, 0);
});
