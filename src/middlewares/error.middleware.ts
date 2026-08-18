// import { NextFunction, Request, Response } from "express";
// import { AppError } from "../utils/errors/app.error";

// export const appErrorHandler = (err: AppError, req: Request, res: Response, next: NextFunction) => {

//     console.log(err);

//     res.status(err.statusCode).json({
//         success: false,
//         message: err.message
//     });
// }

// export const genericErrorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
//     console.log(err);

//     res.status(500).json({
//         success: false,
//         message: "Internal Server Error"
//     });
// }
import { NextFunction, Request, Response } from "express";
// import { AppError } from "../utils/errors/app.error";

export const appErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  console.log(err);

  // FIXED - err.statusCode is only defined for your own AppError
  // subclasses. A raw Sequelize error (unique constraint, connection
  // timeout, anything not deliberately thrown by your services) has
  // no such property, so res.status(undefined) used to throw a SECOND
  // crash right here, before any response could ever be sent. This
  // falls back to 500 and a generic message for anything that isn't
  // one of your own typed errors.
  const statusCode = typeof err?.statusCode === "number" ? err.statusCode : 500;
  const message =
    typeof err?.statusCode === "number" ? err.message : "Something went wrong";

  res.status(statusCode).json({
    success: false,
    message,
  });
};

export const genericErrorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  console.log(err);

  res.status(500).json({
    success: false,
    message: "Internal Server Error",
  });
};
