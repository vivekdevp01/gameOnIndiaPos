import { Request, Response, NextFunction } from "express";
import Tenant from "../db/models/tenant";
import { BadRequestError } from "../utils/errors/app.error";

export async function resolveCustomerTenant(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const slug = process.env.DEFAULT_CUSTOMER_TENANT_SLUG;
    if (!slug) {
      throw new BadRequestError(
        "DEFAULT_CUSTOMER_TENANT_SLUG is not configured on the server",
      );
    }
    const tenant = await Tenant.findOne({ where: { slug } });
    if (!tenant) {
      throw new BadRequestError(`No tenant found with slug "${slug}"`);
    }
    (req as any).tenantId = tenant.id;
    next();
  } catch (err) {
    next(err);
  }
}
