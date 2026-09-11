// // src/services/employee.service.ts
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
// } from "../dto/employee.dto";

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
//     } as any);
//   }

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
//     });

//     return employee;
//   }

//   // FIXED naming, deliberately: this is called "delete" in the UI
//   // because that's what a store manager will look for, but it never
//   // removes the row. It requires a reason, exactly as asked, and
//   // keeps every past attendance record attached to this employee
//   // intact - a monthly report for someone who left months ago still
//   // needs to add up correctly.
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

//     return Employee.findAll({
//       where,
//       include: [{ model: Location, attributes: ["id", "name"] }],
//       order: [["name", "ASC"]],
//     });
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
//   async getMonthlySummary(
//     creator: CreatorContext,
//     params: GetMonthlySummaryDTO,
//   ) {
//     const employee = await this.getEmployee(creator, params.employeeId);

//     const startDate = `${params.year}-${String(params.month).padStart(2, "0")}-01`;
//     const endDateObj = new Date(params.year, params.month, 0); // day 0 of next month = last day of this month
//     const endDate = endDateObj.toISOString().slice(0, 10);

//     const records = await EmployeeAttendance.findAll({
//       where: {
//         employeeId: params.employeeId,
//         attendanceDate: { [Op.between]: [startDate, endDate] },
//       },
//       order: [["attendanceDate", "ASC"]],
//     });

//     const counts = { present: 0, absent: 0, half_day: 0 };
//     for (const r of records) counts[r.status] += 1;

//     return {
//       employee,
//       period: { year: params.year, month: params.month, startDate, endDate },
//       counts,
//       totalMarkedDays: records.length,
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
// }

// export default new EmployeeService();
// src/services/employee.service.ts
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
} from "../dto/employee.dto";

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
    } as any);
  }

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

    await employee.update({
      name: data.name?.trim() ?? employee.name,
      category: nextCategory,
      customCategory: nextCategory === "other" ? nextCustomCategory : null,
      phone: data.phone !== undefined ? data.phone : employee.phone,
      dateOfJoining: data.dateOfJoining ?? employee.dateOfJoining,
    });

    return employee;
  }

  // FIXED naming, deliberately: this is called "delete" in the UI
  // because that's what a store manager will look for, but it never
  // removes the row. It requires a reason, exactly as asked, and
  // keeps every past attendance record attached to this employee
  // intact - a monthly report for someone who left months ago still
  // needs to add up correctly.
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
  async markAttendance(creator: CreatorContext, data: MarkAttendanceDTO) {
    const employee = await Employee.findOne({
      where: { id: data.employeeId, tenantId: creator.tenantId },
    });
    if (!employee) throw new NotFoundError("Employee not found");
    await this.assertLocationAllowed(creator, employee.locationId);

    return sequelize.transaction(async (transaction: Transaction) => {
      const existing = await EmployeeAttendance.findOne({
        where: { employeeId: data.employeeId, attendanceDate: data.date },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!existing) {
        return EmployeeAttendance.create(
          {
            tenantId: creator.tenantId,
            locationId: employee.locationId,
            employeeId: data.employeeId,
            attendanceDate: data.date,
            status: data.status,
            remarks: data.remarks || null,
            markedBy: creator.userId,
          } as any,
          { transaction },
        );
      }

      const statusChanged = existing.status !== data.status;
      if (statusChanged && !data.editRemarks?.trim()) {
        throw new BadRequestError(
          `This day is already marked as "${existing.status}". Add a remark explaining the change to "${data.status}".`,
        );
      }

      await existing.update(
        {
          status: data.status,
          remarks: data.remarks !== undefined ? data.remarks : existing.remarks,
          ...(statusChanged
            ? {
                editedBy: creator.userId,
                editedAt: new Date(),
                editRemarks: data.editRemarks!.trim(),
              }
            : {}),
        },
        { transaction },
      );

      return existing;
    });
  }

  // The daily roll-call view: every active employee at a branch, each
  // with their attendance for that specific day if it's been marked,
  // or null if it hasn't yet. Never silently drops an employee just
  // because nobody has marked them today.
  async getAttendanceForDate(
    creator: CreatorContext,
    filters: GetAttendanceForDateDTO,
  ) {
    await this.assertLocationAllowed(creator, filters.locationId);

    const employees = await Employee.findAll({
      where: {
        tenantId: creator.tenantId,
        locationId: filters.locationId,
        status: "active",
      },
      order: [["name", "ASC"]],
    });

    const records = await EmployeeAttendance.findAll({
      where: {
        tenantId: creator.tenantId,
        locationId: filters.locationId,
        attendanceDate: filters.date,
      },
    });
    const byEmployeeId = new Map(records.map((r) => [r.employeeId, r]));

    return employees.map((emp) => ({
      employee: emp,
      attendance: byEmployeeId.get(emp.id) ?? null,
    }));
  }

  // Monthly summary for one employee - counts plus the raw daily
  // records, so the frontend can render both a headline number and a
  // calendar-style breakdown from a single call.
  async getMonthlySummary(
    creator: CreatorContext,
    params: GetMonthlySummaryDTO,
  ) {
    const employee = await this.getEmployee(creator, params.employeeId);

    const startDate = `${params.year}-${String(params.month).padStart(2, "0")}-01`;
    const endDateObj = new Date(params.year, params.month, 0); // day 0 of next month = last day of this month
    const endDate = endDateObj.toISOString().slice(0, 10);

    const records = await EmployeeAttendance.findAll({
      where: {
        employeeId: params.employeeId,
        attendanceDate: { [Op.between]: [startDate, endDate] },
      },
      order: [["attendanceDate", "ASC"]],
    });

    const counts = { present: 0, absent: 0, half_day: 0 };
    for (const r of records) counts[r.status] += 1;

    return {
      employee,
      period: { year: params.year, month: params.month, startDate, endDate },
      counts,
      totalMarkedDays: records.length,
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
        const rows = await this.getAttendanceForDate(creator, {
          locationId: loc.id,
          date,
        });
        const counts = { present: 0, absent: 0, half_day: 0, unmarked: 0 };
        for (const row of rows) {
          if (!row.attendance) counts.unmarked += 1;
          else counts[row.attendance.status] += 1;
        }
        return {
          location: { id: loc.id, name: loc.name },
          totalEmployees: rows.length,
          counts,
        };
      }),
    );

    return results;
  }
}

export default new EmployeeService();
