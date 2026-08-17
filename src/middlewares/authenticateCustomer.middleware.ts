import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { UnauthorizedError } from "../utils/errors/app.error";

const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;

declare global {
  namespace Express {
    interface Request {
      customerSession?: { tenantId: string; customerId: string };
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
      customerId: payload.customerId,
    };
    next();
  } catch {
    throw new UnauthorizedError("Session expired - please sign in again");
  }
}
