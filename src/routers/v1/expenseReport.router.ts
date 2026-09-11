// routers/v1/expenseReport.router.ts
import express from "express";
import { getExpenseReportHandler } from "../../controllers/expenseReport.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const expenseReportRouter = express.Router();

expenseReportRouter.use(authenticate);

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
  authorize("tenant_super_admin", "location_admin"),
  getExpenseReportHandler,
);

export default expenseReportRouter;
