// import { Op, Transaction } from "sequelize";
// import Employee from "../db/models/employee";
// import EmployeeAttendance from "../db/models/employeeAttendance";
// import Location from "../db/models/location";
// import sequelize from "../db/models/sequelize";
// import {
//   BadRequestError,
//   ConflictError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import {
//   CreateEmployeeDTO,
//   UpdateEmployeeDTO,
//   ListEmployeesDTO,
//   MarkAttendanceDTO,
//   GetAttendanceForDateDTO,
//   GetMonthlySummaryDTO,
//   GetAttendanceReportDTO,
// } from "../dto/employee.dto";
// import User from "../db/models/user";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// class EmployeeService {
//   // Same pattern as card.service.ts's assertLocationAllowed - a
//   // location_admin can only touch their own branch(es), a
//   // tenant_super_admin can touch any branch in the tenant.
//   private async assertLocationAllowed(
//     creator: CreatorContext,
//     locationId: string,
//   ) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(locationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only manage employees at your own branch",
//       );
//     }
//   }

//   // async createEmployee(creator: CreatorContext, data: CreateEmployeeDTO) {
//   //   await this.assertLocationAllowed(creator, data.locationId);

//   //   if (data.category === "other" && !data.customCategory?.trim()) {
//   //     throw new BadRequestError('Enter a category name when using "Other"');
//   //   }

//   //   const location = await Location.findByPk(data.locationId);
//   //   if (!location || location.tenantId !== creator.tenantId) {
//   //     throw new NotFoundError("Branch not found");
//   //   }

//   //   return Employee.create({
//   //     tenantId: creator.tenantId,
//   //     locationId: data.locationId,
//   //     name: data.name.trim(),
//   //     category: data.category,
//   //     customCategory: data.category === "other" ? data.customCategory! : null,
//   //     phone: data.phone || null,
//   //     dateOfJoining: data.dateOfJoining,
//   //   } as any);
//   // }
//   async createEmployee(creator: CreatorContext, data: CreateEmployeeDTO) {
//     await this.assertLocationAllowed(creator, data.locationId);

//     if (data.category === "other" && !data.customCategory?.trim()) {
//       throw new BadRequestError('Enter a category name when using "Other"');
//     }

//     const location = await Location.findByPk(data.locationId);
//     if (!location || location.tenantId !== creator.tenantId) {
//       throw new NotFoundError("Branch not found");
//     }

//     return Employee.create({
//       tenantId: creator.tenantId,
//       locationId: data.locationId,
//       name: data.name.trim(),
//       category: data.category,
//       customCategory: data.category === "other" ? data.customCategory! : null,
//       phone: data.phone || null,
//       dateOfJoining: data.dateOfJoining,
//       employmentType: data.employmentType ?? "permanent", // NEW
//       hourlyRate: data.hourlyRate != null ? data.hourlyRate.toFixed(2) : null, // NEW
//     } as any);
//   }

//   // async updateEmployee(
//   //   creator: CreatorContext,
//   //   employeeId: string,
//   //   data: UpdateEmployeeDTO,
//   // ) {
//   //   const employee = await Employee.findOne({
//   //     where: { id: employeeId, tenantId: creator.tenantId },
//   //   });
//   //   if (!employee) throw new NotFoundError("Employee not found");
//   //   await this.assertLocationAllowed(creator, employee.locationId);

//   //   const nextCategory = data.category ?? employee.category;
//   //   const nextCustomCategory =
//   //     data.customCategory !== undefined
//   //       ? data.customCategory
//   //       : employee.customCategory;
//   //   if (nextCategory === "other" && !nextCustomCategory?.trim()) {
//   //     throw new BadRequestError('Enter a category name when using "Other"');
//   //   }

//   //   await employee.update({
//   //     name: data.name?.trim() ?? employee.name,
//   //     category: nextCategory,
//   //     customCategory: nextCategory === "other" ? nextCustomCategory : null,
//   //     phone: data.phone !== undefined ? data.phone : employee.phone,
//   //     dateOfJoining: data.dateOfJoining ?? employee.dateOfJoining,
//   //   });

//   //   return employee;
//   // }

//   // FIXED naming, deliberately: this is called "delete" in the UI
//   // because that's what a store manager will look for, but it never
//   // removes the row. It requires a reason, exactly as asked, and
//   // keeps every past attendance record attached to this employee
//   // intact - a monthly report for someone who left months ago still
//   // needs to add up correctly.
//   async updateEmployee(
//     creator: CreatorContext,
//     employeeId: string,
//     data: UpdateEmployeeDTO,
//   ) {
//     const employee = await Employee.findOne({
//       where: { id: employeeId, tenantId: creator.tenantId },
//     });
//     if (!employee) throw new NotFoundError("Employee not found");
//     await this.assertLocationAllowed(creator, employee.locationId);

//     const nextCategory = data.category ?? employee.category;
//     const nextCustomCategory =
//       data.customCategory !== undefined
//         ? data.customCategory
//         : employee.customCategory;
//     if (nextCategory === "other" && !nextCustomCategory?.trim()) {
//       throw new BadRequestError('Enter a category name when using "Other"');
//     }

//     await employee.update({
//       name: data.name?.trim() ?? employee.name,
//       category: nextCategory,
//       customCategory: nextCategory === "other" ? nextCustomCategory : null,
//       phone: data.phone !== undefined ? data.phone : employee.phone,
//       dateOfJoining: data.dateOfJoining ?? employee.dateOfJoining,
//       employmentType: data.employmentType ?? employee.employmentType, // NEW
//       // NEW
//       hourlyRate:
//         data.hourlyRate !== undefined
//           ? data.hourlyRate != null
//             ? data.hourlyRate.toFixed(2)
//             : null
//           : employee.hourlyRate,
//     });

//     return employee;
//   }
//   async deactivateEmployee(
//     creator: CreatorContext,
//     employeeId: string,
//     reason: string,
//   ) {
//     if (!reason?.trim()) {
//       throw new BadRequestError(
//         "A reason is required before removing an employee",
//       );
//     }

//     const employee = await Employee.findOne({
//       where: { id: employeeId, tenantId: creator.tenantId },
//     });
//     if (!employee) throw new NotFoundError("Employee not found");
//     await this.assertLocationAllowed(creator, employee.locationId);

//     if (employee.status === "inactive") {
//       throw new ConflictError("This employee is already inactive");
//     }

//     await employee.update({
//       status: "inactive",
//       deactivatedAt: new Date(),
//       deactivatedReason: reason.trim(),
//       deactivatedBy: creator.userId,
//     });

//     return employee;
//   }

//   // Both store manager (own branch only) and superadmin can do this.
//   // Originally this required superadmin + explicit confirmation when
//   // attendance history existed, but that was built assuming this
//   // table was the primary attendance record - it isn't. The
//   // fingerprint device is the actual source of truth; this table is
//   // a manual reconciliation copy for tallying, so losing rows here
//   // doesn't carry the same weight as losing real transaction history
//   // would. Reason is still required, same as deactivate, since
//   // that's been a consistent requirement throughout this build.
//   async hardDeleteEmployee(
//     creator: CreatorContext,
//     employeeId: string,
//     reason: string,
//   ) {
//     if (!reason?.trim()) {
//       throw new BadRequestError(
//         "A reason is required before permanently deleting an employee",
//       );
//     }

//     const employee = await Employee.findOne({
//       where: { id: employeeId, tenantId: creator.tenantId },
//     });
//     if (!employee) throw new NotFoundError("Employee not found");
//     await this.assertLocationAllowed(creator, employee.locationId);

//     const attendanceCount = await EmployeeAttendance.count({
//       where: { employeeId },
//     });

//     await sequelize.transaction(async (transaction: Transaction) => {
//       if (attendanceCount > 0) {
//         await EmployeeAttendance.destroy({
//           where: { employeeId },
//           transaction,
//         });
//       }
//       await employee.destroy({ transaction });
//     });

//     return { deleted: true, purgedAttendanceRecords: attendanceCount };
//   }

//   // NEW - the safety net that makes it reasonable for a store manager
//   // to deactivate employees without every removal needing superadmin
//   // sign-off first. A mistaken or disputed deactivation is one call
//   // away from being undone, by either role - the audit trail
//   // (deactivatedBy/deactivatedReason) stays visible to a superadmin
//   // regardless of who reverses it.
//   async reactivateEmployee(creator: CreatorContext, employeeId: string) {
//     const employee = await Employee.findOne({
//       where: { id: employeeId, tenantId: creator.tenantId },
//     });
//     if (!employee) throw new NotFoundError("Employee not found");
//     await this.assertLocationAllowed(creator, employee.locationId);

//     if (employee.status === "active") {
//       throw new ConflictError("This employee is already active");
//     }

//     // Deliberately NOT clearing deactivatedAt/deactivatedReason/
//     // deactivatedBy here - wiping them would destroy the exact audit
//     // trail this whole feature is built around. They stay as the
//     // record of the most recent deactivation; only status flips back.
//     await employee.update({ status: "active" });

//     return employee;
//   }

//   // FIXED - the actual bug from the pagination audit. This used to be
//   // a bare findAll() with no limit/offset at all - every employee,
//   // every time, no matter how many a branch or tenant had. Now
//   // returns { employees, pagination } the same shape customer/user
//   // listing already use, with findAndCountAll doing the real limiting.
//   async listEmployees(creator: CreatorContext, filters: ListEmployeesDTO) {
//     const where: any = { tenantId: creator.tenantId };

//     // location_admin never gets to see another branch's staff, even
//     // if they pass a locationId filter that isn't theirs.
//     if (creator.role === "tenant_super_admin") {
//       if (filters.locationId) where.locationId = filters.locationId;
//     } else {
//       where.locationId = { [Op.in]: creator.locationIds };
//     }

//     if (filters.category) where.category = filters.category;

//     if (!filters.status || filters.status === "active") {
//       where.status = "active";
//     } else if (filters.status === "inactive") {
//       where.status = "inactive";
//     }
//     // filters.status === "all" -> no status filter at all

//     const page = filters.page && filters.page > 0 ? filters.page : 1;
//     const pageSize =
//       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

//     const { rows, count } = await Employee.findAndCountAll({
//       where,
//       include: [{ model: Location, attributes: ["id", "name"] }],
//       order: [["name", "ASC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//       distinct: true,
//     });

//     return {
//       employees: rows,
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   async getEmployee(creator: CreatorContext, employeeId: string) {
//     const employee = await Employee.findOne({
//       where: { id: employeeId, tenantId: creator.tenantId },
//       include: [{ model: Location, attributes: ["id", "name"] }],
//     });
//     if (!employee) throw new NotFoundError("Employee not found");
//     await this.assertLocationAllowed(creator, employee.locationId);
//     return employee;
//   }

//   // The core piece: create-or-edit in one call, with the
//   // require-a-reason-on-change rule enforced here rather than trusted
//   // to the frontend. Locked so two people marking the same employee's
//   // same day at the same instant can't silently overwrite each other
//   // without the edit trail catching it.
//   // async markAttendance(creator: CreatorContext, data: MarkAttendanceDTO) {
//   //   const employee = await Employee.findOne({
//   //     where: { id: data.employeeId, tenantId: creator.tenantId },
//   //   });
//   //   if (!employee) throw new NotFoundError("Employee not found");
//   //   await this.assertLocationAllowed(creator, employee.locationId);

//   //   return sequelize.transaction(async (transaction: Transaction) => {
//   //     const existing = await EmployeeAttendance.findOne({
//   //       where: { employeeId: data.employeeId, attendanceDate: data.date },
//   //       transaction,
//   //       lock: transaction.LOCK.UPDATE,
//   //     });

//   //     if (!existing) {
//   //       return EmployeeAttendance.create(
//   //         {
//   //           tenantId: creator.tenantId,
//   //           locationId: employee.locationId,
//   //           employeeId: data.employeeId,
//   //           attendanceDate: data.date,
//   //           status: data.status,
//   //           remarks: data.remarks || null,
//   //           markedBy: creator.userId,
//   //         } as any,
//   //         { transaction },
//   //       );
//   //     }

//   //     const statusChanged = existing.status !== data.status;
//   //     if (statusChanged && !data.editRemarks?.trim()) {
//   //       throw new BadRequestError(
//   //         `This day is already marked as "${existing.status}". Add a remark explaining the change to "${data.status}".`,
//   //       );
//   //     }

//   //     await existing.update(
//   //       {
//   //         status: data.status,
//   //         remarks: data.remarks !== undefined ? data.remarks : existing.remarks,
//   //         ...(statusChanged
//   //           ? {
//   //               editedBy: creator.userId,
//   //               editedAt: new Date(),
//   //               editRemarks: data.editRemarks!.trim(),
//   //             }
//   //           : {}),
//   //       },
//   //       { transaction },
//   //     );

//   //     return existing;
//   //   });
//   // }
//   async markAttendance(creator: CreatorContext, data: MarkAttendanceDTO) {
//     const employee = await Employee.findOne({
//       where: { id: data.employeeId, tenantId: creator.tenantId },
//     });
//     if (!employee) throw new NotFoundError("Employee not found");
//     await this.assertLocationAllowed(creator, employee.locationId);

//     return sequelize.transaction(async (transaction: Transaction) => {
//       const existing = await EmployeeAttendance.findOne({
//         where: { employeeId: data.employeeId, attendanceDate: data.date },
//         transaction,
//         lock: transaction.LOCK.UPDATE,
//       });

//       if (!existing) {
//         return EmployeeAttendance.create(
//           {
//             tenantId: creator.tenantId,
//             locationId: employee.locationId,
//             employeeId: data.employeeId,
//             attendanceDate: data.date,
//             status: data.status,
//             remarks: data.remarks || null,
//             markedBy: creator.userId,
//             // NEW
//             hoursWorked:
//               data.hoursWorked != null ? data.hoursWorked.toFixed(2) : null,
//             // NEW
//             overtimeHours:
//               data.overtimeHours != null ? data.overtimeHours.toFixed(2) : null,
//           } as any,
//           { transaction },
//         );
//       }

//       const statusChanged = existing.status !== data.status;
//       if (statusChanged && !data.editRemarks?.trim()) {
//         throw new BadRequestError(
//           `This day is already marked as "${existing.status}". Add a remark explaining the change to "${data.status}".`,
//         );
//       }

//       await existing.update(
//         {
//           status: data.status,
//           remarks: data.remarks !== undefined ? data.remarks : existing.remarks,
//           // NEW
//           hoursWorked:
//             data.hoursWorked !== undefined
//               ? data.hoursWorked != null
//                 ? data.hoursWorked.toFixed(2)
//                 : null
//               : existing.hoursWorked,
//           // NEW
//           overtimeHours:
//             data.overtimeHours !== undefined
//               ? data.overtimeHours != null
//                 ? data.overtimeHours.toFixed(2)
//                 : null
//               : existing.overtimeHours,
//           ...(statusChanged
//             ? {
//                 editedBy: creator.userId,
//                 editedAt: new Date(),
//                 editRemarks: data.editRemarks!.trim(),
//               }
//             : {}),
//         },
//         { transaction },
//       );

//       return existing;
//     });
//   }
//   // The daily roll-call view: every active employee at a branch, each
//   // with their attendance for that specific day if it's been marked,
//   // or null if it hasn't yet. Never silently drops an employee just
//   // because nobody has marked them today.
//   // async getAttendanceForDate(
//   //   creator: CreatorContext,
//   //   filters: GetAttendanceForDateDTO,
//   // ) {
//   //   await this.assertLocationAllowed(creator, filters.locationId);

//   //   const employees = await Employee.findAll({
//   //     where: {
//   //       tenantId: creator.tenantId,
//   //       locationId: filters.locationId,
//   //       status: "active",
//   //     },
//   //     order: [["name", "ASC"]],
//   //   });

//   //   const records = await EmployeeAttendance.findAll({
//   //     where: {
//   //       tenantId: creator.tenantId,
//   //       locationId: filters.locationId,
//   //       attendanceDate: filters.date,
//   //     },
//   //   });
//   //   const byEmployeeId = new Map(records.map((r) => [r.employeeId, r]));

//   //   return employees.map((emp) => ({
//   //     employee: emp,
//   //     attendance: byEmployeeId.get(emp.id) ?? null,
//   //   }));
//   // }
//   async getAttendanceForDate(
//     creator: CreatorContext,
//     filters: GetAttendanceForDateDTO,
//   ) {
//     await this.assertLocationAllowed(creator, filters.locationId);

//     const employees = await Employee.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         locationId: filters.locationId,
//         status: "active",
//       },
//       order: [["name", "ASC"]],
//     });

//     const records = await EmployeeAttendance.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         locationId: filters.locationId,
//         attendanceDate: filters.date,
//       },
//       include: [
//         { model: User, as: "MarkedByUser", attributes: ["id", "name"] },
//         { model: User, as: "EditedByUser", attributes: ["id", "name"] },
//       ],
//     });
//     const byEmployeeId = new Map(records.map((r) => [r.employeeId, r]));

//     return employees.map((emp) => ({
//       employee: emp,
//       attendance: byEmployeeId.get(emp.id) ?? null,
//     }));
//   }
//   // Monthly summary for one employee - counts plus the raw daily
//   // records, so the frontend can render both a headline number and a
//   // calendar-style breakdown from a single call.
//   // async getMonthlySummary(
//   //   creator: CreatorContext,
//   //   params: GetMonthlySummaryDTO,
//   // ) {
//   //   const employee = await this.getEmployee(creator, params.employeeId);

//   //   const startDate = `${params.year}-${String(params.month).padStart(2, "0")}-01`;
//   //   const endDateObj = new Date(params.year, params.month, 0); // day 0 of next month = last day of this month
//   //   const endDate = endDateObj.toISOString().slice(0, 10);

//   //   const records = await EmployeeAttendance.findAll({
//   //     where: {
//   //       employeeId: params.employeeId,
//   //       attendanceDate: { [Op.between]: [startDate, endDate] },
//   //     },
//   //     order: [["attendanceDate", "ASC"]],
//   //   });

//   //   const counts = { present: 0, absent: 0, half_day: 0 };
//   //   for (const r of records) counts[r.status] += 1;

//   //   return {
//   //     employee,
//   //     period: { year: params.year, month: params.month, startDate, endDate },
//   //     counts,
//   //     totalMarkedDays: records.length,
//   //     records,
//   //   };
//   // }
//   // async getMonthlySummary(
//   //   creator: CreatorContext,
//   //   params: GetMonthlySummaryDTO,
//   // ) {
//   //   const employee = await this.getEmployee(creator, params.employeeId);

//   //   const startDate = `${params.year}-${String(params.month).padStart(2, "0")}-01`;
//   //   const endDateObj = new Date(params.year, params.month, 0); // day 0 of next month = last day of this month
//   //   const endDate = endDateObj.toISOString().slice(0, 10);

//   //   const records = await EmployeeAttendance.findAll({
//   //     where: {
//   //       employeeId: params.employeeId,
//   //       attendanceDate: { [Op.between]: [startDate, endDate] },
//   //     },
//   //     order: [["attendanceDate", "ASC"]],
//   //   });

//   //   const counts = { present: 0, absent: 0, half_day: 0 };
//   //   let totalHoursWorked = 0;
//   //   let totalOvertimeHours = 0;
//   //   for (const r of records) {
//   //     counts[r.status] += 1;
//   //     totalHoursWorked += parseFloat(r.hoursWorked || "0");
//   //     totalOvertimeHours += parseFloat(r.overtimeHours || "0");
//   //   }

//   //   // NEW - pay estimate, only computed if this employee HAS an
//   //   // hourlyRate set (fully optional field, for any employment type).
//   //   // Overtime paid at 1.5x here - adjust the multiplier if your
//   //   // business uses a different rate.
//   //   const hourlyRate = employee.hourlyRate
//   //     ? parseFloat(employee.hourlyRate)
//   //     : null;
//   //   const estimatedPay =
//   //     hourlyRate != null
//   //       ? Number(
//   //           (
//   //             totalHoursWorked * hourlyRate +
//   //             totalOvertimeHours * hourlyRate * 1.5
//   //           ).toFixed(2),
//   //         )
//   //       : null;

//   //   return {
//   //     employee,
//   //     period: { year: params.year, month: params.month, startDate, endDate },
//   //     counts,
//   //     totalMarkedDays: records.length,
//   //     totalHoursWorked: Number(totalHoursWorked.toFixed(2)), // NEW
//   //     totalOvertimeHours: Number(totalOvertimeHours.toFixed(2)), // NEW
//   //     estimatedPay, // NEW
//   //     records,
//   //   };
//   // }
//   async getMonthlySummary(
//     creator: CreatorContext,
//     params: GetMonthlySummaryDTO,
//   ) {
//     const employee = await this.getEmployee(creator, params.employeeId);

//     const startDate = `${params.year}-${String(params.month).padStart(2, "0")}-01`;
//     const endDateObj = new Date(params.year, params.month, 0);
//     const endDate = endDateObj.toISOString().slice(0, 10);

//     const records = await EmployeeAttendance.findAll({
//       where: {
//         employeeId: params.employeeId,
//         attendanceDate: { [Op.between]: [startDate, endDate] },
//       },
//       order: [["attendanceDate", "ASC"]],
//       include: [
//         { model: User, as: "MarkedByUser", attributes: ["id", "name"] },
//         { model: User, as: "EditedByUser", attributes: ["id", "name"] },
//       ],
//     });

//     const counts = { present: 0, absent: 0, half_day: 0 };
//     let totalHoursWorked = 0;
//     let totalOvertimeHours = 0;
//     for (const r of records) {
//       counts[r.status] += 1;
//       totalHoursWorked += parseFloat(r.hoursWorked || "0");
//       totalOvertimeHours += parseFloat(r.overtimeHours || "0");
//     }

//     const hourlyRate = employee.hourlyRate
//       ? parseFloat(employee.hourlyRate)
//       : null;
//     const estimatedPay =
//       hourlyRate != null
//         ? Number(
//             (
//               totalHoursWorked * hourlyRate +
//               totalOvertimeHours * hourlyRate * 1.5
//             ).toFixed(2),
//           )
//         : null;

//     return {
//       employee,
//       period: { year: params.year, month: params.month, startDate, endDate },
//       counts,
//       totalMarkedDays: records.length,
//       totalHoursWorked: Number(totalHoursWorked.toFixed(2)),
//       totalOvertimeHours: Number(totalOvertimeHours.toFixed(2)),
//       estimatedPay,
//       records,
//     };
//   }
//   // Superadmin-only cross-branch view for a single day - counts per
//   // branch, not full employee detail, since this is meant as an
//   // overview dashboard rather than a place to edit from directly.
//   async getAllBranchesAttendanceSummary(creator: CreatorContext, date: string) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError(
//         "Only a super admin can view attendance across all branches",
//       );
//     }

//     const locations = await Location.findAll({
//       where: { tenantId: creator.tenantId },
//       order: [["name", "ASC"]],
//     });

//     const results = await Promise.all(
//       locations.map(async (loc) => {
//         const rows = await this.getAttendanceForDate(creator, {
//           locationId: loc.id,
//           date,
//         });
//         const counts = { present: 0, absent: 0, half_day: 0, unmarked: 0 };
//         for (const row of rows) {
//           if (!row.attendance) counts.unmarked += 1;
//           else counts[row.attendance.status] += 1;
//         }
//         return {
//           location: { id: loc.id, name: loc.name },
//           totalEmployees: rows.length,
//           counts,
//         };
//       }),
//     );

//     return results;
//   }
//   // NEW - the "Reports" section's all-employees, date-range
//   // attendance report. Distinct from getAttendanceForDate (one day,
//   // roster view) and getMonthlySummary (one employee, one month).
//   async getAttendanceReport(
//     creator: CreatorContext,
//     filters: GetAttendanceReportDTO = {},
//   ) {
//     const page = filters.page && filters.page > 0 ? filters.page : 1;
//     const pageSize =
//       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

//     const where: any = { tenantId: creator.tenantId };

//     if (creator.role !== "tenant_super_admin") {
//       where.locationId = { [Op.in]: creator.locationIds };
//     }
//     if (
//       filters.locationId &&
//       (creator.role === "tenant_super_admin" ||
//         creator.locationIds.includes(filters.locationId))
//     ) {
//       where.locationId = filters.locationId;
//     }
//     if (filters.employeeId) where.employeeId = filters.employeeId;
//     if (filters.status) where.status = filters.status;
//     if (filters.startDate || filters.endDate) {
//       where.attendanceDate = {};
//       if (filters.startDate) where.attendanceDate[Op.gte] = filters.startDate;
//       if (filters.endDate) where.attendanceDate[Op.lte] = filters.endDate;
//     }

//     const allMatching = await EmployeeAttendance.findAll({ where });

//     const counts = { present: 0, absent: 0, half_day: 0 };
//     let totalHoursWorked = 0;
//     let totalOvertimeHours = 0;
//     for (const r of allMatching) {
//       counts[r.status] += 1;
//       totalHoursWorked += parseFloat(r.hoursWorked || "0");
//       totalOvertimeHours += parseFloat(r.overtimeHours || "0");
//     }

//     const summary = {
//       counts,
//       totalRecords: allMatching.length,
//       totalHoursWorked: Number(totalHoursWorked.toFixed(2)),
//       totalOvertimeHours: Number(totalOvertimeHours.toFixed(2)),
//     };

//     const total = allMatching.length;
//     const totalPages = Math.max(1, Math.ceil(total / pageSize));

//     if (total === 0) {
//       return {
//         summary,
//         records: [],
//         pagination: { total: 0, page, pageSize, totalPages: 1 },
//       };
//     }

//     const { rows } = await EmployeeAttendance.findAndCountAll({
//       where,
//       include: [
//         {
//           model: Employee,
//           as: "Employee",
//           attributes: [
//             "id",
//             "name",
//             "category",
//             "customCategory",
//             "employmentType",
//             "hourlyRate",
//           ],
//         },
//         { model: Location, attributes: ["id", "name"] },
//         { model: User, as: "MarkedByUser", attributes: ["id", "name"] },
//         { model: User, as: "EditedByUser", attributes: ["id", "name"] },
//       ],
//       order: [["attendanceDate", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });

//     return {
//       summary,
//       records: rows,
//       pagination: { total, page, pageSize, totalPages },
//     };
//   }
// }

// export default new EmployeeService();

import { Op, Transaction } from "sequelize";
import Employee from "../db/models/employee";
import EmployeeAttendance from "../db/models/employeeAttendance";
import Location from "../db/models/location";
import sequelize from "../db/models/sequelize";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import {
  CreateEmployeeDTO,
  UpdateEmployeeDTO,
  ListEmployeesDTO,
  MarkAttendanceDTO,
  GetAttendanceForDateDTO,
  GetMonthlySummaryDTO,
  GetAttendanceReportDTO,
} from "../dto/employee.dto";
import User from "../db/models/user";
import attendanceService from "./attendance.service";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

class EmployeeService {
  // Same pattern as card.service.ts's assertLocationAllowed - a
  // location_admin can only touch their own branch(es), a
  // tenant_super_admin can touch any branch in the tenant.
  private async assertLocationAllowed(
    creator: CreatorContext,
    locationId: string,
  ) {
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(locationId)
    ) {
      throw new ForbiddenError(
        "You can only manage employees at your own branch",
      );
    }
  }

  // async createEmployee(creator: CreatorContext, data: CreateEmployeeDTO) {
  //   await this.assertLocationAllowed(creator, data.locationId);

  //   if (data.category === "other" && !data.customCategory?.trim()) {
  //     throw new BadRequestError('Enter a category name when using "Other"');
  //   }

  //   const location = await Location.findByPk(data.locationId);
  //   if (!location || location.tenantId !== creator.tenantId) {
  //     throw new NotFoundError("Branch not found");
  //   }

  //   return Employee.create({
  //     tenantId: creator.tenantId,
  //     locationId: data.locationId,
  //     name: data.name.trim(),
  //     category: data.category,
  //     customCategory: data.category === "other" ? data.customCategory! : null,
  //     phone: data.phone || null,
  //     dateOfJoining: data.dateOfJoining,
  //   } as any);
  // }
  async createEmployee(creator: CreatorContext, data: CreateEmployeeDTO) {
    await this.assertLocationAllowed(creator, data.locationId);

    if (data.category === "other" && !data.customCategory?.trim()) {
      throw new BadRequestError('Enter a category name when using "Other"');
    }

    const location = await Location.findByPk(data.locationId);
    if (!location || location.tenantId !== creator.tenantId) {
      throw new NotFoundError("Branch not found");
    }

    return Employee.create({
      tenantId: creator.tenantId,
      locationId: data.locationId,
      name: data.name.trim(),
      category: data.category,
      customCategory: data.category === "other" ? data.customCategory! : null,
      phone: data.phone || null,
      dateOfJoining: data.dateOfJoining,
      employmentType: data.employmentType ?? "permanent", // NEW
      hourlyRate: data.hourlyRate != null ? data.hourlyRate.toFixed(2) : null, // NEW
      employeeCode: data.employeeCode?.trim() || null,
      weeklyOffDays: data.weeklyOffDays?.length
        ? [...new Set(data.weeklyOffDays)].sort()
        : null,
      // A new employee's weekly off starts from their joining day.
      weeklyOffFrom: data.weeklyOffDays?.length
        ? (data.weeklyOffFrom ?? data.dateOfJoining)
        : null,
      shiftId: data.shiftId ?? null,
      deviceUserId: data.deviceUserId?.trim() || null,
    } as any);
  }

  // async updateEmployee(
  //   creator: CreatorContext,
  //   employeeId: string,
  //   data: UpdateEmployeeDTO,
  // ) {
  //   const employee = await Employee.findOne({
  //     where: { id: employeeId, tenantId: creator.tenantId },
  //   });
  //   if (!employee) throw new NotFoundError("Employee not found");
  //   await this.assertLocationAllowed(creator, employee.locationId);

  //   const nextCategory = data.category ?? employee.category;
  //   const nextCustomCategory =
  //     data.customCategory !== undefined
  //       ? data.customCategory
  //       : employee.customCategory;
  //   if (nextCategory === "other" && !nextCustomCategory?.trim()) {
  //     throw new BadRequestError('Enter a category name when using "Other"');
  //   }

  //   await employee.update({
  //     name: data.name?.trim() ?? employee.name,
  //     category: nextCategory,
  //     customCategory: nextCategory === "other" ? nextCustomCategory : null,
  //     phone: data.phone !== undefined ? data.phone : employee.phone,
  //     dateOfJoining: data.dateOfJoining ?? employee.dateOfJoining,
  //   });

  //   return employee;
  // }

  // FIXED naming, deliberately: this is called "delete" in the UI
  // because that's what a store manager will look for, but it never
  // removes the row. It requires a reason, exactly as asked, and
  // keeps every past attendance record attached to this employee
  // intact - a monthly report for someone who left months ago still
  // needs to add up correctly.
  async updateEmployee(
    creator: CreatorContext,
    employeeId: string,
    data: UpdateEmployeeDTO,
  ) {
    const employee = await Employee.findOne({
      where: { id: employeeId, tenantId: creator.tenantId },
    });
    if (!employee) throw new NotFoundError("Employee not found");
    await this.assertLocationAllowed(creator, employee.locationId);

    const nextCategory = data.category ?? employee.category;
    const nextCustomCategory =
      data.customCategory !== undefined
        ? data.customCategory
        : employee.customCategory;
    if (nextCategory === "other" && !nextCustomCategory?.trim()) {
      throw new BadRequestError('Enter a category name when using "Other"');
    }

    // Weekly off: save the OLD rule's past days first, so changing it never
    // rewrites history. The new rule applies from weeklyOffFrom (default today).
    let weeklyOffPatch: Record<string, unknown> = {};
    if (data.weeklyOffDays !== undefined || data.weeklyOffFrom !== undefined) {
      const nextDays =
        data.weeklyOffDays !== undefined
          ? [...new Set(data.weeklyOffDays)].sort()
          : ((employee.weeklyOffDays as number[] | null) ?? []);
      const oldDays = (employee.weeklyOffDays as number[] | null) ?? [];
      const daysSame = JSON.stringify(oldDays) === JSON.stringify(nextDays);
      const nextFrom =
        nextDays.length === 0
          ? null
          : (data.weeklyOffFrom ??
            (daysSame
              ? employee.weeklyOffFrom
              : new Date().toLocaleDateString("en-CA", {
                  timeZone: "Asia/Kolkata",
                })));
      const same =
        JSON.stringify(oldDays) === JSON.stringify(nextDays) &&
        (employee.weeklyOffFrom ?? null) === (nextFrom ?? null);
      if (!same) {
        await attendanceService.freezeWeekOffHistory(
          creator,
          employee,
          nextFrom,
        );
        weeklyOffPatch = {
          weeklyOffDays: nextDays.length ? nextDays : null,
          weeklyOffFrom: nextFrom,
        };
      }
    }

    await employee.update({
      ...weeklyOffPatch,
      employeeCode:
        data.employeeCode !== undefined
          ? data.employeeCode?.trim() || null
          : employee.employeeCode,
      shiftId: data.shiftId !== undefined ? data.shiftId : employee.shiftId,
      deviceUserId:
        data.deviceUserId !== undefined
          ? data.deviceUserId?.trim() || null
          : employee.deviceUserId,
      name: data.name?.trim() ?? employee.name,
      category: nextCategory,
      customCategory: nextCategory === "other" ? nextCustomCategory : null,
      phone: data.phone !== undefined ? data.phone : employee.phone,
      dateOfJoining: data.dateOfJoining ?? employee.dateOfJoining,
      employmentType: data.employmentType ?? employee.employmentType, // NEW
      // NEW
      hourlyRate:
        data.hourlyRate !== undefined
          ? data.hourlyRate != null
            ? data.hourlyRate.toFixed(2)
            : null
          : employee.hourlyRate,
    });

    return employee;
  }
  async deactivateEmployee(
    creator: CreatorContext,
    employeeId: string,
    reason: string,
  ) {
    if (!reason?.trim()) {
      throw new BadRequestError(
        "A reason is required before removing an employee",
      );
    }

    const employee = await Employee.findOne({
      where: { id: employeeId, tenantId: creator.tenantId },
    });
    if (!employee) throw new NotFoundError("Employee not found");
    await this.assertLocationAllowed(creator, employee.locationId);

    if (employee.status === "inactive") {
      throw new ConflictError("This employee is already inactive");
    }

    await employee.update({
      status: "inactive",
      deactivatedAt: new Date(),
      deactivatedReason: reason.trim(),
      deactivatedBy: creator.userId,
    });

    return employee;
  }

  // Both store manager (own branch only) and superadmin can do this.
  // Originally this required superadmin + explicit confirmation when
  // attendance history existed, but that was built assuming this
  // table was the primary attendance record - it isn't. The
  // fingerprint device is the actual source of truth; this table is
  // a manual reconciliation copy for tallying, so losing rows here
  // doesn't carry the same weight as losing real transaction history
  // would. Reason is still required, same as deactivate, since
  // that's been a consistent requirement throughout this build.
  async hardDeleteEmployee(
    creator: CreatorContext,
    employeeId: string,
    reason: string,
  ) {
    if (!reason?.trim()) {
      throw new BadRequestError(
        "A reason is required before permanently deleting an employee",
      );
    }

    const employee = await Employee.findOne({
      where: { id: employeeId, tenantId: creator.tenantId },
    });
    if (!employee) throw new NotFoundError("Employee not found");
    await this.assertLocationAllowed(creator, employee.locationId);

    const attendanceCount = await EmployeeAttendance.count({
      where: { employeeId },
    });

    await sequelize.transaction(async (transaction: Transaction) => {
      if (attendanceCount > 0) {
        await EmployeeAttendance.destroy({
          where: { employeeId },
          transaction,
        });
      }
      await employee.destroy({ transaction });
    });

    return { deleted: true, purgedAttendanceRecords: attendanceCount };
  }

  // NEW - the safety net that makes it reasonable for a store manager
  // to deactivate employees without every removal needing superadmin
  // sign-off first. A mistaken or disputed deactivation is one call
  // away from being undone, by either role - the audit trail
  // (deactivatedBy/deactivatedReason) stays visible to a superadmin
  // regardless of who reverses it.
  async reactivateEmployee(creator: CreatorContext, employeeId: string) {
    const employee = await Employee.findOne({
      where: { id: employeeId, tenantId: creator.tenantId },
    });
    if (!employee) throw new NotFoundError("Employee not found");
    await this.assertLocationAllowed(creator, employee.locationId);

    if (employee.status === "active") {
      throw new ConflictError("This employee is already active");
    }

    // Deliberately NOT clearing deactivatedAt/deactivatedReason/
    // deactivatedBy here - wiping them would destroy the exact audit
    // trail this whole feature is built around. They stay as the
    // record of the most recent deactivation; only status flips back.
    await employee.update({ status: "active" });

    return employee;
  }

  // FIXED - the actual bug from the pagination audit. This used to be
  // a bare findAll() with no limit/offset at all - every employee,
  // every time, no matter how many a branch or tenant had. Now
  // returns { employees, pagination } the same shape customer/user
  // listing already use, with findAndCountAll doing the real limiting.
  async listEmployees(creator: CreatorContext, filters: ListEmployeesDTO) {
    const where: any = { tenantId: creator.tenantId };

    // location_admin never gets to see another branch's staff, even
    // if they pass a locationId filter that isn't theirs.
    if (creator.role === "tenant_super_admin") {
      if (filters.locationId) where.locationId = filters.locationId;
    } else {
      where.locationId = { [Op.in]: creator.locationIds };
    }

    if (filters.category) where.category = filters.category;

    if (!filters.status || filters.status === "active") {
      where.status = "active";
    } else if (filters.status === "inactive") {
      where.status = "inactive";
    }
    // filters.status === "all" -> no status filter at all

    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const pageSize =
      filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

    const { rows, count } = await Employee.findAndCountAll({
      where,
      include: [{ model: Location, attributes: ["id", "name"] }],
      order: [["name", "ASC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
      distinct: true,
    });

    return {
      employees: rows,
      pagination: {
        page,
        pageSize,
        total: count,
        totalPages: Math.max(1, Math.ceil(count / pageSize)),
      },
    };
  }

  async getEmployee(creator: CreatorContext, employeeId: string) {
    const employee = await Employee.findOne({
      where: { id: employeeId, tenantId: creator.tenantId },
      include: [{ model: Location, attributes: ["id", "name"] }],
    });
    if (!employee) throw new NotFoundError("Employee not found");
    await this.assertLocationAllowed(creator, employee.locationId);
    return employee;
  }

  // The core piece: create-or-edit in one call, with the
  // require-a-reason-on-change rule enforced here rather than trusted
  // to the frontend. Locked so two people marking the same employee's
  // same day at the same instant can't silently overwrite each other
  // without the edit trail catching it.
  // async markAttendance(creator: CreatorContext, data: MarkAttendanceDTO) {
  //   const employee = await Employee.findOne({
  //     where: { id: data.employeeId, tenantId: creator.tenantId },
  //   });
  //   if (!employee) throw new NotFoundError("Employee not found");
  //   await this.assertLocationAllowed(creator, employee.locationId);

  //   return sequelize.transaction(async (transaction: Transaction) => {
  //     const existing = await EmployeeAttendance.findOne({
  //       where: { employeeId: data.employeeId, attendanceDate: data.date },
  //       transaction,
  //       lock: transaction.LOCK.UPDATE,
  //     });

  //     if (!existing) {
  //       return EmployeeAttendance.create(
  //         {
  //           tenantId: creator.tenantId,
  //           locationId: employee.locationId,
  //           employeeId: data.employeeId,
  //           attendanceDate: data.date,
  //           status: data.status,
  //           remarks: data.remarks || null,
  //           markedBy: creator.userId,
  //         } as any,
  //         { transaction },
  //       );
  //     }

  //     const statusChanged = existing.status !== data.status;
  //     if (statusChanged && !data.editRemarks?.trim()) {
  //       throw new BadRequestError(
  //         `This day is already marked as "${existing.status}". Add a remark explaining the change to "${data.status}".`,
  //       );
  //     }

  //     await existing.update(
  //       {
  //         status: data.status,
  //         remarks: data.remarks !== undefined ? data.remarks : existing.remarks,
  //         ...(statusChanged
  //           ? {
  //               editedBy: creator.userId,
  //               editedAt: new Date(),
  //               editRemarks: data.editRemarks!.trim(),
  //             }
  //           : {}),
  //       },
  //       { transaction },
  //     );

  //     return existing;
  //   });
  // }
  async markAttendance(creator: CreatorContext, data: MarkAttendanceDTO) {
    // All the rules (statuses, week off, in/out time, late, edit remarks) live
    // in attendance.service so the daily screen, bulk mark and devices agree.
    return attendanceService.markDay(creator, data as any);
  }

  // The daily roll-call view: every active employee at a branch, each
  // with their attendance for that specific day if it's been marked,
  // or null if it hasn't yet. Never silently drops an employee just
  // because nobody has marked them today.
  // async getAttendanceForDate(
  //   creator: CreatorContext,
  //   filters: GetAttendanceForDateDTO,
  // ) {
  //   await this.assertLocationAllowed(creator, filters.locationId);

  //   const employees = await Employee.findAll({
  //     where: {
  //       tenantId: creator.tenantId,
  //       locationId: filters.locationId,
  //       status: "active",
  //     },
  //     order: [["name", "ASC"]],
  //   });

  //   const records = await EmployeeAttendance.findAll({
  //     where: {
  //       tenantId: creator.tenantId,
  //       locationId: filters.locationId,
  //       attendanceDate: filters.date,
  //     },
  //   });
  //   const byEmployeeId = new Map(records.map((r) => [r.employeeId, r]));

  //   return employees.map((emp) => ({
  //     employee: emp,
  //     attendance: byEmployeeId.get(emp.id) ?? null,
  //   }));
  // }
  async getAttendanceForDate(
    creator: CreatorContext,
    filters: GetAttendanceForDateDTO,
  ) {
    await this.assertLocationAllowed(creator, filters.locationId);
    // Same {employee, attendance} shape as before, but week off / holiday days
    // are filled in (and saved) by the attendance engine.
    const day = await attendanceService.getDay(
      creator,
      filters.locationId,
      filters.date,
    );
    return day.rows.map((r) => ({
      employee: r.employee,
      attendance: r.attendance,
    }));
  }
  // Monthly summary for one employee - counts plus the raw daily
  // records, so the frontend can render both a headline number and a
  // calendar-style breakdown from a single call.
  // async getMonthlySummary(
  //   creator: CreatorContext,
  //   params: GetMonthlySummaryDTO,
  // ) {
  //   const employee = await this.getEmployee(creator, params.employeeId);

  //   const startDate = `${params.year}-${String(params.month).padStart(2, "0")}-01`;
  //   const endDateObj = new Date(params.year, params.month, 0); // day 0 of next month = last day of this month
  //   const endDate = endDateObj.toISOString().slice(0, 10);

  //   const records = await EmployeeAttendance.findAll({
  //     where: {
  //       employeeId: params.employeeId,
  //       attendanceDate: { [Op.between]: [startDate, endDate] },
  //     },
  //     order: [["attendanceDate", "ASC"]],
  //   });

  //   const counts = { present: 0, absent: 0, half_day: 0 };
  //   for (const r of records) counts[r.status] += 1;

  //   return {
  //     employee,
  //     period: { year: params.year, month: params.month, startDate, endDate },
  //     counts,
  //     totalMarkedDays: records.length,
  //     records,
  //   };
  // }
  // async getMonthlySummary(
  //   creator: CreatorContext,
  //   params: GetMonthlySummaryDTO,
  // ) {
  //   const employee = await this.getEmployee(creator, params.employeeId);

  //   const startDate = `${params.year}-${String(params.month).padStart(2, "0")}-01`;
  //   const endDateObj = new Date(params.year, params.month, 0); // day 0 of next month = last day of this month
  //   const endDate = endDateObj.toISOString().slice(0, 10);

  //   const records = await EmployeeAttendance.findAll({
  //     where: {
  //       employeeId: params.employeeId,
  //       attendanceDate: { [Op.between]: [startDate, endDate] },
  //     },
  //     order: [["attendanceDate", "ASC"]],
  //   });

  //   const counts = { present: 0, absent: 0, half_day: 0 };
  //   let totalHoursWorked = 0;
  //   let totalOvertimeHours = 0;
  //   for (const r of records) {
  //     counts[r.status] += 1;
  //     totalHoursWorked += parseFloat(r.hoursWorked || "0");
  //     totalOvertimeHours += parseFloat(r.overtimeHours || "0");
  //   }

  //   // NEW - pay estimate, only computed if this employee HAS an
  //   // hourlyRate set (fully optional field, for any employment type).
  //   // Overtime paid at 1.5x here - adjust the multiplier if your
  //   // business uses a different rate.
  //   const hourlyRate = employee.hourlyRate
  //     ? parseFloat(employee.hourlyRate)
  //     : null;
  //   const estimatedPay =
  //     hourlyRate != null
  //       ? Number(
  //           (
  //             totalHoursWorked * hourlyRate +
  //             totalOvertimeHours * hourlyRate * 1.5
  //           ).toFixed(2),
  //         )
  //       : null;

  //   return {
  //     employee,
  //     period: { year: params.year, month: params.month, startDate, endDate },
  //     counts,
  //     totalMarkedDays: records.length,
  //     totalHoursWorked: Number(totalHoursWorked.toFixed(2)), // NEW
  //     totalOvertimeHours: Number(totalOvertimeHours.toFixed(2)), // NEW
  //     estimatedPay, // NEW
  //     records,
  //   };
  // }
  async getMonthlySummary(
    creator: CreatorContext,
    params: GetMonthlySummaryDTO,
  ) {
    const employee = await this.getEmployee(creator, params.employeeId);

    const startDate = `${params.year}-${String(params.month).padStart(2, "0")}-01`;
    const endDateObj = new Date(params.year, params.month, 0);
    const endDate = endDateObj.toISOString().slice(0, 10);

    const records = await EmployeeAttendance.findAll({
      where: {
        employeeId: params.employeeId,
        attendanceDate: { [Op.between]: [startDate, endDate] },
      },
      order: [["attendanceDate", "ASC"]],
      include: [
        { model: User, as: "MarkedByUser", attributes: ["id", "name"] },
        { model: User, as: "EditedByUser", attributes: ["id", "name"] },
      ],
    });

    const counts: Record<string, number> = {
      present: 0,
      absent: 0,
      half_day: 0,
      week_off: 0,
      holiday: 0,
      paid_leave: 0,
      sick_leave: 0,
      casual_leave: 0,
    };
    let totalHoursWorked = 0;
    let totalOvertimeHours = 0;
    for (const r of records) {
      counts[r.status] += 1;
      totalHoursWorked += parseFloat(r.hoursWorked || "0");
      totalOvertimeHours += parseFloat(r.overtimeHours || "0");
    }

    const hourlyRate = employee.hourlyRate
      ? parseFloat(employee.hourlyRate)
      : null;
    const estimatedPay =
      hourlyRate != null
        ? Number(
            (
              totalHoursWorked * hourlyRate +
              totalOvertimeHours * hourlyRate * 1.5
            ).toFixed(2),
          )
        : null;

    return {
      employee,
      period: { year: params.year, month: params.month, startDate, endDate },
      counts,
      totalMarkedDays: records.length,
      totalHoursWorked: Number(totalHoursWorked.toFixed(2)),
      totalOvertimeHours: Number(totalOvertimeHours.toFixed(2)),
      estimatedPay,
      records,
    };
  }
  // Superadmin-only cross-branch view for a single day - counts per
  // branch, not full employee detail, since this is meant as an
  // overview dashboard rather than a place to edit from directly.
  async getAllBranchesAttendanceSummary(creator: CreatorContext, date: string) {
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError(
        "Only a super admin can view attendance across all branches",
      );
    }

    const locations = await Location.findAll({
      where: { tenantId: creator.tenantId },
      order: [["name", "ASC"]],
    });

    const results = await Promise.all(
      locations.map(async (loc) => {
        const day = await attendanceService.getDay(creator, loc.id, date);
        const counts = { ...day.counts };
        const rows = day.rows;
        return {
          location: { id: loc.id, name: loc.name },
          totalEmployees: rows.length,
          counts,
        };
      }),
    );

    return results;
  }
  // NEW - the "Reports" section's all-employees, date-range
  // attendance report. Distinct from getAttendanceForDate (one day,
  // roster view) and getMonthlySummary (one employee, one month).
  async getAttendanceReport(
    creator: CreatorContext,
    filters: GetAttendanceReportDTO = {},
  ) {
    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const pageSize =
      filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

    const where: any = { tenantId: creator.tenantId };

    if (creator.role !== "tenant_super_admin") {
      where.locationId = { [Op.in]: creator.locationIds };
    }
    if (
      filters.locationId &&
      (creator.role === "tenant_super_admin" ||
        creator.locationIds.includes(filters.locationId))
    ) {
      where.locationId = filters.locationId;
    }
    if (filters.employeeId) where.employeeId = filters.employeeId;
    if (filters.status) where.status = filters.status;
    if (filters.startDate || filters.endDate) {
      where.attendanceDate = {};
      if (filters.startDate) where.attendanceDate[Op.gte] = filters.startDate;
      if (filters.endDate) where.attendanceDate[Op.lte] = filters.endDate;
    }

    const allMatching = await EmployeeAttendance.findAll({ where });

    const counts: Record<string, number> = {
      present: 0,
      absent: 0,
      half_day: 0,
      week_off: 0,
      holiday: 0,
      paid_leave: 0,
      sick_leave: 0,
      casual_leave: 0,
    };
    let totalHoursWorked = 0;
    let totalOvertimeHours = 0;
    for (const r of allMatching) {
      counts[r.status] += 1;
      totalHoursWorked += parseFloat(r.hoursWorked || "0");
      totalOvertimeHours += parseFloat(r.overtimeHours || "0");
    }

    const summary = {
      counts,
      totalRecords: allMatching.length,
      totalHoursWorked: Number(totalHoursWorked.toFixed(2)),
      totalOvertimeHours: Number(totalOvertimeHours.toFixed(2)),
    };

    const total = allMatching.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    if (total === 0) {
      return {
        summary,
        records: [],
        pagination: { total: 0, page, pageSize, totalPages: 1 },
      };
    }

    const { rows } = await EmployeeAttendance.findAndCountAll({
      where,
      include: [
        {
          model: Employee,
          as: "Employee",
          attributes: [
            "id",
            "name",
            "category",
            "customCategory",
            "employmentType",
            "hourlyRate",
          ],
        },
        { model: Location, attributes: ["id", "name"] },
        { model: User, as: "MarkedByUser", attributes: ["id", "name"] },
        { model: User, as: "EditedByUser", attributes: ["id", "name"] },
      ],
      order: [["attendanceDate", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });

    return {
      summary,
      records: rows,
      pagination: { total, page, pageSize, totalPages },
    };
  }
}

export default new EmployeeService();
