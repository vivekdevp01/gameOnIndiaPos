// import { Request, Response } from "express";
// import { StatusCodes } from "http-status-codes";
// import quickSaleService, { Actor } from "../services/quickSale.service";
// import { UnauthorizedError, BadRequestError } from "../utils/errors/app.error";

// function actor(req: Request): Actor {
//   if (!req.user?.tenantId)
//     throw new UnauthorizedError("No tenant context on this request");
//   return {
//     tenantId: req.user.tenantId,
//     userId: req.user.id,
//     role: req.user.role,
//     locationIds: req.user.locationIds ?? [],
//   };
// }

// function locationOf(req: Request): string {
//   const v = req.query.locationId;
//   if (typeof v !== "string" || !v)
//     throw new BadRequestError("locationId is required");
//   return v;
// }

// export async function quickSaleStatusHandler(req: Request, res: Response) {
//   const data = await quickSaleService.status(actor(req), locationOf(req));
//   res.status(StatusCodes.OK).json({ data, success: true });
// }

// export async function ensureSalesAccountHandler(req: Request, res: Response) {
//   const data = await quickSaleService.ensureAccount(
//     actor(req),
//     req.body.locationId,
//   );
//   res
//     .status(data.created ? StatusCodes.CREATED : StatusCodes.OK)
//     .json({
//       message: data.created
//         ? "Walk-in Sales account created"
//         : "Already set up",
//       data,
//       success: true,
//     });
// }

// export async function createQuickSaleHandler(req: Request, res: Response) {
//   const data = await quickSaleService.createSale(actor(req), req.body);
//   res
//     .status(StatusCodes.CREATED)
//     .json({ message: "Sale recorded", data, success: true });
// }

// export async function listQuickSalesHandler(req: Request, res: Response) {
//   const date = typeof req.query.date === "string" ? req.query.date : undefined;
//   const data = await quickSaleService.listDay(
//     actor(req),
//     locationOf(req),
//     date,
//   );
//   res.status(StatusCodes.OK).json({ data, success: true });
// }

import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import quickSaleService, { Actor } from "../services/quickSale.service";
import { UnauthorizedError, BadRequestError } from "../utils/errors/app.error";

function actor(req: Request): Actor {
  if (!req.user?.tenantId)
    throw new UnauthorizedError("No tenant context on this request");
  return {
    tenantId: req.user.tenantId,
    userId: req.user.id,
    role: req.user.role,
    locationIds: req.user.locationIds ?? [],
  };
}

function locationOf(req: Request): string {
  const v = req.query.locationId;
  if (typeof v !== "string" || !v)
    throw new BadRequestError("locationId is required");
  return v;
}

export async function quickSaleStatusHandler(req: Request, res: Response) {
  const data = await quickSaleService.status(actor(req), locationOf(req));
  res.status(StatusCodes.OK).json({ data, success: true });
}

export async function ensureSalesAccountHandler(req: Request, res: Response) {
  const data = await quickSaleService.ensureAccount(
    actor(req),
    req.body.locationId,
  );
  res.status(data.created ? StatusCodes.CREATED : StatusCodes.OK).json({
    message: data.created ? "Walk-in Sales account created" : "Already set up",
    data,
    success: true,
  });
}

export async function createQuickSaleHandler(req: Request, res: Response) {
  const data = await quickSaleService.createSale(actor(req), req.body);
  res
    .status(StatusCodes.CREATED)
    .json({ message: "Sale recorded", data, success: true });
}

export async function listQuickSalesHandler(req: Request, res: Response) {
  const date = typeof req.query.date === "string" ? req.query.date : undefined;
  const str = (v: unknown) => (typeof v === "string" ? v : undefined);
  const int = (v: unknown) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : undefined;
  };
  const data = await quickSaleService.listDay(
    actor(req),
    locationOf(req),
    date,
    {
      mode: str(req.query.mode),
      status: str(req.query.status),
      q: str(req.query.q),
      page: int(req.query.page),
      pageSize: int(req.query.pageSize),
    },
  );
  res.status(StatusCodes.OK).json({ data, success: true });
}
