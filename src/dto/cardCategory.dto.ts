// // // // src/dto/cardCategory.dto.ts
// // // import { z } from "zod";

// // // export const createCardCategorySchema = z.object({
// // //   name: z.string().min(1).max(100),
// // //   rechargeMin: z.number().min(0).nullable().optional(),
// // //   rechargeMax: z.number().min(0).nullable().optional(),
// // //   // Ordered list of OTHER category ids to try, in order, when this
// // //   // category's own stock is 0 - e.g. Gold's fallback might be
// // //   // [silverId, bronzeId]. Optional - leaving it out means no
// // //   // configured fallback, the cashier just sees a stock-sorted manual
// // //   // pick when this category runs out.
// // //   fallbackPriority: z.array(z.string().uuid()).optional(),
// // // });
// // // export type CreateCardCategoryDTO = z.infer<typeof createCardCategorySchema>;

// // // export const updateCardCategorySchema = z.object({
// // //   name: z.string().min(1).max(100).optional(),
// // //   rechargeMin: z.number().min(0).nullable().optional(),
// // //   rechargeMax: z.number().min(0).nullable().optional(),
// // //   fallbackPriority: z.array(z.string().uuid()).nullable().optional(),
// // //   isActive: z.boolean().optional(),
// // // });
// // // export type UpdateCardCategoryDTO = z.infer<typeof updateCardCategorySchema>;

// // // export const setCategoryStockSchema = z.object({
// // //   locationId: z.string().uuid(),
// // //   stockQty: z.number().int().min(0),
// // // });
// // // export type SetCategoryStockDTO = z.infer<typeof setCategoryStockSchema>;

// // // export const adjustCategoryStockSchema = z.object({
// // //   locationId: z.string().uuid(),
// // //   change: z.number().int(),
// // //   reason: z.string().max(300).optional(),
// // // });
// // // export type AdjustCategoryStockDTO = z.infer<typeof adjustCategoryStockSchema>;

// // // src/dto/cardCategory.dto.ts
// // import { z } from "zod";

// // export const createCardCategorySchema = z.object({
// //   // NEW - a category now belongs to exactly ONE branch (per-location
// //   // model, see the 20261013060000 migration). Required, and never
// //   // changeable afterward (not in updateCardCategorySchema below) -
// //   // same "fixed forever" treatment as cards.categoryId.
// //   locationId: z.string().uuid(),
// //   name: z.string().min(1).max(100),
// //   rechargeMin: z.number().min(0).nullable().optional(),
// //   rechargeMax: z.number().min(0).nullable().optional(),
// //   // Ordered list of OTHER category ids to try, in order, when this
// //   // category's own stock is 0 - e.g. Gold's fallback might be
// //   // [silverId, bronzeId]. Optional - leaving it out means no
// //   // configured fallback, the cashier just sees a stock-sorted manual
// //   // pick when this category runs out.
// //   fallbackPriority: z.array(z.string().uuid()).optional(),
// // });
// // export type CreateCardCategoryDTO = z.infer<typeof createCardCategorySchema>;

// // export const updateCardCategorySchema = z.object({
// //   name: z.string().min(1).max(100).optional(),
// //   rechargeMin: z.number().min(0).nullable().optional(),
// //   rechargeMax: z.number().min(0).nullable().optional(),
// //   fallbackPriority: z.array(z.string().uuid()).nullable().optional(),
// //   isActive: z.boolean().optional(),
// // });
// // export type UpdateCardCategoryDTO = z.infer<typeof updateCardCategorySchema>;

// // export const setCategoryStockSchema = z.object({
// //   locationId: z.string().uuid(),
// //   stockQty: z.number().int().min(0),
// // });
// // export type SetCategoryStockDTO = z.infer<typeof setCategoryStockSchema>;

// // export const adjustCategoryStockSchema = z.object({
// //   locationId: z.string().uuid(),
// //   change: z.number().int(),
// //   reason: z.string().max(300).optional(),
// // });
// // export type AdjustCategoryStockDTO = z.infer<typeof adjustCategoryStockSchema>;

// // src/dto/cardCategory.dto.ts
// import { z } from "zod";

// export const createCardCategorySchema = z.object({
//   // NEW - a category now belongs to exactly ONE branch (per-location
//   // model, see the 20261013060000 migration). Required, and never
//   // changeable afterward (not in updateCardCategorySchema below) -
//   // same "fixed forever" treatment as cards.categoryId.
//   locationId: z.string().uuid(),
//   name: z.string().min(1).max(100),
//   rechargeMin: z.number().min(0).nullable().optional(),
//   rechargeMax: z.number().min(0).nullable().optional(),
//   // Ordered list of OTHER category ids to try, in order, when this
//   // category's own stock is 0 - e.g. Gold's fallback might be
//   // [silverId, bronzeId]. Optional - leaving it out means no
//   // configured fallback, the cashier just sees a stock-sorted manual
//   // pick when this category runs out.
//   fallbackPriority: z.array(z.string().uuid()).optional(),
// });
// export type CreateCardCategoryDTO = z.infer<typeof createCardCategorySchema>;

// export const updateCardCategorySchema = z.object({
//   name: z.string().min(1).max(100).optional(),
//   rechargeMin: z.number().min(0).nullable().optional(),
//   rechargeMax: z.number().min(0).nullable().optional(),
//   fallbackPriority: z.array(z.string().uuid()).nullable().optional(),
//   isActive: z.boolean().optional(),
// });
// export type UpdateCardCategoryDTO = z.infer<typeof updateCardCategorySchema>;

// export const setCategoryStockSchema = z.object({
//   locationId: z.string().uuid(),
//   stockQty: z.number().int().min(0),
// });
// export type SetCategoryStockDTO = z.infer<typeof setCategoryStockSchema>;

// export const adjustCategoryStockSchema = z.object({
//   locationId: z.string().uuid(),
//   change: z.number().int(),
//   reason: z.string().max(300).optional(),
// });
// export type AdjustCategoryStockDTO = z.infer<typeof adjustCategoryStockSchema>;

// // // src/dto/cardCategory.dto.ts
// // import { z } from "zod";

// // export const createCardCategorySchema = z.object({
// //   name: z.string().min(1).max(100),
// //   rechargeMin: z.number().min(0).nullable().optional(),
// //   rechargeMax: z.number().min(0).nullable().optional(),
// //   // Ordered list of OTHER category ids to try, in order, when this
// //   // category's own stock is 0 - e.g. Gold's fallback might be
// //   // [silverId, bronzeId]. Optional - leaving it out means no
// //   // configured fallback, the cashier just sees a stock-sorted manual
// //   // pick when this category runs out.
// //   fallbackPriority: z.array(z.string().uuid()).optional(),
// // });
// // export type CreateCardCategoryDTO = z.infer<typeof createCardCategorySchema>;

// // export const updateCardCategorySchema = z.object({
// //   name: z.string().min(1).max(100).optional(),
// //   rechargeMin: z.number().min(0).nullable().optional(),
// //   rechargeMax: z.number().min(0).nullable().optional(),
// //   fallbackPriority: z.array(z.string().uuid()).nullable().optional(),
// //   isActive: z.boolean().optional(),
// // });
// // export type UpdateCardCategoryDTO = z.infer<typeof updateCardCategorySchema>;

// // export const setCategoryStockSchema = z.object({
// //   locationId: z.string().uuid(),
// //   stockQty: z.number().int().min(0),
// // });
// // export type SetCategoryStockDTO = z.infer<typeof setCategoryStockSchema>;

// // export const adjustCategoryStockSchema = z.object({
// //   locationId: z.string().uuid(),
// //   change: z.number().int(),
// //   reason: z.string().max(300).optional(),
// // });
// // export type AdjustCategoryStockDTO = z.infer<typeof adjustCategoryStockSchema>;

// // src/dto/cardCategory.dto.ts
// import { z } from "zod";

// export const createCardCategorySchema = z.object({
//   // NEW - a category now belongs to exactly ONE branch (per-location
//   // model, see the 20261013060000 migration). Required, and never
//   // changeable afterward (not in updateCardCategorySchema below) -
//   // same "fixed forever" treatment as cards.categoryId.
//   locationId: z.string().uuid(),
//   name: z.string().min(1).max(100),
//   rechargeMin: z.number().min(0).nullable().optional(),
//   rechargeMax: z.number().min(0).nullable().optional(),
//   // Ordered list of OTHER category ids to try, in order, when this
//   // category's own stock is 0 - e.g. Gold's fallback might be
//   // [silverId, bronzeId]. Optional - leaving it out means no
//   // configured fallback, the cashier just sees a stock-sorted manual
//   // pick when this category runs out.
//   fallbackPriority: z.array(z.string().uuid()).optional(),
// });
// export type CreateCardCategoryDTO = z.infer<typeof createCardCategorySchema>;

// export const updateCardCategorySchema = z.object({
//   name: z.string().min(1).max(100).optional(),
//   rechargeMin: z.number().min(0).nullable().optional(),
//   rechargeMax: z.number().min(0).nullable().optional(),
//   fallbackPriority: z.array(z.string().uuid()).nullable().optional(),
//   isActive: z.boolean().optional(),
// });
// export type UpdateCardCategoryDTO = z.infer<typeof updateCardCategorySchema>;

// export const setCategoryStockSchema = z.object({
//   locationId: z.string().uuid(),
//   stockQty: z.number().int().min(0),
// });
// export type SetCategoryStockDTO = z.infer<typeof setCategoryStockSchema>;

// export const adjustCategoryStockSchema = z.object({
//   locationId: z.string().uuid(),
//   change: z.number().int(),
//   reason: z.string().max(300).optional(),
// });
// export type AdjustCategoryStockDTO = z.infer<typeof adjustCategoryStockSchema>;

// src/dto/cardCategory.dto.ts
import { z } from "zod";

// Optional badge colour, "#RRGGBB". null / "" clears it.
const colorField = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "color must look like #3E63FF")
  .nullable()
  .optional()
  .or(z.literal("").transform(() => null));

export const createCardCategorySchema = z.object({
  // NEW - a category now belongs to exactly ONE branch (per-location
  // model, see the 20261013060000 migration). Required, and never
  // changeable afterward (not in updateCardCategorySchema below) -
  // same "fixed forever" treatment as cards.categoryId.
  locationId: z.string().uuid(),
  name: z.string().min(1).max(100),
  rechargeMin: z.number().min(0).nullable().optional(),
  rechargeMax: z.number().min(0).nullable().optional(),
  // Ordered list of OTHER category ids to try, in order, when this
  // category's own stock is 0 - e.g. Gold's fallback might be
  // [silverId, bronzeId]. Optional - leaving it out means no
  // configured fallback, the cashier just sees a stock-sorted manual
  // pick when this category runs out.
  fallbackPriority: z.array(z.string().uuid()).optional(),
  color: colorField,
});
export type CreateCardCategoryDTO = z.infer<typeof createCardCategorySchema>;

export const updateCardCategorySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  rechargeMin: z.number().min(0).nullable().optional(),
  rechargeMax: z.number().min(0).nullable().optional(),
  fallbackPriority: z.array(z.string().uuid()).nullable().optional(),
  isActive: z.boolean().optional(),
  color: colorField,
});
export type UpdateCardCategoryDTO = z.infer<typeof updateCardCategorySchema>;

export const setCategoryStockSchema = z.object({
  locationId: z.string().uuid(),
  stockQty: z.number().int().min(0),
});
export type SetCategoryStockDTO = z.infer<typeof setCategoryStockSchema>;

export const adjustCategoryStockSchema = z.object({
  locationId: z.string().uuid(),
  change: z.number().int(),
  reason: z.string().max(300).optional(),
});
export type AdjustCategoryStockDTO = z.infer<typeof adjustCategoryStockSchema>;

// Changing the category of a card that was already handed out (wrong card
// given, customer asked for another, or an old migrated card being given its
// category). The reason is required so the audit log can always say why.
export const changeCardCategorySchema = z.object({
  categoryId: z.string().uuid(),
  reason: z.string().trim().min(3, "Please give a reason").max(300),
  // Omitted = automatic: swap stock when the card has a category now,
  // leave stock alone when it has none. true / false forces it.
  adjustStock: z.boolean().optional(),
  dryRun: z.boolean().optional(),
});
export type ChangeCardCategoryDTO = z.infer<typeof changeCardCategorySchema>;

// Bulk fix: many cards at once. Always send dryRun:true first to see what
// would change (and the stock effect), then send it again without dryRun.
export const bulkChangeCardCategorySchema = z.object({
  changes: z
    .array(
      z.object({
        cardId: z.string().uuid(),
        categoryId: z.string().uuid(),
      }),
    )
    .min(1)
    .max(500),
  reason: z.string().trim().min(3, "Please give a reason").max(300),
  adjustStock: z.boolean().optional(),
  dryRun: z.boolean().optional(),
});
export type BulkChangeCardCategoryDTO = z.infer<
  typeof bulkChangeCardCategorySchema
>;

export const fixCardsListQuerySchema = z.object({
  locationId: z.string().uuid(),
  categoryId: z.union([z.literal("none"), z.string().uuid()]).optional(),
  migratedOnly: z
    .union([z.literal("true"), z.literal("false")])
    .optional()
    .transform((v) => v === "true"),
  search: z.string().max(100).optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(200).optional(),
});
