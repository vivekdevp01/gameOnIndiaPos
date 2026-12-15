// import crypto from "crypto";
// import { Op, Transaction } from "sequelize";
// import Employee from "../db/models/employee";
// import EmployeeAttendance from "../db/models/employeeAttendance";
// import Location from "../db/models/location";
// import Role from "../db/models/role";
// import User from "../db/models/user";
// import sequelize from "../db/models/sequelize";
// import AttendanceSetting from "../db/models/attendanceSettings";
// import AttendanceShift from "../db/models/attendanceShift";
// import AttendanceHoliday from "../db/models/attendanceHoliday";
// import AttendanceDevice from "../db/models/attendanceDevice";
// import AttendancePunch from "../db/models/attendancePunch";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
//   UnauthorizedError,
// } from "../utils/errors/app.error";
// import {
//   AttendanceConfig,
//   AttStatus,
//   ATTENDANCE_STATUS_LIST,
//   LEAVE_STATUSES,
//   STATUS_LABEL,
//   ResolvedDay,
//   addDays,
//   addSummary,
//   computeTimes,
//   eachDate,
//   emptySummary,
//   isDateStr,
//   istToday,
//   mergeConfig,
//   monthRange,
//   normTime,
//   resolveDay,
//   summarize,
//   timeToMin,
//   DayRecord,
// } from "../utils/attendanceCalc";

// export interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// export interface MarkDayInput {
//   employeeId: string;
//   date: string;
//   status: AttStatus;
//   remarks?: string;
//   editRemarks?: string;
//   hoursWorked?: number | null;
//   overtimeHours?: number | null;
//   checkInTime?: string | null;
//   checkOutTime?: string | null;
// }

// const MAX_RANGE_DAYS = 400;
// const WORK_STATUSES: AttStatus[] = ["present", "half_day", "absent"];

// function plain(r: any): any {
//   return r && typeof r.get === "function" ? r.get({ plain: true }) : r;
// }

// /** Sequelize hands TIME back as "HH:mm:ss"; keep that, trim to HH:mm for the UI. */
// const hhmm = (t: string | null | undefined) =>
//   t ? String(t).slice(0, 5) : null;

// function toDayRecord(r: any): DayRecord {
//   const p = plain(r);
//   return {
//     id: p.id,
//     status: p.status,
//     source: p.source ?? "manual",
//     checkInTime: hhmm(p.checkInTime),
//     checkOutTime: hhmm(p.checkOutTime),
//     lateMinutes: Number(p.lateMinutes ?? 0),
//     earlyExitMinutes: Number(p.earlyExitMinutes ?? 0),
//     hoursWorked: p.hoursWorked ?? null,
//     overtimeHours: p.overtimeHours ?? null,
//     remarks: p.remarks ?? null,
//     editRemarks: p.editRemarks ?? null,
//     editedAt: p.editedAt ?? null,
//   };
// }

// class AttendanceService {
//   /* ------------------------------------------------------------ access */

//   private assertLocationAllowed(creator: CreatorContext, locationId: string) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(locationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only manage attendance at your own branch",
//       );
//     }
//   }

//   private async requireLocation(creator: CreatorContext, locationId: string) {
//     this.assertLocationAllowed(creator, locationId);
//     const loc = await Location.findOne({
//       where: { id: locationId, tenantId: creator.tenantId },
//     });
//     if (!loc) throw new NotFoundError("Branch not found");
//     return loc;
//   }

//   private async accessibleLocations(creator: CreatorContext) {
//     const where: any = { tenantId: creator.tenantId };
//     if (creator.role !== "tenant_super_admin") {
//       where.id = { [Op.in]: creator.locationIds };
//     }
//     return Location.findAll({ where, order: [["name", "ASC"]] });
//   }

//   /* ---------------------------------------------------------- settings */

//   /** Branch override -> company default -> built-in defaults. */
//   async getConfig(tenantId: string, locationId: string) {
//     const rows = await AttendanceSetting.findAll({
//       where: {
//         tenantId,
//         locationId: { [Op.or]: [locationId, null] } as any,
//       },
//     });
//     const branch = rows.find((r) => r.locationId === locationId);
//     const company = rows.find((r) => r.locationId == null);
//     const config = mergeConfig(company?.config, branch?.config);
//     return {
//       config,
//       scope: branch ? "branch" : company ? "company" : "default",
//     } as const;
//   }

//   async getSettings(creator: CreatorContext, locationId: string) {
//     await this.requireLocation(creator, locationId);
//     return this.getConfig(creator.tenantId, locationId);
//   }

//   /**
//    * Save the switches. locationId = a branch; null = company default (super
//    * admin only). Stored as the full merged config so later default changes
//    * never silently flip a branch's choices.
//    */
//   async saveSettings(
//     creator: CreatorContext,
//     locationId: string | null,
//     partial: unknown,
//   ) {
//     if (locationId == null) {
//       if (creator.role !== "tenant_super_admin") {
//         throw new ForbiddenError(
//           "Only a super admin can change the company-wide default",
//         );
//       }
//     } else {
//       await this.requireLocation(creator, locationId);
//     }
//     const base =
//       locationId == null
//         ? mergeConfig()
//         : (await this.getConfig(creator.tenantId, locationId)).config;
//     const next = mergeConfig(base, partial);

//     const existing = await AttendanceSetting.findOne({
//       where: { tenantId: creator.tenantId, locationId: locationId as any },
//     });
//     if (existing) {
//       await existing.update({ config: next as any, updatedBy: creator.userId });
//     } else {
//       await AttendanceSetting.create({
//         tenantId: creator.tenantId,
//         locationId,
//         config: next as any,
//         updatedBy: creator.userId,
//       } as any);
//     }
//     return locationId == null
//       ? { config: next, scope: "company" as const }
//       : this.getConfig(creator.tenantId, locationId);
//   }

//   /* ------------------------------------------------------------ shifts */

//   async listShifts(creator: CreatorContext, locationId: string) {
//     await this.requireLocation(creator, locationId);
//     const rows = await AttendanceShift.findAll({
//       where: { tenantId: creator.tenantId, locationId, isActive: true },
//       order: [["startTime", "ASC"]],
//     });
//     return rows.map((r) => this.shiftOut(r));
//   }

//   private shiftOut(r: AttendanceShift) {
//     return {
//       id: r.id,
//       locationId: r.locationId,
//       name: r.name,
//       startTime: hhmm(r.startTime),
//       endTime: hhmm(r.endTime),
//       graceMinutes: r.graceMinutes,
//     };
//   }

//   private checkShiftInput(d: {
//     name?: string;
//     startTime?: string;
//     endTime?: string;
//     graceMinutes?: number;
//   }) {
//     if (d.startTime !== undefined && timeToMin(d.startTime) == null) {
//       throw new BadRequestError("Start time must look like 09:30");
//     }
//     if (d.endTime !== undefined && timeToMin(d.endTime) == null) {
//       throw new BadRequestError("End time must look like 18:00");
//     }
//     if (
//       d.graceMinutes !== undefined &&
//       (!Number.isInteger(d.graceMinutes) ||
//         d.graceMinutes < 0 ||
//         d.graceMinutes > 180)
//     ) {
//       throw new BadRequestError("Grace minutes must be between 0 and 180");
//     }
//   }

//   async createShift(
//     creator: CreatorContext,
//     data: {
//       locationId: string;
//       name: string;
//       startTime: string;
//       endTime: string;
//       graceMinutes?: number;
//     },
//   ) {
//     await this.requireLocation(creator, data.locationId);
//     this.checkShiftInput(data);
//     if (!data.name?.trim()) throw new BadRequestError("Give the shift a name");
//     const r = await AttendanceShift.create({
//       tenantId: creator.tenantId,
//       locationId: data.locationId,
//       name: data.name.trim(),
//       startTime: normTime(data.startTime)!,
//       endTime: normTime(data.endTime)!,
//       graceMinutes: data.graceMinutes ?? 10,
//     } as any);
//     return this.shiftOut(r);
//   }

//   private async findShift(creator: CreatorContext, id: string) {
//     const s = await AttendanceShift.findOne({
//       where: { id, tenantId: creator.tenantId },
//     });
//     if (!s) throw new NotFoundError("Shift not found");
//     this.assertLocationAllowed(creator, s.locationId);
//     return s;
//   }

//   async updateShift(
//     creator: CreatorContext,
//     id: string,
//     data: {
//       name?: string;
//       startTime?: string;
//       endTime?: string;
//       graceMinutes?: number;
//     },
//   ) {
//     const s = await this.findShift(creator, id);
//     this.checkShiftInput(data);
//     await s.update({
//       name: data.name?.trim() || s.name,
//       startTime: data.startTime ? normTime(data.startTime)! : s.startTime,
//       endTime: data.endTime ? normTime(data.endTime)! : s.endTime,
//       graceMinutes: data.graceMinutes ?? s.graceMinutes,
//     });
//     return this.shiftOut(s);
//   }

//   /** Past days keep the late / early numbers already worked out; only the shift is retired. */
//   async deleteShift(creator: CreatorContext, id: string) {
//     const s = await this.findShift(creator, id);
//     await sequelize.transaction(async (transaction) => {
//       await s.update({ isActive: false }, { transaction });
//       await Employee.update(
//         { shiftId: null },
//         { where: { shiftId: id, tenantId: creator.tenantId }, transaction },
//       );
//     });
//     return { id };
//   }

//   private async shiftById(tenantId: string, id: string | null | undefined) {
//     if (!id) return null;
//     const s = await AttendanceShift.findOne({
//       where: { id, tenantId, isActive: true },
//     });
//     return s
//       ? {
//           id: s.id,
//           startTime: hhmm(s.startTime)!,
//           endTime: hhmm(s.endTime)!,
//           graceMinutes: s.graceMinutes,
//         }
//       : null;
//   }

//   /* ---------------------------------------------------------- holidays */

//   async listHolidays(
//     creator: CreatorContext,
//     locationId: string,
//     year?: number,
//   ) {
//     await this.requireLocation(creator, locationId);
//     const where: any = { tenantId: creator.tenantId, locationId };
//     if (year) {
//       where.holidayDate = { [Op.between]: [`${year}-01-01`, `${year}-12-31`] };
//     }
//     const rows = await AttendanceHoliday.findAll({
//       where,
//       order: [["holidayDate", "ASC"]],
//     });
//     return rows.map((r) => ({
//       id: r.id,
//       locationId: r.locationId,
//       date: r.holidayDate,
//       name: r.name,
//     }));
//   }

//   /** applyToAll = every branch the caller can manage. */
//   async createHoliday(
//     creator: CreatorContext,
//     data: {
//       locationId?: string;
//       applyToAll?: boolean;
//       date: string;
//       name: string;
//     },
//   ) {
//     if (!isDateStr(data.date)) throw new BadRequestError("Use YYYY-MM-DD");
//     if (!data.name?.trim()) {
//       throw new BadRequestError("Give the holiday a name, e.g. Diwali");
//     }
//     let locationIds: string[];
//     if (data.applyToAll) {
//       locationIds = (await this.accessibleLocations(creator)).map((l) => l.id);
//     } else {
//       if (!data.locationId) throw new BadRequestError("Choose a branch");
//       await this.requireLocation(creator, data.locationId);
//       locationIds = [data.locationId];
//     }
//     let created = 0;
//     for (const lid of locationIds) {
//       const existing = await AttendanceHoliday.findOne({
//         where: { locationId: lid, holidayDate: data.date },
//       });
//       if (existing) {
//         await existing.update({ name: data.name.trim() });
//       } else {
//         await AttendanceHoliday.create({
//           tenantId: creator.tenantId,
//           locationId: lid,
//           holidayDate: data.date,
//           name: data.name.trim(),
//           createdBy: creator.userId,
//         } as any);
//         created += 1;
//       }
//     }
//     return { branches: locationIds.length, created };
//   }

//   /**
//    * Removing a holiday also removes the days that were filled in
//    * automatically for it - but never a day somebody marked or edited by hand.
//    */
//   async deleteHoliday(creator: CreatorContext, id: string) {
//     const h = await AttendanceHoliday.findOne({
//       where: { id, tenantId: creator.tenantId },
//     });
//     if (!h) throw new NotFoundError("Holiday not found");
//     this.assertLocationAllowed(creator, h.locationId);
//     await sequelize.transaction(async (transaction) => {
//       await EmployeeAttendance.destroy({
//         where: {
//           tenantId: creator.tenantId,
//           locationId: h.locationId,
//           attendanceDate: h.holidayDate,
//           status: "holiday",
//           source: "auto",
//           editedAt: null,
//         } as any,
//         transaction,
//       });
//       await h.destroy({ transaction });
//     });
//     return { id };
//   }

//   /* --------------------------------------------- the core range builder */

//   /**
//    * Everything the register, the reports and the employee profile need:
//    * each employee's resolved days + summary for [start, end] in one branch.
//    * Past automatic Week Off / Holiday days are SAVED (source "auto") the first
//    * time they are looked at, so later rule changes never rewrite history.
//    */
//   private async buildRange(
//     creator: CreatorContext,
//     locationId: string,
//     start: string,
//     end: string,
//     opts: { employeeIds?: string[]; materialize?: boolean } = {},
//   ) {
//     if (!isDateStr(start) || !isDateStr(end)) {
//       throw new BadRequestError("Use YYYY-MM-DD dates");
//     }
//     if (start > end) throw new BadRequestError("Start date is after end date");
//     if (eachDate(start, end).length > MAX_RANGE_DAYS) {
//       throw new BadRequestError("Choose a range of at most 13 months");
//     }
//     const today = istToday();
//     const { config, scope } = await this.getConfig(
//       creator.tenantId,
//       locationId,
//     );

//     const recordRows = await EmployeeAttendance.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         locationId,
//         attendanceDate: { [Op.between]: [start, end] },
//         ...(opts.employeeIds
//           ? { employeeId: { [Op.in]: opts.employeeIds } }
//           : {}),
//       },
//     });
//     const recordsByEmp = new Map<string, Map<string, DayRecord>>();
//     const idsWithRecords = new Set<string>();
//     for (const r of recordRows) {
//       const p = plain(r);
//       idsWithRecords.add(p.employeeId);
//       if (!recordsByEmp.has(p.employeeId))
//         recordsByEmp.set(p.employeeId, new Map());
//       recordsByEmp.get(p.employeeId)!.set(p.attendanceDate, toDayRecord(p));
//     }

//     const empWhere: any = { tenantId: creator.tenantId, locationId };
//     if (opts.employeeIds) empWhere.id = { [Op.in]: opts.employeeIds };
//     const employees = (
//       await Employee.findAll({ where: empWhere, order: [["name", "ASC"]] })
//     ).filter((e) => e.status === "active" || idsWithRecords.has(e.id));

//     const holidayRows = await AttendanceHoliday.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         locationId,
//         holidayDate: { [Op.between]: [start, end] },
//       },
//     });
//     const holidays = new Map<string, string>(
//       holidayRows.map((h) => [h.holidayDate, h.name]),
//     );

//     // Save past automatic days (once), then treat them like any other record.
//     if (opts.materialize !== false) {
//       const made = await this.materializeRows(
//         creator,
//         locationId,
//         employees,
//         recordsByEmp,
//         holidays,
//         config,
//         start,
//         end,
//         today,
//       );
//       for (const [empId, byDate] of made) {
//         if (!recordsByEmp.has(empId)) recordsByEmp.set(empId, new Map());
//         for (const [d, rec] of byDate) recordsByEmp.get(empId)!.set(d, rec);
//       }
//     }

//     const dates = eachDate(start, end);
//     const out = employees.map((e) => {
//       const rule = {
//         dateOfJoining: e.dateOfJoining,
//         weeklyOffDays: (e.weeklyOffDays as number[] | null) ?? null,
//         weeklyOffFrom: e.weeklyOffFrom ?? null,
//       };
//       const recs = recordsByEmp.get(e.id) ?? new Map<string, DayRecord>();
//       const days = dates.map((date) =>
//         resolveDay({
//           date,
//           today,
//           rule,
//           record: recs.get(date) ?? null,
//           holidays,
//           config,
//         }),
//       );
//       return { employee: e, days, summary: summarize(days, today, config) };
//     });

//     return { config, scope, today, holidays, dates, employees: out };
//   }

//   private async materializeRows(
//     creator: CreatorContext,
//     locationId: string,
//     employees: Employee[],
//     recordsByEmp: Map<string, Map<string, DayRecord>>,
//     holidays: Map<string, string>,
//     config: AttendanceConfig,
//     start: string,
//     end: string,
//     today: string,
//   ) {
//     const made = new Map<string, Map<string, DayRecord>>();
//     if (!config.features.weekOff && !config.features.holidays) return made;
//     const last = end < today ? end : today;
//     if (start > last) return made;
//     const rows: any[] = [];
//     for (const e of employees) {
//       if (e.status !== "active") continue;
//       const rule = {
//         dateOfJoining: e.dateOfJoining,
//         weeklyOffDays: (e.weeklyOffDays as number[] | null) ?? null,
//         weeklyOffFrom: e.weeklyOffFrom ?? null,
//       };
//       const recs = recordsByEmp.get(e.id);
//       for (const date of eachDate(start, last)) {
//         if (date < rule.dateOfJoining || recs?.has(date)) continue;
//         const r = resolveDay({
//           date,
//           today,
//           rule,
//           record: null,
//           holidays,
//           config,
//         });
//         if (r.kind !== "virtual" || !r.status) continue;
//         rows.push({
//           tenantId: creator.tenantId,
//           locationId,
//           employeeId: e.id,
//           attendanceDate: date,
//           status: r.status,
//           source: "auto",
//           remarks: r.status === "holiday" ? (r.holidayName ?? null) : null,
//           markedBy: creator.userId,
//         });
//         if (!made.has(e.id)) made.set(e.id, new Map());
//         made.get(e.id)!.set(date, {
//           status: r.status,
//           source: "auto",
//           remarks: r.status === "holiday" ? (r.holidayName ?? null) : null,
//         });
//       }
//     }
//     if (rows.length) {
//       await EmployeeAttendance.bulkCreate(rows, { ignoreDuplicates: true });
//     }
//     return made;
//   }

//   /**
//    * Called before an employee's weekly off is changed: save the OLD rule's
//    * days up to the day before the new rule starts, so history stays as it was.
//    */
//   async freezeWeekOffHistory(
//     creator: CreatorContext,
//     employee: Employee,
//     newFrom: string | null,
//   ) {
//     const old = (employee.weeklyOffDays as number[] | null) ?? [];
//     if (!old.length) return;
//     const today = istToday();
//     const upto = newFrom ? addDays(newFrom, -1) : today;
//     const end = upto < today ? upto : today;
//     const from = employee.weeklyOffFrom ?? employee.dateOfJoining;
//     if (from > end) return;
//     const { config } = await this.getConfig(
//       creator.tenantId,
//       employee.locationId,
//     );
//     const recs = await EmployeeAttendance.findAll({
//       where: {
//         employeeId: employee.id,
//         attendanceDate: { [Op.between]: [from, end] },
//       },
//     });
//     const have = new Map<string, DayRecord>(
//       recs.map((r) => [plain(r).attendanceDate, toDayRecord(r)]),
//     );
//     const holidayRows = await AttendanceHoliday.findAll({
//       where: {
//         locationId: employee.locationId,
//         holidayDate: { [Op.between]: [from, end] },
//       },
//     });
//     const holidays = new Map<string, string>(
//       holidayRows.map((h) => [h.holidayDate, h.name]),
//     );
//     await this.materializeRows(
//       creator,
//       employee.locationId,
//       [employee],
//       new Map([[employee.id, have]]),
//       holidays,
//       config,
//       from,
//       end,
//       today,
//     );
//   }

//   /* ------------------------------------------------------ one day (daily) */

//   async getDay(creator: CreatorContext, locationId: string, date: string) {
//     await this.requireLocation(creator, locationId);
//     if (!isDateStr(date)) throw new BadRequestError("Use YYYY-MM-DD");
//     const r = await this.buildRange(creator, locationId, date, date);
//     const shifts = await this.listShifts(creator, locationId);
//     const counts = {
//       present: 0,
//       half_day: 0,
//       absent: 0,
//       week_off: 0,
//       holiday: 0,
//       leave: 0,
//       unmarked: 0,
//     };
//     const recs = await EmployeeAttendance.findAll({
//       where: { tenantId: creator.tenantId, locationId, attendanceDate: date },
//       include: [
//         { model: User, as: "MarkedByUser", attributes: ["id", "name"] },
//         { model: User, as: "EditedByUser", attributes: ["id", "name"] },
//       ],
//     });
//     const recById = new Map(recs.map((x) => [x.employeeId, x]));
//     const rows = r.employees.map((e) => {
//       const day = e.days[0];
//       const rec = recById.get(e.employee.id);
//       const s = day.status;
//       if (!s) counts.unmarked += day.kind === "unmarked" ? 1 : 0;
//       else if (LEAVE_STATUSES.includes(s)) counts.leave += 1;
//       else (counts as any)[s] += 1;
//       return {
//         employee: e.employee,
//         day: {
//           date: day.date,
//           kind: day.kind,
//           status: day.status,
//           source: day.source,
//           holidayName: day.holidayName ?? null,
//         },
//         attendance: rec
//           ? {
//               ...plain(rec),
//               checkInTime: hhmm(rec.checkInTime),
//               checkOutTime: hhmm(rec.checkOutTime),
//             }
//           : null,
//       };
//     });
//     return {
//       date,
//       today: r.today,
//       config: r.config,
//       scope: r.scope,
//       holiday: r.holidays.get(date) ?? null,
//       shifts,
//       counts,
//       totalEmployees: rows.length,
//       rows,
//     };
//   }

//   /* ---------------------------------------------------- mark a day */

//   private checkStatusAllowed(config: AttendanceConfig, status: AttStatus) {
//     const f = config.features;
//     if (status === "week_off" && !f.weekOff) {
//       throw new BadRequestError("Week Off is switched off for this branch");
//     }
//     if (status === "holiday" && !f.holidays) {
//       throw new BadRequestError("Holidays are switched off for this branch");
//     }
//     if (LEAVE_STATUSES.includes(status) && !f.leaves) {
//       throw new BadRequestError("Leaves are switched off for this branch");
//     }
//   }

//   async markDay(creator: CreatorContext, data: MarkDayInput) {
//     if (!ATTENDANCE_STATUS_LIST.includes(data.status)) {
//       throw new BadRequestError("Unknown attendance status");
//     }
//     if (!isDateStr(data.date)) throw new BadRequestError("Use YYYY-MM-DD");
//     const employee = await Employee.findOne({
//       where: { id: data.employeeId, tenantId: creator.tenantId },
//     });
//     if (!employee) throw new NotFoundError("Employee not found");
//     this.assertLocationAllowed(creator, employee.locationId);

//     const { config } = await this.getConfig(
//       creator.tenantId,
//       employee.locationId,
//     );
//     this.checkStatusAllowed(config, data.status);

//     if (data.date < employee.dateOfJoining) {
//       throw new BadRequestError(
//         `${employee.name} joined on ${employee.dateOfJoining}. You can't mark a day before that.`,
//       );
//     }
//     if (WORK_STATUSES.includes(data.status) && data.date > istToday()) {
//       throw new BadRequestError(
//         "You can't mark Present / Half Day / Absent for a future date",
//       );
//     }
//     if (data.checkInTime && timeToMin(data.checkInTime) == null) {
//       throw new BadRequestError("In time must look like 09:30");
//     }
//     if (data.checkOutTime && timeToMin(data.checkOutTime) == null) {
//       throw new BadRequestError("Out time must look like 18:00");
//     }

//     const shift = config.features.shifts
//       ? await this.shiftById(creator.tenantId, employee.shiftId)
//       : null;

//     return sequelize.transaction(async (transaction: Transaction) => {
//       const existing = await EmployeeAttendance.findOne({
//         where: { employeeId: data.employeeId, attendanceDate: data.date },
//         transaction,
//         lock: transaction.LOCK.UPDATE,
//       });

//       // Only days where the person actually worked carry times / hours.
//       const works = data.status === "present" || data.status === "half_day";
//       const inTime =
//         data.checkInTime !== undefined
//           ? data.checkInTime
//           : (existing?.checkInTime ?? null);
//       const outTime =
//         data.checkOutTime !== undefined
//           ? data.checkOutTime
//           : (existing?.checkOutTime ?? null);
//       const t = works
//         ? computeTimes(inTime, outTime, shift)
//         : {
//             lateMinutes: 0,
//             earlyExitMinutes: 0,
//             workedHours: null,
//             overtimeHours: null,
//           };

//       const hours =
//         data.hoursWorked !== undefined
//           ? data.hoursWorked
//           : works &&
//               (data.checkInTime !== undefined ||
//                 data.checkOutTime !== undefined) &&
//               t.workedHours != null
//             ? t.workedHours
//             : undefined;
//       const overtime =
//         data.overtimeHours !== undefined
//           ? data.overtimeHours
//           : works &&
//               config.autoOvertime &&
//               (data.checkInTime !== undefined ||
//                 data.checkOutTime !== undefined) &&
//               t.overtimeHours != null
//             ? t.overtimeHours
//             : undefined;

//       const common: any = {
//         status: data.status,
//         checkInTime: works ? normTime(inTime) : null,
//         checkOutTime: works ? normTime(outTime) : null,
//         lateMinutes: works ? t.lateMinutes : 0,
//         earlyExitMinutes: works ? t.earlyExitMinutes : 0,
//         shiftId: works && shift ? shift.id : null,
//       };

//       if (!existing) {
//         return EmployeeAttendance.create(
//           {
//             tenantId: creator.tenantId,
//             locationId: employee.locationId,
//             employeeId: data.employeeId,
//             attendanceDate: data.date,
//             remarks: data.remarks || null,
//             hoursWorked:
//               works && hours != null ? Number(hours).toFixed(2) : null,
//             overtimeHours:
//               works && overtime != null ? Number(overtime).toFixed(2) : null,
//             source: "manual",
//             markedBy: creator.userId,
//             ...common,
//           } as any,
//           { transaction },
//         );
//       }

//       const statusChanged = existing.status !== data.status;
//       // Turning an automatic Week Off / Holiday into a worked day needs no
//       // explanation; changing something a person marked does.
//       const needsRemark = statusChanged && existing.source !== "auto";
//       if (needsRemark && !data.editRemarks?.trim()) {
//         throw new BadRequestError(
//           `This day is already marked as "${STATUS_LABEL[existing.status as AttStatus] ?? existing.status}". Add a remark explaining the change to "${STATUS_LABEL[data.status]}".`,
//         );
//       }
//       await existing.update(
//         {
//           ...common,
//           remarks: data.remarks !== undefined ? data.remarks : existing.remarks,
//           hoursWorked: !works
//             ? null
//             : hours !== undefined
//               ? hours != null
//                 ? Number(hours).toFixed(2)
//                 : null
//               : existing.hoursWorked,
//           overtimeHours: !works
//             ? null
//             : overtime !== undefined
//               ? overtime != null
//                 ? Number(overtime).toFixed(2)
//                 : null
//               : existing.overtimeHours,
//           source: "manual",
//           ...(statusChanged
//             ? {
//                 editedBy: creator.userId,
//                 editedAt: new Date(),
//                 editRemarks:
//                   data.editRemarks?.trim() || "Changed from automatic",
//               }
//             : {}),
//         },
//         { transaction },
//       );
//       return existing;
//     });
//   }

//   /** Mark many at once. Never touches a day that already has a value. */
//   async bulkMark(
//     creator: CreatorContext,
//     data: {
//       locationId: string;
//       date: string;
//       status: AttStatus;
//       employeeIds?: string[];
//     },
//   ) {
//     await this.requireLocation(creator, data.locationId);
//     if (!isDateStr(data.date)) throw new BadRequestError("Use YYYY-MM-DD");
//     const { config } = await this.getConfig(creator.tenantId, data.locationId);
//     this.checkStatusAllowed(config, data.status);
//     if (WORK_STATUSES.includes(data.status) && data.date > istToday()) {
//       throw new BadRequestError(
//         "You can't mark Present / Half Day / Absent for a future date",
//       );
//     }
//     const r = await this.buildRange(
//       creator,
//       data.locationId,
//       data.date,
//       data.date,
//       { employeeIds: data.employeeIds },
//     );
//     let marked = 0;
//     let skipped = 0;
//     for (const e of r.employees) {
//       const day = e.days[0];
//       if (e.employee.status !== "active" || day.kind !== "unmarked") {
//         skipped += 1;
//         continue;
//       }
//       await EmployeeAttendance.findOrCreate({
//         where: { employeeId: e.employee.id, attendanceDate: data.date },
//         defaults: {
//           tenantId: creator.tenantId,
//           locationId: data.locationId,
//           employeeId: e.employee.id,
//           attendanceDate: data.date,
//           status: data.status,
//           source: "manual",
//           markedBy: creator.userId,
//         } as any,
//       });
//       marked += 1;
//     }
//     return { marked, skipped };
//   }

//   /* ------------------------------------------- register / report / profile */

//   private empOut(e: Employee, locName?: string) {
//     return {
//       id: e.id,
//       name: e.name,
//       employeeCode: e.employeeCode,
//       category: e.category,
//       customCategory: e.customCategory,
//       employmentType: e.employmentType,
//       status: e.status,
//       locationId: e.locationId,
//       locationName: locName ?? null,
//       dateOfJoining: e.dateOfJoining,
//       weeklyOffDays: (e.weeklyOffDays as number[] | null) ?? [],
//       weeklyOffFrom: e.weeklyOffFrom ?? null,
//       shiftId: e.shiftId,
//     };
//   }

//   private dayOut(d: ResolvedDay) {
//     const r = d.record;
//     return {
//       date: d.date,
//       kind: d.kind,
//       status: d.status,
//       source: d.source,
//       holidayName: d.holidayName ?? null,
//       checkInTime: r?.checkInTime ?? null,
//       checkOutTime: r?.checkOutTime ?? null,
//       lateMinutes: r?.lateMinutes ?? 0,
//       earlyExitMinutes: r?.earlyExitMinutes ?? 0,
//       hoursWorked: r?.hoursWorked != null ? Number(r.hoursWorked) : null,
//       overtimeHours: r?.overtimeHours != null ? Number(r.overtimeHours) : null,
//       remarks: r?.remarks ?? null,
//       edited: !!r?.editedAt,
//       editRemarks: r?.editRemarks ?? null,
//     };
//   }

//   /** Excel-style month grid for one branch. */
//   async getRegister(
//     creator: CreatorContext,
//     locationId: string,
//     month: string,
//   ) {
//     const loc = await this.requireLocation(creator, locationId);
//     const m = /^(\d{4})-(\d{2})$/.exec(month || "");
//     if (!m) throw new BadRequestError("Use YYYY-MM for the month");
//     const { start, end } = monthRange(Number(m[1]), Number(m[2]));
//     const r = await this.buildRange(creator, locationId, start, end);

//     const dayTotals = r.dates.map((date, i) => {
//       const t = {
//         date,
//         present: 0,
//         half_day: 0,
//         absent: 0,
//         week_off: 0,
//         holiday: 0,
//         leave: 0,
//       };
//       for (const e of r.employees) {
//         const s = e.days[i].status;
//         if (!s) continue;
//         if (LEAVE_STATUSES.includes(s)) t.leave += 1;
//         else (t as any)[s] += 1;
//       }
//       return t;
//     });
//     let totals = emptySummary();
//     for (const e of r.employees) totals = addSummary(totals, e.summary);

//     return {
//       month,
//       start,
//       end,
//       today: r.today,
//       location: { id: loc.id, name: loc.name },
//       config: r.config,
//       holidays: [...r.holidays].map(([date, name]) => ({ date, name })),
//       dates: r.dates,
//       employees: r.employees.map((e) => ({
//         employee: this.empOut(e.employee, loc.name),
//         summary: e.summary,
//         days: e.days.map((d) => this.dayOut(d)),
//       })),
//       dayTotals,
//       totals,
//     };
//   }

//   /** All-employee report for a date range (one branch or all you can see). */
//   async getReport(
//     creator: CreatorContext,
//     q: {
//       locationId?: string;
//       startDate: string;
//       endDate: string;
//       employeeId?: string;
//       category?: string;
//       status?: string;
//       includeDetail?: boolean;
//     },
//   ) {
//     let locs: Location[];
//     if (q.locationId) {
//       locs = [await this.requireLocation(creator, q.locationId)];
//     } else {
//       locs = await this.accessibleLocations(creator);
//     }
//     let employeeIds: string[] | undefined;
//     if (q.employeeId) {
//       const e = await Employee.findOne({
//         where: { id: q.employeeId, tenantId: creator.tenantId },
//       });
//       if (!e) throw new NotFoundError("Employee not found");
//       this.assertLocationAllowed(creator, e.locationId);
//       locs = locs.filter((l) => l.id === e.locationId);
//       employeeIds = [e.id];
//     }

//     const today = istToday();
//     const employees: any[] = [];
//     const perBranch: any[] = [];
//     let totals = emptySummary();
//     let configUsed: AttendanceConfig | null = null;
//     for (const loc of locs) {
//       const r = await this.buildRange(creator, loc.id, q.startDate, q.endDate, {
//         employeeIds,
//       });
//       configUsed = configUsed ?? r.config;
//       let branchTotals = emptySummary();
//       for (const e of r.employees) {
//         if (q.category && e.employee.category !== q.category) continue;
//         const row: any = {
//           employee: this.empOut(e.employee, loc.name),
//           summary: e.summary,
//         };
//         if (q.includeDetail) {
//           let days = e.days.filter((d) => d.kind !== "before_joining");
//           if (q.status === "unmarked") {
//             days = days.filter((d) => d.kind === "unmarked");
//           } else if (q.status) {
//             days = days.filter((d) => d.status === q.status);
//           }
//           row.days = days.map((d) => this.dayOut(d));
//         }
//         // A "months" breakdown when the range is longer than a month (year view).
//         if (r.dates.length > 31) {
//           const byMonth = new Map<string, ResolvedDay[]>();
//           for (const d of e.days) {
//             const k = d.date.slice(0, 7);
//             if (!byMonth.has(k)) byMonth.set(k, []);
//             byMonth.get(k)!.push(d);
//           }
//           row.months = [...byMonth].map(([month, ds]) => ({
//             month,
//             summary: summarize(ds, today, r.config),
//           }));
//         }
//         employees.push(row);
//         branchTotals = addSummary(branchTotals, e.summary);
//       }
//       perBranch.push({
//         location: { id: loc.id, name: loc.name },
//         employees: r.employees.filter(
//           (e) => !q.category || e.employee.category === q.category,
//         ).length,
//         summary: branchTotals,
//       });
//       totals = addSummary(totals, branchTotals);
//     }
//     return {
//       period: { startDate: q.startDate, endDate: q.endDate, today },
//       config: configUsed ?? mergeConfig(),
//       branches: perBranch,
//       employees,
//       totals,
//     };
//   }

//   /** One employee: every day in the range + summary (+ month-by-month for a year). */
//   async getEmployeeRange(
//     creator: CreatorContext,
//     employeeId: string,
//     startDate: string,
//     endDate: string,
//   ) {
//     const e = await Employee.findOne({
//       where: { id: employeeId, tenantId: creator.tenantId },
//     });
//     if (!e) throw new NotFoundError("Employee not found");
//     this.assertLocationAllowed(creator, e.locationId);
//     const loc = await Location.findByPk(e.locationId);
//     const r = await this.buildRange(creator, e.locationId, startDate, endDate, {
//       employeeIds: [e.id],
//     });
//     const row = r.employees[0];
//     if (!row) throw new NotFoundError("Employee not found");
//     const byMonth = new Map<string, ResolvedDay[]>();
//     for (const d of row.days) {
//       const k = d.date.slice(0, 7);
//       if (!byMonth.has(k)) byMonth.set(k, []);
//       byMonth.get(k)!.push(d);
//     }
//     const shift = await this.shiftById(creator.tenantId, e.shiftId);
//     return {
//       employee: this.empOut(e, loc?.name),
//       shift,
//       period: { startDate, endDate, today: r.today },
//       config: r.config,
//       summary: row.summary,
//       months: [...byMonth].map(([month, ds]) => ({
//         month,
//         summary: summarize(ds, r.today, r.config),
//       })),
//       days: row.days.map((d) => this.dayOut(d)),
//     };
//   }

//   /* ------------------------------------------------------------ devices */

//   async listDevices(creator: CreatorContext, locationId: string) {
//     await this.requireLocation(creator, locationId);
//     const rows = await AttendanceDevice.findAll({
//       where: { tenantId: creator.tenantId, locationId },
//       order: [["createdAt", "ASC"]],
//     });
//     return rows.map((d) => ({
//       id: d.id,
//       name: d.name,
//       serialNo: d.serialNo,
//       status: d.status,
//       lastSeenAt: d.lastSeenAt,
//     }));
//   }

//   private hashToken(token: string) {
//     return crypto.createHash("sha256").update(token).digest("hex");
//   }

//   /** The token is shown ONCE; only its hash is stored. */
//   async createDevice(
//     creator: CreatorContext,
//     data: { locationId: string; name: string; serialNo?: string },
//   ) {
//     await this.requireLocation(creator, data.locationId);
//     if (!data.name?.trim()) throw new BadRequestError("Give the device a name");
//     const token = "atd_" + crypto.randomBytes(24).toString("hex");
//     const d = await AttendanceDevice.create({
//       tenantId: creator.tenantId,
//       locationId: data.locationId,
//       name: data.name.trim(),
//       serialNo: data.serialNo?.trim() || null,
//       tokenHash: this.hashToken(token),
//     } as any);
//     return { id: d.id, name: d.name, token };
//   }

//   async setDeviceStatus(
//     creator: CreatorContext,
//     id: string,
//     status: "active" | "disabled",
//   ) {
//     const d = await AttendanceDevice.findOne({
//       where: { id, tenantId: creator.tenantId },
//     });
//     if (!d) throw new NotFoundError("Device not found");
//     this.assertLocationAllowed(creator, d.locationId);
//     await d.update({ status });
//     return { id, status };
//   }

//   /**
//    * A device pushes raw punches (shop-local date + time). First punch of the
//    * day = in, last = out. A day marked absent / leave by a person is left
//    * alone; an automatic week off / holiday becomes Present (they came in).
//    */
//   async ingestPunches(
//     token: string,
//     punches: Array<{ userId: string; date: string; time: string }>,
//   ) {
//     if (!token) throw new UnauthorizedError("Device token missing");
//     const device = await AttendanceDevice.findOne({
//       where: { tokenHash: this.hashToken(token) },
//     });
//     if (!device || device.status !== "active") {
//       throw new UnauthorizedError("Unknown or disabled device");
//     }
//     await device.update({ lastSeenAt: new Date() });

//     const touched = new Map<string, { employeeId: string; date: string }>();
//     let stored = 0;
//     let unknown = 0;
//     for (const p of punches.slice(0, 2000)) {
//       const t = normTime(p.time);
//       if (!p?.userId || !isDateStr(p.date) || !t) continue;
//       const emp = await Employee.findOne({
//         where: {
//           tenantId: device.tenantId,
//           locationId: device.locationId,
//           deviceUserId: String(p.userId),
//           status: "active",
//         },
//       });
//       const [, created] = await AttendancePunch.findOrCreate({
//         where: {
//           deviceId: device.id,
//           deviceUserId: String(p.userId),
//           punchDate: p.date,
//           punchTime: t,
//         },
//         defaults: {
//           tenantId: device.tenantId,
//           locationId: device.locationId,
//           deviceId: device.id,
//           employeeId: emp?.id ?? null,
//           deviceUserId: String(p.userId),
//           punchDate: p.date,
//           punchTime: t,
//           processed: false,
//         } as any,
//       });
//       if (created) stored += 1;
//       if (!emp) unknown += 1;
//       else
//         touched.set(`${emp.id}|${p.date}`, {
//           employeeId: emp.id,
//           date: p.date,
//         });
//     }
//     for (const { employeeId, date } of touched.values()) {
//       await this.applyPunchesToDay(device, employeeId, date);
//     }
//     return { stored, unknownUsers: unknown, daysUpdated: touched.size };
//   }

//   private async applyPunchesToDay(
//     device: AttendanceDevice,
//     employeeId: string,
//     date: string,
//   ) {
//     const emp = await Employee.findByPk(employeeId);
//     if (!emp || date < emp.dateOfJoining) return;
//     const punches = await AttendancePunch.findAll({
//       where: { employeeId, punchDate: date },
//       order: [["punchTime", "ASC"]],
//     });
//     if (!punches.length) return;
//     const first = hhmm(punches[0].punchTime)!;
//     const lastP = hhmm(punches[punches.length - 1].punchTime)!;
//     const out =
//       punches.length > 1 && timeToMin(lastP)! - timeToMin(first)! >= 1
//         ? lastP
//         : null;
//     const { config } = await this.getConfig(device.tenantId, device.locationId);
//     const shift = config.features.shifts
//       ? await this.shiftById(device.tenantId, emp.shiftId)
//       : null;
//     const t = computeTimes(first, out, shift);

//     await sequelize.transaction(async (transaction) => {
//       const existing = await EmployeeAttendance.findOne({
//         where: { employeeId, attendanceDate: date },
//         transaction,
//         lock: transaction.LOCK.UPDATE,
//       });
//       const timeFields: any = {
//         checkInTime: normTime(first),
//         checkOutTime: out ? normTime(out) : null,
//         lateMinutes: t.lateMinutes,
//         earlyExitMinutes: t.earlyExitMinutes,
//         hoursWorked: t.workedHours != null ? t.workedHours.toFixed(2) : null,
//         overtimeHours:
//           config.autoOvertime && t.overtimeHours != null
//             ? t.overtimeHours.toFixed(2)
//             : null,
//         shiftId: shift?.id ?? null,
//       };
//       if (!existing) {
//         await EmployeeAttendance.create(
//           {
//             tenantId: device.tenantId,
//             locationId: device.locationId,
//             employeeId,
//             attendanceDate: date,
//             status: "present",
//             source: "device",
//             // markedBy is required and a device has no user, so the
//             // company's first super admin is recorded as the marker.
//             markedBy: await this.systemUserId(device.tenantId),
//             ...timeFields,
//           } as any,
//           { transaction },
//         );
//       } else if (
//         existing.status === "present" ||
//         existing.status === "half_day"
//       ) {
//         await existing.update(timeFields, { transaction });
//       } else if (existing.source === "auto") {
//         await existing.update(
//           { ...timeFields, status: "present", source: "device" },
//           { transaction },
//         );
//       }
//     });
//     await AttendancePunch.update(
//       { processed: true },
//       { where: { employeeId, punchDate: date } },
//     );
//   }

//   private async systemUserId(tenantId: string) {
//     const role = await Role.findOne({ where: { name: "tenant_super_admin" } });
//     const u = role
//       ? await User.findOne({
//           where: { tenantId, roleId: role.id, isActive: true },
//           order: [["createdAt", "ASC"]],
//         })
//       : null;
//     if (!u) throw new BadRequestError("No super admin found for this company");
//     return u.id;
//   }
// }

// export default new AttendanceService();

import crypto from "crypto";
import { Op, Transaction } from "sequelize";
import Employee from "../db/models/employee";
import EmployeeAttendance from "../db/models/employeeAttendance";
import Location from "../db/models/location";
import Role from "../db/models/role";
import User from "../db/models/user";
import sequelize from "../db/models/sequelize";
import AttendanceSetting from "../db/models/attendanceSettings";
import AttendanceShift from "../db/models/attendanceShift";
import AttendanceHoliday from "../db/models/attendanceHoliday";
import AttendanceDevice from "../db/models/attendanceDevice";
import AttendancePunch from "../db/models/attendancePunch";
import auditLogService from "./auditLog.service";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from "../utils/errors/app.error";
import {
  AttendanceConfig,
  AttStatus,
  ATTENDANCE_STATUS_LIST,
  LEAVE_STATUSES,
  STATUS_LABEL,
  ResolvedDay,
  addDays,
  addSummary,
  computeTimes,
  eachDate,
  emptySummary,
  isDateStr,
  istToday,
  mergeConfig,
  monthRange,
  normTime,
  resolveDay,
  summarize,
  timeToMin,
  DayRecord,
} from "../utils/attendanceCalc";

export interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

export interface MarkDayInput {
  employeeId: string;
  date: string;
  status: AttStatus;
  remarks?: string;
  editRemarks?: string;
  hoursWorked?: number | null;
  overtimeHours?: number | null;
  checkInTime?: string | null;
  checkOutTime?: string | null;
}

const MAX_RANGE_DAYS = 400;

function plain(r: any): any {
  return r && typeof r.get === "function" ? r.get({ plain: true }) : r;
}

/** Sequelize hands TIME back as "HH:mm:ss"; keep that, trim to HH:mm for the UI. */
const hhmm = (t: string | null | undefined) =>
  t ? String(t).slice(0, 5) : null;

function toDayRecord(r: any): DayRecord {
  const p = plain(r);
  return {
    id: p.id,
    status: p.status,
    source: p.source ?? "manual",
    checkInTime: hhmm(p.checkInTime),
    checkOutTime: hhmm(p.checkOutTime),
    lateMinutes: Number(p.lateMinutes ?? 0),
    earlyExitMinutes: Number(p.earlyExitMinutes ?? 0),
    hoursWorked: p.hoursWorked ?? null,
    overtimeHours: p.overtimeHours ?? null,
    remarks: p.remarks ?? null,
    editRemarks: p.editRemarks ?? null,
    editedAt: p.editedAt ?? null,
  };
}

class AttendanceService {
  /* ------------------------------------------------------------ access */

  private assertLocationAllowed(creator: CreatorContext, locationId: string) {
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(locationId)
    ) {
      throw new ForbiddenError(
        "You can only manage attendance at your own branch",
      );
    }
  }

  private async requireLocation(creator: CreatorContext, locationId: string) {
    this.assertLocationAllowed(creator, locationId);
    const loc = await Location.findOne({
      where: { id: locationId, tenantId: creator.tenantId },
    });
    if (!loc) throw new NotFoundError("Branch not found");
    return loc;
  }

  private async accessibleLocations(creator: CreatorContext) {
    const where: any = { tenantId: creator.tenantId };
    if (creator.role !== "tenant_super_admin") {
      where.id = { [Op.in]: creator.locationIds };
    }
    return Location.findAll({ where, order: [["name", "ASC"]] });
  }

  /* ---------------------------------------------------------- settings */

  /** Branch override -> company default -> built-in defaults. */
  async getConfig(tenantId: string, locationId: string) {
    const rows = await AttendanceSetting.findAll({
      where: {
        tenantId,
        locationId: { [Op.or]: [locationId, null] } as any,
      },
    });
    const branch = rows.find((r) => r.locationId === locationId);
    const company = rows.find((r) => r.locationId == null);
    const config = mergeConfig(company?.config, branch?.config);
    return {
      config,
      scope: branch ? "branch" : company ? "company" : "default",
    } as const;
  }

  async getSettings(creator: CreatorContext, locationId: string) {
    await this.requireLocation(creator, locationId);
    return this.getConfig(creator.tenantId, locationId);
  }

  /**
   * Save the switches. locationId = a branch; null = company default (super
   * admin only). Stored as the full merged config so later default changes
   * never silently flip a branch's choices.
   */
  async saveSettings(
    creator: CreatorContext,
    locationId: string | null,
    partial: unknown,
  ) {
    if (locationId == null) {
      if (creator.role !== "tenant_super_admin") {
        throw new ForbiddenError(
          "Only a super admin can change the company-wide default",
        );
      }
    } else {
      await this.requireLocation(creator, locationId);
    }
    const base =
      locationId == null
        ? mergeConfig()
        : (await this.getConfig(creator.tenantId, locationId)).config;
    const next = mergeConfig(base, partial);

    const existing = await AttendanceSetting.findOne({
      where: { tenantId: creator.tenantId, locationId: locationId as any },
    });
    if (existing) {
      await existing.update({ config: next as any, updatedBy: creator.userId });
    } else {
      await AttendanceSetting.create({
        tenantId: creator.tenantId,
        locationId,
        config: next as any,
        updatedBy: creator.userId,
      } as any);
    }
    return locationId == null
      ? { config: next, scope: "company" as const }
      : this.getConfig(creator.tenantId, locationId);
  }

  /* ------------------------------------------------------------ shifts */

  async listShifts(creator: CreatorContext, locationId: string) {
    await this.requireLocation(creator, locationId);
    const rows = await AttendanceShift.findAll({
      where: { tenantId: creator.tenantId, locationId, isActive: true },
      order: [["startTime", "ASC"]],
    });
    return rows.map((r) => this.shiftOut(r));
  }

  private shiftOut(r: AttendanceShift) {
    return {
      id: r.id,
      locationId: r.locationId,
      name: r.name,
      startTime: hhmm(r.startTime),
      endTime: hhmm(r.endTime),
      graceMinutes: r.graceMinutes,
    };
  }

  private checkShiftInput(d: {
    name?: string;
    startTime?: string;
    endTime?: string;
    graceMinutes?: number;
  }) {
    if (d.startTime !== undefined && timeToMin(d.startTime) == null) {
      throw new BadRequestError("Start time must look like 09:30");
    }
    if (d.endTime !== undefined && timeToMin(d.endTime) == null) {
      throw new BadRequestError("End time must look like 18:00");
    }
    if (
      d.graceMinutes !== undefined &&
      (!Number.isInteger(d.graceMinutes) ||
        d.graceMinutes < 0 ||
        d.graceMinutes > 180)
    ) {
      throw new BadRequestError("Grace minutes must be between 0 and 180");
    }
  }

  async createShift(
    creator: CreatorContext,
    data: {
      locationId: string;
      name: string;
      startTime: string;
      endTime: string;
      graceMinutes?: number;
    },
  ) {
    await this.requireLocation(creator, data.locationId);
    this.checkShiftInput(data);
    if (!data.name?.trim()) throw new BadRequestError("Give the shift a name");
    const r = await AttendanceShift.create({
      tenantId: creator.tenantId,
      locationId: data.locationId,
      name: data.name.trim(),
      startTime: normTime(data.startTime)!,
      endTime: normTime(data.endTime)!,
      graceMinutes: data.graceMinutes ?? 10,
    } as any);
    return this.shiftOut(r);
  }

  private async findShift(creator: CreatorContext, id: string) {
    const s = await AttendanceShift.findOne({
      where: { id, tenantId: creator.tenantId },
    });
    if (!s) throw new NotFoundError("Shift not found");
    this.assertLocationAllowed(creator, s.locationId);
    return s;
  }

  async updateShift(
    creator: CreatorContext,
    id: string,
    data: {
      name?: string;
      startTime?: string;
      endTime?: string;
      graceMinutes?: number;
    },
  ) {
    const s = await this.findShift(creator, id);
    this.checkShiftInput(data);
    await s.update({
      name: data.name?.trim() || s.name,
      startTime: data.startTime ? normTime(data.startTime)! : s.startTime,
      endTime: data.endTime ? normTime(data.endTime)! : s.endTime,
      graceMinutes: data.graceMinutes ?? s.graceMinutes,
    });
    return this.shiftOut(s);
  }

  /** Past days keep the late / early numbers already worked out; only the shift is retired. */
  async deleteShift(creator: CreatorContext, id: string) {
    const s = await this.findShift(creator, id);
    await sequelize.transaction(async (transaction) => {
      await s.update({ isActive: false }, { transaction });
      await Employee.update(
        { shiftId: null },
        { where: { shiftId: id, tenantId: creator.tenantId }, transaction },
      );
    });
    return { id };
  }

  private async shiftById(tenantId: string, id: string | null | undefined) {
    if (!id) return null;
    const s = await AttendanceShift.findOne({
      where: { id, tenantId, isActive: true },
    });
    return s
      ? {
          id: s.id,
          startTime: hhmm(s.startTime)!,
          endTime: hhmm(s.endTime)!,
          graceMinutes: s.graceMinutes,
        }
      : null;
  }

  /* ---------------------------------------------------------- holidays */

  async listHolidays(
    creator: CreatorContext,
    locationId: string,
    year?: number,
  ) {
    await this.requireLocation(creator, locationId);
    const where: any = { tenantId: creator.tenantId, locationId };
    if (year) {
      where.holidayDate = { [Op.between]: [`${year}-01-01`, `${year}-12-31`] };
    }
    const rows = await AttendanceHoliday.findAll({
      where,
      order: [["holidayDate", "ASC"]],
    });
    return rows.map((r) => ({
      id: r.id,
      locationId: r.locationId,
      date: r.holidayDate,
      name: r.name,
    }));
  }

  /** applyToAll = every branch the caller can manage. */
  async createHoliday(
    creator: CreatorContext,
    data: {
      locationId?: string;
      applyToAll?: boolean;
      date: string;
      name: string;
    },
  ) {
    if (!isDateStr(data.date)) throw new BadRequestError("Use YYYY-MM-DD");
    if (!data.name?.trim()) {
      throw new BadRequestError("Give the holiday a name, e.g. Diwali");
    }
    let locationIds: string[];
    if (data.applyToAll) {
      locationIds = (await this.accessibleLocations(creator)).map((l) => l.id);
    } else {
      if (!data.locationId) throw new BadRequestError("Choose a branch");
      await this.requireLocation(creator, data.locationId);
      locationIds = [data.locationId];
    }
    let created = 0;
    for (const lid of locationIds) {
      const existing = await AttendanceHoliday.findOne({
        where: { locationId: lid, holidayDate: data.date },
      });
      if (existing) {
        await existing.update({ name: data.name.trim() });
      } else {
        await AttendanceHoliday.create({
          tenantId: creator.tenantId,
          locationId: lid,
          holidayDate: data.date,
          name: data.name.trim(),
          createdBy: creator.userId,
        } as any);
        created += 1;
      }
    }
    return { branches: locationIds.length, created };
  }

  /**
   * Removing a holiday also removes the days that were filled in
   * automatically for it - but never a day somebody marked or edited by hand.
   */
  async deleteHoliday(creator: CreatorContext, id: string) {
    const h = await AttendanceHoliday.findOne({
      where: { id, tenantId: creator.tenantId },
    });
    if (!h) throw new NotFoundError("Holiday not found");
    this.assertLocationAllowed(creator, h.locationId);
    await sequelize.transaction(async (transaction) => {
      await EmployeeAttendance.destroy({
        where: {
          tenantId: creator.tenantId,
          locationId: h.locationId,
          attendanceDate: h.holidayDate,
          status: "holiday",
          source: "auto",
          editedAt: null,
        } as any,
        transaction,
      });
      await h.destroy({ transaction });
    });
    return { id };
  }

  /* --------------------------------------------- the core range builder */

  /**
   * Everything the register, the reports and the employee profile need:
   * each employee's resolved days + summary for [start, end] in one branch.
   * Past automatic Week Off / Holiday days are SAVED (source "auto") the first
   * time they are looked at, so later rule changes never rewrite history.
   */
  private async buildRange(
    creator: CreatorContext,
    locationId: string,
    start: string,
    end: string,
    opts: { employeeIds?: string[]; materialize?: boolean } = {},
  ) {
    if (!isDateStr(start) || !isDateStr(end)) {
      throw new BadRequestError("Use YYYY-MM-DD dates");
    }
    if (start > end) throw new BadRequestError("Start date is after end date");
    if (eachDate(start, end).length > MAX_RANGE_DAYS) {
      throw new BadRequestError("Choose a range of at most 13 months");
    }
    const today = istToday();
    const { config, scope } = await this.getConfig(
      creator.tenantId,
      locationId,
    );

    const recordRows = await EmployeeAttendance.findAll({
      where: {
        tenantId: creator.tenantId,
        locationId,
        attendanceDate: { [Op.between]: [start, end] },
        ...(opts.employeeIds
          ? { employeeId: { [Op.in]: opts.employeeIds } }
          : {}),
      },
    });
    const recordsByEmp = new Map<string, Map<string, DayRecord>>();
    const idsWithRecords = new Set<string>();
    for (const r of recordRows) {
      const p = plain(r);
      idsWithRecords.add(p.employeeId);
      if (!recordsByEmp.has(p.employeeId))
        recordsByEmp.set(p.employeeId, new Map());
      recordsByEmp.get(p.employeeId)!.set(p.attendanceDate, toDayRecord(p));
    }

    const empWhere: any = { tenantId: creator.tenantId, locationId };
    if (opts.employeeIds) empWhere.id = { [Op.in]: opts.employeeIds };
    const employees = (
      await Employee.findAll({ where: empWhere, order: [["name", "ASC"]] })
    ).filter((e) => e.status === "active" || idsWithRecords.has(e.id));

    const holidayRows = await AttendanceHoliday.findAll({
      where: {
        tenantId: creator.tenantId,
        locationId,
        holidayDate: { [Op.between]: [start, end] },
      },
    });
    const holidays = new Map<string, string>(
      holidayRows.map((h) => [h.holidayDate, h.name]),
    );

    // Save past automatic days (once), then treat them like any other record.
    if (opts.materialize !== false) {
      const made = await this.materializeRows(
        creator,
        locationId,
        employees,
        recordsByEmp,
        holidays,
        config,
        start,
        end,
        today,
      );
      for (const [empId, byDate] of made) {
        if (!recordsByEmp.has(empId)) recordsByEmp.set(empId, new Map());
        for (const [d, rec] of byDate) recordsByEmp.get(empId)!.set(d, rec);
      }
    }

    const dates = eachDate(start, end);
    const out = employees.map((e) => {
      const rule = {
        dateOfJoining: e.dateOfJoining,
        weeklyOffDays: (e.weeklyOffDays as number[] | null) ?? null,
        weeklyOffFrom: e.weeklyOffFrom ?? null,
      };
      const recs = recordsByEmp.get(e.id) ?? new Map<string, DayRecord>();
      const days = dates.map((date) =>
        resolveDay({
          date,
          today,
          rule,
          record: recs.get(date) ?? null,
          holidays,
          config,
        }),
      );
      return { employee: e, days, summary: summarize(days, today, config) };
    });

    return { config, scope, today, holidays, dates, employees: out };
  }

  private async materializeRows(
    creator: CreatorContext,
    locationId: string,
    employees: Employee[],
    recordsByEmp: Map<string, Map<string, DayRecord>>,
    holidays: Map<string, string>,
    config: AttendanceConfig,
    start: string,
    end: string,
    today: string,
  ) {
    const made = new Map<string, Map<string, DayRecord>>();
    if (!config.features.weekOff && !config.features.holidays) return made;
    const last = end < today ? end : today;
    if (start > last) return made;
    const rows: any[] = [];
    for (const e of employees) {
      if (e.status !== "active") continue;
      const rule = {
        dateOfJoining: e.dateOfJoining,
        weeklyOffDays: (e.weeklyOffDays as number[] | null) ?? null,
        weeklyOffFrom: e.weeklyOffFrom ?? null,
      };
      const recs = recordsByEmp.get(e.id);
      for (const date of eachDate(start, last)) {
        if (date < rule.dateOfJoining || recs?.has(date)) continue;
        const r = resolveDay({
          date,
          today,
          rule,
          record: null,
          holidays,
          config,
        });
        if (r.kind !== "virtual" || !r.status) continue;
        rows.push({
          tenantId: creator.tenantId,
          locationId,
          employeeId: e.id,
          attendanceDate: date,
          status: r.status,
          source: "auto",
          remarks: r.status === "holiday" ? (r.holidayName ?? null) : null,
          markedBy: creator.userId,
        });
        if (!made.has(e.id)) made.set(e.id, new Map());
        made.get(e.id)!.set(date, {
          status: r.status,
          source: "auto",
          remarks: r.status === "holiday" ? (r.holidayName ?? null) : null,
        });
      }
    }
    if (rows.length) {
      await EmployeeAttendance.bulkCreate(rows, { ignoreDuplicates: true });
    }
    return made;
  }

  /**
   * Called before an employee's weekly off is changed: save the OLD rule's
   * days up to the day before the new rule starts, so history stays as it was.
   */
  async freezeWeekOffHistory(
    creator: CreatorContext,
    employee: Employee,
    newFrom: string | null,
  ) {
    const old = (employee.weeklyOffDays as number[] | null) ?? [];
    if (!old.length) return;
    const today = istToday();
    const upto = newFrom ? addDays(newFrom, -1) : today;
    const end = upto < today ? upto : today;
    const from = employee.weeklyOffFrom ?? employee.dateOfJoining;
    if (from > end) return;
    const { config } = await this.getConfig(
      creator.tenantId,
      employee.locationId,
    );
    const recs = await EmployeeAttendance.findAll({
      where: {
        employeeId: employee.id,
        attendanceDate: { [Op.between]: [from, end] },
      },
    });
    const have = new Map<string, DayRecord>(
      recs.map((r) => [plain(r).attendanceDate, toDayRecord(r)]),
    );
    const holidayRows = await AttendanceHoliday.findAll({
      where: {
        locationId: employee.locationId,
        holidayDate: { [Op.between]: [from, end] },
      },
    });
    const holidays = new Map<string, string>(
      holidayRows.map((h) => [h.holidayDate, h.name]),
    );
    await this.materializeRows(
      creator,
      employee.locationId,
      [employee],
      new Map([[employee.id, have]]),
      holidays,
      config,
      from,
      end,
      today,
    );
  }

  /* ------------------------------------------------------ one day (daily) */

  async getDay(creator: CreatorContext, locationId: string, date: string) {
    await this.requireLocation(creator, locationId);
    if (!isDateStr(date)) throw new BadRequestError("Use YYYY-MM-DD");
    const r = await this.buildRange(creator, locationId, date, date);
    const shifts = await this.listShifts(creator, locationId);
    const counts = {
      present: 0,
      half_day: 0,
      absent: 0,
      week_off: 0,
      holiday: 0,
      leave: 0,
      unmarked: 0,
    };
    const recs = await EmployeeAttendance.findAll({
      where: { tenantId: creator.tenantId, locationId, attendanceDate: date },
      include: [
        { model: User, as: "MarkedByUser", attributes: ["id", "name"] },
        { model: User, as: "EditedByUser", attributes: ["id", "name"] },
      ],
    });
    const recById = new Map(recs.map((x) => [x.employeeId, x]));
    const rows = r.employees.map((e) => {
      const day = e.days[0];
      const rec = recById.get(e.employee.id);
      const s = day.status;
      if (!s) counts.unmarked += day.kind === "unmarked" ? 1 : 0;
      else if (LEAVE_STATUSES.includes(s)) counts.leave += 1;
      else (counts as any)[s] += 1;
      return {
        employee: e.employee,
        day: {
          date: day.date,
          kind: day.kind,
          status: day.status,
          source: day.source,
          holidayName: day.holidayName ?? null,
        },
        attendance: rec
          ? {
              ...plain(rec),
              checkInTime: hhmm(rec.checkInTime),
              checkOutTime: hhmm(rec.checkOutTime),
            }
          : null,
      };
    });
    return {
      date,
      today: r.today,
      config: r.config,
      scope: r.scope,
      holiday: r.holidays.get(date) ?? null,
      shifts,
      counts,
      totalEmployees: rows.length,
      rows,
    };
  }

  /* ---------------------------------------------------- mark a day */

  private checkStatusAllowed(config: AttendanceConfig, status: AttStatus) {
    const f = config.features;
    if (status === "week_off" && !f.weekOff) {
      throw new BadRequestError("Week Off is switched off for this branch");
    }
    if (status === "holiday" && !f.holidays) {
      throw new BadRequestError("Holidays are switched off for this branch");
    }
    if (LEAVE_STATUSES.includes(status) && !f.leaves) {
      throw new BadRequestError("Leaves are switched off for this branch");
    }
  }

  async markDay(creator: CreatorContext, data: MarkDayInput) {
    if (!ATTENDANCE_STATUS_LIST.includes(data.status)) {
      throw new BadRequestError("Unknown attendance status");
    }
    if (!isDateStr(data.date)) throw new BadRequestError("Use YYYY-MM-DD");
    const employee = await Employee.findOne({
      where: { id: data.employeeId, tenantId: creator.tenantId },
    });
    if (!employee) throw new NotFoundError("Employee not found");
    this.assertLocationAllowed(creator, employee.locationId);

    const { config } = await this.getConfig(
      creator.tenantId,
      employee.locationId,
    );
    this.checkStatusAllowed(config, data.status);

    if (data.date < employee.dateOfJoining) {
      throw new BadRequestError(
        `${employee.name} joined on ${employee.dateOfJoining}. You can't mark a day before that.`,
      );
    }
    if (data.date > istToday()) {
      throw new BadRequestError(
        "You can't mark a future date - mark it on that day",
      );
    }
    if (data.checkInTime && timeToMin(data.checkInTime) == null) {
      throw new BadRequestError("In time must look like 09:30");
    }
    if (data.checkOutTime && timeToMin(data.checkOutTime) == null) {
      throw new BadRequestError("Out time must look like 18:00");
    }

    const shift = config.features.shifts
      ? await this.shiftById(creator.tenantId, employee.shiftId)
      : null;

    return sequelize.transaction(async (transaction: Transaction) => {
      const existing = await EmployeeAttendance.findOne({
        where: { employeeId: data.employeeId, attendanceDate: data.date },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      // Only days where the person actually worked carry times / hours.
      const works = data.status === "present" || data.status === "half_day";
      const inTime =
        data.checkInTime !== undefined
          ? data.checkInTime
          : (existing?.checkInTime ?? null);
      const outTime =
        data.checkOutTime !== undefined
          ? data.checkOutTime
          : (existing?.checkOutTime ?? null);
      const t = works
        ? computeTimes(inTime, outTime, shift)
        : {
            lateMinutes: 0,
            earlyExitMinutes: 0,
            workedHours: null,
            overtimeHours: null,
          };

      const hours =
        data.hoursWorked !== undefined
          ? data.hoursWorked
          : works &&
              (data.checkInTime !== undefined ||
                data.checkOutTime !== undefined) &&
              t.workedHours != null
            ? t.workedHours
            : undefined;
      const overtime =
        data.overtimeHours !== undefined
          ? data.overtimeHours
          : works &&
              config.autoOvertime &&
              (data.checkInTime !== undefined ||
                data.checkOutTime !== undefined) &&
              t.overtimeHours != null
            ? t.overtimeHours
            : undefined;

      const common: any = {
        status: data.status,
        checkInTime: works ? normTime(inTime) : null,
        checkOutTime: works ? normTime(outTime) : null,
        lateMinutes: works ? t.lateMinutes : 0,
        earlyExitMinutes: works ? t.earlyExitMinutes : 0,
        shiftId: works && shift ? shift.id : null,
      };

      if (!existing) {
        return EmployeeAttendance.create(
          {
            tenantId: creator.tenantId,
            locationId: employee.locationId,
            employeeId: data.employeeId,
            attendanceDate: data.date,
            remarks: data.remarks || null,
            hoursWorked:
              works && hours != null ? Number(hours).toFixed(2) : null,
            overtimeHours:
              works && overtime != null ? Number(overtime).toFixed(2) : null,
            source: "manual",
            markedBy: creator.userId,
            ...common,
          } as any,
          { transaction },
        );
      }

      const statusChanged = existing.status !== data.status;
      // Turning an automatic Week Off / Holiday into a worked day needs no
      // explanation; changing something a person marked does.
      const needsRemark = statusChanged && existing.source !== "auto";
      if (needsRemark && !data.editRemarks?.trim()) {
        throw new BadRequestError(
          `This day is already marked as "${STATUS_LABEL[existing.status as AttStatus] ?? existing.status}". Add a remark explaining the change to "${STATUS_LABEL[data.status]}".`,
        );
      }
      await existing.update(
        {
          ...common,
          remarks: data.remarks !== undefined ? data.remarks : existing.remarks,
          hoursWorked: !works
            ? null
            : hours !== undefined
              ? hours != null
                ? Number(hours).toFixed(2)
                : null
              : existing.hoursWorked,
          overtimeHours: !works
            ? null
            : overtime !== undefined
              ? overtime != null
                ? Number(overtime).toFixed(2)
                : null
              : existing.overtimeHours,
          source: "manual",
          ...(statusChanged
            ? {
                editedBy: creator.userId,
                editedAt: new Date(),
                editRemarks:
                  data.editRemarks?.trim() || "Changed from automatic",
              }
            : {}),
        },
        { transaction },
      );
      return existing;
    });
  }

  /**
   * Take a mark OFF a day (it goes back to "not marked"). Used when a day was
   * marked by mistake - including a future day marked in advance.
   * - a day filled in automatically (week off / holiday) can't be removed,
   *   change its status instead;
   * - removing something from today or the past needs a reason;
   * - the removed entry is written to the audit log.
   */
  async clearDay(
    creator: CreatorContext,
    data: { employeeId: string; date: string; reason?: string },
  ) {
    if (!isDateStr(data.date)) throw new BadRequestError("Use YYYY-MM-DD");
    const employee = await Employee.findOne({
      where: { id: data.employeeId, tenantId: creator.tenantId },
    });
    if (!employee) throw new NotFoundError("Employee not found");
    this.assertLocationAllowed(creator, employee.locationId);

    const row = await EmployeeAttendance.findOne({
      where: {
        tenantId: creator.tenantId,
        employeeId: employee.id,
        attendanceDate: data.date,
      },
    });
    if (!row) throw new NotFoundError("Nothing is marked on this day");
    if (row.source === "auto") {
      throw new BadRequestError(
        "This day was filled in automatically. Change its status instead of removing it.",
      );
    }
    const isFuture = data.date > istToday();
    const reason = data.reason?.trim() || "";
    if (!isFuture && reason.length < 3) {
      throw new BadRequestError(
        "Please write a short reason for removing this entry",
      );
    }

    await sequelize.transaction(async (transaction: Transaction) => {
      await row.destroy({ transaction });
    });
    await auditLogService.log({
      tenantId: creator.tenantId,
      locationId: employee.locationId,
      actorId: creator.userId,
      actorRole: creator.role,
      action: "delete",
      entityType: "employee_attendance",
      entityId: row.id,
      summary: `Attendance removed: ${employee.name} on ${data.date} (was ${row.status})`,
      meta: {
        employeeId: employee.id,
        date: data.date,
        previousStatus: row.status,
        previousRemarks: row.remarks ?? null,
        hoursWorked: row.hoursWorked ?? null,
        overtimeHours: row.overtimeHours ?? null,
        reason: reason || "Removed a future entry",
      },
    });
    return { removed: true, employeeId: employee.id, date: data.date };
  }

  /** Mark many at once. Never touches a day that already has a value. */
  async bulkMark(
    creator: CreatorContext,
    data: {
      locationId: string;
      date: string;
      status: AttStatus;
      employeeIds?: string[];
    },
  ) {
    await this.requireLocation(creator, data.locationId);
    if (!isDateStr(data.date)) throw new BadRequestError("Use YYYY-MM-DD");
    const { config } = await this.getConfig(creator.tenantId, data.locationId);
    this.checkStatusAllowed(config, data.status);
    if (data.date > istToday()) {
      throw new BadRequestError(
        "You can't mark a future date - mark it on that day",
      );
    }
    const r = await this.buildRange(
      creator,
      data.locationId,
      data.date,
      data.date,
      { employeeIds: data.employeeIds },
    );
    let marked = 0;
    let skipped = 0;
    for (const e of r.employees) {
      const day = e.days[0];
      if (e.employee.status !== "active" || day.kind !== "unmarked") {
        skipped += 1;
        continue;
      }
      await EmployeeAttendance.findOrCreate({
        where: { employeeId: e.employee.id, attendanceDate: data.date },
        defaults: {
          tenantId: creator.tenantId,
          locationId: data.locationId,
          employeeId: e.employee.id,
          attendanceDate: data.date,
          status: data.status,
          source: "manual",
          markedBy: creator.userId,
        } as any,
      });
      marked += 1;
    }
    return { marked, skipped };
  }

  /* ------------------------------------------- register / report / profile */

  private empOut(e: Employee, locName?: string) {
    return {
      id: e.id,
      name: e.name,
      employeeCode: e.employeeCode,
      category: e.category,
      customCategory: e.customCategory,
      employmentType: e.employmentType,
      status: e.status,
      locationId: e.locationId,
      locationName: locName ?? null,
      dateOfJoining: e.dateOfJoining,
      weeklyOffDays: (e.weeklyOffDays as number[] | null) ?? [],
      weeklyOffFrom: e.weeklyOffFrom ?? null,
      shiftId: e.shiftId,
    };
  }

  private dayOut(d: ResolvedDay) {
    const r = d.record;
    return {
      date: d.date,
      kind: d.kind,
      status: d.status,
      source: d.source,
      holidayName: d.holidayName ?? null,
      checkInTime: r?.checkInTime ?? null,
      checkOutTime: r?.checkOutTime ?? null,
      lateMinutes: r?.lateMinutes ?? 0,
      earlyExitMinutes: r?.earlyExitMinutes ?? 0,
      hoursWorked: r?.hoursWorked != null ? Number(r.hoursWorked) : null,
      overtimeHours: r?.overtimeHours != null ? Number(r.overtimeHours) : null,
      remarks: r?.remarks ?? null,
      edited: !!r?.editedAt,
      editRemarks: r?.editRemarks ?? null,
    };
  }

  /** Excel-style month grid for one branch. */
  async getRegister(
    creator: CreatorContext,
    locationId: string,
    month: string,
  ) {
    const loc = await this.requireLocation(creator, locationId);
    const m = /^(\d{4})-(\d{2})$/.exec(month || "");
    if (!m) throw new BadRequestError("Use YYYY-MM for the month");
    const { start, end } = monthRange(Number(m[1]), Number(m[2]));
    const r = await this.buildRange(creator, locationId, start, end);

    const dayTotals = r.dates.map((date, i) => {
      const t = {
        date,
        present: 0,
        half_day: 0,
        absent: 0,
        week_off: 0,
        holiday: 0,
        leave: 0,
      };
      for (const e of r.employees) {
        const s = e.days[i].status;
        if (!s) continue;
        if (LEAVE_STATUSES.includes(s)) t.leave += 1;
        else (t as any)[s] += 1;
      }
      return t;
    });
    let totals = emptySummary();
    for (const e of r.employees) totals = addSummary(totals, e.summary);

    return {
      month,
      start,
      end,
      today: r.today,
      location: { id: loc.id, name: loc.name },
      config: r.config,
      holidays: [...r.holidays].map(([date, name]) => ({ date, name })),
      dates: r.dates,
      employees: r.employees.map((e) => ({
        employee: this.empOut(e.employee, loc.name),
        summary: e.summary,
        days: e.days.map((d) => this.dayOut(d)),
      })),
      dayTotals,
      totals,
    };
  }

  /** All-employee report for a date range (one branch or all you can see). */
  async getReport(
    creator: CreatorContext,
    q: {
      locationId?: string;
      startDate: string;
      endDate: string;
      employeeId?: string;
      category?: string;
      status?: string;
      includeDetail?: boolean;
    },
  ) {
    let locs: Location[];
    if (q.locationId) {
      locs = [await this.requireLocation(creator, q.locationId)];
    } else {
      locs = await this.accessibleLocations(creator);
    }
    let employeeIds: string[] | undefined;
    if (q.employeeId) {
      const e = await Employee.findOne({
        where: { id: q.employeeId, tenantId: creator.tenantId },
      });
      if (!e) throw new NotFoundError("Employee not found");
      this.assertLocationAllowed(creator, e.locationId);
      locs = locs.filter((l) => l.id === e.locationId);
      employeeIds = [e.id];
    }

    const today = istToday();
    const employees: any[] = [];
    const perBranch: any[] = [];
    let totals = emptySummary();
    let configUsed: AttendanceConfig | null = null;
    for (const loc of locs) {
      const r = await this.buildRange(creator, loc.id, q.startDate, q.endDate, {
        employeeIds,
      });
      configUsed = configUsed ?? r.config;
      let branchTotals = emptySummary();
      for (const e of r.employees) {
        if (q.category && e.employee.category !== q.category) continue;
        const row: any = {
          employee: this.empOut(e.employee, loc.name),
          summary: e.summary,
        };
        if (q.includeDetail) {
          let days = e.days.filter((d) => d.kind !== "before_joining");
          if (q.status === "unmarked") {
            days = days.filter((d) => d.kind === "unmarked");
          } else if (q.status) {
            days = days.filter((d) => d.status === q.status);
          }
          row.days = days.map((d) => this.dayOut(d));
        }
        // A "months" breakdown when the range is longer than a month (year view).
        if (r.dates.length > 31) {
          const byMonth = new Map<string, ResolvedDay[]>();
          for (const d of e.days) {
            const k = d.date.slice(0, 7);
            if (!byMonth.has(k)) byMonth.set(k, []);
            byMonth.get(k)!.push(d);
          }
          row.months = [...byMonth].map(([month, ds]) => ({
            month,
            summary: summarize(ds, today, r.config),
          }));
        }
        employees.push(row);
        branchTotals = addSummary(branchTotals, e.summary);
      }
      perBranch.push({
        location: { id: loc.id, name: loc.name },
        employees: r.employees.filter(
          (e) => !q.category || e.employee.category === q.category,
        ).length,
        summary: branchTotals,
      });
      totals = addSummary(totals, branchTotals);
    }
    return {
      period: { startDate: q.startDate, endDate: q.endDate, today },
      config: configUsed ?? mergeConfig(),
      branches: perBranch,
      employees,
      totals,
    };
  }

  /** One employee: every day in the range + summary (+ month-by-month for a year). */
  async getEmployeeRange(
    creator: CreatorContext,
    employeeId: string,
    startDate: string,
    endDate: string,
  ) {
    const e = await Employee.findOne({
      where: { id: employeeId, tenantId: creator.tenantId },
    });
    if (!e) throw new NotFoundError("Employee not found");
    this.assertLocationAllowed(creator, e.locationId);
    const loc = await Location.findByPk(e.locationId);
    const r = await this.buildRange(creator, e.locationId, startDate, endDate, {
      employeeIds: [e.id],
    });
    const row = r.employees[0];
    if (!row) throw new NotFoundError("Employee not found");
    const byMonth = new Map<string, ResolvedDay[]>();
    for (const d of row.days) {
      const k = d.date.slice(0, 7);
      if (!byMonth.has(k)) byMonth.set(k, []);
      byMonth.get(k)!.push(d);
    }
    const shift = await this.shiftById(creator.tenantId, e.shiftId);
    return {
      employee: this.empOut(e, loc?.name),
      shift,
      period: { startDate, endDate, today: r.today },
      config: r.config,
      summary: row.summary,
      months: [...byMonth].map(([month, ds]) => ({
        month,
        summary: summarize(ds, r.today, r.config),
      })),
      days: row.days.map((d) => this.dayOut(d)),
    };
  }

  /* ------------------------------------------------------------ devices */

  async listDevices(creator: CreatorContext, locationId: string) {
    await this.requireLocation(creator, locationId);
    const rows = await AttendanceDevice.findAll({
      where: { tenantId: creator.tenantId, locationId },
      order: [["createdAt", "ASC"]],
    });
    return rows.map((d) => ({
      id: d.id,
      name: d.name,
      serialNo: d.serialNo,
      status: d.status,
      lastSeenAt: d.lastSeenAt,
    }));
  }

  private hashToken(token: string) {
    return crypto.createHash("sha256").update(token).digest("hex");
  }

  /** The token is shown ONCE; only its hash is stored. */
  async createDevice(
    creator: CreatorContext,
    data: { locationId: string; name: string; serialNo?: string },
  ) {
    await this.requireLocation(creator, data.locationId);
    if (!data.name?.trim()) throw new BadRequestError("Give the device a name");
    const token = "atd_" + crypto.randomBytes(24).toString("hex");
    const d = await AttendanceDevice.create({
      tenantId: creator.tenantId,
      locationId: data.locationId,
      name: data.name.trim(),
      serialNo: data.serialNo?.trim() || null,
      tokenHash: this.hashToken(token),
    } as any);
    return { id: d.id, name: d.name, token };
  }

  async setDeviceStatus(
    creator: CreatorContext,
    id: string,
    status: "active" | "disabled",
  ) {
    const d = await AttendanceDevice.findOne({
      where: { id, tenantId: creator.tenantId },
    });
    if (!d) throw new NotFoundError("Device not found");
    this.assertLocationAllowed(creator, d.locationId);
    await d.update({ status });
    return { id, status };
  }

  /**
   * A device pushes raw punches (shop-local date + time). First punch of the
   * day = in, last = out. A day marked absent / leave by a person is left
   * alone; an automatic week off / holiday becomes Present (they came in).
   */
  async ingestPunches(
    token: string,
    punches: Array<{ userId: string; date: string; time: string }>,
  ) {
    if (!token) throw new UnauthorizedError("Device token missing");
    const device = await AttendanceDevice.findOne({
      where: { tokenHash: this.hashToken(token) },
    });
    if (!device || device.status !== "active") {
      throw new UnauthorizedError("Unknown or disabled device");
    }
    await device.update({ lastSeenAt: new Date() });

    const touched = new Map<string, { employeeId: string; date: string }>();
    let stored = 0;
    let unknown = 0;
    for (const p of punches.slice(0, 2000)) {
      const t = normTime(p.time);
      if (!p?.userId || !isDateStr(p.date) || !t) continue;
      const emp = await Employee.findOne({
        where: {
          tenantId: device.tenantId,
          locationId: device.locationId,
          deviceUserId: String(p.userId),
          status: "active",
        },
      });
      const [, created] = await AttendancePunch.findOrCreate({
        where: {
          deviceId: device.id,
          deviceUserId: String(p.userId),
          punchDate: p.date,
          punchTime: t,
        },
        defaults: {
          tenantId: device.tenantId,
          locationId: device.locationId,
          deviceId: device.id,
          employeeId: emp?.id ?? null,
          deviceUserId: String(p.userId),
          punchDate: p.date,
          punchTime: t,
          processed: false,
        } as any,
      });
      if (created) stored += 1;
      if (!emp) unknown += 1;
      else
        touched.set(`${emp.id}|${p.date}`, {
          employeeId: emp.id,
          date: p.date,
        });
    }
    for (const { employeeId, date } of touched.values()) {
      await this.applyPunchesToDay(device, employeeId, date);
    }
    return { stored, unknownUsers: unknown, daysUpdated: touched.size };
  }

  private async applyPunchesToDay(
    device: AttendanceDevice,
    employeeId: string,
    date: string,
  ) {
    const emp = await Employee.findByPk(employeeId);
    if (!emp || date < emp.dateOfJoining) return;
    const punches = await AttendancePunch.findAll({
      where: { employeeId, punchDate: date },
      order: [["punchTime", "ASC"]],
    });
    if (!punches.length) return;
    const first = hhmm(punches[0].punchTime)!;
    const lastP = hhmm(punches[punches.length - 1].punchTime)!;
    const out =
      punches.length > 1 && timeToMin(lastP)! - timeToMin(first)! >= 1
        ? lastP
        : null;
    const { config } = await this.getConfig(device.tenantId, device.locationId);
    const shift = config.features.shifts
      ? await this.shiftById(device.tenantId, emp.shiftId)
      : null;
    const t = computeTimes(first, out, shift);

    await sequelize.transaction(async (transaction) => {
      const existing = await EmployeeAttendance.findOne({
        where: { employeeId, attendanceDate: date },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      const timeFields: any = {
        checkInTime: normTime(first),
        checkOutTime: out ? normTime(out) : null,
        lateMinutes: t.lateMinutes,
        earlyExitMinutes: t.earlyExitMinutes,
        hoursWorked: t.workedHours != null ? t.workedHours.toFixed(2) : null,
        overtimeHours:
          config.autoOvertime && t.overtimeHours != null
            ? t.overtimeHours.toFixed(2)
            : null,
        shiftId: shift?.id ?? null,
      };
      if (!existing) {
        await EmployeeAttendance.create(
          {
            tenantId: device.tenantId,
            locationId: device.locationId,
            employeeId,
            attendanceDate: date,
            status: "present",
            source: "device",
            // markedBy is required and a device has no user, so the
            // company's first super admin is recorded as the marker.
            markedBy: await this.systemUserId(device.tenantId),
            ...timeFields,
          } as any,
          { transaction },
        );
      } else if (
        existing.status === "present" ||
        existing.status === "half_day"
      ) {
        await existing.update(timeFields, { transaction });
      } else if (existing.source === "auto") {
        await existing.update(
          { ...timeFields, status: "present", source: "device" },
          { transaction },
        );
      }
    });
    await AttendancePunch.update(
      { processed: true },
      { where: { employeeId, punchDate: date } },
    );
  }

  private async systemUserId(tenantId: string) {
    const role = await Role.findOne({ where: { name: "tenant_super_admin" } });
    const u = role
      ? await User.findOne({
          where: { tenantId, roleId: role.id, isActive: true },
          order: [["createdAt", "ASC"]],
        })
      : null;
    if (!u) throw new BadRequestError("No super admin found for this company");
    return u.id;
  }
}

export default new AttendanceService();
