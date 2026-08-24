// src/dto/priceSchedule.dto.ts
import { z } from "zod";

const dayOfWeek = z.number().int().min(0).max(6); // 0=Mon .. 6=Sun, matching the mockup's own DAYS ordering

const baseFields = {
  deviceIds: z.array(z.string().uuid()).min(1, "Pick at least one device"),
  newPrice: z.number().min(0),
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
  );
export type CreatePriceScheduleDTO = z.infer<typeof createPriceScheduleSchema>;

export interface ListPriceSchedulesDTO {
  locationId?: string;
  status?: "pending" | "active" | "applied" | "reverted" | "cancelled";
  ruleType?: "one_off" | "recurring";
}
