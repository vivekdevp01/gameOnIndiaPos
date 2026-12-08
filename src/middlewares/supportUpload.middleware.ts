import { NextFunction, Request, Response } from "express";
import multer from "multer";
import {
  MAX_FILES_PER_UPLOAD,
  MAX_FILE_BYTES,
} from "../constants/support.constants";
import { BadRequestError } from "../utils/errors/app.error";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_BYTES, files: MAX_FILES_PER_UPLOAD },
}).array("files", MAX_FILES_PER_UPLOAD);

/** multer errors -> a clear, friendly 400 instead of a 500. */
export function supportUpload(req: Request, res: Response, next: NextFunction) {
  upload(req, res, (err: any) => {
    if (!err) return next();
    if (err.code === "LIMIT_FILE_SIZE")
      return next(new BadRequestError("Each file must be 10 MB or smaller."));
    if (err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE")
      return next(
        new BadRequestError(
          `You can attach up to ${MAX_FILES_PER_UPLOAD} files at a time.`,
        ),
      );
    return next(new BadRequestError("The upload could not be read."));
  });
}
