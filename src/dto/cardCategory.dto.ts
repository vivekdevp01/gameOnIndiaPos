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
});
export type CreateCardCategoryDTO = z.infer<typeof createCardCategorySchema>;

export const updateCardCategorySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  rechargeMin: z.number().min(0).nullable().optional(),
  rechargeMax: z.number().min(0).nullable().optional(),
  fallbackPriority: z.array(z.string().uuid()).nullable().optional(),
  isActive: z.boolean().optional(),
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
