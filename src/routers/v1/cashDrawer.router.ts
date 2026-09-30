import express from "express";
import {
  getBalancesHandler,
  initializeDrawerHandler,
  transferToPettyHandler,
  manualAdjustmentHandler,
  getOrOpenTodayHandler,
  closeDayHandler,
  listLedgerHandler,
  getDailySummaryHandler,
  getRangeReportHandler,
} from "../../controllers/cashDrawer.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const cashDrawerRouter = express.Router();
cashDrawerRouter.use(authenticate);
cashDrawerRouter.use(authorize("tenant_super_admin", "location_admin"));

/**
 * @openapi
 * /cash-drawer/{locationId}/balances:
 *   get:
 *     summary: Get a branch's current main/petty cash balances
 *     tags: [CashDrawer]
 *     security:
 *       - bearerAuth: []
 */
cashDrawerRouter.get("/:locationId/balances", getBalancesHandler);

/**
 * @openapi
 * /cash-drawer/{locationId}/today:
 *   get:
 *     summary: Get (or auto-open) today's drawer-day record for a branch
 *     tags: [CashDrawer]
 *     security:
 *       - bearerAuth: []
 */
cashDrawerRouter.get("/:locationId/today", getOrOpenTodayHandler);

/**
 * @openapi
 * /cash-drawer/{locationId}/summary:
 *   get:
 *     summary: Get a single day's cash drawer summary
 *     tags: [CashDrawer]
 *     security:
 *       - bearerAuth: []
 */
cashDrawerRouter.get("/:locationId/summary", getDailySummaryHandler);

/**
 * @openapi
 * /cash-drawer/report:
 *   get:
 *     summary: Date-range cash drawer report (summary + daily breakdown)
 *     tags: [CashDrawer]
 *     security:
 *       - bearerAuth: []
 */
cashDrawerRouter.get("/report", getRangeReportHandler);

/**
 * @openapi
 * /cash-drawer:
 *   get:
 *     summary: List cash drawer ledger entries, paginated and filterable
 *     tags: [CashDrawer]
 *     security:
 *       - bearerAuth: []
 */
cashDrawerRouter.get("/", listLedgerHandler);

/**
 * @openapi
 * /cash-drawer/initialize:
 *   post:
 *     summary: One-time setup of a branch's opening cash balances (super admin only)
 *     tags: [CashDrawer]
 *     security:
 *       - bearerAuth: []
 */
cashDrawerRouter.post("/initialize", initializeDrawerHandler);

/**
 * @openapi
 * /cash-drawer/transfer:
 *   post:
 *     summary: Transfer money from main cash to petty cash
 *     tags: [CashDrawer]
 *     security:
 *       - bearerAuth: []
 */
cashDrawerRouter.post("/transfer", transferToPettyHandler);

/**
 * @openapi
 * /cash-drawer/close-day:
 *   post:
 *     summary: Close and reconcile today's drawer (physical cash count vs system)
 *     tags: [CashDrawer]
 *     security:
 *       - bearerAuth: []
 */
cashDrawerRouter.post("/close-day", closeDayHandler);

/**
 * @openapi
 * /cash-drawer/adjustment:
 *   post:
 *     summary: Manual cash balance correction (super admin only, reason required)
 *     tags: [CashDrawer]
 *     security:
 *       - bearerAuth: []
 */
// Manual adjustment is inherently a higher-risk action - the service
// layer already restricts it to tenant_super_admin, but the route
// itself is doubly gated here for defense in depth.
cashDrawerRouter.post(
  "/adjustment",
  authorize("tenant_super_admin"),
  manualAdjustmentHandler,
);

export default cashDrawerRouter;
