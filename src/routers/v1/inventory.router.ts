// import express from "express";
// import {
//   createItemHandler,
//   listItemsHandler,
//   getSummaryHandler,
//   updateItemHandler,
//   deleteItemHandler,
//   adjustStockHandler,
//   getLogsHandler,
// } from "../../controllers/inventory.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   createInventoryItemSchema,
//   updateInventoryItemSchema,
//   adjustStockSchema,
// } from "../../dto/inventory.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { requireFeature } from "../../middlewares/requireFeature.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const inventoryRouter = express.Router();
// inventoryRouter.use(authenticate);
// // NEW - gated behind "inventory_management"
// inventoryRouter.use(requireFeature("inventory_management"));
// // Operational stock management - Store Manager and above, not Cashier.
// inventoryRouter.use(authorize("tenant_super_admin", "location_admin"));

// /**
//  * @openapi
//  * /inventory/summary:
//  *   get:
//  *     summary: KPI summary - total SKUs, low stock, out of stock, total value, counts per category
//  *     tags: [Inventory]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: Summary object powering the 4 dashboard KPI cards
//  */
// // IMPORTANT: registered before "/:id"-style routes below - Express
// // matches routes in order, and "/:id" would otherwise swallow "/summary"
// // as if it were an item ID.
// inventoryRouter.get("/summary", getSummaryHandler);

// /**
//  * @openapi
//  * /inventory/logs:
//  *   get:
//  *     summary: Stock movement history for one item
//  *     tags: [Inventory]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: query
//  *         name: item_id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     responses:
//  *       200:
//  *         description: Movement log, newest first
//  *       404:
//  *         description: Inventory item not found
//  */
// inventoryRouter.get("/logs", getLogsHandler);

// /**
//  * @openapi
//  * /inventory:
//  *   get:
//  *     summary: List inventory items, optionally filtered by category
//  *     tags: [Inventory]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: query
//  *         name: category
//  *         schema:
//  *           type: string
//  *           enum: [prize, fnb, consumable, merchandise, other]
//  *     responses:
//  *       200:
//  *         description: Array of inventory items, each with computed low_stock and stock_value
//  */
// inventoryRouter.get("/", listItemsHandler);

// /**
//  * @openapi
//  * /inventory:
//  *   post:
//  *     summary: Add a new inventory item
//  *     tags: [Inventory]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [locationId, name]
//  *             properties:
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *               name:
//  *                 type: string
//  *                 example: "Rubik's Cube"
//  *               category:
//  *                 type: string
//  *                 enum: [prize, fnb, consumable, merchandise, other]
//  *               sku:
//  *                 type: string
//  *               unit:
//  *                 type: string
//  *                 example: pcs
//  *               stock_qty:
//  *                 type: integer
//  *               reorder_level:
//  *                 type: integer
//  *               cost_price:
//  *                 type: number
//  *               sale_price:
//  *                 type: number
//  *               description:
//  *                 type: string
//  *     responses:
//  *       201:
//  *         description: Item created
//  */
// inventoryRouter.post(
//   "/",
//   validateRequestBody(createInventoryItemSchema),
//   createItemHandler,
// );

// /**
//  * @openapi
//  * /inventory/{id}:
//  *   put:
//  *     summary: Full edit of an inventory item (does NOT change stock_qty - use /adjust for that)
//  *     tags: [Inventory]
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
//  *             properties:
//  *               name:
//  *                 type: string
//  *               category:
//  *                 type: string
//  *                 enum: [prize, fnb, consumable, merchandise, other]
//  *               sku:
//  *                 type: string
//  *               unit:
//  *                 type: string
//  *               reorder_level:
//  *                 type: integer
//  *               cost_price:
//  *                 type: number
//  *               sale_price:
//  *                 type: number
//  *               description:
//  *                 type: string
//  *     responses:
//  *       200:
//  *         description: Item updated
//  *       404:
//  *         description: Inventory item not found
//  */
// inventoryRouter.put(
//   "/:id",
//   validateRequestBody(updateInventoryItemSchema),
//   updateItemHandler,
// );

// /**
//  * @openapi
//  * /inventory/{id}/adjust:
//  *   post:
//  *     summary: Record a stock movement (Stock IN or Stock OUT) - the only way stock_qty should ever change
//  *     tags: [Inventory]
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
//  *             required: [change]
//  *             properties:
//  *               change:
//  *                 type: integer
//  *                 description: Positive for Stock IN, negative for Stock OUT
//  *                 example: -5
//  *               reason:
//  *                 type: string
//  *                 example: "Sold, wastage, breakage..."
//  *     responses:
//  *       200:
//  *         description: Movement recorded, resulting_qty clamped at 0 (never goes negative)
//  *       404:
//  *         description: Inventory item not found
//  */
// inventoryRouter.post(
//   "/:id/adjust",
//   validateRequestBody(adjustStockSchema),
//   adjustStockHandler,
// );

// /**
//  * @openapi
//  * /inventory/{id}:
//  *   delete:
//  *     summary: Delete an inventory item and its movement history
//  *     tags: [Inventory]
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
//  *         description: Item deleted
//  *       404:
//  *         description: Inventory item not found
//  */
// inventoryRouter.delete("/:id", deleteItemHandler);

// export default inventoryRouter;

import express from "express";
import { requirePermission } from "../../middlewares/requirePermission.middleware";
import {
  createItemHandler,
  listItemsHandler,
  getSummaryHandler,
  updateItemHandler,
  deleteItemHandler,
  adjustStockHandler,
  getLogsHandler,
} from "../../controllers/inventory.controller";
import { validateRequestBody } from "../../validators";
import {
  createInventoryItemSchema,
  updateInventoryItemSchema,
  adjustStockSchema,
} from "../../dto/inventory.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { requireFeature } from "../../middlewares/requireFeature.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const inventoryRouter = express.Router();
inventoryRouter.use(authenticate);
// NEW - gated behind "inventory_management"
inventoryRouter.use(requireFeature("inventory_management"));
// Operational stock management - Store Manager and above, not Cashier.
inventoryRouter.use(authorize("tenant_super_admin", "location_admin"));

/**
 * @openapi
 * /inventory/summary:
 *   get:
 *     summary: KPI summary - total SKUs, low stock, out of stock, total value, counts per category
 *     tags: [Inventory]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Summary object powering the 4 dashboard KPI cards
 */
// IMPORTANT: registered before "/:id"-style routes below - Express
// matches routes in order, and "/:id" would otherwise swallow "/summary"
// as if it were an item ID.
inventoryRouter.get(
  "/summary",
  requirePermission("inventory.view"),
  getSummaryHandler,
);

/**
 * @openapi
 * /inventory/logs:
 *   get:
 *     summary: Stock movement history for one item
 *     tags: [Inventory]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: item_id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Movement log, newest first
 *       404:
 *         description: Inventory item not found
 */
inventoryRouter.get(
  "/logs",
  requirePermission("inventory.view"),
  getLogsHandler,
);

/**
 * @openapi
 * /inventory:
 *   get:
 *     summary: List inventory items, optionally filtered by category
 *     tags: [Inventory]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *           enum: [prize, fnb, consumable, merchandise, other]
 *     responses:
 *       200:
 *         description: Array of inventory items, each with computed low_stock and stock_value
 */
inventoryRouter.get("/", requirePermission("inventory.view"), listItemsHandler);

/**
 * @openapi
 * /inventory:
 *   post:
 *     summary: Add a new inventory item
 *     tags: [Inventory]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [locationId, name]
 *             properties:
 *               locationId:
 *                 type: string
 *                 format: uuid
 *               name:
 *                 type: string
 *                 example: "Rubik's Cube"
 *               category:
 *                 type: string
 *                 enum: [prize, fnb, consumable, merchandise, other]
 *               sku:
 *                 type: string
 *               unit:
 *                 type: string
 *                 example: pcs
 *               stock_qty:
 *                 type: integer
 *               reorder_level:
 *                 type: integer
 *               cost_price:
 *                 type: number
 *               sale_price:
 *                 type: number
 *               description:
 *                 type: string
 *     responses:
 *       201:
 *         description: Item created
 */
inventoryRouter.post(
  "/",
  requirePermission("inventory.manage_items"),
  validateRequestBody(createInventoryItemSchema),
  createItemHandler,
);

/**
 * @openapi
 * /inventory/{id}:
 *   put:
 *     summary: Full edit of an inventory item (does NOT change stock_qty - use /adjust for that)
 *     tags: [Inventory]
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
 *             properties:
 *               name:
 *                 type: string
 *               category:
 *                 type: string
 *                 enum: [prize, fnb, consumable, merchandise, other]
 *               sku:
 *                 type: string
 *               unit:
 *                 type: string
 *               reorder_level:
 *                 type: integer
 *               cost_price:
 *                 type: number
 *               sale_price:
 *                 type: number
 *               description:
 *                 type: string
 *     responses:
 *       200:
 *         description: Item updated
 *       404:
 *         description: Inventory item not found
 */
inventoryRouter.put(
  "/:id",
  requirePermission("inventory.manage_items"),
  validateRequestBody(updateInventoryItemSchema),
  updateItemHandler,
);

/**
 * @openapi
 * /inventory/{id}/adjust:
 *   post:
 *     summary: Record a stock movement (Stock IN or Stock OUT) - the only way stock_qty should ever change
 *     tags: [Inventory]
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
 *             required: [change]
 *             properties:
 *               change:
 *                 type: integer
 *                 description: Positive for Stock IN, negative for Stock OUT
 *                 example: -5
 *               reason:
 *                 type: string
 *                 example: "Sold, wastage, breakage..."
 *     responses:
 *       200:
 *         description: Movement recorded, resulting_qty clamped at 0 (never goes negative)
 *       404:
 *         description: Inventory item not found
 */
inventoryRouter.post(
  "/:id/adjust",
  requirePermission("inventory.adjust_stock"),
  validateRequestBody(adjustStockSchema),
  adjustStockHandler,
);

/**
 * @openapi
 * /inventory/{id}:
 *   delete:
 *     summary: Delete an inventory item and its movement history
 *     tags: [Inventory]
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
 *         description: Item deleted
 *       404:
 *         description: Inventory item not found
 */
inventoryRouter.delete(
  "/:id",
  requirePermission("inventory.manage_items"),
  deleteItemHandler,
);

export default inventoryRouter;
