import { z } from "zod";

export const createPrizeSchema = z.object({
  locationId: z
    .string({ message: "locationId must be a string" })
    .uuid({ message: "locationId must be a valid UUID" }),
  inventory_item_id: z.string().uuid().nullable().optional(),
  name: z.string({ message: "name is required" }).min(1),
  category: z.string().optional(),
  ticket_cost: z
    .number({ message: "ticket_cost must be a number" })
    .int()
    .positive(),
  stock: z.number().int().min(0).optional(),
  min_stock: z.number().int().min(0).optional(),
});
export type CreatePrizeDTO = z.infer<typeof createPrizeSchema>;

export const receiveStockSchema = z.object({
  qty: z
    .number({ message: "qty must be a number" })
    .int()
    .positive({ message: "qty must be positive" }),
});
export type ReceiveStockDTO = z.infer<typeof receiveStockSchema>;

export const tapLookupSchema = z.object({
  card_uid: z.string({ message: "card_uid is required" }).min(1),
});
export type TapLookupDTO = z.infer<typeof tapLookupSchema>;

export const createRedemptionSchema = z.object({
  customer_id: z.string({ message: "customer_id must be a string" }).uuid(),
  items: z
    .array(
      z.object({
        prize_id: z.string().uuid(),
        qty: z.number().int().positive(),
      }),
    )
    .min(1, { message: "At least one prize is required" }),
});
export type CreateRedemptionDTO = z.infer<typeof createRedemptionSchema>;
