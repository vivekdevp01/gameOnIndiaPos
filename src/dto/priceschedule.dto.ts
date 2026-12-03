// // // src/dto/priceSchedule.dto.ts
// // import { z } from "zod";

// // const dayOfWeek = z.number().int().min(0).max(6); // 0=Mon .. 6=Sun, matching the mockup's own DAYS ordering

// // const baseFields = {
// //   deviceIds: z.array(z.string().uuid()).min(1, "Pick at least one device"),
// //   newPrice: z.number().min(0),
// //   note: z.string().max(255).optional(),
// //   locationId: z.string().uuid().optional(), // required for superadmin, ignored for location_admin
// // };

// // export const createPriceScheduleSchema = z
// //   .discriminatedUnion("ruleType", [
// //     z.object({
// //       ruleType: z.literal("one_off"),
// //       ...baseFields,
// //       effectiveAt: z.string().datetime(),
// //       revertAt: z.string().datetime().optional(),
// //     }),
// //     z.object({
// //       ruleType: z.literal("recurring"),
// //       ...baseFields,
// //       daysOfWeek: z.array(dayOfWeek).min(1, "Pick at least one day"),
// //       startTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM"),
// //       endTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM"),
// //     }),
// //   ])
// //   .refine(
// //     (data) =>
// //       data.ruleType !== "one_off" ||
// //       !data.revertAt ||
// //       new Date(data.revertAt) > new Date(data.effectiveAt),
// //     { message: "revertAt must be after effectiveAt", path: ["revertAt"] },
// //   );
// // export type CreatePriceScheduleDTO = z.infer<typeof createPriceScheduleSchema>;

// // export interface ListPriceSchedulesDTO {
// //   locationId?: string;
// //   status?: "pending" | "active" | "applied" | "reverted" | "cancelled";
// //   ruleType?: "one_off" | "recurring";
// // }

// // src/dto/priceSchedule.dto.ts
// import { z } from "zod";

// const dayOfWeek = z.number().int().min(0).max(6); // 0=Mon .. 6=Sun, matching the mockup's own DAYS ordering

// // FIXED (Phase 1) - newPrice used to be required, so a schedule could
// // only ever touch a device's regular price. newVipPrice is NEW - a
// // schedule can now change the regular price, the VIP price, or both.
// // Both are optional here; the .refine() below enforces "at least one
// // of the two must actually be given" so an empty schedule (changing
// // nothing) can't be created.
// const baseFields = {
//   deviceIds: z.array(z.string().uuid()).min(1, "Pick at least one device"),
//   newPrice: z.number().min(0).optional(),
//   newVipPrice: z.number().min(0).optional(),
//   note: z.string().max(255).optional(),
//   locationId: z.string().uuid().optional(), // required for superadmin, ignored for location_admin
// };

// export const createPriceScheduleSchema = z
//   .discriminatedUnion("ruleType", [
//     z.object({
//       ruleType: z.literal("one_off"),
//       ...baseFields,
//       effectiveAt: z.string().datetime(),
//       revertAt: z.string().datetime().optional(),
//     }),
//     z.object({
//       ruleType: z.literal("recurring"),
//       ...baseFields,
//       daysOfWeek: z.array(dayOfWeek).min(1, "Pick at least one day"),
//       startTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM"),
//       endTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM"),
//     }),
//   ])
//   .refine(
//     (data) =>
//       data.ruleType !== "one_off" ||
//       !data.revertAt ||
//       new Date(data.revertAt) > new Date(data.effectiveAt),
//     { message: "revertAt must be after effectiveAt", path: ["revertAt"] },
//   )
//   // NEW (Phase 1) - "change nothing" is never a valid schedule. A
//   // VIP-only schedule (newPrice omitted) or a regular-only schedule
//   // (newVipPrice omitted) is fine; both omitted is not.
//   .refine(
//     (data) => data.newPrice !== undefined || data.newVipPrice !== undefined,
//     {
//       message: "Give at least a new price or a new VIP price",
//       path: ["newPrice"],
//     },
//   );
// export type CreatePriceScheduleDTO = z.infer<typeof createPriceScheduleSchema>;

// export interface ListPriceSchedulesDTO {
//   locationId?: string;
//   status?: "pending" | "active" | "applied" | "reverted" | "cancelled";
//   ruleType?: "one_off" | "recurring";
// }
// // src/dto/priceSchedule.dto.ts
// import { z } from "zod";

// const dayOfWeek = z.number().int().min(0).max(6); // 0=Mon .. 6=Sun, matching the mockup's own DAYS ordering

// const baseFields = {
//   deviceIds: z.array(z.string().uuid()).min(1, "Pick at least one device"),
//   newPrice: z.number().min(0),
//   note: z.string().max(255).optional(),
//   locationId: z.string().uuid().optional(), // required for superadmin, ignored for location_admin
// };

// export const createPriceScheduleSchema = z
//   .discriminatedUnion("ruleType", [
//     z.object({
//       ruleType: z.literal("one_off"),
//       ...baseFields,
//       effectiveAt: z.string().datetime(),
//       revertAt: z.string().datetime().optional(),
//     }),
//     z.object({
//       ruleType: z.literal("recurring"),
//       ...baseFields,
//       daysOfWeek: z.array(dayOfWeek).min(1, "Pick at least one day"),
//       startTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM"),
//       endTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM"),
//     }),
//   ])
//   .refine(
//     (data) =>
//       data.ruleType !== "one_off" ||
//       !data.revertAt ||
//       new Date(data.revertAt) > new Date(data.effectiveAt),
//     { message: "revertAt must be after effectiveAt", path: ["revertAt"] },
//   );
// export type CreatePriceScheduleDTO = z.infer<typeof createPriceScheduleSchema>;

// export interface ListPriceSchedulesDTO {
//   locationId?: string;
//   status?: "pending" | "active" | "applied" | "reverted" | "cancelled";
//   ruleType?: "one_off" | "recurring";
// }

// src/dto/priceSchedule.dto.ts
import { z } from "zod";

const dayOfWeek = z.number().int().min(0).max(6); // 0=Mon .. 6=Sun (the day the window STARTS)
const hhmm = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM (24-hour)");
const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

// Scheduler v2. Everything new is optional, so a request from the previous
// frontend (fixed prices only) is still valid and behaves exactly as before.
//   discountType "fixed"   -> newPrice / newVipPrice are rupee amounts (old behaviour)
//   discountType "percent" -> discountPercent off each device's own price
//   vipMode: none | follow (branch VIP %) | same_percent | fixed
const baseFields = {
  deviceIds: z.array(z.string().uuid()).min(1, "Pick at least one device"),
  discountType: z.enum(["fixed", "percent"]).optional(),
  discountPercent: z
    .number({ message: "Discount % must be a number" })
    .gt(0, "Discount % must be greater than 0")
    .max(100, "Discount % cannot be more than 100")
    .optional(),
  newPrice: z.number().min(0).optional(),
  newVipPrice: z.number().min(0).optional(),
  vipMode: z.enum(["none", "follow", "same_percent", "fixed"]).optional(),
  note: z.string().max(255).optional(),
  locationId: z.string().uuid().optional(), // required for superadmin, ignored for location_admin
};

export const createPriceScheduleSchema = z
  .discriminatedUnion("ruleType", [
    z.object({
      ruleType: z.literal("one_off"),
      ...baseFields,
      effectiveAt: z.string().datetime(),
      revertAt: z.string().datetime().optional(),
    }),
    z.object({
      ruleType: z.literal("recurring"),
      ...baseFields,
      daysOfWeek: z.array(dayOfWeek).min(1, "Pick at least one day"),
      startTime: hhmm,
      endTime: hhmm,
      validFrom: ymd.optional(),
      validUntil: ymd.optional(),
    }),
  ])
  .superRefine((d, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });

    if (d.ruleType === "one_off" && d.revertAt) {
      if (new Date(d.revertAt) <= new Date(d.effectiveAt)) {
        issue("revertAt", "revertAt must be after effectiveAt");
      }
    }

    if (d.ruleType === "recurring") {
      if (d.startTime === d.endTime) {
        issue("endTime", "End time must be different from start time");
      }
      if (d.validFrom && d.validUntil && d.validUntil < d.validFrom) {
        issue("validUntil", "End date must be on or after the start date");
      }
    }

    const type = d.discountType ?? "fixed";
    const vipMode =
      d.vipMode ?? (d.newVipPrice !== undefined ? "fixed" : "none");

    if (type === "percent") {
      if (d.discountPercent === undefined) {
        issue("discountPercent", "Enter the discount %");
      }
      if (d.newPrice !== undefined) {
        issue("newPrice", "A percent discount cannot also have a fixed price");
      }
      if (vipMode === "fixed") {
        issue("vipMode", "Choose how VIP prices should change");
      }
    } else {
      if (d.discountPercent !== undefined) {
        issue("discountPercent", "Choose the percent discount type to use a %");
      }
      if (vipMode === "same_percent") {
        issue("vipMode", "'Same % off' needs a percent discount");
      }
      if (vipMode === "follow" && d.newPrice === undefined) {
        issue(
          "vipMode",
          "Following the branch VIP discount needs a new regular price",
        );
      }
      if (d.newPrice === undefined && d.newVipPrice === undefined) {
        issue("newPrice", "Give at least a new price or a new VIP price");
      }
    }
    if (vipMode === "fixed" && d.newVipPrice === undefined) {
      issue("newVipPrice", "Enter the VIP price");
    }
    if (vipMode !== "fixed" && d.newVipPrice !== undefined && d.vipMode) {
      issue("newVipPrice", "A VIP price was given but VIP mode is not 'fixed'");
    }
  });
export type CreatePriceScheduleDTO = z.infer<typeof createPriceScheduleSchema>;

export interface ListPriceSchedulesDTO {
  locationId?: string;
  status?: "pending" | "active" | "applied" | "reverted" | "cancelled";
  ruleType?: "one_off" | "recurring";
}
