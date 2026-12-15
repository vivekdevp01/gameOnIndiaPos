// // // import { z } from "zod";

// // // export const EMPLOYEE_CATEGORIES = [
// // //   "sweeper",
// // //   "game_operator",
// // //   "cashier",
// // //   "technician",
// // //   "manager",
// // //   "security",
// // //   "housekeeping",
// // //   "other",
// // // ] as const;

// // // export type EmployeeCategory = (typeof EMPLOYEE_CATEGORIES)[number];

// // // export const createEmployeeSchema = z.object({
// // //   locationId: z.string().uuid(),
// // //   name: z.string().min(1).max(150),
// // //   category: z.enum(EMPLOYEE_CATEGORIES),
// // //   customCategory: z.string().max(100).optional(),
// // //   phone: z.string().max(20).optional(),
// // //   dateOfJoining: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
// // // });
// // // export type CreateEmployeeDTO = z.infer<typeof createEmployeeSchema>;

// // // export const updateEmployeeSchema = z.object({
// // //   name: z.string().min(1).max(150).optional(),
// // //   category: z.enum(EMPLOYEE_CATEGORIES).optional(),
// // //   customCategory: z.string().max(100).optional(),
// // //   phone: z.string().max(20).optional(),
// // //   dateOfJoining: z
// // //     .string()
// // //     .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
// // //     .optional(),
// // // });
// // // export type UpdateEmployeeDTO = z.infer<typeof updateEmployeeSchema>;

// // // export const deactivateEmployeeSchema = z.object({
// // //   reason: z.string().min(1, "A reason is required"),
// // // });
// // // export type DeactivateEmployeeDTO = z.infer<typeof deactivateEmployeeSchema>;

// // // // NEW - genuine hard delete. reason is still required even though the
// // // // row itself won't survive to show it anywhere - worth capturing in
// // // // whatever request/audit logging happens upstream of this, since it's
// // // // the only trace left of why someone was permanently removed.
// // // export const hardDeleteEmployeeSchema = z.object({
// // //   reason: z.string().min(1, "A reason is required"),
// // // });
// // // export type HardDeleteEmployeeDTO = z.infer<typeof hardDeleteEmployeeSchema>;

// // // export interface ListEmployeesDTO {
// // //   locationId?: string; // ignored for location_admin, who only ever sees their own
// // //   category?: EmployeeCategory;
// // //   status?: "active" | "inactive" | "all";
// // //   // NEW - pagination. Without this, listEmployees() returned every
// // //   // employee at once via a bare findAll(), no matter how many.
// // //   page?: number;
// // //   pageSize?: number;
// // // }

// // // export const ATTENDANCE_STATUSES = ["present", "absent", "half_day"] as const;
// // // export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

// // // export const markAttendanceSchema = z.object({
// // //   employeeId: z.string().uuid(),
// // //   date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
// // //   status: z.enum(ATTENDANCE_STATUSES),
// // //   remarks: z.string().optional(),
// // //   // Required by the SERVICE (not enforced here in the schema) only
// // //   // when this call is changing an already-marked day to a different
// // //   // status - the audit trail for "why did present become absent."
// // //   // Left optional at the schema level since it's a conditional
// // //   // requirement the service is better placed to check.
// // //   editRemarks: z.string().optional(),
// // // });
// // // export type MarkAttendanceDTO = z.infer<typeof markAttendanceSchema>;

// // // export interface GetAttendanceForDateDTO {
// // //   locationId: string;
// // //   date: string; // YYYY-MM-DD
// // // }

// // // export interface GetMonthlySummaryDTO {
// // //   employeeId: string;
// // //   year: number;
// // //   month: number; // 1-12
// // // }

// // // src/dto/employee.dto.ts
// // //
// // // Schemas below use zod, matching the validateRequestBody(xSchema)
// // // pattern found in card.dto.ts / card.router.ts.
// // import { z } from "zod";

// // export const EMPLOYEE_CATEGORIES = [
// //   "sweeper",
// //   "game_operator",
// //   "cashier",
// //   "technician",
// //   "manager",
// //   "security",
// //   "housekeeping",
// //   "other",
// // ] as const;

// // export type EmployeeCategory = (typeof EMPLOYEE_CATEGORIES)[number];

// // // NEW - "temporary" covers casual/daily-wage staff called in as
// // // needed (e.g. a weekend-only extra hand).
// // export const EMPLOYMENT_TYPES = ["permanent", "temporary"] as const;
// // export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

// // export const createEmployeeSchema = z.object({
// //   locationId: z.string().uuid(),
// //   name: z.string().min(1).max(150),
// //   category: z.enum(EMPLOYEE_CATEGORIES),
// //   customCategory: z.string().max(100).optional(),
// //   phone: z.string().max(20).optional(),
// //   dateOfJoining: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
// //   employmentType: z.enum(EMPLOYMENT_TYPES).default("permanent"),
// //   // Completely optional - for ANY employment type. Only used to show
// //   // an estimated pay figure on the monthly summary if filled in.
// //   hourlyRate: z.number().min(0).optional(),
// // });
// // export type CreateEmployeeDTO = z.infer<typeof createEmployeeSchema>;

// // export const updateEmployeeSchema = z.object({
// //   name: z.string().min(1).max(150).optional(),
// //   category: z.enum(EMPLOYEE_CATEGORIES).optional(),
// //   customCategory: z.string().max(100).optional(),
// //   phone: z.string().max(20).optional(),
// //   dateOfJoining: z
// //     .string()
// //     .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
// //     .optional(),
// //   employmentType: z.enum(EMPLOYMENT_TYPES).optional(),
// //   // nullable() lets an update explicitly clear a previously-set rate
// //   // (send hourlyRate: null) - optional() lets it be left out of the
// //   // request entirely (no change).
// //   hourlyRate: z.number().min(0).nullable().optional(),
// // });
// // export type UpdateEmployeeDTO = z.infer<typeof updateEmployeeSchema>;

// // export const deactivateEmployeeSchema = z.object({
// //   reason: z.string().min(1, "A reason is required"),
// // });
// // export type DeactivateEmployeeDTO = z.infer<typeof deactivateEmployeeSchema>;

// // // NEW - genuine hard delete. reason is still required even though the
// // // row itself won't survive to show it anywhere - worth capturing in
// // // whatever request/audit logging happens upstream of this, since it's
// // // the only trace left of why someone was permanently removed.
// // export const hardDeleteEmployeeSchema = z.object({
// //   reason: z.string().min(1, "A reason is required"),
// // });
// // export type HardDeleteEmployeeDTO = z.infer<typeof hardDeleteEmployeeSchema>;

// // export interface ListEmployeesDTO {
// //   locationId?: string; // ignored for location_admin, who only ever sees their own
// //   category?: EmployeeCategory;
// //   status?: "active" | "inactive" | "all";
// //   page?: number;
// //   pageSize?: number;
// // }

// // export const ATTENDANCE_STATUSES = ["present", "absent", "half_day"] as const;
// // export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

// // export const markAttendanceSchema = z.object({
// //   employeeId: z.string().uuid(),
// //   date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
// //   status: z.enum(ATTENDANCE_STATUSES),
// //   remarks: z.string().optional(),
// //   // Required by the SERVICE (not enforced here in the schema) only
// //   // when this call is changing an already-marked day to a different
// //   // status - the audit trail for "why did present become absent."
// //   editRemarks: z.string().optional(),
// //   // NEW - both fully optional, on every mark, for any employee.
// //   hoursWorked: z.number().min(0).max(24).optional(),
// //   overtimeHours: z.number().min(0).max(12).optional(),
// // });
// // export type MarkAttendanceDTO = z.infer<typeof markAttendanceSchema>;

// // export interface GetAttendanceForDateDTO {
// //   locationId: string;
// //   date: string; // YYYY-MM-DD
// // }

// // export interface GetMonthlySummaryDTO {
// //   employeeId: string;
// //   year: number;
// //   month: number; // 1-12
// // }

// // src/dto/employee.dto.ts
// //
// // Schemas below use zod, matching the validateRequestBody(xSchema)
// // pattern found in card.dto.ts / card.router.ts.
// import { z } from "zod";

// export const EMPLOYEE_CATEGORIES = [
//   "sweeper",
//   "game_operator",
//   "cashier",
//   "technician",
//   "manager",
//   "security",
//   "housekeeping",
//   "other",
// ] as const;

// export type EmployeeCategory = (typeof EMPLOYEE_CATEGORIES)[number];

// // "temporary" covers casual/daily-wage staff called in as needed
// // (e.g. a weekend-only extra hand).
// export const EMPLOYMENT_TYPES = ["permanent", "temporary"] as const;
// export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

// export const createEmployeeSchema = z.object({
//   locationId: z.string().uuid(),
//   name: z.string().min(1).max(150),
//   category: z.enum(EMPLOYEE_CATEGORIES),
//   customCategory: z.string().max(100).optional(),
//   phone: z.string().max(20).optional(),
//   dateOfJoining: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
//   employmentType: z.enum(EMPLOYMENT_TYPES).default("permanent"),
//   // Completely optional - for ANY employment type. Only used to show
//   // an estimated pay figure on the monthly summary if filled in.
//   hourlyRate: z.number().min(0).optional(),
// });
// export type CreateEmployeeDTO = z.infer<typeof createEmployeeSchema>;

// export const updateEmployeeSchema = z.object({
//   name: z.string().min(1).max(150).optional(),
//   category: z.enum(EMPLOYEE_CATEGORIES).optional(),
//   customCategory: z.string().max(100).optional(),
//   phone: z.string().max(20).optional(),
//   dateOfJoining: z
//     .string()
//     .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
//     .optional(),
//   employmentType: z.enum(EMPLOYMENT_TYPES).optional(),
//   hourlyRate: z.number().min(0).nullable().optional(),
// });
// export type UpdateEmployeeDTO = z.infer<typeof updateEmployeeSchema>;

// export const deactivateEmployeeSchema = z.object({
//   reason: z.string().min(1, "A reason is required"),
// });
// export type DeactivateEmployeeDTO = z.infer<typeof deactivateEmployeeSchema>;

// export const hardDeleteEmployeeSchema = z.object({
//   reason: z.string().min(1, "A reason is required"),
// });
// export type HardDeleteEmployeeDTO = z.infer<typeof hardDeleteEmployeeSchema>;

// export interface ListEmployeesDTO {
//   locationId?: string;
//   category?: EmployeeCategory;
//   status?: "active" | "inactive" | "all";
//   page?: number;
//   pageSize?: number;
// }

// export const ATTENDANCE_STATUSES = ["present", "absent", "half_day"] as const;
// export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

// export const markAttendanceSchema = z.object({
//   employeeId: z.string().uuid(),
//   date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
//   status: z.enum(ATTENDANCE_STATUSES),
//   remarks: z.string().optional(),
//   editRemarks: z.string().optional(),
//   hoursWorked: z.number().min(0).max(24).optional(),
//   overtimeHours: z.number().min(0).max(12).optional(),
// });
// export type MarkAttendanceDTO = z.infer<typeof markAttendanceSchema>;

// export interface GetAttendanceForDateDTO {
//   locationId: string;
//   date: string; // YYYY-MM-DD
// }

// export interface GetMonthlySummaryDTO {
//   employeeId: string;
//   year: number;
//   month: number; // 1-12
// }

// // NEW - all-employees, date-range attendance report (Reports section),
// // distinct from GetAttendanceForDateDTO (one day, roster view) and
// // GetMonthlySummaryDTO (one employee, one month).
// export interface GetAttendanceReportDTO {
//   locationId?: string;
//   startDate?: string;
//   endDate?: string;
//   employeeId?: string;
//   status?: AttendanceStatus;
//   page?: number;
//   pageSize?: number;
// }

// // import { z } from "zod";

// // export const EMPLOYEE_CATEGORIES = [
// //   "sweeper",
// //   "game_operator",
// //   "cashier",
// //   "technician",
// //   "manager",
// //   "security",
// //   "housekeeping",
// //   "other",
// // ] as const;

// // export type EmployeeCategory = (typeof EMPLOYEE_CATEGORIES)[number];

// // export const createEmployeeSchema = z.object({
// //   locationId: z.string().uuid(),
// //   name: z.string().min(1).max(150),
// //   category: z.enum(EMPLOYEE_CATEGORIES),
// //   customCategory: z.string().max(100).optional(),
// //   phone: z.string().max(20).optional(),
// //   dateOfJoining: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
// // });
// // export type CreateEmployeeDTO = z.infer<typeof createEmployeeSchema>;

// // export const updateEmployeeSchema = z.object({
// //   name: z.string().min(1).max(150).optional(),
// //   category: z.enum(EMPLOYEE_CATEGORIES).optional(),
// //   customCategory: z.string().max(100).optional(),
// //   phone: z.string().max(20).optional(),
// //   dateOfJoining: z
// //     .string()
// //     .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
// //     .optional(),
// // });
// // export type UpdateEmployeeDTO = z.infer<typeof updateEmployeeSchema>;

// // export const deactivateEmployeeSchema = z.object({
// //   reason: z.string().min(1, "A reason is required"),
// // });
// // export type DeactivateEmployeeDTO = z.infer<typeof deactivateEmployeeSchema>;

// // // NEW - genuine hard delete. reason is still required even though the
// // // row itself won't survive to show it anywhere - worth capturing in
// // // whatever request/audit logging happens upstream of this, since it's
// // // the only trace left of why someone was permanently removed.
// // export const hardDeleteEmployeeSchema = z.object({
// //   reason: z.string().min(1, "A reason is required"),
// // });
// // export type HardDeleteEmployeeDTO = z.infer<typeof hardDeleteEmployeeSchema>;

// // export interface ListEmployeesDTO {
// //   locationId?: string; // ignored for location_admin, who only ever sees their own
// //   category?: EmployeeCategory;
// //   status?: "active" | "inactive" | "all";
// //   // NEW - pagination. Without this, listEmployees() returned every
// //   // employee at once via a bare findAll(), no matter how many.
// //   page?: number;
// //   pageSize?: number;
// // }

// // export const ATTENDANCE_STATUSES = ["present", "absent", "half_day"] as const;
// // export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

// // export const markAttendanceSchema = z.object({
// //   employeeId: z.string().uuid(),
// //   date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
// //   status: z.enum(ATTENDANCE_STATUSES),
// //   remarks: z.string().optional(),
// //   // Required by the SERVICE (not enforced here in the schema) only
// //   // when this call is changing an already-marked day to a different
// //   // status - the audit trail for "why did present become absent."
// //   // Left optional at the schema level since it's a conditional
// //   // requirement the service is better placed to check.
// //   editRemarks: z.string().optional(),
// // });
// // export type MarkAttendanceDTO = z.infer<typeof markAttendanceSchema>;

// // export interface GetAttendanceForDateDTO {
// //   locationId: string;
// //   date: string; // YYYY-MM-DD
// // }

// // export interface GetMonthlySummaryDTO {
// //   employeeId: string;
// //   year: number;
// //   month: number; // 1-12
// // }

// // src/dto/employee.dto.ts
// //
// // Schemas below use zod, matching the validateRequestBody(xSchema)
// // pattern found in card.dto.ts / card.router.ts.
// import { z } from "zod";

// export const EMPLOYEE_CATEGORIES = [
//   "sweeper",
//   "game_operator",
//   "cashier",
//   "technician",
//   "manager",
//   "security",
//   "housekeeping",
//   "other",
// ] as const;

// export type EmployeeCategory = (typeof EMPLOYEE_CATEGORIES)[number];

// // NEW - "temporary" covers casual/daily-wage staff called in as
// // needed (e.g. a weekend-only extra hand).
// export const EMPLOYMENT_TYPES = ["permanent", "temporary"] as const;
// export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

// export const createEmployeeSchema = z.object({
//   locationId: z.string().uuid(),
//   name: z.string().min(1).max(150),
//   category: z.enum(EMPLOYEE_CATEGORIES),
//   customCategory: z.string().max(100).optional(),
//   phone: z.string().max(20).optional(),
//   dateOfJoining: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
//   employmentType: z.enum(EMPLOYMENT_TYPES).default("permanent"),
//   // Completely optional - for ANY employment type. Only used to show
//   // an estimated pay figure on the monthly summary if filled in.
//   hourlyRate: z.number().min(0).optional(),
// });
// export type CreateEmployeeDTO = z.infer<typeof createEmployeeSchema>;

// export const updateEmployeeSchema = z.object({
//   name: z.string().min(1).max(150).optional(),
//   category: z.enum(EMPLOYEE_CATEGORIES).optional(),
//   customCategory: z.string().max(100).optional(),
//   phone: z.string().max(20).optional(),
//   dateOfJoining: z
//     .string()
//     .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
//     .optional(),
//   employmentType: z.enum(EMPLOYMENT_TYPES).optional(),
//   // nullable() lets an update explicitly clear a previously-set rate
//   // (send hourlyRate: null) - optional() lets it be left out of the
//   // request entirely (no change).
//   hourlyRate: z.number().min(0).nullable().optional(),
// });
// export type UpdateEmployeeDTO = z.infer<typeof updateEmployeeSchema>;

// export const deactivateEmployeeSchema = z.object({
//   reason: z.string().min(1, "A reason is required"),
// });
// export type DeactivateEmployeeDTO = z.infer<typeof deactivateEmployeeSchema>;

// // NEW - genuine hard delete. reason is still required even though the
// // row itself won't survive to show it anywhere - worth capturing in
// // whatever request/audit logging happens upstream of this, since it's
// // the only trace left of why someone was permanently removed.
// export const hardDeleteEmployeeSchema = z.object({
//   reason: z.string().min(1, "A reason is required"),
// });
// export type HardDeleteEmployeeDTO = z.infer<typeof hardDeleteEmployeeSchema>;

// export interface ListEmployeesDTO {
//   locationId?: string; // ignored for location_admin, who only ever sees their own
//   category?: EmployeeCategory;
//   status?: "active" | "inactive" | "all";
//   page?: number;
//   pageSize?: number;
// }

// export const ATTENDANCE_STATUSES = ["present", "absent", "half_day"] as const;
// export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

// export const markAttendanceSchema = z.object({
//   employeeId: z.string().uuid(),
//   date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
//   status: z.enum(ATTENDANCE_STATUSES),
//   remarks: z.string().optional(),
//   // Required by the SERVICE (not enforced here in the schema) only
//   // when this call is changing an already-marked day to a different
//   // status - the audit trail for "why did present become absent."
//   editRemarks: z.string().optional(),
//   // NEW - both fully optional, on every mark, for any employee.
//   hoursWorked: z.number().min(0).max(24).optional(),
//   overtimeHours: z.number().min(0).max(12).optional(),
// });
// export type MarkAttendanceDTO = z.infer<typeof markAttendanceSchema>;

// export interface GetAttendanceForDateDTO {
//   locationId: string;
//   date: string; // YYYY-MM-DD
// }

// export interface GetMonthlySummaryDTO {
//   employeeId: string;
//   year: number;
//   month: number; // 1-12
// }

// src/dto/employee.dto.ts
//
// Schemas below use zod, matching the validateRequestBody(xSchema)
// pattern found in card.dto.ts / card.router.ts.
import { z } from "zod";

export const EMPLOYEE_CATEGORIES = [
  "sweeper",
  "game_operator",
  "cashier",
  "technician",
  "manager",
  "security",
  "housekeeping",
  "other",
] as const;

export type EmployeeCategory = (typeof EMPLOYEE_CATEGORIES)[number];

// "temporary" covers casual/daily-wage staff called in as needed
// (e.g. a weekend-only extra hand).
export const EMPLOYMENT_TYPES = ["permanent", "temporary"] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const createEmployeeSchema = z.object({
  locationId: z.string().uuid(),
  name: z.string().min(1).max(150),
  category: z.enum(EMPLOYEE_CATEGORIES),
  customCategory: z.string().max(100).optional(),
  phone: z.string().max(20).optional(),
  dateOfJoining: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
  employmentType: z.enum(EMPLOYMENT_TYPES).default("permanent"),
  // Completely optional - for ANY employment type. Only used to show
  // an estimated pay figure on the monthly summary if filled in.
  hourlyRate: z.number().min(0).optional(),
  employeeCode: z.string().max(30).optional(),
  weeklyOffDays: z.array(z.number().int().min(0).max(6)).max(6).optional(),
  weeklyOffFrom: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
    .optional(),
  shiftId: z.string().uuid().nullable().optional(),
  deviceUserId: z.string().max(40).optional(),
});
export type CreateEmployeeDTO = z.infer<typeof createEmployeeSchema>;

export const updateEmployeeSchema = z.object({
  name: z.string().min(1).max(150).optional(),
  category: z.enum(EMPLOYEE_CATEGORIES).optional(),
  customCategory: z.string().max(100).optional(),
  phone: z.string().max(20).optional(),
  dateOfJoining: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
    .optional(),
  employmentType: z.enum(EMPLOYMENT_TYPES).optional(),
  hourlyRate: z.number().min(0).nullable().optional(),
  employeeCode: z.string().max(30).nullable().optional(),
  // days of the week (0 = Sunday ... 6 = Saturday); [] clears the weekly off
  weeklyOffDays: z.array(z.number().int().min(0).max(6)).max(6).optional(),
  // first day the weekly off applies; older days are never touched
  weeklyOffFrom: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
    .nullable()
    .optional(),
  shiftId: z.string().uuid().nullable().optional(),
  deviceUserId: z.string().max(40).nullable().optional(),
});
export type UpdateEmployeeDTO = z.infer<typeof updateEmployeeSchema>;

export const deactivateEmployeeSchema = z.object({
  reason: z.string().min(1, "A reason is required"),
});
export type DeactivateEmployeeDTO = z.infer<typeof deactivateEmployeeSchema>;

export const hardDeleteEmployeeSchema = z.object({
  reason: z.string().min(1, "A reason is required"),
});
export type HardDeleteEmployeeDTO = z.infer<typeof hardDeleteEmployeeSchema>;

export interface ListEmployeesDTO {
  locationId?: string;
  category?: EmployeeCategory;
  status?: "active" | "inactive" | "all";
  page?: number;
  pageSize?: number;
}

export const ATTENDANCE_STATUSES = [
  "present",
  "absent",
  "half_day",
  "week_off",
  "holiday",
  "paid_leave",
  "sick_leave",
  "casual_leave",
] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export const markAttendanceSchema = z.object({
  employeeId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
  status: z.enum(ATTENDANCE_STATUSES),
  remarks: z.string().optional(),
  editRemarks: z.string().optional(),
  hoursWorked: z.number().min(0).max(24).nullable().optional(),
  overtimeHours: z.number().min(0).max(12).nullable().optional(),
  // In / out time as "HH:mm" (late, early exit, hours worked and overtime are
  // worked out from these). null clears a time.
  checkInTime: z.string().max(8).nullable().optional(),
  checkOutTime: z.string().max(8).nullable().optional(),
});
export type MarkAttendanceDTO = z.infer<typeof markAttendanceSchema>;

export interface GetAttendanceForDateDTO {
  locationId: string;
  date: string; // YYYY-MM-DD
}

export interface GetMonthlySummaryDTO {
  employeeId: string;
  year: number;
  month: number; // 1-12
}

// NEW - all-employees, date-range attendance report (Reports section),
// distinct from GetAttendanceForDateDTO (one day, roster view) and
// GetMonthlySummaryDTO (one employee, one month).
export interface GetAttendanceReportDTO {
  locationId?: string;
  startDate?: string;
  endDate?: string;
  employeeId?: string;
  status?: AttendanceStatus;
  page?: number;
  pageSize?: number;
}
