// // import express from "express";
// // import {
// //   createExpenseHandler,
// //   listExpensesHandler,
// //   getExpenseByIdHandler,
// //   updateExpenseHandler,
// //   getExpenseHistoryHandler,
// //   deleteExpenseHandler,
// // } from "../../controllers/expense.controller";
// // import { validateRequestBody } from "../../validators";
// // import {
// //   createExpenseSchema,
// //   updateExpenseSchema,
// // } from "../../dto/expense.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { requireFeature } from "../../middlewares/requireFeature.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const expenseRouter = express.Router();
// // expenseRouter.use(authenticate);
// // // NEW - gated behind "expense_management" - covers both basic CRUD
// // // here and the report/summary view in expenseReport.router.ts, since
// // // both power the same single Expenses page for the tenant.
// // expenseRouter.use(requireFeature("expense_management"));

// // // Cashiers never touch expenses at all - only Store Manager
// // // (location_admin) and above can see or log branch spending.
// // expenseRouter.use(authorize("tenant_super_admin", "location_admin"));

// // /**
// //  * @openapi
// //  * /expenses:
// //  *   post:
// //  *     summary: Log a new branch expense - tenant_super_admin or location_admin only
// //  *     tags: [Expenses]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [locationId, category, amount, expenseDate]
// //  *             properties:
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               category:
// //  *                 type: string
// //  *                 enum: [rent, utilities, salaries, maintenance, inventory, marketing, other]
// //  *               amount:
// //  *                 type: number
// //  *                 example: 15000
// //  *               description:
// //  *                 type: string
// //  *               expenseDate:
// //  *                 type: string
// //  *                 format: date
// //  *               paymentMode:
// //  *                 type: string
// //  *                 enum: [CASH, CARD, UPI]
// //  *               receiptUrl:
// //  *                 type: string
// //  *     responses:
// //  *       201:
// //  *         description: Expense logged
// //  *       400:
// //  *         description: Location not found for this tenant
// //  *       403:
// //  *         description: You can only log expenses for your own branch
// //  */
// // expenseRouter.post(
// //   "/",
// //   validateRequestBody(createExpenseSchema),
// //   createExpenseHandler,
// // );

// // /**
// //  * @openapi
// //  * /expenses:
// //  *   get:
// //  *     summary: List expenses, paginated - branch-scoped for Store Manager, tenant-wide for Super Admin
// //  *     tags: [Expenses]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: query
// //  *         name: page
// //  *         schema:
// //  *           type: integer
// //  *           default: 1
// //  *       - in: query
// //  *         name: pageSize
// //  *         schema:
// //  *           type: integer
// //  *           default: 20
// //  *     responses:
// //  *       200:
// //  *         description: Paginated expense list
// //  */
// // expenseRouter.get("/", listExpensesHandler);

// // /**
// //  * @openapi
// //  * /expenses/{id}:
// //  *   get:
// //  *     summary: Get one expense by ID
// //  *     tags: [Expenses]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *     responses:
// //  *       200:
// //  *         description: Expense found
// //  *       403:
// //  *         description: You don't have access to this branch's expenses
// //  *       404:
// //  *         description: Expense not found
// //  */
// // expenseRouter.get("/:id", getExpenseByIdHandler);

// // /**
// //  * @openapi
// //  * /expenses/{id}:
// //  *   patch:
// //  *     summary: Edit an expense - remarks explaining the change are REQUIRED and permanently logged
// //  *     tags: [Expenses]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [remarks]
// //  *             properties:
// //  *               category:
// //  *                 type: string
// //  *                 enum: [rent, utilities, salaries, maintenance, inventory, marketing, other]
// //  *               amount:
// //  *                 type: number
// //  *               description:
// //  *                 type: string
// //  *               expenseDate:
// //  *                 type: string
// //  *                 format: date
// //  *               paymentMode:
// //  *                 type: string
// //  *                 enum: [CASH, CARD, UPI]
// //  *               receiptUrl:
// //  *                 type: string
// //  *               remarks:
// //  *                 type: string
// //  *                 description: Required - why this expense is being changed
// //  *                 example: "Corrected amount - typo from original entry"
// //  *     responses:
// //  *       200:
// //  *         description: Expense updated, edit logged
// //  *       400:
// //  *         description: remarks missing, or no actual field changed
// //  *       403:
// //  *         description: You don't have access to this branch's expenses
// //  *       404:
// //  *         description: Expense not found
// //  */
// // expenseRouter.patch(
// //   "/:id",
// //   validateRequestBody(updateExpenseSchema),
// //   updateExpenseHandler,
// // );

// // /**
// //  * @openapi
// //  * /expenses/{id}/history:
// //  *   get:
// //  *     summary: Full edit history for one expense - every past change with remarks, before/after values, and who made it
// //  *     tags: [Expenses]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *     responses:
// //  *       200:
// //  *         description: Edit history, newest first
// //  *       404:
// //  *         description: Expense not found
// //  */
// // expenseRouter.get("/:id/history", getExpenseHistoryHandler);

// // /**
// //  * @openapi
// //  * /expenses/{id}:
// //  *   delete:
// //  *     summary: Permanently remove an expense - tenant_super_admin only
// //  *     tags: [Expenses]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *     responses:
// //  *       200:
// //  *         description: Expense deleted
// //  *       403:
// //  *         description: Not authorized (only tenant_super_admin can delete)
// //  *       404:
// //  *         description: Expense not found
// //  */
// // expenseRouter.delete(
// //   "/:id",
// //   authorize("tenant_super_admin"),
// //   deleteExpenseHandler,
// // );

// // export default expenseRouter;

// import express from "express";
// import {
//   createExpenseHandler,
//   listExpensesHandler,
//   getExpenseByIdHandler,
//   updateExpenseHandler,
//   getExpenseHistoryHandler,
//   deleteExpenseHandler,
// } from "../../controllers/expense.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   createExpenseSchema,
//   updateExpenseSchema,
// } from "../../dto/expense.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { requireFeature } from "../../middlewares/requireFeature.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";
// import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";
// import Expense from "../../db/models/expense";

// const expenseRouter = express.Router();
// expenseRouter.use(authenticate);
// // NEW - gated behind "expense_management" - covers both basic CRUD
// // here and the report/summary view in expenseReport.router.ts, since
// // both power the same single Expenses page for the tenant.
// expenseRouter.use(requireFeature("expense_management"));

// // Cashiers never touch expenses at all - only Store Manager
// // (location_admin) and above can see or log branch spending.
// expenseRouter.use(authorize("tenant_super_admin", "location_admin"));

// /**
//  * @openapi
//  * /expenses:
//  *   post:
//  *     summary: Log a new branch expense - tenant_super_admin or location_admin only
//  *     tags: [Expenses]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [locationId, category, amount, expenseDate]
//  *             properties:
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *               category:
//  *                 type: string
//  *                 enum: [rent, utilities, salaries, maintenance, inventory, marketing, other]
//  *               amount:
//  *                 type: number
//  *                 example: 15000
//  *               description:
//  *                 type: string
//  *               expenseDate:
//  *                 type: string
//  *                 format: date
//  *               paymentMode:
//  *                 type: string
//  *                 enum: [CASH, CARD, UPI]
//  *               receiptUrl:
//  *                 type: string
//  *     responses:
//  *       201:
//  *         description: Expense logged
//  *       400:
//  *         description: Location not found for this tenant
//  *       403:
//  *         description: You can only log expenses for your own branch
//  */
// // Reads the expense BEFORE it is edited/deleted so the audit line can say
// // what it was (category, amount, branch).
// async function expenseSnapshot(req: any) {
//   const e: any = await Expense.findOne({
//     where: { id: String(req.params.id), tenantId: req.user?.tenantId },
//     attributes: [
//       "id",
//       "category",
//       "amount",
//       "description",
//       "locationId",
//       "expenseDate",
//       "paymentMode",
//     ],
//     paranoid: false,
//   });
//   return e ? e.toJSON() : null;
// }

// expenseRouter.post(
//   "/",
//   validateRequestBody(createExpenseSchema),
//   createExpenseHandler,
// );

// /**
//  * @openapi
//  * /expenses:
//  *   get:
//  *     summary: List expenses, paginated - branch-scoped for Store Manager, tenant-wide for Super Admin
//  *     tags: [Expenses]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: query
//  *         name: page
//  *         schema:
//  *           type: integer
//  *           default: 1
//  *       - in: query
//  *         name: pageSize
//  *         schema:
//  *           type: integer
//  *           default: 20
//  *     responses:
//  *       200:
//  *         description: Paginated expense list
//  */
// expenseRouter.get("/", listExpensesHandler);

// /**
//  * @openapi
//  * /expenses/{id}:
//  *   get:
//  *     summary: Get one expense by ID
//  *     tags: [Expenses]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     responses:
//  *       200:
//  *         description: Expense found
//  *       403:
//  *         description: You don't have access to this branch's expenses
//  *       404:
//  *         description: Expense not found
//  */
// expenseRouter.get("/:id", getExpenseByIdHandler);

// /**
//  * @openapi
//  * /expenses/{id}:
//  *   patch:
//  *     summary: Edit an expense - remarks explaining the change are REQUIRED and permanently logged
//  *     tags: [Expenses]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [remarks]
//  *             properties:
//  *               category:
//  *                 type: string
//  *                 enum: [rent, utilities, salaries, maintenance, inventory, marketing, other]
//  *               amount:
//  *                 type: number
//  *               description:
//  *                 type: string
//  *               expenseDate:
//  *                 type: string
//  *                 format: date
//  *               paymentMode:
//  *                 type: string
//  *                 enum: [CASH, CARD, UPI]
//  *               receiptUrl:
//  *                 type: string
//  *               remarks:
//  *                 type: string
//  *                 description: Required - why this expense is being changed
//  *                 example: "Corrected amount - typo from original entry"
//  *     responses:
//  *       200:
//  *         description: Expense updated, edit logged
//  *       400:
//  *         description: remarks missing, or no actual field changed
//  *       403:
//  *         description: You don't have access to this branch's expenses
//  *       404:
//  *         description: Expense not found
//  */
// expenseRouter.patch(
//   "/:id",
//   validateRequestBody(updateExpenseSchema),
//   auditMoney({
//     entityType: "money.expense",
//     action: "update",
//     snapshot: expenseSnapshot,
//     describe: ({ req, before, body }) => ({
//       summary: `Edited expense${before ? ` "${(before as any).category}" (was Rs ${(before as any).amount})` : ""}`,
//       amount: body.amount !== undefined ? Number(body.amount) : null,
//       reason: body.remarks || null,
//       locationId: (before as any)?.locationId ?? null,
//       entityId: String(req.params.id),
//       extra: { changes: body },
//     }),
//   }),
//   updateExpenseHandler,
// );

// /**
//  * @openapi
//  * /expenses/{id}/history:
//  *   get:
//  *     summary: Full edit history for one expense - every past change with remarks, before/after values, and who made it
//  *     tags: [Expenses]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     responses:
//  *       200:
//  *         description: Edit history, newest first
//  *       404:
//  *         description: Expense not found
//  */
// expenseRouter.get("/:id/history", getExpenseHistoryHandler);

// /**
//  * @openapi
//  * /expenses/{id}:
//  *   delete:
//  *     summary: Permanently remove an expense - tenant_super_admin only
//  *     tags: [Expenses]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     responses:
//  *       200:
//  *         description: Expense deleted
//  *       403:
//  *         description: Not authorized (only tenant_super_admin can delete)
//  *       404:
//  *         description: Expense not found
//  */
// expenseRouter.delete(
//   "/:id",
//   authorize("tenant_super_admin"),
//   auditMoney({
//     entityType: "money.expense",
//     action: "delete",
//     snapshot: expenseSnapshot,
//     describe: ({ req, before }) => ({
//       summary: `Deleted expense${before ? ` "${(before as any).category}" of Rs ${(before as any).amount}` : ""}`,
//       amount: before ? Number((before as any).amount) : null,
//       locationId: (before as any)?.locationId ?? null,
//       entityId: String(req.params.id),
//     }),
//   }),
//   deleteExpenseHandler,
// );

// export default expenseRouter;

// import express from "express";
// import {
//   createExpenseHandler,
//   listExpensesHandler,
//   getExpenseByIdHandler,
//   updateExpenseHandler,
//   getExpenseHistoryHandler,
//   deleteExpenseHandler,
// } from "../../controllers/expense.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   createExpenseSchema,
//   updateExpenseSchema,
// } from "../../dto/expense.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { requireFeature } from "../../middlewares/requireFeature.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const expenseRouter = express.Router();
// expenseRouter.use(authenticate);
// // NEW - gated behind "expense_management" - covers both basic CRUD
// // here and the report/summary view in expenseReport.router.ts, since
// // both power the same single Expenses page for the tenant.
// expenseRouter.use(requireFeature("expense_management"));

// // Cashiers never touch expenses at all - only Store Manager
// // (location_admin) and above can see or log branch spending.
// expenseRouter.use(authorize("tenant_super_admin", "location_admin"));

// /**
//  * @openapi
//  * /expenses:
//  *   post:
//  *     summary: Log a new branch expense - tenant_super_admin or location_admin only
//  *     tags: [Expenses]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [locationId, category, amount, expenseDate]
//  *             properties:
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *               category:
//  *                 type: string
//  *                 enum: [rent, utilities, salaries, maintenance, inventory, marketing, other]
//  *               amount:
//  *                 type: number
//  *                 example: 15000
//  *               description:
//  *                 type: string
//  *               expenseDate:
//  *                 type: string
//  *                 format: date
//  *               paymentMode:
//  *                 type: string
//  *                 enum: [CASH, CARD, UPI]
//  *               receiptUrl:
//  *                 type: string
//  *     responses:
//  *       201:
//  *         description: Expense logged
//  *       400:
//  *         description: Location not found for this tenant
//  *       403:
//  *         description: You can only log expenses for your own branch
//  */
// expenseRouter.post(
//   "/",
//   validateRequestBody(createExpenseSchema),
//   createExpenseHandler,
// );

// /**
//  * @openapi
//  * /expenses:
//  *   get:
//  *     summary: List expenses, paginated - branch-scoped for Store Manager, tenant-wide for Super Admin
//  *     tags: [Expenses]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: query
//  *         name: page
//  *         schema:
//  *           type: integer
//  *           default: 1
//  *       - in: query
//  *         name: pageSize
//  *         schema:
//  *           type: integer
//  *           default: 20
//  *     responses:
//  *       200:
//  *         description: Paginated expense list
//  */
// expenseRouter.get("/", listExpensesHandler);

// /**
//  * @openapi
//  * /expenses/{id}:
//  *   get:
//  *     summary: Get one expense by ID
//  *     tags: [Expenses]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     responses:
//  *       200:
//  *         description: Expense found
//  *       403:
//  *         description: You don't have access to this branch's expenses
//  *       404:
//  *         description: Expense not found
//  */
// expenseRouter.get("/:id", getExpenseByIdHandler);

// /**
//  * @openapi
//  * /expenses/{id}:
//  *   patch:
//  *     summary: Edit an expense - remarks explaining the change are REQUIRED and permanently logged
//  *     tags: [Expenses]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [remarks]
//  *             properties:
//  *               category:
//  *                 type: string
//  *                 enum: [rent, utilities, salaries, maintenance, inventory, marketing, other]
//  *               amount:
//  *                 type: number
//  *               description:
//  *                 type: string
//  *               expenseDate:
//  *                 type: string
//  *                 format: date
//  *               paymentMode:
//  *                 type: string
//  *                 enum: [CASH, CARD, UPI]
//  *               receiptUrl:
//  *                 type: string
//  *               remarks:
//  *                 type: string
//  *                 description: Required - why this expense is being changed
//  *                 example: "Corrected amount - typo from original entry"
//  *     responses:
//  *       200:
//  *         description: Expense updated, edit logged
//  *       400:
//  *         description: remarks missing, or no actual field changed
//  *       403:
//  *         description: You don't have access to this branch's expenses
//  *       404:
//  *         description: Expense not found
//  */
// expenseRouter.patch(
//   "/:id",
//   validateRequestBody(updateExpenseSchema),
//   updateExpenseHandler,
// );

// /**
//  * @openapi
//  * /expenses/{id}/history:
//  *   get:
//  *     summary: Full edit history for one expense - every past change with remarks, before/after values, and who made it
//  *     tags: [Expenses]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     responses:
//  *       200:
//  *         description: Edit history, newest first
//  *       404:
//  *         description: Expense not found
//  */
// expenseRouter.get("/:id/history", getExpenseHistoryHandler);

// /**
//  * @openapi
//  * /expenses/{id}:
//  *   delete:
//  *     summary: Permanently remove an expense - tenant_super_admin only
//  *     tags: [Expenses]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     responses:
//  *       200:
//  *         description: Expense deleted
//  *       403:
//  *         description: Not authorized (only tenant_super_admin can delete)
//  *       404:
//  *         description: Expense not found
//  */
// expenseRouter.delete(
//   "/:id",
//   authorize("tenant_super_admin"),
//   deleteExpenseHandler,
// );

// export default expenseRouter;

import express from "express";
import {
  createExpenseHandler,
  listExpensesHandler,
  getExpenseByIdHandler,
  updateExpenseHandler,
  getExpenseHistoryHandler,
  deleteExpenseHandler,
} from "../../controllers/expense.controller";
import { validateRequestBody } from "../../validators";
import {
  createExpenseSchema,
  updateExpenseSchema,
} from "../../dto/expense.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { requireFeature } from "../../middlewares/requireFeature.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { requirePermission } from "../../middlewares/requirePermission.middleware";
import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";
import Expense from "../../db/models/expense";

const expenseRouter = express.Router();
expenseRouter.use(authenticate);
// NEW - gated behind "expense_management" - covers both basic CRUD
// here and the report/summary view in expenseReport.router.ts, since
// both power the same single Expenses page for the tenant.
expenseRouter.use(requireFeature("expense_management"));

// Cashiers never touch expenses at all - only Store Manager
// (location_admin) and above can see or log branch spending.
expenseRouter.use(authorize("tenant_super_admin", "location_admin"));

/**
 * @openapi
 * /expenses:
 *   post:
 *     summary: Log a new branch expense - tenant_super_admin or location_admin only
 *     tags: [Expenses]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [locationId, category, amount, expenseDate]
 *             properties:
 *               locationId:
 *                 type: string
 *                 format: uuid
 *               category:
 *                 type: string
 *                 enum: [rent, utilities, salaries, maintenance, inventory, marketing, other]
 *               amount:
 *                 type: number
 *                 example: 15000
 *               description:
 *                 type: string
 *               expenseDate:
 *                 type: string
 *                 format: date
 *               paymentMode:
 *                 type: string
 *                 enum: [CASH, CARD, UPI]
 *               receiptUrl:
 *                 type: string
 *     responses:
 *       201:
 *         description: Expense logged
 *       400:
 *         description: Location not found for this tenant
 *       403:
 *         description: You can only log expenses for your own branch
 */
// Reads the expense BEFORE it is edited/deleted so the audit line can say
// what it was (category, amount, branch).
async function expenseSnapshot(req: any) {
  const e: any = await Expense.findOne({
    where: { id: String(req.params.id), tenantId: req.user?.tenantId },
    attributes: [
      "id",
      "category",
      "amount",
      "description",
      "locationId",
      "expenseDate",
      "paymentMode",
    ],
    paranoid: false,
  });
  return e ? e.toJSON() : null;
}

expenseRouter.post(
  "/",
  requirePermission("expenses.create"),
  validateRequestBody(createExpenseSchema),
  createExpenseHandler,
);

/**
 * @openapi
 * /expenses:
 *   get:
 *     summary: List expenses, paginated - branch-scoped for Store Manager, tenant-wide for Super Admin
 *     tags: [Expenses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Paginated expense list
 */
expenseRouter.get("/", requirePermission("expenses.view"), listExpensesHandler);

/**
 * @openapi
 * /expenses/{id}:
 *   get:
 *     summary: Get one expense by ID
 *     tags: [Expenses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Expense found
 *       403:
 *         description: You don't have access to this branch's expenses
 *       404:
 *         description: Expense not found
 */
expenseRouter.get(
  "/:id",
  requirePermission("expenses.view"),
  getExpenseByIdHandler,
);

/**
 * @openapi
 * /expenses/{id}:
 *   patch:
 *     summary: Edit an expense - remarks explaining the change are REQUIRED and permanently logged
 *     tags: [Expenses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [remarks]
 *             properties:
 *               category:
 *                 type: string
 *                 enum: [rent, utilities, salaries, maintenance, inventory, marketing, other]
 *               amount:
 *                 type: number
 *               description:
 *                 type: string
 *               expenseDate:
 *                 type: string
 *                 format: date
 *               paymentMode:
 *                 type: string
 *                 enum: [CASH, CARD, UPI]
 *               receiptUrl:
 *                 type: string
 *               remarks:
 *                 type: string
 *                 description: Required - why this expense is being changed
 *                 example: "Corrected amount - typo from original entry"
 *     responses:
 *       200:
 *         description: Expense updated, edit logged
 *       400:
 *         description: remarks missing, or no actual field changed
 *       403:
 *         description: You don't have access to this branch's expenses
 *       404:
 *         description: Expense not found
 */
expenseRouter.patch(
  "/:id",
  requirePermission("expenses.edit"),
  validateRequestBody(updateExpenseSchema),
  auditMoney({
    entityType: "money.expense",
    action: "update",
    snapshot: expenseSnapshot,
    describe: ({ req, before, body }) => ({
      summary: `Edited expense${before ? ` "${(before as any).category}" (was Rs ${(before as any).amount})` : ""}`,
      amount: body.amount !== undefined ? Number(body.amount) : null,
      reason: body.remarks || null,
      locationId: (before as any)?.locationId ?? null,
      entityId: String(req.params.id),
      extra: { changes: body },
    }),
  }),
  updateExpenseHandler,
);

/**
 * @openapi
 * /expenses/{id}/history:
 *   get:
 *     summary: Full edit history for one expense - every past change with remarks, before/after values, and who made it
 *     tags: [Expenses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Edit history, newest first
 *       404:
 *         description: Expense not found
 */
expenseRouter.get(
  "/:id/history",
  requirePermission("expenses.view"),
  getExpenseHistoryHandler,
);

/**
 * @openapi
 * /expenses/{id}:
 *   delete:
 *     summary: Permanently remove an expense - tenant_super_admin only
 *     tags: [Expenses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Expense deleted
 *       403:
 *         description: Not authorized (only tenant_super_admin can delete)
 *       404:
 *         description: Expense not found
 */
expenseRouter.delete(
  "/:id",
  authorize("tenant_super_admin"),
  auditMoney({
    entityType: "money.expense",
    action: "delete",
    snapshot: expenseSnapshot,
    describe: ({ req, before }) => ({
      summary: `Deleted expense${before ? ` "${(before as any).category}" of Rs ${(before as any).amount}` : ""}`,
      amount: before ? Number((before as any).amount) : null,
      locationId: (before as any)?.locationId ?? null,
      entityId: String(req.params.id),
    }),
  }),
  deleteExpenseHandler,
);

export default expenseRouter;
