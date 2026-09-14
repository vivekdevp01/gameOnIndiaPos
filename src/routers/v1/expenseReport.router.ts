// // // routers/v1/expenseReport.router.ts
// // import express from "express";
// // import { getExpenseReportHandler } from "../../controllers/expenseReport.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const expenseReportRouter = express.Router();

// // expenseReportRouter.use(authenticate);

// // /**
// //  * @openapi
// //  * /reports/expense:
// //  *   get:
// //  *     summary: Expense report with date-range filtering, category breakdown for the pie chart, and pagination. Summary reflects the full filtered range, not just the current page. tenant_super_admin or location_admin only.
// //  *     tags: [Reports]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: query
// //  *         name: locationId
// //  *         required: false
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *         description: tenant_super_admin only - filter to one branch
// //  *       - in: query
// //  *         name: category
// //  *         required: false
// //  *         schema:
// //  *           type: string
// //  *           enum: [rent, utilities, salaries, maintenance, inventory, marketing, other]
// //  *       - in: query
// //  *         name: startDate
// //  *         required: false
// //  *         schema:
// //  *           type: string
// //  *           format: date
// //  *       - in: query
// //  *         name: endDate
// //  *         required: false
// //  *         schema:
// //  *           type: string
// //  *           format: date
// //  *       - in: query
// //  *         name: page
// //  *         required: false
// //  *         schema:
// //  *           type: integer
// //  *       - in: query
// //  *         name: pageSize
// //  *         required: false
// //  *         schema:
// //  *           type: integer
// //  *     responses:
// //  *       200:
// //  *         description: Expense report retrieved, with rows, a category breakdown, and pagination
// //  */
// // expenseReportRouter.get(
// //   "/expense",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getExpenseReportHandler,
// // );

// // export default expenseReportRouter;

// // routers/v1/expenseReport.router.ts
// import express from "express";
// import { getExpenseReportHandler } from "../../controllers/expenseReport.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { requireFeature } from "../../middlewares/requireFeature.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const expenseReportRouter = express.Router();

// expenseReportRouter.use(authenticate);
// // NEW - same "expense_management" key as expense.router.ts - this
// // endpoint is actually the whole Expenses page's real data source
// // (list, filters, pagination, category summary), not a separate
// // advanced-only add-on, so it must be gated together, not
// // differently, from the basic CRUD router.
// expenseReportRouter.use(requireFeature("expense_management"));

// /**
//  * @openapi
//  * /reports/expense:
//  *   get:
//  *     summary: Expense report with date-range filtering, category breakdown for the pie chart, and pagination. Summary reflects the full filtered range, not just the current page. tenant_super_admin or location_admin only.
//  *     tags: [Reports]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: query
//  *         name: locationId
//  *         required: false
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *         description: tenant_super_admin only - filter to one branch
//  *       - in: query
//  *         name: category
//  *         required: false
//  *         schema:
//  *           type: string
//  *           enum: [rent, utilities, salaries, maintenance, inventory, marketing, other]
//  *       - in: query
//  *         name: startDate
//  *         required: false
//  *         schema:
//  *           type: string
//  *           format: date
//  *       - in: query
//  *         name: endDate
//  *         required: false
//  *         schema:
//  *           type: string
//  *           format: date
//  *       - in: query
//  *         name: page
//  *         required: false
//  *         schema:
//  *           type: integer
//  *       - in: query
//  *         name: pageSize
//  *         required: false
//  *         schema:
//  *           type: integer
//  *     responses:
//  *       200:
//  *         description: Expense report retrieved, with rows, a category breakdown, and pagination
//  */
// expenseReportRouter.get(
//   "/expense",
//   authorize("tenant_super_admin", "location_admin"),
//   getExpenseReportHandler,
// );

// export default expenseReportRouter;

// routers/v1/expenseReport.router.ts
import express from "express";
import { getExpenseReportHandler } from "../../controllers/expenseReport.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { requireFeature } from "../../middlewares/requireFeature.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const expenseReportRouter = express.Router();

expenseReportRouter.use(authenticate);

// FIXED - applying requireFeature directly on this specific route
// (not router-wide via .use()) makes this immune to the mount-order
// bug: this router shares the "/reports" base path with
// migrationReportRouter and reportRouter in index.router.ts. A
// router-wide .use(requireFeature(...)) would run for every request
// entering ANY router mounted at "/reports", regardless of which one
// actually owns the matching route - which was exactly the cause of
// a confusing wrong-feature 403 experienced in production. Route-level
// application means this only ever fires for a request that actually
// matches "/expense".

/**
 * @openapi
 * /reports/expense:
 *   get:
 *     summary: Expense report with date-range filtering, category breakdown for the pie chart, and pagination. Summary reflects the full filtered range, not just the current page. tenant_super_admin or location_admin only.
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: locationId
 *         required: false
 *         schema:
 *           type: string
 *           format: uuid
 *         description: tenant_super_admin only - filter to one branch
 *       - in: query
 *         name: category
 *         required: false
 *         schema:
 *           type: string
 *           enum: [rent, utilities, salaries, maintenance, inventory, marketing, other]
 *       - in: query
 *         name: startDate
 *         required: false
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: endDate
 *         required: false
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: page
 *         required: false
 *         schema:
 *           type: integer
 *       - in: query
 *         name: pageSize
 *         required: false
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Expense report retrieved, with rows, a category breakdown, and pagination
 */
expenseReportRouter.get(
  "/expense",
  requireFeature("expense_management"),
  authorize("tenant_super_admin", "location_admin"),
  getExpenseReportHandler,
);

export default expenseReportRouter;
