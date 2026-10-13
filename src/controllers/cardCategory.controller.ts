// // src/controllers/cardCategory.controller.ts
// import { Request, Response, NextFunction } from "express";
// import cardCategoryService from "../services/cardCategory.service";
// import {
//   createCardCategorySchema,
//   updateCardCategorySchema,
//   setCategoryStockSchema,
//   adjustCategoryStockSchema,
// } from "../dto/cardCategory.dto";

// function requireCreatorContext(req: Request) {
//   const user = (req as any).user;
//   return {
//     tenantId: user.tenantId,
//     userId: user.id,
//     role: user.role,
//     locationIds: user.locationIds ?? [],
//   };
// }

// export async function listCardCategoriesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const creator = requireCreatorContext(req);
//     const activeOnly = req.query.activeOnly !== "false";
//     const locationId = req.query.locationId as string | undefined;
//     const categories = await cardCategoryService.listCategories(creator, {
//       activeOnly,
//       locationId,
//     });
//     res.json({
//       message: "Card categories fetched",
//       data: categories,
//       success: true,
//     });
//   } catch (err) {
//     next(err);
//   }
// }

// export async function createCardCategoryHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const creator = requireCreatorContext(req);
//     const data = createCardCategorySchema.parse(req.body);
//     const category = await cardCategoryService.createCategory(creator, data);
//     res
//       .status(201)
//       .json({
//         message: "Card category created",
//         data: category,
//         success: true,
//       });
//   } catch (err) {
//     next(err);
//   }
// }

// export async function updateCardCategoryHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const creator = requireCreatorContext(req);
//     const data = updateCardCategorySchema.parse(req.body);
//     const category = await cardCategoryService.updateCategory(
//       creator,
//       req.params.id,
//       data,
//     );
//     res.json({
//       message: "Card category updated",
//       data: category,
//       success: true,
//     });
//   } catch (err) {
//     next(err);
//   }
// }

// export async function deleteCardCategoryHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const creator = requireCreatorContext(req);
//     await cardCategoryService.deleteCategory(creator, req.params.id);
//     res.json({ message: "Card category deleted", data: null, success: true });
//   } catch (err) {
//     next(err);
//   }
// }

// export async function setCardCategoryStockHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const creator = requireCreatorContext(req);
//     const data = setCategoryStockSchema.parse(req.body);
//     const row = await cardCategoryService.setStock(
//       creator,
//       req.params.id,
//       data,
//     );
//     res.json({ message: "Stock set", data: row, success: true });
//   } catch (err) {
//     next(err);
//   }
// }

// export async function adjustCardCategoryStockHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const creator = requireCreatorContext(req);
//     const data = adjustCategoryStockSchema.parse(req.body);
//     const row = await cardCategoryService.adjustStock(
//       creator,
//       req.params.id,
//       data,
//     );
//     res.json({ message: "Stock adjusted", data: row, success: true });
//   } catch (err) {
//     next(err);
//   }
// }

// // What the cashier's card-creation screen calls to populate the
// // manual dropdown / shortage picker - active categories at one
// // branch, stock-sorted. Open to any authenticated role (cashier
// // included), unlike the management endpoints above.
// export async function listAvailableCardCategoriesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const creator = requireCreatorContext(req);
//     const locationId = req.query.locationId as string;
//     if (!locationId) {
//       res
//         .status(400)
//         .json({
//           message: "locationId is required",
//           data: null,
//           success: false,
//         });
//       return;
//     }
//     const categories = await cardCategoryService.listAvailableForLocation(
//       creator.tenantId,
//       locationId,
//     );
//     res.json({
//       message: "Available card categories fetched",
//       data: categories,
//       success: true,
//     });
//   } catch (err) {
//     next(err);
//   }
// }

// src/controllers/cardCategory.controller.ts
import { Request, Response, NextFunction } from "express";
import cardCategoryService from "../services/cardCategory.service";
import {
  createCardCategorySchema,
  updateCardCategorySchema,
  setCategoryStockSchema,
  adjustCategoryStockSchema,
} from "../dto/cardCategory.dto";

function requireCreatorContext(req: Request) {
  const user = (req as any).user;
  return {
    tenantId: user.tenantId,
    userId: user.id,
    role: user.role,
    locationIds: user.locationIds ?? [],
  };
}

export async function listCardCategoriesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const creator = requireCreatorContext(req);
    const activeOnly = req.query.activeOnly !== "false";
    const locationId = req.query.locationId as string | undefined;
    const categories = await cardCategoryService.listCategories(creator, {
      activeOnly,
      locationId,
    });
    res.json({
      message: "Card categories fetched",
      data: categories,
      success: true,
    });
  } catch (err) {
    next(err);
  }
}

export async function createCardCategoryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const creator = requireCreatorContext(req);
    const data = createCardCategorySchema.parse(req.body);
    const category = await cardCategoryService.createCategory(creator, data);
    res.status(201).json({
      message: "Card category created",
      data: category,
      success: true,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateCardCategoryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const creator = requireCreatorContext(req);
    const data = updateCardCategorySchema.parse(req.body);
    const category = await cardCategoryService.updateCategory(
      creator,
      req.params.id,
      data,
    );
    res.json({
      message: "Card category updated",
      data: category,
      success: true,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteCardCategoryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const creator = requireCreatorContext(req);
    await cardCategoryService.deleteCategory(creator, req.params.id);
    res.json({ message: "Card category deleted", data: null, success: true });
  } catch (err) {
    next(err);
  }
}

export async function setCardCategoryStockHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const creator = requireCreatorContext(req);
    const data = setCategoryStockSchema.parse(req.body);
    const row = await cardCategoryService.setStock(
      creator,
      req.params.id,
      data,
    );
    res.json({ message: "Stock set", data: row, success: true });
  } catch (err) {
    next(err);
  }
}

export async function adjustCardCategoryStockHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const creator = requireCreatorContext(req);
    const data = adjustCategoryStockSchema.parse(req.body);
    const row = await cardCategoryService.adjustStock(
      creator,
      req.params.id,
      data,
    );
    res.json({ message: "Stock adjusted", data: row, success: true });
  } catch (err) {
    next(err);
  }
}

// What the cashier's card-creation screen calls to populate the
// manual dropdown / shortage picker - active categories at one
// branch, stock-sorted. Open to any authenticated role (cashier
// included), unlike the management endpoints above.
export async function listAvailableCardCategoriesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const creator = requireCreatorContext(req);
    const locationId = req.query.locationId as string;
    if (!locationId) {
      res.status(400).json({
        message: "locationId is required",
        data: null,
        success: false,
      });
      return;
    }
    const categories = await cardCategoryService.listAvailableForLocation(
      creator.tenantId,
      locationId,
    );
    res.json({
      message: "Available card categories fetched",
      data: categories,
      success: true,
    });
  } catch (err) {
    next(err);
  }
}
