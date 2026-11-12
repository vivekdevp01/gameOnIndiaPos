// // import express from "express";
// // import {
// //   getBalancesHandler,
// //   initializeDrawerHandler,
// //   transferToPettyHandler,
// //   manualAdjustmentHandler,
// //   getOrOpenTodayHandler,
// //   closeDayHandler,
// //   reopenDayHandler,
// //   listLedgerHandler,
// //   getDailySummaryHandler,
// //   getRangeReportHandler,
// // } from "../../controllers/cashDrawer.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const cashDrawerRouter = express.Router();
// // cashDrawerRouter.use(authenticate);
// // cashDrawerRouter.use(authorize("tenant_super_admin", "location_admin"));

// // cashDrawerRouter.get("/:locationId/balances", getBalancesHandler);
// // cashDrawerRouter.get("/:locationId/today", getOrOpenTodayHandler);
// // cashDrawerRouter.get("/:locationId/summary", getDailySummaryHandler);
// // cashDrawerRouter.get("/report", getRangeReportHandler);
// // cashDrawerRouter.get("/", listLedgerHandler);

// // cashDrawerRouter.post("/initialize", initializeDrawerHandler);
// // cashDrawerRouter.post("/transfer", transferToPettyHandler);
// // cashDrawerRouter.post("/close-day", closeDayHandler);
// // // NEW - reopening is inherently a correction action, restricted to
// // // super admin at the route level too (service already enforces this,
// // // this is defense in depth).
// // cashDrawerRouter.post(
// //   "/reopen-day",
// //   authorize("tenant_super_admin"),
// //   reopenDayHandler,
// // );
// // cashDrawerRouter.post(
// //   "/adjustment",
// //   authorize("tenant_super_admin"),
// //   manualAdjustmentHandler,
// // );

// // export default cashDrawerRouter;
// import express from "express";
// import {
//   getBalancesHandler,
//   initializeDrawerHandler,
//   transferToPettyHandler,
//   manualAdjustmentHandler,
//   getOrOpenTodayHandler,
//   closeDayHandler,
//   reopenDayHandler,
//   recalculateDayOpeningHandler,
//   listLedgerHandler,
//   getDailySummaryHandler,
//   getRangeReportHandler,
// } from "../../controllers/cashDrawer.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const cashDrawerRouter = express.Router();
// cashDrawerRouter.use(authenticate);
// cashDrawerRouter.use(authorize("tenant_super_admin", "location_admin"));

// cashDrawerRouter.get("/:locationId/balances", getBalancesHandler);
// cashDrawerRouter.get("/:locationId/today", getOrOpenTodayHandler);
// cashDrawerRouter.get("/:locationId/summary", getDailySummaryHandler);
// cashDrawerRouter.get("/report", getRangeReportHandler);
// cashDrawerRouter.get("/", listLedgerHandler);

// cashDrawerRouter.post("/initialize", initializeDrawerHandler);
// cashDrawerRouter.post("/transfer", transferToPettyHandler);
// cashDrawerRouter.post("/close-day", closeDayHandler);
// cashDrawerRouter.post(
//   "/reopen-day",
//   authorize("tenant_super_admin"),
//   reopenDayHandler,
// );
// cashDrawerRouter.post(
//   "/adjustment",
//   authorize("tenant_super_admin"),
//   manualAdjustmentHandler,
// );
// // NEW - super-admin-only correction tool for a day's opening
// // balance. Restricted at the route level too (service already
// // enforces this), same defense-in-depth pattern as reopen-day and
// // adjustment above.
// cashDrawerRouter.post(
//   "/recalculate-opening",
//   authorize("tenant_super_admin"),
//   recalculateDayOpeningHandler,
// );

// export default cashDrawerRouter;
// import express from "express";
// import {
//   getBalancesHandler,
//   initializeDrawerHandler,
//   transferToPettyHandler,
//   manualAdjustmentHandler,
//   getOrOpenTodayHandler,
//   closeDayHandler,
//   reopenDayHandler,
//   listLedgerHandler,
//   getDailySummaryHandler,
//   getRangeReportHandler,
// } from "../../controllers/cashDrawer.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const cashDrawerRouter = express.Router();
// cashDrawerRouter.use(authenticate);
// cashDrawerRouter.use(authorize("tenant_super_admin", "location_admin"));

// cashDrawerRouter.get("/:locationId/balances", getBalancesHandler);
// cashDrawerRouter.get("/:locationId/today", getOrOpenTodayHandler);
// cashDrawerRouter.get("/:locationId/summary", getDailySummaryHandler);
// cashDrawerRouter.get("/report", getRangeReportHandler);
// cashDrawerRouter.get("/", listLedgerHandler);

// cashDrawerRouter.post("/initialize", initializeDrawerHandler);
// cashDrawerRouter.post("/transfer", transferToPettyHandler);
// cashDrawerRouter.post("/close-day", closeDayHandler);
// // NEW - reopening is inherently a correction action, restricted to
// // super admin at the route level too (service already enforces this,
// // this is defense in depth).
// cashDrawerRouter.post(
//   "/reopen-day",
//   authorize("tenant_super_admin"),
//   reopenDayHandler,
// );
// cashDrawerRouter.post(
//   "/adjustment",
//   authorize("tenant_super_admin"),
//   manualAdjustmentHandler,
// );

// export default cashDrawerRouter;
import express from "express";
import {
  getBalancesHandler,
  initializeDrawerHandler,
  transferToPettyHandler,
  manualAdjustmentHandler,
  getOrOpenTodayHandler,
  closeDayHandler,
  reopenDayHandler,
  recalculateDayOpeningHandler,
  listLedgerHandler,
  getDailySummaryHandler,
  getRangeReportHandler,
} from "../../controllers/cashDrawer.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";

const cashDrawerRouter = express.Router();
cashDrawerRouter.use(authenticate);
cashDrawerRouter.use(authorize("tenant_super_admin", "location_admin"));

cashDrawerRouter.get("/:locationId/balances", getBalancesHandler);
cashDrawerRouter.get("/:locationId/today", getOrOpenTodayHandler);
cashDrawerRouter.get("/:locationId/summary", getDailySummaryHandler);
cashDrawerRouter.get("/report", getRangeReportHandler);
cashDrawerRouter.get("/", listLedgerHandler);

cashDrawerRouter.post("/initialize", initializeDrawerHandler);
cashDrawerRouter.post("/transfer", transferToPettyHandler);
cashDrawerRouter.post("/close-day", closeDayHandler);
cashDrawerRouter.post(
  "/reopen-day",
  authorize("tenant_super_admin"),
  auditMoney({
    entityType: "money.drawer",
    action: "update",
    describe: ({ body }) => ({
      summary: "Reopened a closed cash-drawer day",
      reason: body.reason || null,
      locationId: body.locationId,
    }),
  }),
  reopenDayHandler,
);
cashDrawerRouter.post(
  "/adjustment",
  authorize("tenant_super_admin"),
  auditMoney({
    entityType: "money.drawer",
    action: "update",
    describe: ({ body }) => ({
      summary: `Manual cash-drawer adjustment (${body.account}) of Rs ${body.amount}`,
      amount: Number(body.amount),
      reason: body.reason || null,
      locationId: body.locationId,
    }),
  }),
  manualAdjustmentHandler,
);
// NEW - super-admin-only correction tool for a day's opening
// balance. Restricted at the route level too (service already
// enforces this), same defense-in-depth pattern as reopen-day and
// adjustment above.
cashDrawerRouter.post(
  "/recalculate-opening",
  authorize("tenant_super_admin"),
  recalculateDayOpeningHandler,
);

export default cashDrawerRouter;
