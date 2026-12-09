import express from "express";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { requirePermission } from "../../middlewares/requirePermission.middleware";
import { validateRequestBody, validateQueryParams } from "../../validators";
import permissionsService from "../../services/permissions.service";
import {
  ForbiddenError,
  UnauthorizedError,
} from "../../utils/errors/app.error";
import {
  refundBalanceSchema,
  refundSettingsSchema,
  refundListQuerySchema,
  conversionInputSchema,
  conversionRateSchema,
  conversionReverseSchema,
  conversionListQuerySchema,
} from "../../dto/cardMoney.dto";
import {
  getConversionContextHandler,
  previewConversionHandler,
  convertHandler,
  reverseConversionHandler,
  listConversionsHandler,
  getConversionRatesHandler,
  setConversionRateHandler,
  removeConversionBranchRateHandler,
} from "../../controllers/cardConversion.controller";
import {
  getRefundContextHandler,
  refundBalanceHandler,
  listRefundsHandler,
  getRefundHandler,
  getRefundSettingsHandler,
  setRefundSettingsHandler,
  removeRefundBranchOverrideHandler,
} from "../../controllers/cardRefund.controller";

/** Allows the request when the person has ANY of the given permissions (owner always). */
function requireAnyPermission(...keys: string[]) {
  return async (req: any, _res: any, next: any) => {
    const tenantId = req.user?.tenantId;
    const role = req.user?.role;
    if (!tenantId || !role)
      throw new UnauthorizedError("No tenant/role context on this request");
    if (role === "tenant_super_admin") return next();
    const { permissions } = await permissionsService.getMyPermissions(
      tenantId,
      role,
      req.user?.id,
    );
    if (!keys.some((k) => permissions.includes(k))) {
      throw new ForbiddenError(`Your role needs one of: ${keys.join(", ")}`);
    }
    next();
  };
}

/**
 * Card money tools: balance refunds (this file) and ticket / bonus / main
 * conversions. Mounted at /card-money - a brand-new prefix, so none of the
 * existing /cards routes are touched.
 */
const cardMoneyRouter = express.Router();
cardMoneyRouter.use(authenticate);

// ───────────── Refunds ─────────────
cardMoneyRouter.get(
  "/refund/context",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("cards.refund"),
  getRefundContextHandler,
);
cardMoneyRouter.post(
  "/refund/:cardId",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("cards.refund"),
  validateRequestBody(refundBalanceSchema),
  refundBalanceHandler,
);
// The refund list is also what the EOD "Reversals & Refunds" tile opens, so people
// who can view EOD may read it (read-only) even without the refund permission.
cardMoneyRouter.get(
  "/refunds",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requireAnyPermission("cards.refund", "eod.view"),
  validateQueryParams(refundListQuerySchema),
  listRefundsHandler,
);
cardMoneyRouter.get(
  "/refunds/:id",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requireAnyPermission("cards.refund", "eod.view"),
  getRefundHandler,
);
// Receipt for ONE refund / pay-back. Anyone who can reach the till may reprint
// a receipt (the service still limits it to their own tenant and branch).
cardMoneyRouter.get(
  "/receipt/:id",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  getRefundHandler,
);
cardMoneyRouter.get(
  "/refund-settings",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("cards.refund"),
  getRefundSettingsHandler,
);
cardMoneyRouter.put(
  "/refund-settings",
  authorize("tenant_super_admin"),
  validateRequestBody(refundSettingsSchema),
  setRefundSettingsHandler,
);
cardMoneyRouter.delete(
  "/refund-settings/:locationId",
  authorize("tenant_super_admin"),
  removeRefundBranchOverrideHandler,
);

// ───────────── Conversions (ticket / bonus / main) ─────────────
const allRoles = authorize("tenant_super_admin", "location_admin", "cashier");
cardMoneyRouter.get(
  "/conversion/context",
  allRoles,
  requirePermission("conversion.execute"),
  getConversionContextHandler,
);
cardMoneyRouter.post(
  "/conversion/preview/:cardId",
  allRoles,
  requirePermission("conversion.execute"),
  validateRequestBody(conversionInputSchema),
  previewConversionHandler,
);
cardMoneyRouter.post(
  "/conversion/execute/:cardId",
  allRoles,
  requirePermission("conversion.execute"),
  validateRequestBody(conversionInputSchema),
  convertHandler,
);
// Undo a same-day conversion: managers and the owner only (never the till).
cardMoneyRouter.post(
  "/conversion/:id/reverse",
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("conversion.execute"),
  validateRequestBody(conversionReverseSchema),
  reverseConversionHandler,
);
cardMoneyRouter.get(
  "/conversions",
  allRoles,
  requirePermission("conversion.execute"),
  validateQueryParams(conversionListQuerySchema),
  listConversionsHandler,
);
// Rates: read = convert OR configure (checked in the handler); write = owner, or
// a manager with conversion.configure for their own branch (checked in the handler).
cardMoneyRouter.get("/conversion/rates", allRoles, getConversionRatesHandler);
cardMoneyRouter.put(
  "/conversion/rates",
  allRoles,
  validateRequestBody(conversionRateSchema),
  setConversionRateHandler,
);
cardMoneyRouter.delete(
  "/conversion/rates/:locationId",
  allRoles,
  removeConversionBranchRateHandler,
);

export default cardMoneyRouter;
