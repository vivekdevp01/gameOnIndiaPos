// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import prizeService from "../services/prize.service";
// // import { CreatePrizeDTO, ReceiveStockDTO } from "../dto/prize.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // function requireCreatorContext(req: Request) {
// //   const tenantId = req.user?.tenantId;
// //   if (!tenantId) throw new UnauthorizedError("No tenant context on this request");
// //   return { tenantId, userId: req.user!.id, role: req.user!.role, locationIds: req.user!.locationIds };
// // }

// // export async function createPrizeHandler(req: Request, res: Response, next: NextFunction) {
// //   const creator = requireCreatorContext(req);
// //   const prize = await prizeService.createPrize(creator, req.body as CreatePrizeDTO);
// //   res.status(StatusCodes.CREATED).json(prize);
// // }

// // export async function listPrizesHandler(req: Request, res: Response, next: NextFunction) {
// //   const creator = requireCreatorContext(req);
// //   const prizes = await prizeService.listPrizes(creator);
// //   res.status(StatusCodes.OK).json(prizes);
// // }

// // export async function receiveStockHandler(req: Request, res: Response, next: NextFunction) {
// //   const creator = requireCreatorContext(req);
// //   const prize = await prizeService.receiveStock(creator, req.params.id, req.body as ReceiveStockDTO);
// //   res.status(StatusCodes.OK).json(prize);
// // }

// // export async function deletePrizeHandler(req: Request, res: Response, next: NextFunction) {
// //   const creator = requireCreatorContext(req);
// //   await prizeService.deletePrize(creator, req.params.id);
// //   res.status(StatusCodes.OK).json({ success: true });
// // }
// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import prizeService from "../services/prize.service";
// import {
//   CreatePrizeDTO,
//   ReceiveStockDTO,
//   UpdatePrizeDTO,
// } from "../dto/prize.dto";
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

// export async function createPrizeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const prize = await prizeService.createPrize(
//     creator,
//     req.body as CreatePrizeDTO,
//   );
//   res.status(StatusCodes.CREATED).json(prize);
// }

// export async function listPrizesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const prizes = await prizeService.listPrizes(creator);
//   res.status(StatusCodes.OK).json(prizes);
// }

// export async function receiveStockHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const prize = await prizeService.receiveStock(
//     creator,
//     req.params.id,
//     req.body as ReceiveStockDTO,
//   );
//   res.status(StatusCodes.OK).json(prize);
// }

// export async function updatePrizeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const prize = await prizeService.updatePrize(
//     creator,
//     req.params.id,
//     req.body as UpdatePrizeDTO,
//   );
//   res.status(StatusCodes.OK).json(prize);
// }

// export async function deletePrizeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   await prizeService.deletePrize(creator, req.params.id);
//   res.status(StatusCodes.OK).json({ success: true });
// }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import prizeService from "../services/prize.service";
// import { CreatePrizeDTO, ReceiveStockDTO } from "../dto/prize.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// function requireCreatorContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId) throw new UnauthorizedError("No tenant context on this request");
//   return { tenantId, userId: req.user!.id, role: req.user!.role, locationIds: req.user!.locationIds };
// }

// export async function createPrizeHandler(req: Request, res: Response, next: NextFunction) {
//   const creator = requireCreatorContext(req);
//   const prize = await prizeService.createPrize(creator, req.body as CreatePrizeDTO);
//   res.status(StatusCodes.CREATED).json(prize);
// }

// export async function listPrizesHandler(req: Request, res: Response, next: NextFunction) {
//   const creator = requireCreatorContext(req);
//   const prizes = await prizeService.listPrizes(creator);
//   res.status(StatusCodes.OK).json(prizes);
// }

// export async function receiveStockHandler(req: Request, res: Response, next: NextFunction) {
//   const creator = requireCreatorContext(req);
//   const prize = await prizeService.receiveStock(creator, req.params.id, req.body as ReceiveStockDTO);
//   res.status(StatusCodes.OK).json(prize);
// }

// export async function deletePrizeHandler(req: Request, res: Response, next: NextFunction) {
//   const creator = requireCreatorContext(req);
//   await prizeService.deletePrize(creator, req.params.id);
//   res.status(StatusCodes.OK).json({ success: true });
// }
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import prizeService from "../services/prize.service";
import {
  CreatePrizeDTO,
  ReceiveStockDTO,
  UpdatePrizeDTO,
} from "../dto/prize.dto";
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

export async function createPrizeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const prize = await prizeService.createPrize(
    creator,
    req.body as CreatePrizeDTO,
  );
  res.status(StatusCodes.CREATED).json(prize);
}

export async function listPrizesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const prizes = await prizeService.listPrizes(creator);
  res.status(StatusCodes.OK).json(prizes);
}

export async function receiveStockHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const prize = await prizeService.receiveStock(
    creator,
    req.params.id,
    req.body as ReceiveStockDTO,
  );
  res.status(StatusCodes.OK).json(prize);
}

export async function updatePrizeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const prize = await prizeService.updatePrize(
    creator,
    req.params.id,
    req.body as UpdatePrizeDTO,
  );
  res.status(StatusCodes.OK).json(prize);
}

export async function deletePrizeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  await prizeService.deletePrize(creator, req.params.id);
  res.status(StatusCodes.OK).json({ success: true });
}

export async function listPrizeCategoriesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  res.status(StatusCodes.OK).json(await prizeService.listCategories(creator));
}

export async function createPrizeCategoryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const out = await prizeService.createCategory(creator, req.body?.name);
  res.status(StatusCodes.CREATED).json(out);
}

export async function deletePrizeCategoryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const out = await prizeService.deleteCategory(creator, req.params.name);
  res.status(StatusCodes.OK).json(out);
}
