// import { Request, Response, NextFunction } from "express";
// import softPlayService from "../services/softPlay.service";

// import { UnauthorizedError } from "../utils/errors/app.error";

// // Same requireCreatorContext pattern as booking.controller.ts -
// // req.user.tenantId is typed nullable, so this explicit check is
// // what narrows it to a plain string before building the context.
// function getCreator(req: Request) {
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

// export async function getActiveSessionsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const locationId = req.query.locationId as string | undefined;
//     const sessions = await softPlayService.getActiveSessions(
//       getCreator(req),
//       locationId,
//     );
//     res.json({ success: true, message: "", data: sessions });
//   } catch (err) {
//     next(err);
//   }
// }

// export async function checkOutSessionHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const session = await softPlayService.checkOut(
//       getCreator(req),
//       req.params.id,
//     );
//     res.json({ success: true, message: "Checked out", data: session });
//   } catch (err) {
//     next(err);
//   }
// }

import { Request, Response, NextFunction } from "express";
import softPlayService from "../services/softPlay.service";

import { UnauthorizedError } from "../utils/errors/app.error";

// Same requireCreatorContext pattern as booking.controller.ts -
// req.user.tenantId is typed nullable, so this explicit check is
// what narrows it to a plain string before building the context.
function getCreator(req: Request) {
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

export async function getActiveSessionsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const locationId = req.query.locationId as string | undefined;
    const sessions = await softPlayService.getActiveSessions(
      getCreator(req),
      locationId,
    );
    res.json({ success: true, message: "", data: sessions });
  } catch (err) {
    next(err);
  }
}

export async function checkOutSessionHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const session = await softPlayService.checkOut(
      getCreator(req),
      req.params.id,
    );
    res.json({ success: true, message: "Checked out", data: session });
  } catch (err) {
    next(err);
  }
}

// NEW (pause/resume)
export async function pauseSessionHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const session = await softPlayService.pause(getCreator(req), req.params.id);
    res.json({ success: true, message: "Paused", data: session });
  } catch (err) {
    next(err);
  }
}

export async function resumeSessionHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const session = await softPlayService.resume(
      getCreator(req),
      req.params.id,
    );
    res.json({ success: true, message: "Resumed", data: session });
  } catch (err) {
    next(err);
  }
}
