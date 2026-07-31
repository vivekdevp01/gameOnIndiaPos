import { Request, Response, NextFunction } from "express";
import { verifyAuthToken } from "../utils/jwt";
import { UnauthorizedError } from "../utils/errors/app.error";

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const header = req.header("authorization");
  if (!header || !header.startsWith("Bearer ")) {
    throw new UnauthorizedError("Missing or invalid Authorization header");
  }

  const token = header.slice("Bearer ".length);

  try {
    const payload = verifyAuthToken(token);
    req.user = {
      id: payload.sub,
      tenantId: payload.tenantId,
      role: payload.role as any,
      scopeLevel: payload.scopeLevel,
      locationIds: payload.locationIds,
    };
    next();
  } catch (err) {
    throw new UnauthorizedError("Invalid or expired token");
  }
}
