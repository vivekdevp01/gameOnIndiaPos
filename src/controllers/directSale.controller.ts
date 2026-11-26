// // src/controllers/directSale.controller.ts
// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import directSaleService from "../services/directSale.service";
// import { CreateDirectSaleDTO, ListDirectSalesDTO } from "../dto/directSale.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// function requireCreatorContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId) {
//     throw new UnauthorizedError("No tenant context on this request");
//   }
//   return {
//     tenantId,
//     userId: req.user!.id,
//     role: req.user!.role,
//     locationIds: req.user!.locationIds,
//   };
// }

// export async function createDirectSaleHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const sale = await directSaleService.createDirectSale(
//     creator,
//     req.body as CreateDirectSaleDTO,
//   );

//   res.status(StatusCodes.CREATED).json({
//     message: "Direct sale completed",
//     data: sale,
//     success: true,
//   });
// }

// export async function listDirectSalesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await directSaleService.listDirectSales(
//     creator,
//     req.query as unknown as ListDirectSalesDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Direct sales retrieved successfully",
//     data: result,
//     success: true,
//   });
// }

// src/controllers/directSale.controller.ts
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import directSaleService from "../services/directSale.service";
import {
  CreateDirectSaleDTO,
  EditDirectSalePaymentModeDTO,
  ListDirectSalesDTO,
} from "../dto/directSale.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

function requireCreatorContext(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId) {
    throw new UnauthorizedError("No tenant context on this request");
  }
  return {
    tenantId,
    userId: req.user!.id,
    role: req.user!.role,
    locationIds: req.user!.locationIds,
  };
}

export async function createDirectSaleHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const sale = await directSaleService.createDirectSale(
    creator,
    req.body as CreateDirectSaleDTO,
  );

  res.status(StatusCodes.CREATED).json({
    message: "Direct sale completed",
    data: sale,
    success: true,
  });
}

export async function editDirectSalePaymentModeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await directSaleService.editPaymentMode(
    creator,
    String(req.params.id),
    req.body as EditDirectSalePaymentModeDTO,
  );

  res.status(StatusCodes.OK).json({
    message: "Payment mode corrected",
    data: result,
    success: true,
  });
}

export async function listDirectSalesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await directSaleService.listDirectSales(
    creator,
    req.query as unknown as ListDirectSalesDTO,
  );

  res.status(StatusCodes.OK).json({
    message: "Direct sales retrieved successfully",
    data: result,
    success: true,
  });
}
