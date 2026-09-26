// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import uploadService from "../services/upload.service";
// import { BadRequestError } from "../utils/errors/app.error";

// function parseDimensions(req: Request) {
//   const width = req.query.width ? Number(req.query.width) : undefined;
//   const height = req.query.height ? Number(req.query.height) : undefined;
//   const mode = req.query.mode === "fit" ? "fit" : "crop";
//   return { width, height, mode } as const;
// }

// export async function uploadImageHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   if (!req.file) {
//     throw new BadRequestError("No image file provided");
//   }
//   const folder = (req.query.folder as string) || "misc";
//   const { width, height, mode } = parseDimensions(req);
//   const url = await uploadService.uploadImage(
//     req.file,
//     folder,
//     width,
//     height,
//     mode,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Image uploaded",
//     data: { url },
//     success: true,
//   });
// }

// export async function uploadImagesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const files = req.files as Express.Multer.File[] | undefined;
//   if (!files || files.length === 0) {
//     throw new BadRequestError("No image files provided");
//   }
//   const folder = (req.query.folder as string) || "misc";
//   const { width, height, mode } = parseDimensions(req);
//   const urls = await uploadService.uploadImages(
//     files,
//     folder,
//     width,
//     height,
//     mode,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Images uploaded",
//     data: { urls },
//     success: true,
//   });
// }

import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import uploadService from "../services/upload.service";
import { BadRequestError } from "../utils/errors/app.error";

function parseDimensions(req: Request) {
  const width = req.query.width ? Number(req.query.width) : undefined;
  const height = req.query.height ? Number(req.query.height) : undefined;
  // NEW - "contain" added alongside the existing "fit"/"crop": "fit"
  // stays reserved for the arcade reader's exact-pixel-canvas
  // requirement, "contain" is the padding-free shrink-to-fit used by
  // general branding logos.
  const rawMode = req.query.mode as string | undefined;
  const mode =
    rawMode === "fit" ? "fit" : rawMode === "contain" ? "contain" : "crop";
  return { width, height, mode } as const;
}

export async function uploadImageHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (!req.file) {
    throw new BadRequestError("No image file provided");
  }
  const folder = (req.query.folder as string) || "misc";
  const { width, height, mode } = parseDimensions(req);
  const url = await uploadService.uploadImage(
    req.file,
    folder,
    width,
    height,
    mode,
  );
  res.status(StatusCodes.OK).json({
    message: "Image uploaded",
    data: { url },
    success: true,
  });
}

export async function uploadImagesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const files = req.files as Express.Multer.File[] | undefined;
  if (!files || files.length === 0) {
    throw new BadRequestError("No image files provided");
  }
  const folder = (req.query.folder as string) || "misc";
  const { width, height, mode } = parseDimensions(req);
  const urls = await uploadService.uploadImages(
    files,
    folder,
    width,
    height,
    mode,
  );
  res.status(StatusCodes.OK).json({
    message: "Images uploaded",
    data: { urls },
    success: true,
  });
}
