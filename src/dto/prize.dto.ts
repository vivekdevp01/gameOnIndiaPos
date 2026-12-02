// // // import { z } from "zod";

// // // export const createPrizeSchema = z.object({
// // //   locationId: z
// // //     .string({ message: "locationId must be a string" })
// // //     .uuid({ message: "locationId must be a valid UUID" }),
// // //   inventory_item_id: z.string().uuid().nullable().optional(),
// // //   name: z.string({ message: "name is required" }).min(1),
// // //   category: z.string().optional(),
// // //   ticket_cost: z
// // //     .number({ message: "ticket_cost must be a number" })
// // //     .int()
// // //     .positive(),
// // //   stock: z.number().int().min(0).optional(),
// // //   min_stock: z.number().int().min(0).optional(),
// // // });
// // // export type CreatePrizeDTO = z.infer<typeof createPrizeSchema>;

// // // export const receiveStockSchema = z.object({
// // //   qty: z
// // //     .number({ message: "qty must be a number" })
// // //     .int()
// // //     .positive({ message: "qty must be positive" }),
// // // });
// // // export type ReceiveStockDTO = z.infer<typeof receiveStockSchema>;

// // // export const tapLookupSchema = z.object({
// // //   card_uid: z.string({ message: "card_uid is required" }).min(1),
// // // });
// // // export type TapLookupDTO = z.infer<typeof tapLookupSchema>;

// // // export const createRedemptionSchema = z.object({
// // //   customer_id: z.string({ message: "customer_id must be a string" }).uuid(),
// // //   items: z
// // //     .array(
// // //       z.object({
// // //         prize_id: z.string().uuid(),
// // //         qty: z.number().int().positive(),
// // //       }),
// // //     )
// // //     .min(1, { message: "At least one prize is required" }),
// // // });
// // // export type CreateRedemptionDTO = z.infer<typeof createRedemptionSchema>;

// // import { z } from "zod";

// // export const createPrizeSchema = z.object({
// //   locationId: z
// //     .string({ message: "locationId must be a string" })
// //     .uuid({ message: "locationId must be a valid UUID" }),
// //   inventory_item_id: z.string().uuid().nullable().optional(),
// //   name: z.string({ message: "name is required" }).min(1),
// //   category: z.string().optional(),
// //   ticket_cost: z
// //     .number({ message: "ticket_cost must be a number" })
// //     .int()
// //     .positive(),
// //   stock: z.number().int().min(0).optional(),
// //   min_stock: z.number().int().min(0).optional(),
// // });
// // export type CreatePrizeDTO = z.infer<typeof createPrizeSchema>;

// // // NEW (Prize catalog disable/enable + direct stock set) - used by the
// // // inventory page's "Disable"/"Enable" toggle and its "Set stock to 0"
// // // action, store manager/super admin only (see prize.router.ts). Kept
// // // separate from receiveStockSchema's `qty` (which only ever ADDS to
// // // stock) - `stock` here REPLACES it outright, which is what "zero it
// // // out" actually needs.
// // export const updatePrizeSchema = z
// //   .object({
// //     is_active: z.boolean().optional(),
// //     stock: z.number().int().min(0).optional(),
// //   })
// //   .refine((d) => d.is_active !== undefined || d.stock !== undefined, {
// //     message: "Provide at least one of is_active or stock to update",
// //   });
// // export type UpdatePrizeDTO = z.infer<typeof updatePrizeSchema>;

// // export const receiveStockSchema = z.object({
// //   qty: z
// //     .number({ message: "qty must be a number" })
// //     .int()
// //     .positive({ message: "qty must be positive" }),
// // });
// // export type ReceiveStockDTO = z.infer<typeof receiveStockSchema>;

// // export const tapLookupSchema = z.object({
// //   card_uid: z.string({ message: "card_uid is required" }).min(1),
// // });
// // export type TapLookupDTO = z.infer<typeof tapLookupSchema>;

// // export const createRedemptionSchema = z.object({
// //   customer_id: z.string({ message: "customer_id must be a string" }).uuid(),
// //   items: z
// //     .array(
// //       z.object({
// //         prize_id: z.string().uuid(),
// //         qty: z.number().int().positive(),
// //       }),
// //     )
// //     .min(1, { message: "At least one prize is required" }),
// // });
// // export type CreateRedemptionDTO = z.infer<typeof createRedemptionSchema>;

// // import { z } from "zod";

// // export const createPrizeSchema = z.object({
// //   locationId: z
// //     .string({ message: "locationId must be a string" })
// //     .uuid({ message: "locationId must be a valid UUID" }),
// //   inventory_item_id: z.string().uuid().nullable().optional(),
// //   name: z.string({ message: "name is required" }).min(1),
// //   category: z.string().optional(),
// //   ticket_cost: z
// //     .number({ message: "ticket_cost must be a number" })
// //     .int()
// //     .positive(),
// //   stock: z.number().int().min(0).optional(),
// //   min_stock: z.number().int().min(0).optional(),
// // });
// // export type CreatePrizeDTO = z.infer<typeof createPrizeSchema>;

// // export const receiveStockSchema = z.object({
// //   qty: z
// //     .number({ message: "qty must be a number" })
// //     .int()
// //     .positive({ message: "qty must be positive" }),
// // });
// // export type ReceiveStockDTO = z.infer<typeof receiveStockSchema>;

// // export const tapLookupSchema = z.object({
// //   card_uid: z.string({ message: "card_uid is required" }).min(1),
// // });
// // export type TapLookupDTO = z.infer<typeof tapLookupSchema>;

// // export const createRedemptionSchema = z.object({
// //   customer_id: z.string({ message: "customer_id must be a string" }).uuid(),
// //   items: z
// //     .array(
// //       z.object({
// //         prize_id: z.string().uuid(),
// //         qty: z.number().int().positive(),
// //       }),
// //     )
// //     .min(1, { message: "At least one prize is required" }),
// // });
// // export type CreateRedemptionDTO = z.infer<typeof createRedemptionSchema>;

// import { z } from "zod";

// export const createPrizeSchema = z.object({
//   locationId: z
//     .string({ message: "locationId must be a string" })
//     .uuid({ message: "locationId must be a valid UUID" }),
//   inventory_item_id: z.string().uuid().nullable().optional(),
//   name: z.string({ message: "name is required" }).min(1),
//   category: z.string().optional(),
//   ticket_cost: z
//     .number({ message: "ticket_cost must be a number" })
//     .int()
//     .positive(),
//   stock: z.number().int().min(0).optional(),
//   min_stock: z.number().int().min(0).optional(),
//   // Optional default cash price for a Direct Sale. Empty / null = none.
//   sale_price: z.number().min(0).max(99999999).nullable().optional(),
// });
// export type CreatePrizeDTO = z.infer<typeof createPrizeSchema>;

// // NEW (Prize catalog disable/enable + direct stock set) - used by the
// // inventory page's "Disable"/"Enable" toggle and its "Set stock to 0"
// // action, store manager/super admin only (see prize.router.ts). Kept
// // separate from receiveStockSchema's `qty` (which only ever ADDS to
// // stock) - `stock` here REPLACES it outright, which is what "zero it
// // out" actually needs.
// export const updatePrizeSchema = z
//   .object({
//     is_active: z.boolean().optional(),
//     stock: z.number().int().min(0).optional(),
//     sale_price: z.number().min(0).max(99999999).nullable().optional(),
//   })
//   .refine(
//     (d) =>
//       d.is_active !== undefined ||
//       d.stock !== undefined ||
//       d.sale_price !== undefined,
//     {
//       message:
//         "Provide at least one of is_active, stock or sale_price to update",
//     },
//   );
// export type UpdatePrizeDTO = z.infer<typeof updatePrizeSchema>;

// export const receiveStockSchema = z.object({
//   qty: z
//     .number({ message: "qty must be a number" })
//     .int()
//     .positive({ message: "qty must be positive" }),
// });
// export type ReceiveStockDTO = z.infer<typeof receiveStockSchema>;

// export const tapLookupSchema = z.object({
//   card_uid: z.string({ message: "card_uid is required" }).min(1),
// });
// export type TapLookupDTO = z.infer<typeof tapLookupSchema>;

// export const createRedemptionSchema = z.object({
//   customer_id: z.string({ message: "customer_id must be a string" }).uuid(),
//   items: z
//     .array(
//       z.object({
//         prize_id: z.string().uuid(),
//         qty: z.number().int().positive(),
//       }),
//     )
//     .min(1, { message: "At least one prize is required" }),
// });
// export type CreateRedemptionDTO = z.infer<typeof createRedemptionSchema>;

// // import { z } from "zod";

// // export const createPrizeSchema = z.object({
// //   locationId: z
// //     .string({ message: "locationId must be a string" })
// //     .uuid({ message: "locationId must be a valid UUID" }),
// //   inventory_item_id: z.string().uuid().nullable().optional(),
// //   name: z.string({ message: "name is required" }).min(1),
// //   category: z.string().optional(),
// //   ticket_cost: z
// //     .number({ message: "ticket_cost must be a number" })
// //     .int()
// //     .positive(),
// //   stock: z.number().int().min(0).optional(),
// //   min_stock: z.number().int().min(0).optional(),
// // });
// // export type CreatePrizeDTO = z.infer<typeof createPrizeSchema>;

// // export const receiveStockSchema = z.object({
// //   qty: z
// //     .number({ message: "qty must be a number" })
// //     .int()
// //     .positive({ message: "qty must be positive" }),
// // });
// // export type ReceiveStockDTO = z.infer<typeof receiveStockSchema>;

// // export const tapLookupSchema = z.object({
// //   card_uid: z.string({ message: "card_uid is required" }).min(1),
// // });
// // export type TapLookupDTO = z.infer<typeof tapLookupSchema>;

// // export const createRedemptionSchema = z.object({
// //   customer_id: z.string({ message: "customer_id must be a string" }).uuid(),
// //   items: z
// //     .array(
// //       z.object({
// //         prize_id: z.string().uuid(),
// //         qty: z.number().int().positive(),
// //       }),
// //     )
// //     .min(1, { message: "At least one prize is required" }),
// // });
// // export type CreateRedemptionDTO = z.infer<typeof createRedemptionSchema>;

// import { z } from "zod";

// export const createPrizeSchema = z.object({
//   locationId: z
//     .string({ message: "locationId must be a string" })
//     .uuid({ message: "locationId must be a valid UUID" }),
//   inventory_item_id: z.string().uuid().nullable().optional(),
//   name: z.string({ message: "name is required" }).min(1),
//   category: z.string().optional(),
//   ticket_cost: z
//     .number({ message: "ticket_cost must be a number" })
//     .int()
//     .positive(),
//   stock: z.number().int().min(0).optional(),
//   min_stock: z.number().int().min(0).optional(),
// });
// export type CreatePrizeDTO = z.infer<typeof createPrizeSchema>;

// // NEW (Prize catalog disable/enable + direct stock set) - used by the
// // inventory page's "Disable"/"Enable" toggle and its "Set stock to 0"
// // action, store manager/super admin only (see prize.router.ts). Kept
// // separate from receiveStockSchema's `qty` (which only ever ADDS to
// // stock) - `stock` here REPLACES it outright, which is what "zero it
// // out" actually needs.
// export const updatePrizeSchema = z
//   .object({
//     is_active: z.boolean().optional(),
//     stock: z.number().int().min(0).optional(),
//   })
//   .refine((d) => d.is_active !== undefined || d.stock !== undefined, {
//     message: "Provide at least one of is_active or stock to update",
//   });
// export type UpdatePrizeDTO = z.infer<typeof updatePrizeSchema>;

// export const receiveStockSchema = z.object({
//   qty: z
//     .number({ message: "qty must be a number" })
//     .int()
//     .positive({ message: "qty must be positive" }),
// });
// export type ReceiveStockDTO = z.infer<typeof receiveStockSchema>;

// export const tapLookupSchema = z.object({
//   card_uid: z.string({ message: "card_uid is required" }).min(1),
// });
// export type TapLookupDTO = z.infer<typeof tapLookupSchema>;

// export const createRedemptionSchema = z.object({
//   customer_id: z.string({ message: "customer_id must be a string" }).uuid(),
//   items: z
//     .array(
//       z.object({
//         prize_id: z.string().uuid(),
//         qty: z.number().int().positive(),
//       }),
//     )
//     .min(1, { message: "At least one prize is required" }),
// });
// export type CreateRedemptionDTO = z.infer<typeof createRedemptionSchema>;

// import { z } from "zod";

// export const createPrizeSchema = z.object({
//   locationId: z
//     .string({ message: "locationId must be a string" })
//     .uuid({ message: "locationId must be a valid UUID" }),
//   inventory_item_id: z.string().uuid().nullable().optional(),
//   name: z.string({ message: "name is required" }).min(1),
//   category: z.string().optional(),
//   ticket_cost: z
//     .number({ message: "ticket_cost must be a number" })
//     .int()
//     .positive(),
//   stock: z.number().int().min(0).optional(),
//   min_stock: z.number().int().min(0).optional(),
// });
// export type CreatePrizeDTO = z.infer<typeof createPrizeSchema>;

// export const receiveStockSchema = z.object({
//   qty: z
//     .number({ message: "qty must be a number" })
//     .int()
//     .positive({ message: "qty must be positive" }),
// });
// export type ReceiveStockDTO = z.infer<typeof receiveStockSchema>;

// export const tapLookupSchema = z.object({
//   card_uid: z.string({ message: "card_uid is required" }).min(1),
// });
// export type TapLookupDTO = z.infer<typeof tapLookupSchema>;

// export const createRedemptionSchema = z.object({
//   customer_id: z.string({ message: "customer_id must be a string" }).uuid(),
//   items: z
//     .array(
//       z.object({
//         prize_id: z.string().uuid(),
//         qty: z.number().int().positive(),
//       }),
//     )
//     .min(1, { message: "At least one prize is required" }),
// });
// export type CreateRedemptionDTO = z.infer<typeof createRedemptionSchema>;

import { z } from "zod";

export const createPrizeSchema = z.object({
  locationId: z
    .string({ message: "locationId must be a string" })
    .uuid({ message: "locationId must be a valid UUID" }),
  inventory_item_id: z.string().uuid().nullable().optional(),
  name: z.string({ message: "name is required" }).trim().min(1).max(200),
  category: z.string().trim().min(1).max(100).optional(),
  ticket_cost: z
    .number({ message: "ticket_cost must be a number" })
    .int()
    .positive(),
  stock: z.number().int().min(0).optional(),
  min_stock: z.number().int().min(0).optional(),
  // Optional default cash price for a Direct Sale. Empty / null = none.
  sale_price: z.number().min(0).max(99999999).nullable().optional(),
});
export type CreatePrizeDTO = z.infer<typeof createPrizeSchema>;

// NEW (Prize catalog disable/enable + direct stock set) - used by the
// inventory page's "Disable"/"Enable" toggle and its "Set stock to 0"
// action, store manager/super admin only (see prize.router.ts). Kept
// separate from receiveStockSchema's `qty` (which only ever ADDS to
// stock) - `stock` here REPLACES it outright, which is what "zero it
// out" actually needs.
export const updatePrizeSchema = z
  .object({
    is_active: z.boolean().optional(),
    stock: z.number().int().min(0).optional(),
    sale_price: z.number().min(0).max(99999999).nullable().optional(),
    // NEW - the rest of the prize can now be edited too (previously only
    // active / stock / price were editable, so a typo in a name or a wrong
    // ticket cost meant deleting and re-creating the prize).
    name: z.string().trim().min(1, "name cannot be empty").max(200).optional(),
    category: z
      .string()
      .trim()
      .min(1, "category cannot be empty")
      .max(100)
      .optional(),
    ticket_cost: z
      .number({ message: "ticket_cost must be a number" })
      .int()
      .positive()
      .max(10000000)
      .optional(),
    min_stock: z.number().int().min(0).max(10000000).optional(),
  })
  .refine((d) => Object.values(d).some((v) => v !== undefined), {
    message: "Provide at least one field to update",
  });
export type UpdatePrizeDTO = z.infer<typeof updatePrizeSchema>;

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
