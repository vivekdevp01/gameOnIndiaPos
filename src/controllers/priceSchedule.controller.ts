// // src/controllers/priceSchedule.controller.ts
// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import priceScheduleService from "../services/priceSchedule.service";
// import {
//   CreatePriceScheduleDTO,
//   ListPriceSchedulesDTO,
// } from "../dto/priceschedule.dto";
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

// export async function createPriceScheduleHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { schedule, count } = await priceScheduleService.createSchedule(
//     creator,
//     req.body as CreatePriceScheduleDTO,
//   );

//   res.status(StatusCodes.CREATED).json({
//     message: "Price schedule created successfully",
//     data: { ...schedule.toJSON(), count },
//     success: true,
//   });
// }

// export async function listPriceSchedulesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const schedules = await priceScheduleService.listSchedules(creator, {
//     locationId: req.query.locationId as string | undefined,
//     status: req.query.status as ListPriceSchedulesDTO["status"],
//     ruleType: req.query.ruleType as ListPriceSchedulesDTO["ruleType"],
//   });

//   res.status(StatusCodes.OK).json({
//     message: "Price schedules retrieved successfully",
//     data: schedules,
//     success: true,
//   });
// }

// export async function cancelPriceScheduleHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const schedule = await priceScheduleService.cancelSchedule(
//     creator,
//     req.params.id,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Price schedule cancelled",
//     data: schedule,
//     success: true,
//   });
// }

// src/controllers/priceSchedule.controller.ts
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import priceScheduleService from "../services/priceSchedule.service";
import {
  CreatePriceScheduleDTO,
  ListPriceSchedulesDTO,
} from "../dto/priceschedule.dto";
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

export async function createPriceScheduleHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const { schedule, count, summary } =
    await priceScheduleService.createSchedule(
      creator,
      req.body as CreatePriceScheduleDTO,
    );

  res.status(StatusCodes.CREATED).json({
    message: "Price schedule created successfully",
    data: { ...schedule.toJSON(), count, summary },
    success: true,
  });
}

// NEW - what a schedule WOULD do (per-device prices, next run times, overlaps),
// without saving anything.
export async function previewPriceScheduleHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const preview = await priceScheduleService.previewSchedule(
    creator,
    req.body as CreatePriceScheduleDTO,
  );
  res.status(StatusCodes.OK).json({
    message: "Schedule preview",
    data: preview,
    success: true,
  });
}

export async function listPriceSchedulesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const schedules = await priceScheduleService.listSchedules(creator, {
    locationId: req.query.locationId as string | undefined,
    status: req.query.status as ListPriceSchedulesDTO["status"],
    ruleType: req.query.ruleType as ListPriceSchedulesDTO["ruleType"],
  });

  res.status(StatusCodes.OK).json({
    message: "Price schedules retrieved successfully",
    data: schedules,
    success: true,
  });
}

export async function cancelPriceScheduleHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const schedule = await priceScheduleService.cancelSchedule(
    creator,
    req.params.id,
  );

  res.status(StatusCodes.OK).json({
    message: "Price schedule cancelled",
    data: schedule,
    success: true,
  });
}
