import express from "express";
import {
  searchAnyCardHandler,
  previewMergeHandler,
  mergeByRfidHandler,
  previewMergeIntoNewHandler,
  mergeIntoNewHandler,
  replaceFaultyCardHandler,
  bulkRebootHandler,
  bulkCancelRebootHandler,
} from "../../controllers/cardOps.controller";
import { validateRequestBody } from "../../validators";
import {
  mergePreviewSchema,
  mergeByRfidSchema,
  mergeIntoNewSchema,
  replaceFaultyCardSchema,
  bulkRebootSchema,
  bulkCancelRebootSchema,
} from "../../dto/cardOps.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { requirePermission } from "../../middlewares/requirePermission.middleware";
import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";

/** mounted at /api/v1/card-ops */
const cardOpsRouter = express.Router();
cardOpsRouter.use(authenticate);

// Find ANY card (customer / party / master...) without tapping. Read-only.
cardOpsRouter.get(
  "/search",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  searchAnyCardHandler,
);

// Merge: same permission the existing POST /cards/merge uses ("cards.manage").
cardOpsRouter.post(
  "/merge/preview",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("cards.manage"),
  validateRequestBody(mergePreviewSchema),
  previewMergeHandler,
);
cardOpsRouter.post(
  "/merge",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("cards.manage"),
  validateRequestBody(mergeByRfidSchema),
  auditMoney({
    entityType: "money.merge",
    action: "update",
    describe: ({ body }) => ({
      summary: `Merged ${(body.sourceRfids || []).length} card(s) into ${body.targetRfid}`,
      reason: body.reason || null,
      entityId: null,
      extra: { targetRfid: body.targetRfid, sourceRfids: body.sourceRfids },
    }),
  }),
  mergeByRfidHandler,
);

// Merge several cards into a NEW blank card = a reissue, so the reissue fee applies.
cardOpsRouter.post(
  "/merge-into-new/preview",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("cards.manage"),
  validateRequestBody(mergeIntoNewSchema),
  previewMergeIntoNewHandler,
);
cardOpsRouter.post(
  "/merge-into-new",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("cards.manage"),
  validateRequestBody(mergeIntoNewSchema),
  auditMoney({
    entityType: "money.merge",
    action: "update",
    describe: ({ body }) => ({
      summary: `Merged ${(body.cardRfids || []).length} card(s) into NEW card ${body.newRfid}`,
      reason: body.waiveFee ? body.waiveReason || null : body.reason || null,
      entityId: null,
      extra: {
        newRfid: body.newRfid,
        cardRfids: body.cardRfids,
        waiveFee: !!body.waiveFee,
      },
    }),
  }),
  mergeIntoNewHandler,
);

// Replace a faulty party/game card. Manager / owner only.
cardOpsRouter.post(
  "/replace-faulty",
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("cards.manage"),
  validateRequestBody(replaceFaultyCardSchema),
  replaceFaultyCardHandler,
);

// Bulk reader restart - same permission as the single restart.
cardOpsRouter.post(
  "/devices/reboot",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("devices.manage"),
  validateRequestBody(bulkRebootSchema),
  bulkRebootHandler,
);
cardOpsRouter.post(
  "/devices/reboot/cancel",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("devices.manage"),
  validateRequestBody(bulkCancelRebootSchema),
  bulkCancelRebootHandler,
);

export default cardOpsRouter;
