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

const dayOfWeek = z.number().int().min(0).max(6); // 0=Mon .. 6=Sun, matching the mockup's own DAYS ordering

// FIXED (Phase 1) - newPrice used to be required, so a schedule could
// only ever touch a device's regular price. newVipPrice is NEW - a
// schedule can now change the regular price, the VIP price, or both.
// Both are optional here; the .refine() below enforces "at least one
// of the two must actually be given" so an empty schedule (changing
// nothing) can't be created.
const baseFields = {
  deviceIds: z.array(z.string().uuid()).min(1, "Pick at least one device"),
  newPrice: z.number().min(0).optional(),
  newVipPrice: z.number().min(0).optional(),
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
      startTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM"),
      endTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM"),
    }),
  ])
  .refine(
    (data) =>
      data.ruleType !== "one_off" ||
      !data.revertAt ||
      new Date(data.revertAt) > new Date(data.effectiveAt),
    { message: "revertAt must be after effectiveAt", path: ["revertAt"] },
  )
  // NEW (Phase 1) - "change nothing" is never a valid schedule. A
  // VIP-only schedule (newPrice omitted) or a regular-only schedule
  // (newVipPrice omitted) is fine; both omitted is not.
  .refine(
    (data) => data.newPrice !== undefined || data.newVipPrice !== undefined,
    {
      message: "Give at least a new price or a new VIP price",
      path: ["newPrice"],
    },
  );
export type CreatePriceScheduleDTO = z.infer<typeof createPriceScheduleSchema>;

export interface ListPriceSchedulesDTO {
  locationId?: string;
  status?: "pending" | "active" | "applied" | "reverted" | "cancelled";
  ruleType?: "one_off" | "recurring";
}
