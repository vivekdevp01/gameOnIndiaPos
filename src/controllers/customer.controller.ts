// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import customerService from "../services/customer.service";
// import {
//   CreateCustomerDTO,
//   UpdateCustomerDTO,
//   SetCustomerVipDTO,
// } from "../dto/customer.dto";
// import vipService from "../services/vip.service";
// import { UnauthorizedError, BadRequestError } from "../utils/errors/app.error";

// function requireTenantId(req: Request): string {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId) {
//     throw new UnauthorizedError("No tenant context on this request");
//   }
//   return tenantId;
// }

// export async function createCustomerHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const customer = await customerService.createCustomer(
//     {
//       tenantId,
//       userId: req.user!.id,
//       role: req.user!.role,
//       locationIds: req.user!.locationIds,
//     },
//     req.body as CreateCustomerDTO,
//   );

//   res.status(StatusCodes.CREATED).json({
//     message: "Customer created successfully",
//     data: customer,
//     success: true,
//   });
// }

// export async function listCustomersHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const page = req.query.page ? Number(req.query.page) : undefined;
//   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
//   const locationId =
//     typeof req.query.locationId === "string" ? req.query.locationId : undefined;
//   const cardStatus =
//     typeof req.query.cardStatus === "string" ? req.query.cardStatus : undefined;

//   const result = await customerService.listCustomers(
//     {
//       tenantId,
//       userId: req.user!.id,
//       role: req.user!.role,
//       locationIds: req.user!.locationIds,
//     },
//     page,
//     pageSize,
//     { locationId, cardStatus },
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Customers found successfully",
//     data: result.customers,
//     pagination: result.pagination,
//     success: true,
//   });
// }

// export async function searchCustomersHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const query = req.query.q as string | undefined;
//   if (!query || query.trim().length === 0) {
//     throw new BadRequestError("Query param 'q' is required");
//   }
//   const locationId =
//     typeof req.query.locationId === "string" ? req.query.locationId : undefined;
//   const cardStatus =
//     typeof req.query.cardStatus === "string" ? req.query.cardStatus : undefined;

//   const customers = await customerService.searchCustomers(
//     {
//       tenantId,
//       userId: req.user!.id,
//       role: req.user!.role,
//       locationIds: req.user!.locationIds,
//     },
//     query.trim(),
//     { locationId, cardStatus },
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Customers found successfully",
//     data: customers,
//     success: true,
//   });
// }

// export async function getCustomerByPhoneHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const customer = await customerService.getCustomerByPhone(
//     tenantId,
//     req.params.phone,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Customer found successfully",
//     data: customer,
//     success: true,
//   });
// }

// // NEW - the real "shared phone number" lookup. Returns EVERY customer
// // profile registered under this phone (a parent's number with several
// // kids registered on it), not just the first match. This is the one
// // login/cashier-search should actually use; getCustomerByPhoneHandler
// // above stays for any caller that genuinely wants a single result.
// export async function getCustomersByPhoneHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const customers = await customerService.getCustomersByPhone(
//     tenantId,
//     req.params.phone,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Customers found successfully",
//     data: customers,
//     success: true,
//   });
// }

// export async function getCustomerByIdHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const customer = await customerService.getCustomerById(
//     tenantId,
//     req.params.id,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Customer found successfully",
//     data: customer,
//     success: true,
//   });
// }

// export async function updateCustomerHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const customer = await customerService.updateCustomer(
//     tenantId,
//     req.params.id,
//     req.body as UpdateCustomerDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Customer updated successfully",
//     data: customer,
//     success: true,
//   });
// }

// export async function deleteCustomerHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   await customerService.deleteCustomer(tenantId, req.params.id);

//   res.status(StatusCodes.OK).json({
//     message: "Customer deleted successfully",
//     data: null,
//     success: true,
//   });
// }

// // NEW - superadmin-only (the route enforces it): make a customer VIP / non-VIP / auto.
// export async function setCustomerVipHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const { mode } = req.body as SetCustomerVipDTO;
//   const data = await vipService.setMode(
//     { tenantId, userId: req.user!.id, role: req.user!.role },
//     req.params.id,
//     mode,
//   );
//   res.status(StatusCodes.OK).json({
//     message: `Customer VIP set to ${mode}`,
//     data,
//     success: true,
//   });
// }

import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import customerService from "../services/customer.service";
import {
  CreateCustomerDTO,
  UpdateCustomerDTO,
  SetCustomerVipDTO,
} from "../dto/customer.dto";
import vipService from "../services/vip.service";
import { UnauthorizedError, BadRequestError } from "../utils/errors/app.error";

function requireTenantId(req: Request): string {
  const tenantId = req.user?.tenantId;
  if (!tenantId) {
    throw new UnauthorizedError("No tenant context on this request");
  }
  return tenantId;
}

export async function createCustomerHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const customer = await customerService.createCustomer(
    {
      tenantId,
      userId: req.user!.id,
      role: req.user!.role,
      locationIds: req.user!.locationIds,
    },
    req.body as CreateCustomerDTO,
  );

  res.status(StatusCodes.CREATED).json({
    message: "Customer created successfully",
    data: customer,
    success: true,
  });
}

export async function listCustomersHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const page = req.query.page ? Number(req.query.page) : undefined;
  const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
  const locationId =
    typeof req.query.locationId === "string" ? req.query.locationId : undefined;
  const cardStatus =
    typeof req.query.cardStatus === "string" ? req.query.cardStatus : undefined;

  const result = await customerService.listCustomers(
    {
      tenantId,
      userId: req.user!.id,
      role: req.user!.role,
      locationIds: req.user!.locationIds,
    },
    page,
    pageSize,
    { locationId, cardStatus },
  );

  res.status(StatusCodes.OK).json({
    message: "Customers found successfully",
    data: result.customers,
    pagination: result.pagination,
    success: true,
  });
}

export async function searchCustomersHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const query = req.query.q as string | undefined;
  if (!query || query.trim().length === 0) {
    throw new BadRequestError("Query param 'q' is required");
  }
  const locationId =
    typeof req.query.locationId === "string" ? req.query.locationId : undefined;
  const cardStatus =
    typeof req.query.cardStatus === "string" ? req.query.cardStatus : undefined;

  const customers = await customerService.searchCustomers(
    {
      tenantId,
      userId: req.user!.id,
      role: req.user!.role,
      locationIds: req.user!.locationIds,
    },
    query.trim(),
    { locationId, cardStatus },
  );

  res.status(StatusCodes.OK).json({
    message: "Customers found successfully",
    data: customers,
    success: true,
  });
}

export async function getCustomerByPhoneHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const customer = await customerService.getCustomerByPhone(
    tenantId,
    req.params.phone,
    {
      tenantId,
      role: req.user!.role,
      locationIds: req.user!.locationIds ?? [],
    },
  );

  res.status(StatusCodes.OK).json({
    message: "Customer found successfully",
    data: customer,
    success: true,
  });
}

// NEW - the real "shared phone number" lookup. Returns EVERY customer
// profile registered under this phone (a parent's number with several
// kids registered on it), not just the first match. This is the one
// login/cashier-search should actually use; getCustomerByPhoneHandler
// above stays for any caller that genuinely wants a single result.
export async function getCustomersByPhoneHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const customers = await customerService.getCustomersByPhone(
    tenantId,
    req.params.phone,
    {
      tenantId,
      role: req.user!.role,
      locationIds: req.user!.locationIds ?? [],
    },
  );

  res.status(StatusCodes.OK).json({
    message: "Customers found successfully",
    data: customers,
    success: true,
  });
}

export async function getCustomerByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const customer = await customerService.getCustomerById(
    tenantId,
    req.params.id,
    {
      tenantId,
      role: req.user!.role,
      locationIds: req.user!.locationIds ?? [],
    },
  );

  res.status(StatusCodes.OK).json({
    message: "Customer found successfully",
    data: customer,
    success: true,
  });
}

export async function updateCustomerHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const customer = await customerService.updateCustomer(
    tenantId,
    req.params.id,
    req.body as UpdateCustomerDTO,
  );

  res.status(StatusCodes.OK).json({
    message: "Customer updated successfully",
    data: customer,
    success: true,
  });
}

export async function deleteCustomerHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  await customerService.deleteCustomer(tenantId, req.params.id);

  res.status(StatusCodes.OK).json({
    message: "Customer deleted successfully",
    data: null,
    success: true,
  });
}

// NEW - superadmin-only (the route enforces it): make a customer VIP / non-VIP / auto.
export async function setCustomerVipHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const { mode } = req.body as SetCustomerVipDTO;
  const data = await vipService.setMode(
    { tenantId, userId: req.user!.id, role: req.user!.role },
    req.params.id,
    mode,
  );
  res.status(StatusCodes.OK).json({
    message: `Customer VIP set to ${mode}`,
    data,
    success: true,
  });
}
