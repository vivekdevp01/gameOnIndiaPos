// // src/dto/directSale.dto.ts
// import { z } from "zod";

// const paymentSplitSchema = z.object({
//   paymentMode: z.enum(["CASH", "CARD", "UPI"]),
//   amount: z.number().positive(),
// });

// // Exactly one of prizeId/inventoryItemId must be set, matching
// // itemType - enforced by the refine below since Zod's discriminated
// // unions get awkward with two optional-but-conditionally-required
// // fields like this.
// const directSaleItemSchema = z
//   .object({
//     itemType: z.enum(["prize", "inventory"], {
//       message: "itemType must be 'prize' or 'inventory'",
//     }),
//     prizeId: z.string().uuid().optional(),
//     inventoryItemId: z.string().uuid().optional(),
//     qty: z.number().int().positive(),
//     // Cashier-entered price - a prize doesn't normally have a money
//     // price (only ticketCost), so this has to come from the counter
//     // at the moment of sale, not looked up automatically.
//     unitPrice: z.number().min(0),
//   })
//   .refine(
//     (item) =>
//       item.itemType === "prize" ? !!item.prizeId : !!item.inventoryItemId,
//     {
//       message:
//         "prizeId is required for prize items, inventoryItemId is required for inventory items",
//     },
//   );

// export const createDirectSaleSchema = z
//   .object({
//     locationId: z.string({ message: "locationId is required" }).uuid(),
//     // Nullable and optional on purpose - a walk-up sale (water bottle
//     // to someone with no card tapped) genuinely might have no
//     // customer attached at all.
//     customerId: z.string().uuid().nullable().optional(),
//     items: z.array(directSaleItemSchema).min(1),
//     paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
//     splits: z
//       .array(paymentSplitSchema)
//       .min(2, { message: "A split payment needs at least 2 tenders" })
//       .optional(),
//     notes: z.string().max(500).optional(),
//   })
//   .refine((data) => data.paymentMode || data.splits, {
//     message: "paymentMode or splits is required",
//   });
// export type CreateDirectSaleDTO = z.infer<typeof createDirectSaleSchema>;

// export const listDirectSalesSchema = z.object({
//   locationId: z.string().uuid().optional(),
//   customerId: z.string().uuid().optional(),
//   startDate: z.string().optional(),
//   endDate: z.string().optional(),
//   page: z.coerce.number().int().min(1).default(1),
//   pageSize: z.coerce.number().int().min(1).max(200).default(50),
// });
// export type ListDirectSalesDTO = z.infer<typeof listDirectSalesSchema>;

// src/dto/directSale.dto.ts
import { z } from "zod";

const paymentSplitSchema = z.object({
  paymentMode: z.enum(["CASH", "CARD", "UPI"]),
  amount: z.number().positive(),
});

// Exactly one of prizeId/inventoryItemId must be set, matching
// itemType - enforced by the refine below since Zod's discriminated
// unions get awkward with two optional-but-conditionally-required
// fields like this.
const directSaleItemSchema = z
  .object({
    itemType: z.enum(["prize", "inventory"], {
      message: "itemType must be 'prize' or 'inventory'",
    }),
    prizeId: z.string().uuid().optional(),
    inventoryItemId: z.string().uuid().optional(),
    qty: z.number().int().positive(),
    // Cashier-entered price - a prize doesn't normally have a money
    // price (only ticketCost), so this has to come from the counter
    // at the moment of sale, not looked up automatically.
    unitPrice: z.number().min(0),
  })
  .refine(
    (item) =>
      item.itemType === "prize" ? !!item.prizeId : !!item.inventoryItemId,
    {
      message:
        "prizeId is required for prize items, inventoryItemId is required for inventory items",
    },
  );

export const createDirectSaleSchema = z
  .object({
    locationId: z.string({ message: "locationId is required" }).uuid(),
    // Nullable and optional on purpose - a walk-up sale (water bottle
    // to someone with no card tapped) genuinely might have no
    // customer attached at all.
    customerId: z.string().uuid().nullable().optional(),
    items: z.array(directSaleItemSchema).min(1),
    paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
    splits: z
      .array(paymentSplitSchema)
      .min(2, { message: "A split payment needs at least 2 tenders" })
      .optional(),
    notes: z.string().max(500).optional(),
  })
  .refine((data) => data.paymentMode || data.splits, {
    message: "paymentMode or splits is required",
  });
export type CreateDirectSaleDTO = z.infer<typeof createDirectSaleSchema>;

// Fixing a mistaken tender (Cash tapped instead of UPI). Split ("MIXED")
// sales are deliberately not editable here, same as card transactions:
// changing a split needs real per-tender amounts, which is a different,
// bigger action than correcting a typo.
export const editDirectSalePaymentModeSchema = z.object({
  newPaymentMode: z.enum(["CASH", "CARD", "UPI"], {
    message: "newPaymentMode must be CASH, CARD, or UPI",
  }),
  reason: z
    .string()
    .trim()
    .min(3, "A reason is required when correcting a payment mode")
    .max(500),
});
export type EditDirectSalePaymentModeDTO = z.infer<
  typeof editDirectSalePaymentModeSchema
>;

export const listDirectSalesSchema = z.object({
  locationId: z.string().uuid().optional(),
  customerId: z.string().uuid().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
});
export type ListDirectSalesDTO = z.infer<typeof listDirectSalesSchema>;
