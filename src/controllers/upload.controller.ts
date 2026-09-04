// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import uploadService from "../services/upload.service";
// // import { BadRequestError } from "../utils/errors/app.error";

// // export async function uploadImageHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   if (!req.file) {
// //     throw new BadRequestError("No image file provided");
// //   }
// //   const folder = (req.query.folder as string) || "misc";
// //   const url = await uploadService.uploadImage(req.file, folder);
// //   res.status(StatusCodes.OK).json({
// //     message: "Image uploaded",
// //     data: { url },
// //     success: true,
// //   });
// // }

// // // NEW - multi-file variant. req.files is an array here (populated by
// // // multer's .array() middleware, not .single()), so this stays its
// // // own handler rather than one function branching on shape - keeps
// // // each endpoint's response predictable: this one always returns
// // // `urls` (plural array), the single-file one always returns `url`.
// // export async function uploadImagesHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const files = req.files as Express.Multer.File[] | undefined;
// //   if (!files || files.length === 0) {
// //     throw new BadRequestError("No image files provided");
// //   }
// //   const folder = (req.query.folder as string) || "misc";
// //   const urls = await uploadService.uploadImages(files, folder);
// //   res.status(StatusCodes.OK).json({
// //     message: "Images uploaded",
// //     data: { urls },
// //     success: true,
// //   });
// // }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import uploadService from "../services/upload.service";
// import { BadRequestError } from "../utils/errors/app.error";

// function parseDimensions(req: Request) {
//   const width = req.query.width ? Number(req.query.width) : undefined;
//   const height = req.query.height ? Number(req.query.height) : undefined;
//   return { width, height };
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
//   const { width, height } = parseDimensions(req);
//   const url = await uploadService.uploadImage(req.file, folder, width, height);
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
//   const { width, height } = parseDimensions(req);
//   const urls = await uploadService.uploadImages(files, folder, width, height);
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
  const mode = req.query.mode === "fit" ? "fit" : "crop";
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
