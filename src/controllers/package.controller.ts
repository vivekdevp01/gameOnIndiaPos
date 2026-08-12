// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import packageService from "../services/package.service";
// // import { CreatePackageDTO } from "../dto/package.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // function requireTenantId(req: Request): string {
// //   const tenantId = req.user?.tenantId;
// //   if (!tenantId)
// //     throw new UnauthorizedError("No tenant context on this request");
// //   return tenantId;
// // }

// // export async function listPackagesHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const packages = await packageService.listActivePackages(tenantId);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({
// //       message: "Packages found successfully",
// //       data: packages,
// //       success: true,
// //     });
// // }

// // export async function getPackageByIdHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const pkg = await packageService.getPackageById(tenantId, req.params.id);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Package found successfully", data: pkg, success: true });
// // }

// // export async function createPackageHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const pkg = await packageService.createPackage(
// //     tenantId,
// //     req.body as CreatePackageDTO,
// //   );
// //   res
// //     .status(StatusCodes.CREATED)
// //     .json({
// //       message: "Package created successfully",
// //       data: pkg,
// //       success: true,
// //     });
// // }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import packageService from "../services/package.service";
// import {
//   CreatePackageDTO,
//   UpdatePackageDTO,
//   AssignPackageDTO,
// } from "../dto/package.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// function requireTenantId(req: Request): string {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId)
//     throw new UnauthorizedError("No tenant context on this request");
//   return tenantId;
// }

// // NEW - only assignPackageHandler needs userId (to record who assigned
// // it) - everything else here only ever needed tenantId, so this stays
// // separate rather than changing requireTenantId's existing signature.
// function requireCreatorContext(req: Request) {
//   const tenantId = requireTenantId(req);
//   return { tenantId, userId: req.user!.id };
// }

// export async function listPackagesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const includeInactive = req.query.all === "true";
//   const packages = includeInactive
//     ? await packageService.listAllPackages(tenantId)
//     : await packageService.listActivePackages(tenantId);
//   res.status(StatusCodes.OK).json({
//     message: "Packages found successfully",
//     data: packages,
//     success: true,
//   });
// }

// export async function getPackageByIdHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const pkg = await packageService.getPackageById(tenantId, req.params.id);
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Package found successfully", data: pkg, success: true });
// }

// export async function createPackageHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const pkg = await packageService.createPackage(
//     tenantId,
//     req.body as CreatePackageDTO,
//   );
//   res.status(StatusCodes.CREATED).json({
//     message: "Package created successfully",
//     data: pkg,
//     success: true,
//   });
// }

// // NEW
// export async function updatePackageHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const pkg = await packageService.updatePackage(
//     tenantId,
//     req.params.id,
//     req.body as UpdatePackageDTO,
//   );
//   res
//     .status(StatusCodes.OK)
//     .json({
//       message: "Package updated successfully",
//       data: pkg,
//       success: true,
//     });
// }

// // NEW
// export async function deactivatePackageHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const pkg = await packageService.deactivatePackage(tenantId, req.params.id);
//   res
//     .status(StatusCodes.OK)
//     .json({
//       message: "Package deactivated successfully",
//       data: pkg,
//       success: true,
//     });
// }

// // NEW
// export async function reactivatePackageHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const pkg = await packageService.reactivatePackage(tenantId, req.params.id);
//   res
//     .status(StatusCodes.OK)
//     .json({
//       message: "Package reactivated successfully",
//       data: pkg,
//       success: true,
//     });
// }

// // NEW - the actual "select a package for a customer" action
// export async function assignPackageHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await packageService.assignPackage(
//     creator,
//     req.body as AssignPackageDTO,
//   );
//   res
//     .status(StatusCodes.CREATED)
//     .json({
//       message: "Package assigned successfully",
//       data: result,
//       success: true,
//     });
// }

// // NEW
// export async function getCustomerPackagesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const records = await packageService.listCustomerPackages(
//     tenantId,
//     req.params.customerId,
//   );
//   res
//     .status(StatusCodes.OK)
//     .json({
//       message: "Customer packages found successfully",
//       data: records,
//       success: true,
//     });
// }

import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import packageService from "../services/package.service";
import {
  CreatePackageDTO,
  UpdatePackageDTO,
  AssignPackageDTO,
} from "../dto/package.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

// NEW - role + locationIds are required now for branch-scoped
// visibility, the same shape inventory/expense controllers already use.
function requireCreatorContext(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId)
    throw new UnauthorizedError("No tenant context on this request");
  return {
    tenantId,
    userId: req.user!.id,
    role: req.user!.role,
    locationIds: req.user!.locationIds ?? [],
  };
}

export async function listPackagesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const includeInactive = req.query.all === "true";
  // Super-admin-only filter - narrows to one specific branch's packages
  // when provided, otherwise sees every branch combined.
  const locationFilter =
    creator.role === "tenant_super_admin" &&
    typeof req.query.locationId === "string"
      ? req.query.locationId
      : undefined;
  const packages = await packageService.listPackages(creator, {
    activeOnly: !includeInactive,
    locationId: locationFilter,
  });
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
  const creator = requireCreatorContext(req);
  const pkg = await packageService.getPackageById(creator, req.params.id);
  res
    .status(StatusCodes.OK)
    .json({ message: "Package found successfully", data: pkg, success: true });
}

export async function createPackageHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const pkg = await packageService.createPackage(
    creator,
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

export async function updatePackageHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const pkg = await packageService.updatePackage(
    creator,
    req.params.id,
    req.body as UpdatePackageDTO,
  );
  res
    .status(StatusCodes.OK)
    .json({
      message: "Package updated successfully",
      data: pkg,
      success: true,
    });
}

export async function deactivatePackageHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const pkg = await packageService.deactivatePackage(creator, req.params.id);
  res
    .status(StatusCodes.OK)
    .json({
      message: "Package deactivated successfully",
      data: pkg,
      success: true,
    });
}

export async function reactivatePackageHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const pkg = await packageService.reactivatePackage(creator, req.params.id);
  res
    .status(StatusCodes.OK)
    .json({
      message: "Package reactivated successfully",
      data: pkg,
      success: true,
    });
}

export async function assignPackageHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await packageService.assignPackage(
    creator,
    req.body as AssignPackageDTO,
  );
  res
    .status(StatusCodes.CREATED)
    .json({
      message: "Package assigned successfully",
      data: result,
      success: true,
    });
}

export async function getCustomerPackagesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const { tenantId } = requireCreatorContext(req);
  const records = await packageService.listCustomerPackages(
    tenantId,
    req.params.customerId,
  );
  res
    .status(StatusCodes.OK)
    .json({
      message: "Customer packages found successfully",
      data: records,
      success: true,
    });
}
