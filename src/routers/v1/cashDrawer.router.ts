// // // // // export default cashDrawerRouter;
// // // // import express from "express";
// // // // import {
// // // //   getBalancesHandler,
// // // //   initializeDrawerHandler,
// // // //   transferToPettyHandler,
// // // //   manualAdjustmentHandler,
// // // //   getOrOpenTodayHandler,
// // // //   closeDayHandler,
// // // //   reopenDayHandler,
// // // //   recalculateDayOpeningHandler,
// // // //   listLedgerHandler,
// // // //   getDailySummaryHandler,
// // // //   getRangeReportHandler,
// // // // } from "../../controllers/cashDrawer.controller";
// // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // import { authorize } from "../../middlewares/authorize.middleware";
// // // // import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";

// // // // const cashDrawerRouter = express.Router();
// // // // cashDrawerRouter.use(authenticate);
// // // // cashDrawerRouter.use(authorize("tenant_super_admin", "location_admin"));

// // // // cashDrawerRouter.get("/:locationId/balances", getBalancesHandler);
// // // // cashDrawerRouter.get("/:locationId/today", getOrOpenTodayHandler);
// // // // cashDrawerRouter.get("/:locationId/summary", getDailySummaryHandler);
// // // // cashDrawerRouter.get("/report", getRangeReportHandler);
// // // // cashDrawerRouter.get("/", listLedgerHandler);

// // // // cashDrawerRouter.post("/initialize", initializeDrawerHandler);
// // // // cashDrawerRouter.post("/transfer", transferToPettyHandler);
// // // // cashDrawerRouter.post("/close-day", closeDayHandler);
// // // // cashDrawerRouter.post(
// // // //   "/reopen-day",
// // // //   authorize("tenant_super_admin"),
// // // //   auditMoney({
// // // //     entityType: "money.drawer",
// // // //     action: "update",
// // // //     describe: ({ body }) => ({
// // // //       summary: "Reopened a closed cash-drawer day",
// // // //       reason: body.reason || null,
// // // //       locationId: body.locationId,
// // // //     }),
// // // //   }),
// // // //   reopenDayHandler,
// // // // );
// // // // cashDrawerRouter.post(
// // // //   "/adjustment",
// // // //   authorize("tenant_super_admin"),
// // // //   auditMoney({
// // // //     entityType: "money.drawer",
// // // //     action: "update",
// // // //     describe: ({ body }) => ({
// // // //       summary: `Manual cash-drawer adjustment (${body.account}) of Rs ${body.amount}`,
// // // //       amount: Number(body.amount),
// // // //       reason: body.reason || null,
// // // //       locationId: body.locationId,
// // // //     }),
// // // //   }),
// // // //   manualAdjustmentHandler,
// // // // );
// // // // // NEW - super-admin-only correction tool for a day's opening
// // // // // balance. Restricted at the route level too (service already
// // // // // enforces this), same defense-in-depth pattern as reopen-day and
// // // // // adjustment above.
// // // // cashDrawerRouter.post(
// // // //   "/recalculate-opening",
// // // //   authorize("tenant_super_admin"),
// // // //   recalculateDayOpeningHandler,
// // // // );

// // // // export default cashDrawerRouter;

// // // // export default cashDrawerRouter;
// // // import express from "express";
// // // import {
// // //   getBalancesHandler,
// // //   initializeDrawerHandler,
// // //   transferToPettyHandler,
// // //   manualAdjustmentHandler,
// // //   getOrOpenTodayHandler,
// // //   closeDayHandler,
// // //   reopenDayHandler,
// // //   recalculateDayOpeningHandler,
// // //   listLedgerHandler,
// // //   getDailySummaryHandler,
// // //   getRangeReportHandler,
// // // } from "../../controllers/cashDrawer.controller";
// // // import {
// // //   listHandoversHandler,
// // //   createHandoverHandler,
// // //   receiveHandoverHandler,
// // //   cancelHandoverHandler,
// // // } from "../../controllers/cashHandover.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";
// // // import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";

// // // const cashDrawerRouter = express.Router();
// // // cashDrawerRouter.use(authenticate);
// // // cashDrawerRouter.use(authorize("tenant_super_admin", "location_admin"));

// // // cashDrawerRouter.get("/:locationId/balances", getBalancesHandler);
// // // cashDrawerRouter.get("/:locationId/today", getOrOpenTodayHandler);
// // // cashDrawerRouter.get("/:locationId/summary", getDailySummaryHandler);
// // // cashDrawerRouter.get("/report", getRangeReportHandler);

// // // // Store-to-store cash handover. The service re-checks every rule (who may do
// // // // what, which branch, which permission) - these route guards are the outer layer.
// // // cashDrawerRouter.get("/handovers", listHandoversHandler);
// // // cashDrawerRouter.post(
// // //   "/handovers",
// // //   authorize("tenant_super_admin"),
// // //   createHandoverHandler,
// // // );
// // // cashDrawerRouter.post("/handovers/:id/receive", receiveHandoverHandler);
// // // cashDrawerRouter.post(
// // //   "/handovers/:id/cancel",
// // //   authorize("tenant_super_admin"),
// // //   cancelHandoverHandler,
// // // );
// // // cashDrawerRouter.get("/", listLedgerHandler);

// // // cashDrawerRouter.post("/initialize", initializeDrawerHandler);
// // // cashDrawerRouter.post("/transfer", transferToPettyHandler);
// // // cashDrawerRouter.post("/close-day", closeDayHandler);
// // // cashDrawerRouter.post(
// // //   "/reopen-day",
// // //   authorize("tenant_super_admin"),
// // //   auditMoney({
// // //     entityType: "money.drawer",
// // //     action: "update",
// // //     describe: ({ body }) => ({
// // //       summary: "Reopened a closed cash-drawer day",
// // //       reason: body.reason || null,
// // //       locationId: body.locationId,
// // //     }),
// // //   }),
// // //   reopenDayHandler,
// // // );
// // // cashDrawerRouter.post(
// // //   "/adjustment",
// // //   authorize("tenant_super_admin"),
// // //   auditMoney({
// // //     entityType: "money.drawer",
// // //     action: "update",
// // //     describe: ({ body }) => ({
// // //       summary: `Manual cash-drawer adjustment (${body.account}) of Rs ${body.amount}`,
// // //       amount: Number(body.amount),
// // //       reason: body.reason || null,
// // //       locationId: body.locationId,
// // //     }),
// // //   }),
// // //   manualAdjustmentHandler,
// // // );
// // // // NEW - super-admin-only correction tool for a day's opening
// // // // balance. Restricted at the route level too (service already
// // // // enforces this), same defense-in-depth pattern as reopen-day and
// // // // adjustment above.
// // // cashDrawerRouter.post(
// // //   "/recalculate-opening",
// // //   authorize("tenant_super_admin"),
// // //   recalculateDayOpeningHandler,
// // // );

// // // export default cashDrawerRouter;

// // // // export default cashDrawerRouter;
// // // import express from "express";
// // // import {
// // //   getBalancesHandler,
// // //   initializeDrawerHandler,
// // //   transferToPettyHandler,
// // //   manualAdjustmentHandler,
// // //   getOrOpenTodayHandler,
// // //   closeDayHandler,
// // //   reopenDayHandler,
// // //   recalculateDayOpeningHandler,
// // //   listLedgerHandler,
// // //   getDailySummaryHandler,
// // //   getRangeReportHandler,
// // // } from "../../controllers/cashDrawer.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";
// // // import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";

// // // const cashDrawerRouter = express.Router();
// // // cashDrawerRouter.use(authenticate);
// // // cashDrawerRouter.use(authorize("tenant_super_admin", "location_admin"));

// // // cashDrawerRouter.get("/:locationId/balances", getBalancesHandler);
// // // cashDrawerRouter.get("/:locationId/today", getOrOpenTodayHandler);
// // // cashDrawerRouter.get("/:locationId/summary", getDailySummaryHandler);
// // // cashDrawerRouter.get("/report", getRangeReportHandler);
// // // cashDrawerRouter.get("/", listLedgerHandler);

// // // cashDrawerRouter.post("/initialize", initializeDrawerHandler);
// // // cashDrawerRouter.post("/transfer", transferToPettyHandler);
// // // cashDrawerRouter.post("/close-day", closeDayHandler);
// // // cashDrawerRouter.post(
// // //   "/reopen-day",
// // //   authorize("tenant_super_admin"),
// // //   auditMoney({
// // //     entityType: "money.drawer",
// // //     action: "update",
// // //     describe: ({ body }) => ({
// // //       summary: "Reopened a closed cash-drawer day",
// // //       reason: body.reason || null,
// // //       locationId: body.locationId,
// // //     }),
// // //   }),
// // //   reopenDayHandler,
// // // );
// // // cashDrawerRouter.post(
// // //   "/adjustment",
// // //   authorize("tenant_super_admin"),
// // //   auditMoney({
// // //     entityType: "money.drawer",
// // //     action: "update",
// // //     describe: ({ body }) => ({
// // //       summary: `Manual cash-drawer adjustment (${body.account}) of Rs ${body.amount}`,
// // //       amount: Number(body.amount),
// // //       reason: body.reason || null,
// // //       locationId: body.locationId,
// // //     }),
// // //   }),
// // //   manualAdjustmentHandler,
// // // );
// // // // NEW - super-admin-only correction tool for a day's opening
// // // // balance. Restricted at the route level too (service already
// // // // enforces this), same defense-in-depth pattern as reopen-day and
// // // // adjustment above.
// // // cashDrawerRouter.post(
// // //   "/recalculate-opening",
// // //   authorize("tenant_super_admin"),
// // //   recalculateDayOpeningHandler,
// // // );

// // // export default cashDrawerRouter;

// // // export default cashDrawerRouter;
// // import express from "express";
// // import {
// //   getBalancesHandler,
// //   initializeDrawerHandler,
// //   transferToPettyHandler,
// //   manualAdjustmentHandler,
// //   getOrOpenTodayHandler,
// //   closeDayHandler,
// //   reopenDayHandler,
// //   recalculateDayOpeningHandler,
// //   listLedgerHandler,
// //   getDailySummaryHandler,
// //   getRangeReportHandler,
// // } from "../../controllers/cashDrawer.controller";
// // import {
// //   listHandoversHandler,
// //   createHandoverHandler,
// //   receiveHandoverHandler,
// //   cancelHandoverHandler,
// // } from "../../controllers/cashHandover.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";
// // import { requirePermission } from "../../middlewares/requirePermission.middleware";
// // import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";

// // const cashDrawerRouter = express.Router();
// // cashDrawerRouter.use(authenticate);
// // cashDrawerRouter.use(authorize("tenant_super_admin", "location_admin"));

// // cashDrawerRouter.get(
// //   "/:locationId/balances",
// //   requirePermission("cash_drawer.view"),
// //   getBalancesHandler,
// // );
// // cashDrawerRouter.get(
// //   "/:locationId/today",
// //   requirePermission("cash_drawer.view"),
// //   getOrOpenTodayHandler,
// // );
// // cashDrawerRouter.get(
// //   "/:locationId/summary",
// //   requirePermission("cash_drawer.view"),
// //   getDailySummaryHandler,
// // );
// // cashDrawerRouter.get(
// //   "/report",
// //   requirePermission("cash_drawer.view"),
// //   getRangeReportHandler,
// // );

// // // Store-to-store cash handover. The service re-checks every rule (who may do
// // // what, which branch, which permission) - these route guards are the outer layer.
// // cashDrawerRouter.get("/handovers", listHandoversHandler);
// // cashDrawerRouter.post(
// //   "/handovers",
// //   authorize("tenant_super_admin"),
// //   createHandoverHandler,
// // );
// // cashDrawerRouter.post("/handovers/:id/receive", receiveHandoverHandler);
// // cashDrawerRouter.post(
// //   "/handovers/:id/cancel",
// //   authorize("tenant_super_admin"),
// //   cancelHandoverHandler,
// // );
// // cashDrawerRouter.get(
// //   "/",
// //   requirePermission("cash_drawer.view"),
// //   listLedgerHandler,
// // );

// // cashDrawerRouter.post(
// //   "/initialize",
// //   requirePermission("cash_drawer.manage"),
// //   initializeDrawerHandler,
// // );
// // cashDrawerRouter.post(
// //   "/transfer",
// //   requirePermission("cash_drawer.manage"),
// //   transferToPettyHandler,
// // );
// // cashDrawerRouter.post(
// //   "/close-day",
// //   requirePermission("cash_drawer.manage"),
// //   closeDayHandler,
// // );
// // cashDrawerRouter.post(
// //   "/reopen-day",
// //   authorize("tenant_super_admin"),
// //   auditMoney({
// //     entityType: "money.drawer",
// //     action: "update",
// //     describe: ({ body }) => ({
// //       summary: "Reopened a closed cash-drawer day",
// //       reason: body.reason || null,
// //       locationId: body.locationId,
// //     }),
// //   }),
// //   reopenDayHandler,
// // );
// // cashDrawerRouter.post(
// //   "/adjustment",
// //   authorize("tenant_super_admin"),
// //   auditMoney({
// //     entityType: "money.drawer",
// //     action: "update",
// //     describe: ({ body }) => ({
// //       summary: `Manual cash-drawer adjustment (${body.account}) of Rs ${body.amount}`,
// //       amount: Number(body.amount),
// //       reason: body.reason || null,
// //       locationId: body.locationId,
// //     }),
// //   }),
// //   manualAdjustmentHandler,
// // );
// // // NEW - super-admin-only correction tool for a day's opening
// // // balance. Restricted at the route level too (service already
// // // enforces this), same defense-in-depth pattern as reopen-day and
// // // adjustment above.
// // cashDrawerRouter.post(
// //   "/recalculate-opening",
// //   authorize("tenant_super_admin"),
// //   recalculateDayOpeningHandler,
// // );

// // export default cashDrawerRouter;

// // // // export default cashDrawerRouter;
// // // import express from "express";
// // // import {
// // //   getBalancesHandler,
// // //   initializeDrawerHandler,
// // //   transferToPettyHandler,
// // //   manualAdjustmentHandler,
// // //   getOrOpenTodayHandler,
// // //   closeDayHandler,
// // //   reopenDayHandler,
// // //   recalculateDayOpeningHandler,
// // //   listLedgerHandler,
// // //   getDailySummaryHandler,
// // //   getRangeReportHandler,
// // // } from "../../controllers/cashDrawer.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";
// // // import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";

// // // const cashDrawerRouter = express.Router();
// // // cashDrawerRouter.use(authenticate);
// // // cashDrawerRouter.use(authorize("tenant_super_admin", "location_admin"));

// // // cashDrawerRouter.get("/:locationId/balances", getBalancesHandler);
// // // cashDrawerRouter.get("/:locationId/today", getOrOpenTodayHandler);
// // // cashDrawerRouter.get("/:locationId/summary", getDailySummaryHandler);
// // // cashDrawerRouter.get("/report", getRangeReportHandler);
// // // cashDrawerRouter.get("/", listLedgerHandler);

// // // cashDrawerRouter.post("/initialize", initializeDrawerHandler);
// // // cashDrawerRouter.post("/transfer", transferToPettyHandler);
// // // cashDrawerRouter.post("/close-day", closeDayHandler);
// // // cashDrawerRouter.post(
// // //   "/reopen-day",
// // //   authorize("tenant_super_admin"),
// // //   auditMoney({
// // //     entityType: "money.drawer",
// // //     action: "update",
// // //     describe: ({ body }) => ({
// // //       summary: "Reopened a closed cash-drawer day",
// // //       reason: body.reason || null,
// // //       locationId: body.locationId,
// // //     }),
// // //   }),
// // //   reopenDayHandler,
// // // );
// // // cashDrawerRouter.post(
// // //   "/adjustment",
// // //   authorize("tenant_super_admin"),
// // //   auditMoney({
// // //     entityType: "money.drawer",
// // //     action: "update",
// // //     describe: ({ body }) => ({
// // //       summary: `Manual cash-drawer adjustment (${body.account}) of Rs ${body.amount}`,
// // //       amount: Number(body.amount),
// // //       reason: body.reason || null,
// // //       locationId: body.locationId,
// // //     }),
// // //   }),
// // //   manualAdjustmentHandler,
// // // );
// // // // NEW - super-admin-only correction tool for a day's opening
// // // // balance. Restricted at the route level too (service already
// // // // enforces this), same defense-in-depth pattern as reopen-day and
// // // // adjustment above.
// // // cashDrawerRouter.post(
// // //   "/recalculate-opening",
// // //   authorize("tenant_super_admin"),
// // //   recalculateDayOpeningHandler,
// // // );

// // // export default cashDrawerRouter;

// // // export default cashDrawerRouter;
// // import express from "express";
// // import {
// //   getBalancesHandler,
// //   initializeDrawerHandler,
// //   transferToPettyHandler,
// //   manualAdjustmentHandler,
// //   getOrOpenTodayHandler,
// //   closeDayHandler,
// //   reopenDayHandler,
// //   recalculateDayOpeningHandler,
// //   listLedgerHandler,
// //   getDailySummaryHandler,
// //   getRangeReportHandler,
// // } from "../../controllers/cashDrawer.controller";
// // import {
// //   listHandoversHandler,
// //   createHandoverHandler,
// //   receiveHandoverHandler,
// //   cancelHandoverHandler,
// // } from "../../controllers/cashHandover.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";
// // import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";

// // const cashDrawerRouter = express.Router();
// // cashDrawerRouter.use(authenticate);
// // cashDrawerRouter.use(authorize("tenant_super_admin", "location_admin"));

// // cashDrawerRouter.get("/:locationId/balances", getBalancesHandler);
// // cashDrawerRouter.get("/:locationId/today", getOrOpenTodayHandler);
// // cashDrawerRouter.get("/:locationId/summary", getDailySummaryHandler);
// // cashDrawerRouter.get("/report", getRangeReportHandler);

// // // Store-to-store cash handover. The service re-checks every rule (who may do
// // // what, which branch, which permission) - these route guards are the outer layer.
// // cashDrawerRouter.get("/handovers", listHandoversHandler);
// // cashDrawerRouter.post(
// //   "/handovers",
// //   authorize("tenant_super_admin"),
// //   createHandoverHandler,
// // );
// // cashDrawerRouter.post("/handovers/:id/receive", receiveHandoverHandler);
// // cashDrawerRouter.post(
// //   "/handovers/:id/cancel",
// //   authorize("tenant_super_admin"),
// //   cancelHandoverHandler,
// // );
// // cashDrawerRouter.get("/", listLedgerHandler);

// // cashDrawerRouter.post("/initialize", initializeDrawerHandler);
// // cashDrawerRouter.post("/transfer", transferToPettyHandler);
// // cashDrawerRouter.post("/close-day", closeDayHandler);
// // cashDrawerRouter.post(
// //   "/reopen-day",
// //   authorize("tenant_super_admin"),
// //   auditMoney({
// //     entityType: "money.drawer",
// //     action: "update",
// //     describe: ({ body }) => ({
// //       summary: "Reopened a closed cash-drawer day",
// //       reason: body.reason || null,
// //       locationId: body.locationId,
// //     }),
// //   }),
// //   reopenDayHandler,
// // );
// // cashDrawerRouter.post(
// //   "/adjustment",
// //   authorize("tenant_super_admin"),
// //   auditMoney({
// //     entityType: "money.drawer",
// //     action: "update",
// //     describe: ({ body }) => ({
// //       summary: `Manual cash-drawer adjustment (${body.account}) of Rs ${body.amount}`,
// //       amount: Number(body.amount),
// //       reason: body.reason || null,
// //       locationId: body.locationId,
// //     }),
// //   }),
// //   manualAdjustmentHandler,
// // );
// // // NEW - super-admin-only correction tool for a day's opening
// // // balance. Restricted at the route level too (service already
// // // enforces this), same defense-in-depth pattern as reopen-day and
// // // adjustment above.
// // cashDrawerRouter.post(
// //   "/recalculate-opening",
// //   authorize("tenant_super_admin"),
// //   recalculateDayOpeningHandler,
// // );

// // export default cashDrawerRouter;

// // // export default cashDrawerRouter;
// // import express from "express";
// // import {
// //   getBalancesHandler,
// //   initializeDrawerHandler,
// //   transferToPettyHandler,
// //   manualAdjustmentHandler,
// //   getOrOpenTodayHandler,
// //   closeDayHandler,
// //   reopenDayHandler,
// //   recalculateDayOpeningHandler,
// //   listLedgerHandler,
// //   getDailySummaryHandler,
// //   getRangeReportHandler,
// // } from "../../controllers/cashDrawer.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";
// // import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";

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
// // cashDrawerRouter.post(
// //   "/reopen-day",
// //   authorize("tenant_super_admin"),
// //   auditMoney({
// //     entityType: "money.drawer",
// //     action: "update",
// //     describe: ({ body }) => ({
// //       summary: "Reopened a closed cash-drawer day",
// //       reason: body.reason || null,
// //       locationId: body.locationId,
// //     }),
// //   }),
// //   reopenDayHandler,
// // );
// // cashDrawerRouter.post(
// //   "/adjustment",
// //   authorize("tenant_super_admin"),
// //   auditMoney({
// //     entityType: "money.drawer",
// //     action: "update",
// //     describe: ({ body }) => ({
// //       summary: `Manual cash-drawer adjustment (${body.account}) of Rs ${body.amount}`,
// //       amount: Number(body.amount),
// //       reason: body.reason || null,
// //       locationId: body.locationId,
// //     }),
// //   }),
// //   manualAdjustmentHandler,
// // );
// // // NEW - super-admin-only correction tool for a day's opening
// // // balance. Restricted at the route level too (service already
// // // enforces this), same defense-in-depth pattern as reopen-day and
// // // adjustment above.
// // cashDrawerRouter.post(
// //   "/recalculate-opening",
// //   authorize("tenant_super_admin"),
// //   recalculateDayOpeningHandler,
// // );

// // export default cashDrawerRouter;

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
// import {
//   listHandoversHandler,
//   createHandoverHandler,
//   receiveHandoverHandler,
//   cancelHandoverHandler,
// } from "../../controllers/cashHandover.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";
// import { requirePermission } from "../../middlewares/requirePermission.middleware";
// import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";

// const cashDrawerRouter = express.Router();
// cashDrawerRouter.use(authenticate);
// cashDrawerRouter.use(authorize("tenant_super_admin", "location_admin"));

// cashDrawerRouter.get(
//   "/:locationId/balances",
//   requirePermission("cash_drawer.view"),
//   getBalancesHandler,
// );
// cashDrawerRouter.get(
//   "/:locationId/today",
//   requirePermission("cash_drawer.view"),
//   getOrOpenTodayHandler,
// );
// cashDrawerRouter.get(
//   "/:locationId/summary",
//   requirePermission("cash_drawer.view"),
//   getDailySummaryHandler,
// );
// cashDrawerRouter.get(
//   "/report",
//   requirePermission("cash_drawer.view"),
//   getRangeReportHandler,
// );

// // Store-to-store cash handover. The service re-checks every rule (who may do
// // what, which branch, which permission) - these route guards are the outer layer.
// cashDrawerRouter.get("/handovers", listHandoversHandler);
// cashDrawerRouter.post(
//   "/handovers",
//   authorize("tenant_super_admin"),
//   createHandoverHandler,
// );
// cashDrawerRouter.post("/handovers/:id/receive", receiveHandoverHandler);
// cashDrawerRouter.post(
//   "/handovers/:id/cancel",
//   authorize("tenant_super_admin"),
//   cancelHandoverHandler,
// );
// cashDrawerRouter.get(
//   "/",
//   requirePermission("cash_drawer.view"),
//   listLedgerHandler,
// );

// cashDrawerRouter.post(
//   "/initialize",
//   requirePermission("cash_drawer.manage"),
//   initializeDrawerHandler,
// );
// cashDrawerRouter.post(
//   "/transfer",
//   requirePermission("cash_drawer.manage"),
//   transferToPettyHandler,
// );
// cashDrawerRouter.post(
//   "/close-day",
//   requirePermission("cash_drawer.manage"),
//   closeDayHandler,
// );
// cashDrawerRouter.post(
//   "/reopen-day",
//   authorize("tenant_super_admin"),
//   auditMoney({
//     entityType: "money.drawer",
//     action: "update",
//     describe: ({ body }) => ({
//       summary: "Reopened a closed cash-drawer day",
//       reason: body.reason || null,
//       locationId: body.locationId,
//     }),
//   }),
//   reopenDayHandler,
// );
// cashDrawerRouter.post(
//   "/adjustment",
//   // Super Admin always; a Store Manager only with "cash_drawer.add_cash"
//   // (the service further limits non-super users to adding cash at their
//   // own branch).
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("cash_drawer.add_cash"),
//   auditMoney({
//     entityType: "money.drawer",
//     action: "update",
//     describe: ({ body }) => ({
//       summary: `Manual cash-drawer adjustment (${body.account}) of Rs ${body.amount}`,
//       amount: Number(body.amount),
//       reason: body.reason || null,
//       locationId: body.locationId,
//     }),
//   }),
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

// // // // export default cashDrawerRouter;
// // // import express from "express";
// // // import {
// // //   getBalancesHandler,
// // //   initializeDrawerHandler,
// // //   transferToPettyHandler,
// // //   manualAdjustmentHandler,
// // //   getOrOpenTodayHandler,
// // //   closeDayHandler,
// // //   reopenDayHandler,
// // //   recalculateDayOpeningHandler,
// // //   listLedgerHandler,
// // //   getDailySummaryHandler,
// // //   getRangeReportHandler,
// // // } from "../../controllers/cashDrawer.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";
// // // import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";

// // // const cashDrawerRouter = express.Router();
// // // cashDrawerRouter.use(authenticate);
// // // cashDrawerRouter.use(authorize("tenant_super_admin", "location_admin"));

// // // cashDrawerRouter.get("/:locationId/balances", getBalancesHandler);
// // // cashDrawerRouter.get("/:locationId/today", getOrOpenTodayHandler);
// // // cashDrawerRouter.get("/:locationId/summary", getDailySummaryHandler);
// // // cashDrawerRouter.get("/report", getRangeReportHandler);
// // // cashDrawerRouter.get("/", listLedgerHandler);

// // // cashDrawerRouter.post("/initialize", initializeDrawerHandler);
// // // cashDrawerRouter.post("/transfer", transferToPettyHandler);
// // // cashDrawerRouter.post("/close-day", closeDayHandler);
// // // cashDrawerRouter.post(
// // //   "/reopen-day",
// // //   authorize("tenant_super_admin"),
// // //   auditMoney({
// // //     entityType: "money.drawer",
// // //     action: "update",
// // //     describe: ({ body }) => ({
// // //       summary: "Reopened a closed cash-drawer day",
// // //       reason: body.reason || null,
// // //       locationId: body.locationId,
// // //     }),
// // //   }),
// // //   reopenDayHandler,
// // // );
// // // cashDrawerRouter.post(
// // //   "/adjustment",
// // //   authorize("tenant_super_admin"),
// // //   auditMoney({
// // //     entityType: "money.drawer",
// // //     action: "update",
// // //     describe: ({ body }) => ({
// // //       summary: `Manual cash-drawer adjustment (${body.account}) of Rs ${body.amount}`,
// // //       amount: Number(body.amount),
// // //       reason: body.reason || null,
// // //       locationId: body.locationId,
// // //     }),
// // //   }),
// // //   manualAdjustmentHandler,
// // // );
// // // // NEW - super-admin-only correction tool for a day's opening
// // // // balance. Restricted at the route level too (service already
// // // // enforces this), same defense-in-depth pattern as reopen-day and
// // // // adjustment above.
// // // cashDrawerRouter.post(
// // //   "/recalculate-opening",
// // //   authorize("tenant_super_admin"),
// // //   recalculateDayOpeningHandler,
// // // );

// // // export default cashDrawerRouter;

// // // export default cashDrawerRouter;
// // import express from "express";
// // import {
// //   getBalancesHandler,
// //   initializeDrawerHandler,
// //   transferToPettyHandler,
// //   manualAdjustmentHandler,
// //   getOrOpenTodayHandler,
// //   closeDayHandler,
// //   reopenDayHandler,
// //   recalculateDayOpeningHandler,
// //   listLedgerHandler,
// //   getDailySummaryHandler,
// //   getRangeReportHandler,
// // } from "../../controllers/cashDrawer.controller";
// // import {
// //   listHandoversHandler,
// //   createHandoverHandler,
// //   receiveHandoverHandler,
// //   cancelHandoverHandler,
// // } from "../../controllers/cashHandover.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";
// // import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";

// // const cashDrawerRouter = express.Router();
// // cashDrawerRouter.use(authenticate);
// // cashDrawerRouter.use(authorize("tenant_super_admin", "location_admin"));

// // cashDrawerRouter.get("/:locationId/balances", getBalancesHandler);
// // cashDrawerRouter.get("/:locationId/today", getOrOpenTodayHandler);
// // cashDrawerRouter.get("/:locationId/summary", getDailySummaryHandler);
// // cashDrawerRouter.get("/report", getRangeReportHandler);

// // // Store-to-store cash handover. The service re-checks every rule (who may do
// // // what, which branch, which permission) - these route guards are the outer layer.
// // cashDrawerRouter.get("/handovers", listHandoversHandler);
// // cashDrawerRouter.post(
// //   "/handovers",
// //   authorize("tenant_super_admin"),
// //   createHandoverHandler,
// // );
// // cashDrawerRouter.post("/handovers/:id/receive", receiveHandoverHandler);
// // cashDrawerRouter.post(
// //   "/handovers/:id/cancel",
// //   authorize("tenant_super_admin"),
// //   cancelHandoverHandler,
// // );
// // cashDrawerRouter.get("/", listLedgerHandler);

// // cashDrawerRouter.post("/initialize", initializeDrawerHandler);
// // cashDrawerRouter.post("/transfer", transferToPettyHandler);
// // cashDrawerRouter.post("/close-day", closeDayHandler);
// // cashDrawerRouter.post(
// //   "/reopen-day",
// //   authorize("tenant_super_admin"),
// //   auditMoney({
// //     entityType: "money.drawer",
// //     action: "update",
// //     describe: ({ body }) => ({
// //       summary: "Reopened a closed cash-drawer day",
// //       reason: body.reason || null,
// //       locationId: body.locationId,
// //     }),
// //   }),
// //   reopenDayHandler,
// // );
// // cashDrawerRouter.post(
// //   "/adjustment",
// //   authorize("tenant_super_admin"),
// //   auditMoney({
// //     entityType: "money.drawer",
// //     action: "update",
// //     describe: ({ body }) => ({
// //       summary: `Manual cash-drawer adjustment (${body.account}) of Rs ${body.amount}`,
// //       amount: Number(body.amount),
// //       reason: body.reason || null,
// //       locationId: body.locationId,
// //     }),
// //   }),
// //   manualAdjustmentHandler,
// // );
// // // NEW - super-admin-only correction tool for a day's opening
// // // balance. Restricted at the route level too (service already
// // // enforces this), same defense-in-depth pattern as reopen-day and
// // // adjustment above.
// // cashDrawerRouter.post(
// //   "/recalculate-opening",
// //   authorize("tenant_super_admin"),
// //   recalculateDayOpeningHandler,
// // );

// // export default cashDrawerRouter;

// // // export default cashDrawerRouter;
// // import express from "express";
// // import {
// //   getBalancesHandler,
// //   initializeDrawerHandler,
// //   transferToPettyHandler,
// //   manualAdjustmentHandler,
// //   getOrOpenTodayHandler,
// //   closeDayHandler,
// //   reopenDayHandler,
// //   recalculateDayOpeningHandler,
// //   listLedgerHandler,
// //   getDailySummaryHandler,
// //   getRangeReportHandler,
// // } from "../../controllers/cashDrawer.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";
// // import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";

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
// // cashDrawerRouter.post(
// //   "/reopen-day",
// //   authorize("tenant_super_admin"),
// //   auditMoney({
// //     entityType: "money.drawer",
// //     action: "update",
// //     describe: ({ body }) => ({
// //       summary: "Reopened a closed cash-drawer day",
// //       reason: body.reason || null,
// //       locationId: body.locationId,
// //     }),
// //   }),
// //   reopenDayHandler,
// // );
// // cashDrawerRouter.post(
// //   "/adjustment",
// //   authorize("tenant_super_admin"),
// //   auditMoney({
// //     entityType: "money.drawer",
// //     action: "update",
// //     describe: ({ body }) => ({
// //       summary: `Manual cash-drawer adjustment (${body.account}) of Rs ${body.amount}`,
// //       amount: Number(body.amount),
// //       reason: body.reason || null,
// //       locationId: body.locationId,
// //     }),
// //   }),
// //   manualAdjustmentHandler,
// // );
// // // NEW - super-admin-only correction tool for a day's opening
// // // balance. Restricted at the route level too (service already
// // // enforces this), same defense-in-depth pattern as reopen-day and
// // // adjustment above.
// // cashDrawerRouter.post(
// //   "/recalculate-opening",
// //   authorize("tenant_super_admin"),
// //   recalculateDayOpeningHandler,
// // );

// // export default cashDrawerRouter;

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
// import {
//   listHandoversHandler,
//   createHandoverHandler,
//   receiveHandoverHandler,
//   cancelHandoverHandler,
// } from "../../controllers/cashHandover.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";
// import { requirePermission } from "../../middlewares/requirePermission.middleware";
// import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";

// const cashDrawerRouter = express.Router();
// cashDrawerRouter.use(authenticate);
// cashDrawerRouter.use(authorize("tenant_super_admin", "location_admin"));

// cashDrawerRouter.get(
//   "/:locationId/balances",
//   requirePermission("cash_drawer.view"),
//   getBalancesHandler,
// );
// cashDrawerRouter.get(
//   "/:locationId/today",
//   requirePermission("cash_drawer.view"),
//   getOrOpenTodayHandler,
// );
// cashDrawerRouter.get(
//   "/:locationId/summary",
//   requirePermission("cash_drawer.view"),
//   getDailySummaryHandler,
// );
// cashDrawerRouter.get(
//   "/report",
//   requirePermission("cash_drawer.view"),
//   getRangeReportHandler,
// );

// // Store-to-store cash handover. The service re-checks every rule (who may do
// // what, which branch, which permission) - these route guards are the outer layer.
// cashDrawerRouter.get("/handovers", listHandoversHandler);
// cashDrawerRouter.post(
//   "/handovers",
//   authorize("tenant_super_admin"),
//   createHandoverHandler,
// );
// cashDrawerRouter.post("/handovers/:id/receive", receiveHandoverHandler);
// cashDrawerRouter.post(
//   "/handovers/:id/cancel",
//   authorize("tenant_super_admin"),
//   cancelHandoverHandler,
// );
// cashDrawerRouter.get(
//   "/",
//   requirePermission("cash_drawer.view"),
//   listLedgerHandler,
// );

// cashDrawerRouter.post(
//   "/initialize",
//   requirePermission("cash_drawer.manage"),
//   initializeDrawerHandler,
// );
// cashDrawerRouter.post(
//   "/transfer",
//   requirePermission("cash_drawer.manage"),
//   transferToPettyHandler,
// );
// cashDrawerRouter.post(
//   "/close-day",
//   requirePermission("cash_drawer.manage"),
//   closeDayHandler,
// );
// cashDrawerRouter.post(
//   "/reopen-day",
//   authorize("tenant_super_admin"),
//   auditMoney({
//     entityType: "money.drawer",
//     action: "update",
//     describe: ({ body }) => ({
//       summary: "Reopened a closed cash-drawer day",
//       reason: body.reason || null,
//       locationId: body.locationId,
//     }),
//   }),
//   reopenDayHandler,
// );
// cashDrawerRouter.post(
//   "/adjustment",
//   authorize("tenant_super_admin"),
//   auditMoney({
//     entityType: "money.drawer",
//     action: "update",
//     describe: ({ body }) => ({
//       summary: `Manual cash-drawer adjustment (${body.account}) of Rs ${body.amount}`,
//       amount: Number(body.amount),
//       reason: body.reason || null,
//       locationId: body.locationId,
//     }),
//   }),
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

// // // export default cashDrawerRouter;
// // import express from "express";
// // import {
// //   getBalancesHandler,
// //   initializeDrawerHandler,
// //   transferToPettyHandler,
// //   manualAdjustmentHandler,
// //   getOrOpenTodayHandler,
// //   closeDayHandler,
// //   reopenDayHandler,
// //   recalculateDayOpeningHandler,
// //   listLedgerHandler,
// //   getDailySummaryHandler,
// //   getRangeReportHandler,
// // } from "../../controllers/cashDrawer.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";
// // import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";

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
// // cashDrawerRouter.post(
// //   "/reopen-day",
// //   authorize("tenant_super_admin"),
// //   auditMoney({
// //     entityType: "money.drawer",
// //     action: "update",
// //     describe: ({ body }) => ({
// //       summary: "Reopened a closed cash-drawer day",
// //       reason: body.reason || null,
// //       locationId: body.locationId,
// //     }),
// //   }),
// //   reopenDayHandler,
// // );
// // cashDrawerRouter.post(
// //   "/adjustment",
// //   authorize("tenant_super_admin"),
// //   auditMoney({
// //     entityType: "money.drawer",
// //     action: "update",
// //     describe: ({ body }) => ({
// //       summary: `Manual cash-drawer adjustment (${body.account}) of Rs ${body.amount}`,
// //       amount: Number(body.amount),
// //       reason: body.reason || null,
// //       locationId: body.locationId,
// //     }),
// //   }),
// //   manualAdjustmentHandler,
// // );
// // // NEW - super-admin-only correction tool for a day's opening
// // // balance. Restricted at the route level too (service already
// // // enforces this), same defense-in-depth pattern as reopen-day and
// // // adjustment above.
// // cashDrawerRouter.post(
// //   "/recalculate-opening",
// //   authorize("tenant_super_admin"),
// //   recalculateDayOpeningHandler,
// // );

// // export default cashDrawerRouter;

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
// import {
//   listHandoversHandler,
//   createHandoverHandler,
//   receiveHandoverHandler,
//   cancelHandoverHandler,
// } from "../../controllers/cashHandover.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";
// import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";

// const cashDrawerRouter = express.Router();
// cashDrawerRouter.use(authenticate);
// cashDrawerRouter.use(authorize("tenant_super_admin", "location_admin"));

// cashDrawerRouter.get("/:locationId/balances", getBalancesHandler);
// cashDrawerRouter.get("/:locationId/today", getOrOpenTodayHandler);
// cashDrawerRouter.get("/:locationId/summary", getDailySummaryHandler);
// cashDrawerRouter.get("/report", getRangeReportHandler);

// // Store-to-store cash handover. The service re-checks every rule (who may do
// // what, which branch, which permission) - these route guards are the outer layer.
// cashDrawerRouter.get("/handovers", listHandoversHandler);
// cashDrawerRouter.post(
//   "/handovers",
//   authorize("tenant_super_admin"),
//   createHandoverHandler,
// );
// cashDrawerRouter.post("/handovers/:id/receive", receiveHandoverHandler);
// cashDrawerRouter.post(
//   "/handovers/:id/cancel",
//   authorize("tenant_super_admin"),
//   cancelHandoverHandler,
// );
// cashDrawerRouter.get("/", listLedgerHandler);

// cashDrawerRouter.post("/initialize", initializeDrawerHandler);
// cashDrawerRouter.post("/transfer", transferToPettyHandler);
// cashDrawerRouter.post("/close-day", closeDayHandler);
// cashDrawerRouter.post(
//   "/reopen-day",
//   authorize("tenant_super_admin"),
//   auditMoney({
//     entityType: "money.drawer",
//     action: "update",
//     describe: ({ body }) => ({
//       summary: "Reopened a closed cash-drawer day",
//       reason: body.reason || null,
//       locationId: body.locationId,
//     }),
//   }),
//   reopenDayHandler,
// );
// cashDrawerRouter.post(
//   "/adjustment",
//   authorize("tenant_super_admin"),
//   auditMoney({
//     entityType: "money.drawer",
//     action: "update",
//     describe: ({ body }) => ({
//       summary: `Manual cash-drawer adjustment (${body.account}) of Rs ${body.amount}`,
//       amount: Number(body.amount),
//       reason: body.reason || null,
//       locationId: body.locationId,
//     }),
//   }),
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
// import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";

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
//   auditMoney({
//     entityType: "money.drawer",
//     action: "update",
//     describe: ({ body }) => ({
//       summary: "Reopened a closed cash-drawer day",
//       reason: body.reason || null,
//       locationId: body.locationId,
//     }),
//   }),
//   reopenDayHandler,
// );
// cashDrawerRouter.post(
//   "/adjustment",
//   authorize("tenant_super_admin"),
//   auditMoney({
//     entityType: "money.drawer",
//     action: "update",
//     describe: ({ body }) => ({
//       summary: `Manual cash-drawer adjustment (${body.account}) of Rs ${body.amount}`,
//       amount: Number(body.amount),
//       reason: body.reason || null,
//       locationId: body.locationId,
//     }),
//   }),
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

// export default cashDrawerRouter;
import express from "express";
import {
  getBalancesHandler,
  getOverviewHandler,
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
import {
  listHandoversHandler,
  createHandoverHandler,
  receiveHandoverHandler,
  cancelHandoverHandler,
} from "../../controllers/cashHandover.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { requirePermission } from "../../middlewares/requirePermission.middleware";
import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";

const cashDrawerRouter = express.Router();
cashDrawerRouter.use(authenticate);
cashDrawerRouter.use(authorize("tenant_super_admin", "location_admin"));

cashDrawerRouter.get(
  "/overview",
  requirePermission("cash_drawer.view"),
  getOverviewHandler,
);

cashDrawerRouter.get(
  "/:locationId/balances",
  requirePermission("cash_drawer.view"),
  getBalancesHandler,
);
cashDrawerRouter.get(
  "/:locationId/today",
  requirePermission("cash_drawer.view"),
  getOrOpenTodayHandler,
);
cashDrawerRouter.get(
  "/:locationId/summary",
  requirePermission("cash_drawer.view"),
  getDailySummaryHandler,
);
cashDrawerRouter.get(
  "/report",
  requirePermission("cash_drawer.view"),
  getRangeReportHandler,
);

// Store-to-store cash handover. The service re-checks every rule (who may do
// what, which branch, which permission) - these route guards are the outer layer.
cashDrawerRouter.get("/handovers", listHandoversHandler);
cashDrawerRouter.post(
  "/handovers",
  authorize("tenant_super_admin"),
  createHandoverHandler,
);
cashDrawerRouter.post("/handovers/:id/receive", receiveHandoverHandler);
cashDrawerRouter.post(
  "/handovers/:id/cancel",
  authorize("tenant_super_admin"),
  cancelHandoverHandler,
);
cashDrawerRouter.get(
  "/",
  requirePermission("cash_drawer.view"),
  listLedgerHandler,
);

cashDrawerRouter.post(
  "/initialize",
  requirePermission("cash_drawer.manage"),
  initializeDrawerHandler,
);
cashDrawerRouter.post(
  "/transfer",
  requirePermission("cash_drawer.manage"),
  transferToPettyHandler,
);
cashDrawerRouter.post(
  "/close-day",
  requirePermission("cash_drawer.manage"),
  closeDayHandler,
);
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
  // Super Admin always; a Store Manager only with "cash_drawer.add_cash"
  // (the service further limits non-super users to adding cash at their
  // own branch).
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("cash_drawer.add_cash"),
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
