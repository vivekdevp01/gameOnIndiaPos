// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import locationReceiptSettingsService from "../services/locationReceiptSettings.service";
// // import { UpdateLocationReceiptSettingsDTO } from "../dto/locationReceiptSettings.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // function requireCreatorContext(req: Request) {
// //   const tenantId = req.user?.tenantId;
// //   if (!tenantId)
// //     throw new UnauthorizedError("No tenant context on this request");
// //   return { tenantId, role: req.user!.role, locationIds: req.user!.locationIds };
// // }

// // export async function getLocationReceiptSettingsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await locationReceiptSettingsService.get(
// //     creator,
// //     req.params.locationId,
// //   );
// //   res
// //     .status(StatusCodes.OK)
// //     .json({
// //       message: "Branch receipt settings found",
// //       data: result,
// //       success: true,
// //     });
// // }

// // export async function updateLocationReceiptSettingsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await locationReceiptSettingsService.update(
// //     creator,
// //     req.params.locationId,
// //     req.body as UpdateLocationReceiptSettingsDTO,
// //   );
// //   res
// //     .status(StatusCodes.OK)
// //     .json({
// //       message: "Branch receipt settings updated",
// //       data: result,
// //       success: true,
// //     });
// // }

// // export async function generateReceiptNumberHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const receiptNumber =
// //     await locationReceiptSettingsService.generateReceiptNumber(
// //       creator,
// //       req.params.locationId,
// //     );
// //   res
// //     .status(StatusCodes.OK)
// //     .json({
// //       message: "Receipt number generated",
// //       data: { receiptNumber },
// //       success: true,
// //     });
// // }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import locationReceiptSettingsService from "../services/locationReceiptSettings.service";
// import { UpdateLocationReceiptSettingsDTO } from "../dto/locationReceiptSettings.dto";
// import { UnauthorizedError, BadRequestError } from "../utils/errors/app.error";
// import uploadService from "../services/upload.service";

// function requireCreatorContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId)
//     throw new UnauthorizedError("No tenant context on this request");
//   return { tenantId, role: req.user!.role, locationIds: req.user!.locationIds };
// }

// export async function getLocationReceiptSettingsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await locationReceiptSettingsService.get(
//     creator,
//     req.params.locationId,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Branch receipt settings found",
//     data: result,
//     success: true,
//   });
// }

// export async function updateLocationReceiptSettingsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await locationReceiptSettingsService.update(
//     creator,
//     req.params.locationId,
//     req.body as UpdateLocationReceiptSettingsDTO,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Branch receipt settings updated",
//     data: result,
//     success: true,
//   });
// }

// // NEW (soft-play chime per branch)
// export async function uploadSoftPlayChimeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   if (!req.file) throw new BadRequestError("No audio file provided");
//   const url = await uploadService.uploadAudio(req.file, "soft-play-chimes");
//   const result = await locationReceiptSettingsService.setSoftPlayChime(
//     creator,
//     req.params.locationId,
//     url,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Soft-play chime updated",
//     data: result,
//     success: true,
//   });
// }

// export async function clearSoftPlayChimeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await locationReceiptSettingsService.clearSoftPlayChime(
//     creator,
//     req.params.locationId,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Soft-play chime cleared",
//     data: result,
//     success: true,
//   });
// }

// export async function generateReceiptNumberHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const receiptNumber =
//     await locationReceiptSettingsService.generateReceiptNumber(
//       creator,
//       req.params.locationId,
//     );
//   res.status(StatusCodes.OK).json({
//     message: "Receipt number generated",
//     data: { receiptNumber },
//     success: true,
//   });
// }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import locationReceiptSettingsService from "../services/locationReceiptSettings.service";
// import { UpdateLocationReceiptSettingsDTO } from "../dto/locationReceiptSettings.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// function requireCreatorContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId)
//     throw new UnauthorizedError("No tenant context on this request");
//   return { tenantId, role: req.user!.role, locationIds: req.user!.locationIds };
// }

// export async function getLocationReceiptSettingsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await locationReceiptSettingsService.get(
//     creator,
//     req.params.locationId,
//   );
//   res
//     .status(StatusCodes.OK)
//     .json({
//       message: "Branch receipt settings found",
//       data: result,
//       success: true,
//     });
// }

// export async function updateLocationReceiptSettingsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await locationReceiptSettingsService.update(
//     creator,
//     req.params.locationId,
//     req.body as UpdateLocationReceiptSettingsDTO,
//   );
//   res
//     .status(StatusCodes.OK)
//     .json({
//       message: "Branch receipt settings updated",
//       data: result,
//       success: true,
//     });
// }

// export async function generateReceiptNumberHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const receiptNumber =
//     await locationReceiptSettingsService.generateReceiptNumber(
//       creator,
//       req.params.locationId,
//     );
//   res
//     .status(StatusCodes.OK)
//     .json({
//       message: "Receipt number generated",
//       data: { receiptNumber },
//       success: true,
//     });
// }

import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import locationReceiptSettingsService from "../services/locationReceiptSettings.service";
import {
  UpdateLocationReceiptSettingsDTO,
  UpdateSoftPlayDefaultDTO,
} from "../dto/locationReceiptSettings.dto";
import { UnauthorizedError, BadRequestError } from "../utils/errors/app.error";
import uploadService from "../services/upload.service";

function requireCreatorContext(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId)
    throw new UnauthorizedError("No tenant context on this request");
  return { tenantId, role: req.user!.role, locationIds: req.user!.locationIds };
}

export async function getLocationReceiptSettingsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await locationReceiptSettingsService.get(
    creator,
    req.params.locationId,
  );
  res.status(StatusCodes.OK).json({
    message: "Branch receipt settings found",
    data: result,
    success: true,
  });
}

export async function updateLocationReceiptSettingsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await locationReceiptSettingsService.update(
    creator,
    req.params.locationId,
    req.body as UpdateLocationReceiptSettingsDTO,
  );
  res.status(StatusCodes.OK).json({
    message: "Branch receipt settings updated",
    data: result,
    success: true,
  });
}

// NEW (soft-play chime per branch)
export async function uploadSoftPlayChimeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  if (!req.file) throw new BadRequestError("No audio file provided");
  const url = await uploadService.uploadAudio(req.file, "soft-play-chimes");
  const result = await locationReceiptSettingsService.setSoftPlayChime(
    creator,
    req.params.locationId,
    url,
  );
  res.status(StatusCodes.OK).json({
    message: "Soft-play chime updated",
    data: result,
    success: true,
  });
}

export async function clearSoftPlayChimeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await locationReceiptSettingsService.clearSoftPlayChime(
    creator,
    req.params.locationId,
  );
  res.status(StatusCodes.OK).json({
    message: "Soft-play chime cleared",
    data: result,
    success: true,
  });
}

export async function generateReceiptNumberHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const receiptNumber =
    await locationReceiptSettingsService.generateReceiptNumber(
      creator,
      req.params.locationId,
    );
  res.status(StatusCodes.OK).json({
    message: "Receipt number generated",
    data: { receiptNumber },
    success: true,
  });
}

export async function updateSoftPlayDefaultHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const { minutes } = req.body as UpdateSoftPlayDefaultDTO;
  const result = await locationReceiptSettingsService.setSoftPlayDefault(
    creator,
    req.params.locationId,
    minutes,
  );
  res.status(StatusCodes.OK).json({
    message:
      minutes == null
        ? "Soft play time reset to the standard"
        : "Soft play time updated",
    data: result,
    success: true,
  });
}
