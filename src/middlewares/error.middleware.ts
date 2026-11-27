// // import { NextFunction, Request, Response } from "express";
// // import { ZodError } from "zod";
// // // import { AppError } from "../utils/errors/app.error";

// // export const appErrorHandler = (
// //   err: any,
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) => {
// //   console.log(err);

// //   // FIXED - the actual bug. A ZodError from any `.parse()` call
// //   // (invalid email, missing required field, wrong type, etc.) has no
// //   // `statusCode` property at all - your own AppError subclasses are
// //   // the only things that set one. Every failed validation anywhere
// //   // in the app was falling through to the generic 500/"Something
// //   // went wrong" branch below, hiding the actual, useful validation
// //   // message from the user. This check runs first and turns it into
// //   // a real 400 with the specific field and reason.
// //   if (err instanceof ZodError) {
// //     const firstIssue = err.issues[0];
// //     const field = firstIssue?.path?.join(".") || "field";
// //     res.status(400).json({
// //       success: false,
// //       message: `${field}: ${firstIssue?.message || "Invalid value"}`,
// //     });
// //     return;
// //   }

// //   // err.statusCode is only defined for your own AppError subclasses.
// //   // A raw Sequelize error (unique constraint, connection timeout,
// //   // anything not deliberately thrown by your services) has no such
// //   // property, so res.status(undefined) used to throw a SECOND crash
// //   // right here, before any response could ever be sent. This falls
// //   // back to 500 and a generic message for anything that isn't one of
// //   // your own typed errors.
// //   const statusCode = typeof err?.statusCode === "number" ? err.statusCode : 500;
// //   const message =
// //     typeof err?.statusCode === "number" ? err.message : "Something went wrong";

// //   res.status(statusCode).json({
// //     success: false,
// //     message,
// //   });
// // };

// // export const genericErrorHandler = (
// //   err: Error,
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) => {
// //   console.log(err);

// //   res.status(500).json({
// //     success: false,
// //     message: "Internal Server Error",
// //   });
// // };
// import { NextFunction, Request, Response } from "express";
// import { ZodError } from "zod";
// import { CardStockExhaustedError } from "../services/cardCategory.service";
// // import { AppError } from "../utils/errors/app.error";

// export const appErrorHandler = (
//   err: any,
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) => {
//   console.log(err);

//   // FIXED - the actual bug. A ZodError from any `.parse()` call
//   // (invalid email, missing required field, wrong type, etc.) has no
//   // `statusCode` property at all - your own AppError subclasses are
//   // the only things that set one. Every failed validation anywhere
//   // in the app was falling through to the generic 500/"Something
//   // went wrong" branch below, hiding the actual, useful validation
//   // message from the user. This check runs first and turns it into
//   // a real 400 with the specific field and reason.
//   if (err instanceof ZodError) {
//     const firstIssue = err.issues[0];
//     const field = firstIssue?.path?.join(".") || "field";
//     res.status(400).json({
//       success: false,
//       message: `${field}: ${firstIssue?.message || "Invalid value"}`,
//     });
//     return;
//   }

//   // NEW - CardStockExhaustedError (thrown by
//   // cardCategory.service.ts's resolveAndReserveStock, via
//   // registerCustomerWithCard/reissueCard in card.service.ts) carries
//   // an `available` list of {categoryId, name, stockQty} for the
//   // caller to render a manual-pick fallback UI. The generic branch
//   // below only ever forwards `message`, so that list was being
//   // silently dropped on every "out of stock" response - the cashier
//   // app had no way to show the picker the error was designed for.
//   // This runs before the generic fallback and forwards it explicitly.
//   if (err instanceof CardStockExhaustedError) {
//     res.status(err.statusCode ?? 409).json({
//       success: false,
//       message: err.message,
//       available: err.available,
//     });
//     return;
//   }

//   // err.statusCode is only defined for your own AppError subclasses.
//   // A raw Sequelize error (unique constraint, connection timeout,
//   // anything not deliberately thrown by your services) has no such
//   // property, so res.status(undefined) used to throw a SECOND crash
//   // right here, before any response could ever be sent. This falls
//   // back to 500 and a generic message for anything that isn't one of
//   // your own typed errors.
//   const statusCode = typeof err?.statusCode === "number" ? err.statusCode : 500;
//   const message =
//     typeof err?.statusCode === "number" ? err.message : "Something went wrong";

//   res.status(statusCode).json({
//     success: false,
//     message,
//   });
// };

// export const genericErrorHandler = (
//   err: Error,
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) => {
//   console.log(err);

//   res.status(500).json({
//     success: false,
//     message: "Internal Server Error",
//   });
// };

// import { NextFunction, Request, Response } from "express";
// import { ZodError } from "zod";
// // import { AppError } from "../utils/errors/app.error";

// export const appErrorHandler = (
//   err: any,
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) => {
//   console.log(err);

//   // FIXED - the actual bug. A ZodError from any `.parse()` call
//   // (invalid email, missing required field, wrong type, etc.) has no
//   // `statusCode` property at all - your own AppError subclasses are
//   // the only things that set one. Every failed validation anywhere
//   // in the app was falling through to the generic 500/"Something
//   // went wrong" branch below, hiding the actual, useful validation
//   // message from the user. This check runs first and turns it into
//   // a real 400 with the specific field and reason.
//   if (err instanceof ZodError) {
//     const firstIssue = err.issues[0];
//     const field = firstIssue?.path?.join(".") || "field";
//     res.status(400).json({
//       success: false,
//       message: `${field}: ${firstIssue?.message || "Invalid value"}`,
//     });
//     return;
//   }

//   // err.statusCode is only defined for your own AppError subclasses.
//   // A raw Sequelize error (unique constraint, connection timeout,
//   // anything not deliberately thrown by your services) has no such
//   // property, so res.status(undefined) used to throw a SECOND crash
//   // right here, before any response could ever be sent. This falls
//   // back to 500 and a generic message for anything that isn't one of
//   // your own typed errors.
//   const statusCode = typeof err?.statusCode === "number" ? err.statusCode : 500;
//   const message =
//     typeof err?.statusCode === "number" ? err.message : "Something went wrong";

//   res.status(statusCode).json({
//     success: false,
//     message,
//   });
// };

// export const genericErrorHandler = (
//   err: Error,
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) => {
//   console.log(err);

//   res.status(500).json({
//     success: false,
//     message: "Internal Server Error",
//   });
// };
import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { CardStockExhaustedError } from "../services/cardCategory.service";
// import { AppError } from "../utils/errors/app.error";

export const appErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  console.log(err);

  // FIXED - the actual bug. A ZodError from any `.parse()` call
  // (invalid email, missing required field, wrong type, etc.) has no
  // `statusCode` property at all - your own AppError subclasses are
  // the only things that set one. Every failed validation anywhere
  // in the app was falling through to the generic 500/"Something
  // went wrong" branch below, hiding the actual, useful validation
  // message from the user. This check runs first and turns it into
  // a real 400 with the specific field and reason.
  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    const field = firstIssue?.path?.join(".") || "field";
    res.status(400).json({
      success: false,
      message: `${field}: ${firstIssue?.message || "Invalid value"}`,
    });
    return;
  }

  // NEW - CardStockExhaustedError (thrown by
  // cardCategory.service.ts's resolveAndReserveStock, via
  // registerCustomerWithCard/reissueCard in card.service.ts) carries
  // an `available` list of {categoryId, name, stockQty} for the
  // caller to render a manual-pick fallback UI. The generic branch
  // below only ever forwards `message`, so that list was being
  // silently dropped on every "out of stock" response - the cashier
  // app had no way to show the picker the error was designed for.
  // This runs before the generic fallback and forwards it explicitly.
  if (err instanceof CardStockExhaustedError) {
    res.status(err.statusCode ?? 409).json({
      success: false,
      message: err.message,
      available: err.available,
    });
    return;
  }

  // err.statusCode is only defined for your own AppError subclasses.
  // A raw Sequelize error (unique constraint, connection timeout,
  // anything not deliberately thrown by your services) has no such
  // property, so res.status(undefined) used to throw a SECOND crash
  // right here, before any response could ever be sent. This falls
  // back to 500 and a generic message for anything that isn't one of
  // your own typed errors.
  const statusCode = typeof err?.statusCode === "number" ? err.statusCode : 500;
  const message =
    typeof err?.statusCode === "number" ? err.message : "Something went wrong";

  // Counter (device mapping) errors carry a machine-readable `code` so the
  // desktop app / website can react (e.g. COUNTER_REVOKED -> show the
  // "activate again" screen). Only added for deliberate CounterErrors, so no
  // other response changes shape.
  const body: Record<string, unknown> = { success: false, message };
  if (
    typeof err?.statusCode === "number" &&
    err?.name === "CounterError" &&
    typeof err.code === "string"
  ) {
    body.code = err.code;
    if (err.extra && typeof err.extra === "object")
      Object.assign(body, err.extra);
  }
  res.status(statusCode).json(body);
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
