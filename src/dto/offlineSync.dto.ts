// src/dto/offlineSync.dto.ts
import { z } from "zod";

// Matches what AppContext.jsx's enqueue() already produces -
// {...item, ts: Date.now()} - so the frontend doesn't need to invent
// a new shape, just point at this endpoint. amountBonus is optional -
// present for a real recharge, absent for a plain deduct.
// Deliberately does NOT include discountPct, coupon usage, split-
// tender payments, or packageId - coupons/discounts need live server
// validation that can't be done offline, and package assignment has
// its own backend logic (expiry dates, session durations) this
// service doesn't replicate. All three stay online-only.
export const syncActionSchema = z.object({
  id: z.string().uuid(),
  actionType: z.enum(["recharge", "deduct"]),
  cardId: z.string().uuid(),
  amount: z.number().positive(),
  amountBonus: z.number().min(0).optional(),
  locationId: z.string().uuid(),
  ts: z.number(),
});

export const syncOfflineQueueSchema = z.object({
  actions: z.array(syncActionSchema).min(1),
});
export type SyncOfflineQueueDTO = z.infer<typeof syncOfflineQueueSchema>;
