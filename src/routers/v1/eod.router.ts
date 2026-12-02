// // // import express from "express";
// // // import { getEODSummaryHandler } from "../../controllers/eod.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const eodRouter = express.Router();

// // // eodRouter.use(authenticate);

// // // /**
// // //  * @openapi
// // //  * /eod/summary:
// // //  *   get:
// // //  *     summary: End-of-day summary for a branch (or every branch, for a tenant_super_admin) - collection by payment mode, card issuance, per-device game report, Game Card usage, cashier-wise breakdown, and inventory/ticket movement for a date range. tenant_super_admin or location_admin only.
// // //  *     tags: [EOD]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: query
// // //  *         name: startDate
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: date
// // //  *         example: 2026-09-20
// // //  *       - in: query
// // //  *         name: endDate
// // //  *         required: false
// // //  *         description: Defaults to startDate (a single-day summary) when omitted.
// // //  *         schema:
// // //  *           type: string
// // //  *           format: date
// // //  *       - in: query
// // //  *         name: locationId
// // //  *         required: false
// // //  *         description: A tenant_super_admin can pass this to narrow to one branch, or omit it for every branch combined. Ignored (locked to the caller's own branch) for a location_admin.
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *       - in: query
// // //  *         name: compareToPrevious
// // //  *         required: false
// // //  *         description: "true" to also compute the same-length period immediately before this range, for a trend percentage.
// // //  *         schema:
// // //  *           type: string
// // //  *           enum: ["true", "false"]
// // //  *     responses:
// // //  *       200:
// // //  *         description: EOD summary retrieved
// // //  *       400:
// // //  *         description: startDate missing, or an invalid/backwards date range
// // //  */
// // // eodRouter.get(
// // //   "/summary",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getEODSummaryHandler,
// // // );

// // // export default eodRouter;
// // import express from "express";
// // import { getEODSummaryHandler } from "../../controllers/eod.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const eodRouter = express.Router();

// // eodRouter.use(authenticate);

// // /**
// //  * @openapi
// //  * /eod/summary:
// //  *   get:
// //  *     summary: End-of-day summary for a branch (or every branch, for a tenant_super_admin) - collection by payment mode, card issuance, per-device game report, Game Card usage, cashier-wise breakdown, and inventory/ticket movement for a date range. tenant_super_admin or location_admin only.
// //  *     tags: [EOD]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: query
// //  *         name: startDate
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: date
// //  *         example: 2026-09-20
// //  *       - in: query
// //  *         name: endDate
// //  *         required: false
// //  *         description: Defaults to startDate (a single-day summary) when omitted.
// //  *         schema:
// //  *           type: string
// //  *       - in: query
// //  *         name: locationId
// //  *         required: false
// //  *         description: A tenant_super_admin can pass this to narrow to one branch, or omit it for every branch combined. Ignored (locked to the caller's own branch) for a location_admin.
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *       - in: query
// //  *         name: compareToPrevious
// //  *         required: false
// //  *         description: '"true" to also compute the same-length period immediately before this range, for a trend percentage.'
// //  *         schema:
// //  *           type: string
// //  *           enum: ["true", "false"]
// //  *     responses:
// //  *       200:
// //  *         description: EOD summary retrieved
// //  *       400:
// //  *         description: startDate missing, or an invalid/backwards date range
// //  */
// // eodRouter.get(
// //   "/summary",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getEODSummaryHandler,
// // );

// // export default eodRouter;

// // import express from "express";
// // import { getEODSummaryHandler } from "../../controllers/eod.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const eodRouter = express.Router();

// // eodRouter.use(authenticate);

// // /**
// //  * @openapi
// //  * /eod/summary:
// //  *   get:
// //  *     summary: End-of-day summary for a branch (or every branch, for a tenant_super_admin) - collection by payment mode, card issuance, per-device game report, Game Card usage, cashier-wise breakdown, and inventory/ticket movement for a date range. tenant_super_admin or location_admin only.
// //  *     tags: [EOD]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: query
// //  *         name: startDate
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: date
// //  *         example: 2026-09-20
// //  *       - in: query
// //  *         name: endDate
// //  *         required: false
// //  *         description: Defaults to startDate (a single-day summary) when omitted.
// //  *         schema:
// //  *           type: string
// //  *           format: date
// //  *       - in: query
// //  *         name: locationId
// //  *         required: false
// //  *         description: A tenant_super_admin can pass this to narrow to one branch, or omit it for every branch combined. Ignored (locked to the caller's own branch) for a location_admin.
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *       - in: query
// //  *         name: compareToPrevious
// //  *         required: false
// //  *         description: "true" to also compute the same-length period immediately before this range, for a trend percentage.
// //  *         schema:
// //  *           type: string
// //  *           enum: ["true", "false"]
// //  *     responses:
// //  *       200:
// //  *         description: EOD summary retrieved
// //  *       400:
// //  *         description: startDate missing, or an invalid/backwards date range
// //  */
// // eodRouter.get(
// //   "/summary",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getEODSummaryHandler,
// // );

// // export default eodRouter;
// import express from "express";
// import { getEODSummaryHandler } from "../../controllers/eod.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";
// import { requirePermission } from "../../middlewares/requirePermission.middleware";

// const eodRouter = express.Router();

// eodRouter.use(authenticate);

// /**
//  * @openapi
//  * /eod/summary:
//  *   get:
//  *     summary: End-of-day summary for a branch (or every branch, for a tenant_super_admin) - collection by payment mode, card issuance, per-device game report, Game Card usage, cashier-wise breakdown, and inventory/ticket movement for a date range. tenant_super_admin or location_admin only.
//  *     tags: [EOD]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: query
//  *         name: startDate
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: date
//  *         example: 2026-09-20
//  *       - in: query
//  *         name: endDate
//  *         required: false
//  *         description: Defaults to startDate (a single-day summary) when omitted.
//  *         schema:
//  *           type: string
//  *       - in: query
//  *         name: locationId
//  *         required: false
//  *         description: A tenant_super_admin can pass this to narrow to one branch, or omit it for every branch combined. Ignored (locked to the caller's own branch) for a location_admin.
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *       - in: query
//  *         name: compareToPrevious
//  *         required: false
//  *         description: '"true" to also compute the same-length period immediately before this range, for a trend percentage.'
//  *         schema:
//  *           type: string
//  *           enum: ["true", "false"]
//  *     responses:
//  *       200:
//  *         description: EOD summary retrieved
//  *       400:
//  *         description: startDate missing, or an invalid/backwards date range
//  */
// eodRouter.get(
//   "/summary",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("eod.view"),
//   getEODSummaryHandler,
// );

// export default eodRouter;

// // import express from "express";
// // import { getEODSummaryHandler } from "../../controllers/eod.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const eodRouter = express.Router();

// // eodRouter.use(authenticate);

// // /**
// //  * @openapi
// //  * /eod/summary:
// //  *   get:
// //  *     summary: End-of-day summary for a branch (or every branch, for a tenant_super_admin) - collection by payment mode, card issuance, per-device game report, Game Card usage, cashier-wise breakdown, and inventory/ticket movement for a date range. tenant_super_admin or location_admin only.
// //  *     tags: [EOD]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: query
// //  *         name: startDate
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: date
// //  *         example: 2026-09-20
// //  *       - in: query
// //  *         name: endDate
// //  *         required: false
// //  *         description: Defaults to startDate (a single-day summary) when omitted.
// //  *         schema:
// //  *           type: string
// //  *           format: date
// //  *       - in: query
// //  *         name: locationId
// //  *         required: false
// //  *         description: A tenant_super_admin can pass this to narrow to one branch, or omit it for every branch combined. Ignored (locked to the caller's own branch) for a location_admin.
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *       - in: query
// //  *         name: compareToPrevious
// //  *         required: false
// //  *         description: "true" to also compute the same-length period immediately before this range, for a trend percentage.
// //  *         schema:
// //  *           type: string
// //  *           enum: ["true", "false"]
// //  *     responses:
// //  *       200:
// //  *         description: EOD summary retrieved
// //  *       400:
// //  *         description: startDate missing, or an invalid/backwards date range
// //  */
// // eodRouter.get(
// //   "/summary",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getEODSummaryHandler,
// // );

// // export default eodRouter;
// import express from "express";
// import { getEODSummaryHandler } from "../../controllers/eod.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const eodRouter = express.Router();

// eodRouter.use(authenticate);

// /**
//  * @openapi
//  * /eod/summary:
//  *   get:
//  *     summary: End-of-day summary for a branch (or every branch, for a tenant_super_admin) - collection by payment mode, card issuance, per-device game report, Game Card usage, cashier-wise breakdown, and inventory/ticket movement for a date range. tenant_super_admin or location_admin only.
//  *     tags: [EOD]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: query
//  *         name: startDate
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: date
//  *         example: 2026-09-20
//  *       - in: query
//  *         name: endDate
//  *         required: false
//  *         description: Defaults to startDate (a single-day summary) when omitted.
//  *         schema:
//  *           type: string
//  *       - in: query
//  *         name: locationId
//  *         required: false
//  *         description: A tenant_super_admin can pass this to narrow to one branch, or omit it for every branch combined. Ignored (locked to the caller's own branch) for a location_admin.
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *       - in: query
//  *         name: compareToPrevious
//  *         required: false
//  *         description: '"true" to also compute the same-length period immediately before this range, for a trend percentage.'
//  *         schema:
//  *           type: string
//  *           enum: ["true", "false"]
//  *     responses:
//  *       200:
//  *         description: EOD summary retrieved
//  *       400:
//  *         description: startDate missing, or an invalid/backwards date range
//  */
// eodRouter.get(
//   "/summary",
//   authorize("tenant_super_admin", "location_admin"),
//   getEODSummaryHandler,
// );

// export default eodRouter;

// import express from "express";
// import { getEODSummaryHandler } from "../../controllers/eod.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const eodRouter = express.Router();

// eodRouter.use(authenticate);

// /**
//  * @openapi
//  * /eod/summary:
//  *   get:
//  *     summary: End-of-day summary for a branch (or every branch, for a tenant_super_admin) - collection by payment mode, card issuance, per-device game report, Game Card usage, cashier-wise breakdown, and inventory/ticket movement for a date range. tenant_super_admin or location_admin only.
//  *     tags: [EOD]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: query
//  *         name: startDate
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: date
//  *         example: 2026-09-20
//  *       - in: query
//  *         name: endDate
//  *         required: false
//  *         description: Defaults to startDate (a single-day summary) when omitted.
//  *         schema:
//  *           type: string
//  *           format: date
//  *       - in: query
//  *         name: locationId
//  *         required: false
//  *         description: A tenant_super_admin can pass this to narrow to one branch, or omit it for every branch combined. Ignored (locked to the caller's own branch) for a location_admin.
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *       - in: query
//  *         name: compareToPrevious
//  *         required: false
//  *         description: "true" to also compute the same-length period immediately before this range, for a trend percentage.
//  *         schema:
//  *           type: string
//  *           enum: ["true", "false"]
//  *     responses:
//  *       200:
//  *         description: EOD summary retrieved
//  *       400:
//  *         description: startDate missing, or an invalid/backwards date range
//  */
// eodRouter.get(
//   "/summary",
//   authorize("tenant_super_admin", "location_admin"),
//   getEODSummaryHandler,
// );

// export default eodRouter;
import express from "express";
import { getEODSummaryHandler } from "../../controllers/eod.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { requirePermission } from "../../middlewares/requirePermission.middleware";

const eodRouter = express.Router();

eodRouter.use(authenticate);

/**
 * @openapi
 * /eod/summary:
 *   get:
 *     summary: End-of-day summary for a branch (or every branch, for a tenant_super_admin) - collection by payment mode, card issuance, per-device game report, Game Card usage, cashier-wise breakdown, and inventory/ticket movement for a date range. tenant_super_admin or location_admin only.
 *     tags: [EOD]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *         example: 2026-09-20
 *       - in: query
 *         name: endDate
 *         required: false
 *         description: Defaults to startDate (a single-day summary) when omitted.
 *         schema:
 *           type: string
 *       - in: query
 *         name: locationId
 *         required: false
 *         description: A tenant_super_admin can pass this to narrow to one branch, or omit it for every branch combined. Ignored (locked to the caller's own branch) for a location_admin.
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: compareToPrevious
 *         required: false
 *         description: '"true" to also compute the same-length period immediately before this range, for a trend percentage.'
 *         schema:
 *           type: string
 *           enum: ["true", "false"]
 *     responses:
 *       200:
 *         description: EOD summary retrieved
 *       400:
 *         description: startDate missing, or an invalid/backwards date range
 */
eodRouter.get(
  "/summary",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("eod.view"),
  getEODSummaryHandler,
);

export default eodRouter;
