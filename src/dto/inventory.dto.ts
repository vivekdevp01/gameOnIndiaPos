// import { z } from "zod";

// export const createInventoryItemSchema = z.object({
//   locationId: z
//     .string({ message: "locationId must be a string" })
//     .uuid({ message: "locationId must be a valid UUID" }),
//   name: z
//     .string({ message: "name must be a string" })
//     .min(1, { message: "name is required" }),
//   category: z
//     .enum(["prize", "fnb", "consumable", "merchandise", "other"])
//     .optional(),
//   sku: z.string().optional(),
//   unit: z.string().optional(),
//   stock_qty: z.number().int().optional(),
//   reorder_level: z.number().int().min(0).optional(),
//   cost_price: z.number().min(0).optional(),
//   sale_price: z.number().min(0).optional(),
//   description: z.string().optional(),
//   // NEW - marks this item as the location's tracker for physical RFID
//   // card stock. At most one item per location should have this set;
//   // inventory.service.ts enforces that by unsetting any other item
//   // that currently holds it whenever this is set true.
//   is_card_stock: z.boolean().optional(),
// });

// export type CreateInventoryItemDTO = z.infer<typeof createInventoryItemSchema>;

// export const updateInventoryItemSchema = z.object({
//   name: z.string().min(1).optional(),
//   category: z
//     .enum(["prize", "fnb", "consumable", "merchandise", "other"])
//     .optional(),
//   sku: z.string().optional(),
//   unit: z.string().optional(),
//   reorder_level: z.number().int().min(0).optional(),
//   cost_price: z.number().min(0).optional(),
//   sale_price: z.number().min(0).optional(),
//   description: z.string().optional(),
//   // NEW - same flag, editable after creation too.
//   is_card_stock: z.boolean().optional(),
// });

// export type UpdateInventoryItemDTO = z.infer<typeof updateInventoryItemSchema>;

// // The frontend already validates qty > 0 client-side and sends `change`
// // as a signed number (positive for Stock IN, negative for Stock OUT) -
// // this schema mirrors that exact shape, no separate "direction" field.
// export const adjustStockSchema = z.object({
//   change: z
//     .number({ message: "change must be a number" })
//     .int()
//     .refine((v) => v !== 0, {
//       message: "change cannot be zero",
//     }),
//   reason: z.string().optional(),
// });

// export type AdjustStockDTO = z.infer<typeof adjustStockSchema>;

import { z } from "zod";

export const createInventoryItemSchema = z.object({
  locationId: z
    .string({ message: "locationId must be a string" })
    .uuid({ message: "locationId must be a valid UUID" }),
  name: z
    .string({ message: "name must be a string" })
    .min(1, { message: "name is required" }),
  category: z
    .enum(["prize", "fnb", "consumable", "merchandise", "other"])
    .optional(),
  sku: z.string().optional(),
  unit: z.string().optional(),
  stock_qty: z.number().int().optional(),
  reorder_level: z.number().int().min(0).optional(),
  cost_price: z.number().min(0).optional(),
  sale_price: z.number().min(0).optional(),
  description: z.string().optional(),
  // NEW - marks this item as the location's tracker for physical RFID
  // card stock. At most one item per location should have this set;
  // inventory.service.ts enforces that by unsetting any other item
  // that currently holds it whenever this is set true.
  is_card_stock: z.boolean().optional(),
  // NEW (Phase 3) - same purpose as is_card_stock, but marks the item
  // that represents physical tickets, so deviceStock.service.ts's
  // auto-deduct-on-win hook knows which item to deduct from.
  is_ticket_stock: z.boolean().optional(),
});

export type CreateInventoryItemDTO = z.infer<typeof createInventoryItemSchema>;

export const updateInventoryItemSchema = z.object({
  name: z.string().min(1).optional(),
  category: z
    .enum(["prize", "fnb", "consumable", "merchandise", "other"])
    .optional(),
  sku: z.string().optional(),
  unit: z.string().optional(),
  reorder_level: z.number().int().min(0).optional(),
  cost_price: z.number().min(0).optional(),
  sale_price: z.number().min(0).optional(),
  description: z.string().optional(),
  // NEW - same flag, editable after creation too.
  is_card_stock: z.boolean().optional(),
  is_ticket_stock: z.boolean().optional(),
});

export type UpdateInventoryItemDTO = z.infer<typeof updateInventoryItemSchema>;

// The frontend already validates qty > 0 client-side and sends `change`
// as a signed number (positive for Stock IN, negative for Stock OUT) -
// this schema mirrors that exact shape, no separate "direction" field.
export const adjustStockSchema = z.object({
  change: z
    .number({ message: "change must be a number" })
    .int()
    .refine((v) => v !== 0, {
      message: "change cannot be zero",
    }),
  reason: z.string().optional(),
});

export type AdjustStockDTO = z.infer<typeof adjustStockSchema>;
