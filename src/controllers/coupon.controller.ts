// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import couponService from "../services/coupon.service";
// // import {
// //   CreateCouponDTO,
// //   UpdateCouponDTO,
// //   ValidateCouponDTO,
// // } from "../dto/coupon.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // function requireTenantContext(req: Request) {
// //   const tenantId = req.user?.tenantId;
// //   if (!tenantId)
// //     throw new UnauthorizedError("No tenant context on this request");
// //   return { tenantId, userId: req.user!.id };
// // }

// // export async function createCouponHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireTenantContext(req);
// //   const coupon = await couponService.createCoupon(
// //     creator,
// //     req.body as CreateCouponDTO,
// //   );
// //   res.status(StatusCodes.CREATED).json(coupon);
// // }

// // export async function listCouponsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { tenantId } = requireTenantContext(req);
// //   const coupons = await couponService.listCoupons(tenantId);
// //   res.status(StatusCodes.OK).json(coupons);
// // }

// // export async function getCouponByIdHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { tenantId } = requireTenantContext(req);
// //   const coupon = await couponService.getCouponById(tenantId, req.params.id);
// //   res.status(StatusCodes.OK).json(coupon);
// // }

// // export async function updateCouponHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { tenantId } = requireTenantContext(req);
// //   const coupon = await couponService.updateCoupon(
// //     tenantId,
// //     req.params.id,
// //     req.body as UpdateCouponDTO,
// //   );
// //   res.status(StatusCodes.OK).json(coupon);
// // }

// // export async function deleteCouponHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { tenantId } = requireTenantContext(req);
// //   await couponService.deleteCoupon(tenantId, req.params.id);
// //   res.status(StatusCodes.OK).json({ success: true });
// // }

// // // NEW
// // export async function validateCouponHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { tenantId } = requireTenantContext(req);
// //   const result = await couponService.validateCoupon(
// //     tenantId,
// //     req.body as ValidateCouponDTO,
// //   );
// //   res.status(StatusCodes.OK).json(result);
// // }

// // // NEW - called by RechargeModal right after a recharge succeeds, if a
// // // coupon was applied. Best-effort, not part of the recharge transaction.
// // export async function recordCouponUsageHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { tenantId } = requireTenantContext(req);
// //   await couponService.recordUsage(tenantId, req.params.id);
// //   res.status(StatusCodes.OK).json({ success: true });
// // }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import couponService from "../services/coupon.service";
// import {
//   CreateCouponDTO,
//   UpdateCouponDTO,
//   ValidateCouponDTO,
//   RecordCouponUsageDTO,
// } from "../dto/coupon.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// function requireTenantContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId)
//     throw new UnauthorizedError("No tenant context on this request");
//   return { tenantId, userId: req.user!.id };
// }

// export async function createCouponHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireTenantContext(req);
//   const coupon = await couponService.createCoupon(
//     creator,
//     req.body as CreateCouponDTO,
//   );
//   res.status(StatusCodes.CREATED).json(coupon);
// }

// export async function listCouponsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId } = requireTenantContext(req);
//   const coupons = await couponService.listCoupons(tenantId);
//   res.status(StatusCodes.OK).json(coupons);
// }

// export async function getCouponByIdHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId } = requireTenantContext(req);
//   const coupon = await couponService.getCouponById(tenantId, req.params.id);
//   res.status(StatusCodes.OK).json(coupon);
// }

// export async function updateCouponHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId } = requireTenantContext(req);
//   const coupon = await couponService.updateCoupon(
//     tenantId,
//     req.params.id,
//     req.body as UpdateCouponDTO,
//   );
//   res.status(StatusCodes.OK).json(coupon);
// }

// export async function deleteCouponHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId } = requireTenantContext(req);
//   await couponService.deleteCoupon(tenantId, req.params.id);
//   res.status(StatusCodes.OK).json({ success: true });
// }

// export async function validateCouponHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId } = requireTenantContext(req);
//   const result = await couponService.validateCoupon(
//     tenantId,
//     req.body as ValidateCouponDTO,
//   );
//   res.status(StatusCodes.OK).json(result);
// }

// // UPDATED - now passes the request body through, since recording usage
// // requires a customerId (and optionally a cardId) to actually attribute
// // the redemption, not just bump an anonymous counter.
// export async function recordCouponUsageHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId } = requireTenantContext(req);
//   await couponService.recordUsage(
//     tenantId,
//     req.params.id,
//     req.body as RecordCouponUsageDTO,
//   );
//   res.status(StatusCodes.OK).json({ success: true });
// }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import couponService from "../services/coupon.service";
// import {
//   CreateCouponDTO,
//   UpdateCouponDTO,
//   ValidateCouponDTO,
// } from "../dto/coupon.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// function requireTenantContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId)
//     throw new UnauthorizedError("No tenant context on this request");
//   return { tenantId, userId: req.user!.id };
// }

// export async function createCouponHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireTenantContext(req);
//   const coupon = await couponService.createCoupon(
//     creator,
//     req.body as CreateCouponDTO,
//   );
//   res.status(StatusCodes.CREATED).json(coupon);
// }

// export async function listCouponsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId } = requireTenantContext(req);
//   const coupons = await couponService.listCoupons(tenantId);
//   res.status(StatusCodes.OK).json(coupons);
// }

// export async function getCouponByIdHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId } = requireTenantContext(req);
//   const coupon = await couponService.getCouponById(tenantId, req.params.id);
//   res.status(StatusCodes.OK).json(coupon);
// }

// export async function updateCouponHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId } = requireTenantContext(req);
//   const coupon = await couponService.updateCoupon(
//     tenantId,
//     req.params.id,
//     req.body as UpdateCouponDTO,
//   );
//   res.status(StatusCodes.OK).json(coupon);
// }

// export async function deleteCouponHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId } = requireTenantContext(req);
//   await couponService.deleteCoupon(tenantId, req.params.id);
//   res.status(StatusCodes.OK).json({ success: true });
// }

// // NEW
// export async function validateCouponHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId } = requireTenantContext(req);
//   const result = await couponService.validateCoupon(
//     tenantId,
//     req.body as ValidateCouponDTO,
//   );
//   res.status(StatusCodes.OK).json(result);
// }

// // NEW - called by RechargeModal right after a recharge succeeds, if a
// // coupon was applied. Best-effort, not part of the recharge transaction.
// export async function recordCouponUsageHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId } = requireTenantContext(req);
//   await couponService.recordUsage(tenantId, req.params.id);
//   res.status(StatusCodes.OK).json({ success: true });
// }

import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import couponService from "../services/coupon.service";
import {
  CreateCouponDTO,
  UpdateCouponDTO,
  ValidateCouponDTO,
  RecordCouponUsageDTO,
} from "../dto/coupon.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

function requireTenantContext(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId)
    throw new UnauthorizedError("No tenant context on this request");
  return { tenantId, userId: req.user!.id };
}

export async function createCouponHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireTenantContext(req);
  const coupon = await couponService.createCoupon(
    creator,
    req.body as CreateCouponDTO,
  );
  res.status(StatusCodes.CREATED).json(coupon);
}

// FIXED - this used to return the raw array directly
// (res.json(coupons)), not the standard { message, data, success }
// envelope every other handler in this codebase uses. That's why the
// frontend's response interceptor never touched this response at all
// - it only unwraps bodies shaped like { data, success }. Bringing
// this in line with the standard shape is what actually lets
// pagination reach the frontend - res.data still ends up being the
// coupon array either way (just via the interceptor's unwrapping now
// instead of no wrapping at all), so this doesn't change what
// existing callers already receive.
export async function listCouponsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const { tenantId } = requireTenantContext(req);
  const page = req.query.page ? Number(req.query.page) : undefined;
  const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
  const result = await couponService.listCoupons(tenantId, page, pageSize);
  res.status(StatusCodes.OK).json({
    message: "Coupons retrieved successfully",
    data: result.coupons,
    pagination: result.pagination,
    success: true,
  });
}

export async function getCouponByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const { tenantId } = requireTenantContext(req);
  const coupon = await couponService.getCouponById(tenantId, req.params.id);
  res.status(StatusCodes.OK).json(coupon);
}

export async function updateCouponHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const { tenantId } = requireTenantContext(req);
  const coupon = await couponService.updateCoupon(
    tenantId,
    req.params.id,
    req.body as UpdateCouponDTO,
  );
  res.status(StatusCodes.OK).json(coupon);
}

export async function deleteCouponHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const { tenantId } = requireTenantContext(req);
  await couponService.deleteCoupon(tenantId, req.params.id);
  res.status(StatusCodes.OK).json({ success: true });
}

export async function validateCouponHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const { tenantId } = requireTenantContext(req);
  const result = await couponService.validateCoupon(
    tenantId,
    req.body as ValidateCouponDTO,
  );
  res.status(StatusCodes.OK).json(result);
}

// UPDATED - now passes the request body through, since recording usage
// requires a customerId (and optionally a cardId) to actually attribute
// the redemption, not just bump an anonymous counter.
export async function recordCouponUsageHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const { tenantId } = requireTenantContext(req);
  await couponService.recordUsage(
    tenantId,
    req.params.id,
    req.body as RecordCouponUsageDTO,
  );
  res.status(StatusCodes.OK).json({ success: true });
}
