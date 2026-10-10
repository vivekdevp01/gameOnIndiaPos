import { z } from "zod";

// "Load Stock into Device" - moves quantity OUT of the central
// InventoryItem and INTO this one device's own DeviceStock row.
// reorderLevel is optional - when omitted on a first-ever load, the
// model's own default (20) applies; when provided on a later load,
// it lets the store manager retune that device's own threshold
// without a separate call.
export const loadDeviceStockSchema = z.object({
  itemId: z
    .string({ message: "itemId must be a string" })
    .uuid({ message: "itemId must be a valid UUID" }),
  quantity: z
    .number({ message: "quantity must be a number" })
    .int()
    .positive({ message: "quantity must be greater than 0" }),
  reorderLevel: z.number().int().min(0).optional(),
});

export type LoadDeviceStockDTO = z.infer<typeof loadDeviceStockSchema>;
