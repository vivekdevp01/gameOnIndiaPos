import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import customerService from "../services/customer.service";
import { CreateCustomerDTO, UpdateCustomerDTO } from "../dto/customer.dto";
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

  const customers = await customerService.searchCustomers(
    tenantId,
    query.trim(),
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
  );

  res.status(StatusCodes.OK).json({
    message: "Customer found successfully",
    data: customer,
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
