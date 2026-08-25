// src/dto/offlineSync.dto.ts
import { z } from "zod";

// Matches exactly what AppContext.jsx's enqueue() already produces -
// {...item, ts: Date.now()} - so the frontend replacement doesn't
// need to invent a new shape, just point at this endpoint.
export const syncActionSchema = z.object({
  id: z.string().uuid(),
  actionType: z.enum(["recharge", "deduct"]),
  cardId: z.string().uuid(),
  amount: z.number().positive(),
  locationId: z.string().uuid(),
  ts: z.number(),
});

export const syncOfflineQueueSchema = z.object({
  actions: z.array(syncActionSchema).min(1),
});
export type SyncOfflineQueueDTO = z.infer<typeof syncOfflineQueueSchema>;
