import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import inventoryService from "../services/inventory.service";
import {
  CreateInventoryItemDTO,
  UpdateInventoryItemDTO,
  AdjustStockDTO,
} from "../dto/inventory.dto";
import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

function requireCreatorContext(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId)
    throw new UnauthorizedError("No tenant context on this request");
  return {
    tenantId,
    userId: req.user!.id,
    role: req.user!.role,
    locationIds: req.user!.locationIds,
  };
}

export async function createItemHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const item = await inventoryService.createItem(
    creator,
    req.body as CreateInventoryItemDTO,
  );
  res.status(StatusCodes.CREATED).json(item);
}

export async function listItemsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const category =
    typeof req.query.category === "string" ? req.query.category : undefined;
  const items = await inventoryService.listItems(creator, category);
  res.status(StatusCodes.OK).json(items);
}

export async function getSummaryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const summary = await inventoryService.getSummary(creator);
  res.status(StatusCodes.OK).json(summary);
}

export async function updateItemHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const item = await inventoryService.updateItem(
    creator,
    req.params.id,
    req.body as UpdateInventoryItemDTO,
  );
  res.status(StatusCodes.OK).json(item);
}

export async function deleteItemHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  await inventoryService.deleteItem(creator, req.params.id);
  res.status(StatusCodes.OK).json({ success: true });
}

export async function adjustStockHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await inventoryService.adjustStock(
    creator,
    req.params.id,
    req.body as AdjustStockDTO,
  );
  res.status(StatusCodes.OK).json(result);
}

export async function getLogsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const itemId =
    typeof req.query.item_id === "string" ? req.query.item_id : undefined;
  if (!itemId) throw new BadRequestError("item_id query parameter is required");
  const logs = await inventoryService.getLogs(creator, itemId);
  res.status(StatusCodes.OK).json(logs);
}
