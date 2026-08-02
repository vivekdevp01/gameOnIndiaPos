import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import packageService from "../services/package.service";
import { CreatePackageDTO } from "../dto/package.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

function requireTenantId(req: Request): string {
  const tenantId = req.user?.tenantId;
  if (!tenantId)
    throw new UnauthorizedError("No tenant context on this request");
  return tenantId;
}

export async function listPackagesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const packages = await packageService.listActivePackages(tenantId);
  res
    .status(StatusCodes.OK)
    .json({
      message: "Packages found successfully",
      data: packages,
      success: true,
    });
}

export async function getPackageByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const pkg = await packageService.getPackageById(tenantId, req.params.id);
  res
    .status(StatusCodes.OK)
    .json({ message: "Package found successfully", data: pkg, success: true });
}

export async function createPackageHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const pkg = await packageService.createPackage(
    tenantId,
    req.body as CreatePackageDTO,
  );
  res
    .status(StatusCodes.CREATED)
    .json({
      message: "Package created successfully",
      data: pkg,
      success: true,
    });
}
