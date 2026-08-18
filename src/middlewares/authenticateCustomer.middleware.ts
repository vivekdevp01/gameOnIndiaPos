// // import { Request, Response, NextFunction } from "express";
// // import jwt from "jsonwebtoken";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;

// // declare global {
// //   namespace Express {
// //     interface Request {
// //       customerSession?: { tenantId: string; customerId: string };
// //     }
// //   }
// // }

// // export function authenticateCustomer(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const header = req.headers.authorization;
// //   const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
// //   if (!token) {
// //     throw new UnauthorizedError("Not signed in");
// //   }

// //   try {
// //     const payload = jwt.verify(token, CUSTOMER_JWT_SECRET) as any;
// //     if (payload.purpose !== "customer_session") {
// //       throw new UnauthorizedError("Invalid session");
// //     }
// //     req.customerSession = {
// //       tenantId: payload.tenantId,
// //       customerId: payload.customerId,
// //     };
// //     next();
// //   } catch {
// //     throw new UnauthorizedError("Session expired - please sign in again");
// //   }
// // }

// import { Request, Response, NextFunction } from "express";
// import jwt from "jsonwebtoken";
// import { UnauthorizedError } from "../utils/errors/app.error";

// const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;

// declare global {
//   namespace Express {
//     interface Request {
//       // CHANGED - was { tenantId, customerId }, locking a session to
//       // one profile forever with no way to switch. Now { tenantId,
//       // phone } - matches the trust boundary the OTP flow already
//       // uses (proving phone ownership grants visibility into every
//       // profile on it). Which profile is "active" is now a
//       // CLIENT-SIDE choice (see ProfilePicker's setActiveProfile),
//       // sent per-request, not baked into the session token.
//       customerSession?: { tenantId: string; phone: string };
//     }
//   }
// }

// export function authenticateCustomer(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const header = req.headers.authorization;
//   const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
//   if (!token) {
//     throw new UnauthorizedError("Not signed in");
//   }

//   try {
//     const payload = jwt.verify(token, CUSTOMER_JWT_SECRET) as any;
//     if (payload.purpose !== "customer_session") {
//       throw new UnauthorizedError("Invalid session");
//     }
//     req.customerSession = {
//       tenantId: payload.tenantId,
//       phone: payload.phone,
//     };
//     next();
//   } catch {
//     throw new UnauthorizedError("Session expired - please sign in again");
//   }
// }

import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { UnauthorizedError } from "../utils/errors/app.error";

const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;

declare global {
  namespace Express {
    interface Request {
      // CHANGED - was { tenantId, customerId }, locking a session to
      // one profile forever with no way to switch. Now { tenantId,
      // phone } - matches the trust boundary the OTP flow already
      // uses (proving phone ownership grants visibility into every
      // profile on it). Which profile is "active" is now a
      // CLIENT-SIDE choice (see ProfilePicker's setActiveProfile),
      // sent per-request, not baked into the session token.
      customerSession?: { tenantId: string; phone: string };
    }
  }
}

export function authenticateCustomer(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    throw new UnauthorizedError("Not signed in");
  }

  try {
    const payload = jwt.verify(token, CUSTOMER_JWT_SECRET) as any;
    if (payload.purpose !== "customer_session") {
      throw new UnauthorizedError("Invalid session");
    }
    req.customerSession = {
      tenantId: payload.tenantId,
      phone: payload.phone,
    };
    next();
  } catch {
    throw new UnauthorizedError("Session expired - please sign in again");
  }
}
