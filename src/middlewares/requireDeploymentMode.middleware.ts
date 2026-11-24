// src/middlewares/requireDeploymentMode.middleware.ts
//
// One codebase, two servers: the internal server (GameOn + platform console)
// and a client server (external tenants only). A route that must exist only
// on the internal server is wrapped with requireDeploymentMode("internal");
// on a client server it answers 404, as if it was never built.
//
// DEPLOYMENT_MODE unset == "internal" == exactly how the app behaves today.
import { Request, Response, NextFunction } from "express";
import { deploymentConfig, DeploymentMode } from "../config";
import { NotFoundError } from "../utils/errors/app.error";

export function requireDeploymentMode(mode: DeploymentMode) {
  return (_req: Request, _res: Response, next: NextFunction) => {
    if (deploymentConfig.MODE !== mode) {
      throw new NotFoundError("Not found");
    }
    next();
  };
}
