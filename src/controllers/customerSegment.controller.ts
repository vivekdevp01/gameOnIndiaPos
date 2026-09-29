import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import customerSegmentService, {
  SegmentKey,
  CustomFilter,
} from "../services/customerSegment.service";
import { UnauthorizedError, BadRequestError } from "../utils/errors/app.error";

function requireCreatorContext(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId)
    throw new UnauthorizedError("No tenant context on this request");
  return {
    tenantId,
    role: req.user!.role,
    scopeLevel: req.user!.scopeLevel,
    locationIds: req.user!.locationIds,
  };
}

const VALID_SEGMENTS: SegmentKey[] = [
  "inactive_30",
  "inactive_60",
  "inactive_90",
  "vip_inactive",
  "single_visit",
  "new_this_month",
  "birthday_this_month",
  "top_spender_month",
  "top_spender_lifetime",
  "frequent_visitor",
  "dormant_balance",
  "at_risk",
];

export async function getSegmentCountsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const locationId =
    typeof req.query.locationId === "string" ? req.query.locationId : undefined;
  const result = await customerSegmentService.getCounts(creator, locationId);
  res.status(StatusCodes.OK).json({
    message: "Segment counts retrieved",
    data: result,
    success: true,
  });
}

export async function listSegmentCustomersHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const segment = req.params.segment as SegmentKey;
  if (!VALID_SEGMENTS.includes(segment)) {
    throw new BadRequestError(`Unknown segment "${segment}"`);
  }
  const locationId =
    typeof req.query.locationId === "string" ? req.query.locationId : undefined;
  const page = req.query.page ? Number(req.query.page) : undefined;
  const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;

  const result = await customerSegmentService.listSegment(creator, segment, {
    locationId,
    page,
    pageSize,
  });

  res.status(StatusCodes.OK).json({
    message: "Segment customers retrieved",
    data: result.customers,
    pagination: result.pagination,
    label: result.label,
    success: true,
  });
}

// NEW - the custom-filter-builder endpoint. Body carries any
// combination of thresholds; nothing here is hardcoded to a fixed
// segment, so new filtering needs in the future don't require a new
// endpoint.
export async function listCustomSegmentHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const {
    minSpend,
    maxSpend,
    minDaysInactive,
    maxDaysInactive,
    minPurchaseCount,
    maxPurchaseCount,
    isVip,
    hasBalance,
    locationId,
    page,
    pageSize,
  } = req.body;

  const filter: CustomFilter = {
    minSpend: minSpend !== undefined ? Number(minSpend) : undefined,
    maxSpend: maxSpend !== undefined ? Number(maxSpend) : undefined,
    minDaysInactive:
      minDaysInactive !== undefined ? Number(minDaysInactive) : undefined,
    maxDaysInactive:
      maxDaysInactive !== undefined ? Number(maxDaysInactive) : undefined,
    minPurchaseCount:
      minPurchaseCount !== undefined ? Number(minPurchaseCount) : undefined,
    maxPurchaseCount:
      maxPurchaseCount !== undefined ? Number(maxPurchaseCount) : undefined,
    isVip: typeof isVip === "boolean" ? isVip : undefined,
    hasBalance: typeof hasBalance === "boolean" ? hasBalance : undefined,
    locationId: typeof locationId === "string" ? locationId : undefined,
  };

  const result = await customerSegmentService.listCustom(creator, filter, {
    page: page ? Number(page) : undefined,
    pageSize: pageSize ? Number(pageSize) : undefined,
  });

  res.status(StatusCodes.OK).json({
    message: "Custom segment retrieved",
    data: result.customers,
    pagination: result.pagination,
    label: result.label,
    success: true,
  });
}
