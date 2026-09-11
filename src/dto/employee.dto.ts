// // src/dto/employee.dto.ts
// //
// // Schemas below use zod, matching the validateRequestBody(xSchema)
// // pattern found in card.dto.ts / card.router.ts. If your actual setup
// // uses a different zod version or a slightly different schema style,
// // these are still the right shape to adapt.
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

// export const createEmployeeSchema = z.object({
//   locationId: z.string().uuid(),
//   name: z.string().min(1).max(150),
//   category: z.enum(EMPLOYEE_CATEGORIES),
//   customCategory: z.string().max(100).optional(),
//   phone: z.string().max(20).optional(),
//   dateOfJoining: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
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
//   // Left optional at the schema level since it's a conditional
//   // requirement the service is better placed to check.
//   editRemarks: z.string().optional(),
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
// pattern found in card.dto.ts / card.router.ts. If your actual setup
// uses a different zod version or a slightly different schema style,
// these are still the right shape to adapt.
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

export const createEmployeeSchema = z.object({
  locationId: z.string().uuid(),
  name: z.string().min(1).max(150),
  category: z.enum(EMPLOYEE_CATEGORIES),
  customCategory: z.string().max(100).optional(),
  phone: z.string().max(20).optional(),
  dateOfJoining: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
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
});
export type UpdateEmployeeDTO = z.infer<typeof updateEmployeeSchema>;

export const deactivateEmployeeSchema = z.object({
  reason: z.string().min(1, "A reason is required"),
});
export type DeactivateEmployeeDTO = z.infer<typeof deactivateEmployeeSchema>;

// NEW - genuine hard delete. reason is still required even though the
// row itself won't survive to show it anywhere - worth capturing in
// whatever request/audit logging happens upstream of this, since it's
// the only trace left of why someone was permanently removed.
export const hardDeleteEmployeeSchema = z.object({
  reason: z.string().min(1, "A reason is required"),
});
export type HardDeleteEmployeeDTO = z.infer<typeof hardDeleteEmployeeSchema>;

export interface ListEmployeesDTO {
  locationId?: string; // ignored for location_admin, who only ever sees their own
  category?: EmployeeCategory;
  status?: "active" | "inactive" | "all";
  // NEW - pagination. Without this, listEmployees() returned every
  // employee at once via a bare findAll(), no matter how many.
  page?: number;
  pageSize?: number;
}

export const ATTENDANCE_STATUSES = ["present", "absent", "half_day"] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export const markAttendanceSchema = z.object({
  employeeId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
  status: z.enum(ATTENDANCE_STATUSES),
  remarks: z.string().optional(),
  // Required by the SERVICE (not enforced here in the schema) only
  // when this call is changing an already-marked day to a different
  // status - the audit trail for "why did present become absent."
  // Left optional at the schema level since it's a conditional
  // requirement the service is better placed to check.
  editRemarks: z.string().optional(),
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
