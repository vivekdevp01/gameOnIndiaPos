// // src/dto/automationRule.dto.ts
// import { z } from "zod";

// // Each job type gets its own config shape, enforced via
// // discriminatedUnion below - eod_report and booking_reminder need
// // nothing beyond tenant/location scope, so their config is genuinely
// // just {}. attendance_nag can't be created without a real cutoffTime.
// export const createRecurringRuleSchema = z.discriminatedUnion("jobType", [
//   z.object({
//     jobType: z.literal("eod_report"),
//     locationId: z.string().uuid().optional(),
//     cronExpression: z
//       .string()
//       .min(9, "That doesn't look like a valid cron expression"),
//     config: z.object({}).default({}),
//   }),
//   z.object({
//     jobType: z.literal("booking_reminder"),
//     locationId: z.string().uuid().optional(),
//     cronExpression: z
//       .string()
//       .min(9, "That doesn't look like a valid cron expression"),
//     config: z.object({}).default({}),
//   }),
//   z.object({
//     jobType: z.literal("attendance_nag"),
//     locationId: z.string().uuid().optional(),
//     cronExpression: z
//       .string()
//       .min(9, "That doesn't look like a valid cron expression"),
//     config: z.object({
//       cutoffTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM"),
//     }),
//   }),
// ]);
// export type CreateRecurringRuleDTO = z.infer<typeof createRecurringRuleSchema>;

// // A single request creates the linked activate+deactivate pair - see
// // automation.service.ts for why this stays two rows internally while
// // looking like one action here.
// export const schedulePackageWindowSchema = z
//   .object({
//     packageId: z.string().uuid(),
//     locationId: z.string().uuid().optional(),
//     activateAt: z.string().datetime(),
//     deactivateAt: z.string().datetime(),
//   })
//   .refine((data) => new Date(data.deactivateAt) > new Date(data.activateAt), {
//     message: "deactivateAt must be after activateAt",
//     path: ["deactivateAt"],
//   });
// export type SchedulePackageWindowDTO = z.infer<
//   typeof schedulePackageWindowSchema
// >;

// export interface ListAutomationRulesDTO {
//   locationId?: string;
//   jobType?: string;
//   status?: "active" | "paused" | "completed" | "cancelled";
// }

// src/dto/automationRule.dto.ts
import { z } from "zod";

// Each job type gets its own config shape, enforced via
// discriminatedUnion below - eod_report and booking_reminder need
// nothing beyond tenant/location scope, so their config is genuinely
// just {}. attendance_nag can't be created without a real cutoffTime.
export const createRecurringRuleSchema = z.discriminatedUnion("jobType", [
  z.object({
    jobType: z.literal("eod_report"),
    locationId: z.string().uuid().optional(),
    cronExpression: z
      .string()
      .min(9, "That doesn't look like a valid cron expression"),
    config: z.object({}).default({}),
  }),
  z.object({
    jobType: z.literal("booking_reminder"),
    locationId: z.string().uuid().optional(),
    cronExpression: z
      .string()
      .min(9, "That doesn't look like a valid cron expression"),
    config: z.object({}).default({}),
  }),
  z.object({
    jobType: z.literal("attendance_nag"),
    locationId: z.string().uuid().optional(),
    cronExpression: z
      .string()
      .min(9, "That doesn't look like a valid cron expression"),
    config: z.object({
      cutoffTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM"),
    }),
  }),
]);
export type CreateRecurringRuleDTO = z.infer<typeof createRecurringRuleSchema>;

// A single request creates the linked activate+deactivate pair - see
// automation.service.ts for why this stays two rows internally while
// looking like one action here.
export const schedulePackageWindowSchema = z
  .object({
    packageId: z.string().uuid(),
    locationId: z.string().uuid().optional(),
    activateAt: z.string().datetime(),
    deactivateAt: z.string().datetime(),
  })
  .refine((data) => new Date(data.deactivateAt) > new Date(data.activateAt), {
    message: "deactivateAt must be after activateAt",
    path: ["deactivateAt"],
  });
export type SchedulePackageWindowDTO = z.infer<
  typeof schedulePackageWindowSchema
>;

export interface ListAutomationRulesDTO {
  locationId?: string;
  jobType?: string;
  status?: "active" | "paused" | "completed" | "cancelled";
  // NEW - pagination. Without this, listRules() returned every
  // automation rule the tenant has ever created via a bare findAll().
  page?: number;
  pageSize?: number;
}
