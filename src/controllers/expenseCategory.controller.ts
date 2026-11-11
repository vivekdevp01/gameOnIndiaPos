import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import { z } from "zod";
import expenseCategoryService from "../services/expenseCategory.service";
import { UnauthorizedError, BadRequestError } from "../utils/errors/app.error";

function ctx(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId)
    throw new UnauthorizedError("No tenant context on this request");
  return { tenantId, userId: req.user!.id, role: req.user!.role };
}

function parse<T extends z.ZodTypeAny>(schema: T, body: unknown): z.infer<T> {
  const r = schema.safeParse(body);
  if (!r.success)
    throw new BadRequestError(r.error.issues[0]?.message || "Invalid request");
  return r.data;
}

const nameSchema = z.object({
  name: z.preprocess(
    (v) => v ?? "",
    z
      .string()
      .min(1, "Enter a category name")
      .max(80, "Keep the category name under 50 characters"),
  ),
});
const activeSchema = z.object({ isActive: z.boolean() });
const importSchema = z.object({
  names: z.array(z.string().max(80)).min(1).max(300),
});
const deleteSchema = z.object({ moveToId: z.string().uuid().nullish() });

export async function listCategoriesHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const { tenantId } = ctx(req);
  const data = await expenseCategoryService.list(tenantId);
  res
    .status(StatusCodes.OK)
    .json({ message: "Expense categories", data, success: true });
}

export async function createCategoryHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const { tenantId, userId } = ctx(req);
  const { name } = parse(nameSchema, req.body);
  const data = await expenseCategoryService.create(tenantId, userId, name);
  res
    .status(data.created ? StatusCodes.CREATED : StatusCodes.OK)
    .json({
      message: data.created ? "Category added" : "Category already exists",
      data,
      success: true,
    });
}

export async function importCategoriesHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const { tenantId, userId } = ctx(req);
  const { names } = parse(importSchema, req.body);
  const data = await expenseCategoryService.importNames(
    tenantId,
    userId,
    names,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Categories added", data, success: true });
}

export async function renameCategoryHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const { tenantId } = ctx(req);
  const { name } = parse(nameSchema, req.body);
  const data = await expenseCategoryService.rename(
    tenantId,
    String(req.params.id),
    name,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Category updated", data, success: true });
}

export async function setCategoryActiveHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const { tenantId } = ctx(req);
  const { isActive } = parse(activeSchema, req.body);
  const data = await expenseCategoryService.setActive(
    tenantId,
    String(req.params.id),
    isActive,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Category updated", data, success: true });
}

export async function deleteCategoryHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const { tenantId } = ctx(req);
  const { moveToId } = parse(deleteSchema, req.body ?? {});
  const data = await expenseCategoryService.remove(
    tenantId,
    String(req.params.id),
    moveToId ?? null,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Category deleted", data, success: true });
}
