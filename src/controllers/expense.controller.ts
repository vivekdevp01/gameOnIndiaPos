// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import expenseService from "../services/expense.service";
// import { CreateExpenseDTO, UpdateExpenseDTO } from "../dto/expense.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// function requireCreatorContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId)
//     throw new UnauthorizedError("No tenant context on this request");
//   return {
//     tenantId,
//     userId: req.user!.id,
//     role: req.user!.role,
//     locationIds: req.user!.locationIds,
//   };
// }

// export async function createExpenseHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const expense = await expenseService.createExpense(
//     creator,
//     req.body as CreateExpenseDTO,
//   );
//   res
//     .status(StatusCodes.CREATED)
//     .json({
//       message: "Expense logged successfully",
//       data: expense,
//       success: true,
//     });
// }

// export async function listExpensesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const page = req.query.page ? Number(req.query.page) : undefined;
//   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
//   const result = await expenseService.listExpenses(creator, page, pageSize);
//   res.status(StatusCodes.OK).json({
//     message: "Expenses found successfully",
//     data: result.expenses,
//     pagination: result.pagination,
//     success: true,
//   });
// }

// export async function getExpenseByIdHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const expense = await expenseService.getExpenseById(creator, req.params.id);
//   res
//     .status(StatusCodes.OK)
//     .json({
//       message: "Expense found successfully",
//       data: expense,
//       success: true,
//     });
// }

// export async function updateExpenseHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const expense = await expenseService.updateExpense(
//     creator,
//     req.params.id,
//     req.body as UpdateExpenseDTO,
//   );
//   res
//     .status(StatusCodes.OK)
//     .json({
//       message: "Expense updated successfully",
//       data: expense,
//       success: true,
//     });
// }

// export async function getExpenseHistoryHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const history = await expenseService.getEditHistory(creator, req.params.id);
//   res
//     .status(StatusCodes.OK)
//     .json({
//       message: "Edit history found successfully",
//       data: history,
//       success: true,
//     });
// }

// export async function deleteExpenseHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireCreatorContext(req).tenantId;
//   await expenseService.deleteExpense(tenantId, req.params.id);
//   res
//     .status(StatusCodes.OK)
//     .json({
//       message: "Expense deleted successfully",
//       data: null,
//       success: true,
//     });
// }

import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import expenseService from "../services/expense.service";
import { CreateExpenseDTO, UpdateExpenseDTO } from "../dto/expense.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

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

export async function createExpenseHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const expense = await expenseService.createExpense(
    creator,
    req.body as CreateExpenseDTO,
  );
  res.status(StatusCodes.CREATED).json({
    message: "Expense logged successfully",
    data: expense,
    success: true,
  });
}

export async function listExpensesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const page = req.query.page ? Number(req.query.page) : undefined;
  const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
  // NEW - same "gst" | "non_gst" | "no_bill" filter as the report
  // endpoint. Optional, so an older/unchanged frontend call (no
  // billType in the query string) behaves exactly as before.
  const billTypeRaw = req.query.billType;
  const billType =
    billTypeRaw === "gst" ||
    billTypeRaw === "non_gst" ||
    billTypeRaw === "no_bill"
      ? billTypeRaw
      : undefined;
  const result = await expenseService.listExpenses(
    creator,
    page,
    pageSize,
    billType,
  );
  res.status(StatusCodes.OK).json({
    message: "Expenses found successfully",
    data: result.expenses,
    pagination: result.pagination,
    success: true,
  });
}

export async function getExpenseByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const expense = await expenseService.getExpenseById(creator, req.params.id);
  res.status(StatusCodes.OK).json({
    message: "Expense found successfully",
    data: expense,
    success: true,
  });
}

export async function updateExpenseHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const expense = await expenseService.updateExpense(
    creator,
    req.params.id,
    req.body as UpdateExpenseDTO,
  );
  res.status(StatusCodes.OK).json({
    message: "Expense updated successfully",
    data: expense,
    success: true,
  });
}

export async function getExpenseHistoryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const history = await expenseService.getEditHistory(creator, req.params.id);
  res.status(StatusCodes.OK).json({
    message: "Edit history found successfully",
    data: history,
    success: true,
  });
}

export async function deleteExpenseHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireCreatorContext(req).tenantId;
  await expenseService.deleteExpense(tenantId, req.params.id);
  res.status(StatusCodes.OK).json({
    message: "Expense deleted successfully",
    data: null,
    success: true,
  });
}
