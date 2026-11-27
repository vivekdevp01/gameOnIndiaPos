// src/controllers/cardCategoryChange.controller.ts
import { Request, Response, NextFunction } from "express";
import cardCategoryChangeService from "../services/cardCategoryChange.service";
import {
  changeCardCategorySchema,
  bulkChangeCardCategorySchema,
  fixCardsListQuerySchema,
} from "../dto/cardCategory.dto";

function requireCreatorContext(req: Request) {
  const user = (req as any).user;
  return {
    tenantId: user.tenantId as string,
    userId: user.id as string,
    role: user.role as string,
    locationIds: (user.locationIds ?? []) as string[],
  };
}

// PATCH /card-categories/cards/:cardId   body: { categoryId, reason, adjustStock?, dryRun? }
export async function changeCardCategoryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const creator = requireCreatorContext(req);
    const body = changeCardCategorySchema.parse(req.body);
    const data = await cardCategoryChangeService.changeCategory(
      creator,
      req.params.cardId as string,
      body.categoryId,
      {
        reason: body.reason,
        adjustStock: body.adjustStock,
        dryRun: body.dryRun,
        ipAddress: req.ip ?? null,
      },
    );
    res.json({
      message: data.dryRun
        ? "Preview only - nothing was changed"
        : "Card category updated",
      data,
      success: true,
    });
  } catch (err) {
    next(err);
  }
}

// GET /card-categories/fix/cards?locationId=...
export async function listCardsForFixHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const creator = requireCreatorContext(req);
    const q = fixCardsListQuerySchema.parse(req.query);
    const data = await cardCategoryChangeService.listForFix(creator, q);
    res.json({ message: "Cards fetched", data, success: true });
  } catch (err) {
    next(err);
  }
}

// POST /card-categories/fix/apply   body: { changes:[{cardId,categoryId}], reason, adjustStock?, dryRun? }
export async function bulkChangeCardCategoryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const creator = requireCreatorContext(req);
    const body = bulkChangeCardCategorySchema.parse(req.body);
    const data = await cardCategoryChangeService.applyBatch(
      creator,
      body.changes,
      {
        reason: body.reason,
        adjustStock: body.adjustStock,
        dryRun: body.dryRun,
        ipAddress: req.ip ?? null,
      },
    );
    res.json({
      message: data.dryRun
        ? "Preview only - nothing was changed"
        : "Card categories updated",
      data,
      success: true,
    });
  } catch (err) {
    next(err);
  }
}
