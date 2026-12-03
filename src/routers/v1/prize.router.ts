// // // // import express from "express";
// // // // import {
// // // //   createPrizeHandler,
// // // //   listPrizesHandler,
// // // //   receiveStockHandler,
// // // //   deletePrizeHandler,
// // // // } from "../../controllers/prize.controller";
// // // // import { validateRequestBody } from "../../validators";
// // // // import { createPrizeSchema, receiveStockSchema } from "../../dto/prize.dto";
// // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // import { authorize } from "../../middlewares/authorize.middleware";

// // // // const prizeRouter = express.Router();
// // // // prizeRouter.use(authenticate);

// // // // /**
// // // //  * @openapi
// // // //  * /prizes:
// // // //  *   get:
// // // //  *     summary: List the prize catalog (tenant-wide)
// // // //  *     tags: [Prizes]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Array of prizes
// // // //  */
// // // // prizeRouter.get("/", listPrizesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /prizes:
// // // //  *   post:
// // // //  *     summary: Add a new prize to the catalog - tenant_super_admin or location_admin only
// // // //  *     tags: [Prizes]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             required: [locationId, name, ticket_cost]
// // // //  *             properties:
// // // //  *               locationId:
// // // //  *                 type: string
// // // //  *                 format: uuid
// // // //  *               inventory_item_id:
// // // //  *                 type: string
// // // //  *                 format: uuid
// // // //  *                 nullable: true
// // // //  *                 description: Optional - links this prize to a real Inventory item so redeeming it also depletes the shared physical stock
// // // //  *               name:
// // // //  *                 type: string
// // // //  *               category:
// // // //  *                 type: string
// // // //  *                 example: Toys
// // // //  *               ticket_cost:
// // // //  *                 type: integer
// // // //  *               stock:
// // // //  *                 type: integer
// // // //  *               min_stock:
// // // //  *                 type: integer
// // // //  *     responses:
// // // //  *       201:
// // // //  *         description: Prize created
// // // //  */
// // // // prizeRouter.post(
// // // //   "/",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   validateRequestBody(createPrizeSchema),
// // // //   createPrizeHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /prizes/{id}/receive:
// // // //  *   post:
// // // //  *     summary: Receive new stock for a prize - any authenticated staff can do this
// // // //  *     tags: [Prizes]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     parameters:
// // // //  *       - in: path
// // // //  *         name: id
// // // //  *         required: true
// // // //  *         schema:
// // // //  *           type: string
// // // //  *           format: uuid
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             required: [qty]
// // // //  *             properties:
// // // //  *               qty:
// // // //  *                 type: integer
// // // //  *                 example: 10
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Stock updated
// // // //  *       404:
// // // //  *         description: Prize not found
// // // //  */
// // // // prizeRouter.post(
// // // //   "/:id/receive",
// // // //   validateRequestBody(receiveStockSchema),
// // // //   receiveStockHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /prizes/{id}:
// // // //  *   delete:
// // // //  *     summary: Delete a prize from the catalog - tenant_super_admin or location_admin only
// // // //  *     tags: [Prizes]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     parameters:
// // // //  *       - in: path
// // // //  *         name: id
// // // //  *         required: true
// // // //  *         schema:
// // // //  *           type: string
// // // //  *           format: uuid
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Prize deleted
// // // //  *       404:
// // // //  *         description: Prize not found
// // // //  */
// // // // prizeRouter.delete(
// // // //   "/:id",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   deletePrizeHandler,
// // // // );

// // // // export default prizeRouter;

// // // import express from "express";
// // // import {
// // //   createPrizeHandler,
// // //   listPrizesHandler,
// // //   receiveStockHandler,
// // //   updatePrizeHandler,
// // //   deletePrizeHandler,
// // // } from "../../controllers/prize.controller";
// // // import { validateRequestBody } from "../../validators";
// // // import {
// // //   createPrizeSchema,
// // //   receiveStockSchema,
// // //   updatePrizeSchema,
// // // } from "../../dto/prize.dto";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const prizeRouter = express.Router();
// // // prizeRouter.use(authenticate);

// // // /**
// // //  * @openapi
// // //  * /prizes:
// // //  *   get:
// // //  *     summary: List the prize catalog (tenant-wide)
// // //  *     tags: [Prizes]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: Array of prizes
// // //  */
// // // prizeRouter.get("/", listPrizesHandler);

// // // /**
// // //  * @openapi
// // //  * /prizes:
// // //  *   post:
// // //  *     summary: Add a new prize to the catalog - tenant_super_admin or location_admin only
// // //  *     tags: [Prizes]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [locationId, name, ticket_cost]
// // //  *             properties:
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               inventory_item_id:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *                 nullable: true
// // //  *                 description: Optional - links this prize to a real Inventory item so redeeming it also depletes the shared physical stock
// // //  *               name:
// // //  *                 type: string
// // //  *               category:
// // //  *                 type: string
// // //  *                 example: Toys
// // //  *               ticket_cost:
// // //  *                 type: integer
// // //  *               stock:
// // //  *                 type: integer
// // //  *               min_stock:
// // //  *                 type: integer
// // //  *     responses:
// // //  *       201:
// // //  *         description: Prize created
// // //  */
// // // prizeRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(createPrizeSchema),
// // //   createPrizeHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /prizes/{id}/receive:
// // //  *   post:
// // //  *     summary: Receive new stock for a prize - any authenticated staff can do this
// // //  *     tags: [Prizes]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [qty]
// // //  *             properties:
// // //  *               qty:
// // //  *                 type: integer
// // //  *                 example: 10
// // //  *     responses:
// // //  *       200:
// // //  *         description: Stock updated
// // //  *       404:
// // //  *         description: Prize not found
// // //  */
// // // prizeRouter.post(
// // //   "/:id/receive",
// // //   validateRequestBody(receiveStockSchema),
// // //   receiveStockHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /prizes/{id}:
// // //  *   patch:
// // //  *     summary: Disable/enable a prize or set its stock directly - tenant_super_admin or location_admin only
// // //  *     tags: [Prizes]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             properties:
// // //  *               is_active:
// // //  *                 type: boolean
// // //  *                 description: false pulls this prize off the redemption counter immediately, keeping its stock/history intact
// // //  *               stock:
// // //  *                 type: integer
// // //  *                 description: sets stock to this exact value (unlike /receive, which only adds)
// // //  *     responses:
// // //  *       200:
// // //  *         description: Prize updated
// // //  *       404:
// // //  *         description: Prize not found
// // //  */
// // // prizeRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(updatePrizeSchema),
// // //   updatePrizeHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /prizes/{id}:
// // //  *   delete:
// // //  *     summary: Delete a prize from the catalog - tenant_super_admin or location_admin only
// // //  *     tags: [Prizes]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *     responses:
// // //  *       200:
// // //  *         description: Prize deleted
// // //  *       404:
// // //  *         description: Prize not found
// // //  */
// // // prizeRouter.delete(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   deletePrizeHandler,
// // // );

// // // export default prizeRouter;

// // // import express from "express";
// // // import {
// // //   createPrizeHandler,
// // //   listPrizesHandler,
// // //   receiveStockHandler,
// // //   deletePrizeHandler,
// // // } from "../../controllers/prize.controller";
// // // import { validateRequestBody } from "../../validators";
// // // import { createPrizeSchema, receiveStockSchema } from "../../dto/prize.dto";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const prizeRouter = express.Router();
// // // prizeRouter.use(authenticate);

// // // /**
// // //  * @openapi
// // //  * /prizes:
// // //  *   get:
// // //  *     summary: List the prize catalog (tenant-wide)
// // //  *     tags: [Prizes]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: Array of prizes
// // //  */
// // // prizeRouter.get("/", listPrizesHandler);

// // // /**
// // //  * @openapi
// // //  * /prizes:
// // //  *   post:
// // //  *     summary: Add a new prize to the catalog - tenant_super_admin or location_admin only
// // //  *     tags: [Prizes]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [locationId, name, ticket_cost]
// // //  *             properties:
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               inventory_item_id:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *                 nullable: true
// // //  *                 description: Optional - links this prize to a real Inventory item so redeeming it also depletes the shared physical stock
// // //  *               name:
// // //  *                 type: string
// // //  *               category:
// // //  *                 type: string
// // //  *                 example: Toys
// // //  *               ticket_cost:
// // //  *                 type: integer
// // //  *               stock:
// // //  *                 type: integer
// // //  *               min_stock:
// // //  *                 type: integer
// // //  *     responses:
// // //  *       201:
// // //  *         description: Prize created
// // //  */
// // // prizeRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(createPrizeSchema),
// // //   createPrizeHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /prizes/{id}/receive:
// // //  *   post:
// // //  *     summary: Receive new stock for a prize - any authenticated staff can do this
// // //  *     tags: [Prizes]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [qty]
// // //  *             properties:
// // //  *               qty:
// // //  *                 type: integer
// // //  *                 example: 10
// // //  *     responses:
// // //  *       200:
// // //  *         description: Stock updated
// // //  *       404:
// // //  *         description: Prize not found
// // //  */
// // // prizeRouter.post(
// // //   "/:id/receive",
// // //   validateRequestBody(receiveStockSchema),
// // //   receiveStockHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /prizes/{id}:
// // //  *   delete:
// // //  *     summary: Delete a prize from the catalog - tenant_super_admin or location_admin only
// // //  *     tags: [Prizes]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *     responses:
// // //  *       200:
// // //  *         description: Prize deleted
// // //  *       404:
// // //  *         description: Prize not found
// // //  */
// // // prizeRouter.delete(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   deletePrizeHandler,
// // // );

// // // export default prizeRouter;

// // import express from "express";
// // import { requirePermission } from "../../middlewares/requirePermission.middleware";
// // import {
// //   createPrizeHandler,
// //   listPrizesHandler,
// //   receiveStockHandler,
// //   updatePrizeHandler,
// //   deletePrizeHandler,
// // } from "../../controllers/prize.controller";
// // import { validateRequestBody } from "../../validators";
// // import {
// //   createPrizeSchema,
// //   receiveStockSchema,
// //   updatePrizeSchema,
// // } from "../../dto/prize.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const prizeRouter = express.Router();
// // prizeRouter.use(authenticate);

// // /**
// //  * @openapi
// //  * /prizes:
// //  *   get:
// //  *     summary: List the prize catalog (tenant-wide)
// //  *     tags: [Prizes]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: Array of prizes
// //  */
// // prizeRouter.get("/", listPrizesHandler);

// // /**
// //  * @openapi
// //  * /prizes:
// //  *   post:
// //  *     summary: Add a new prize to the catalog - tenant_super_admin or location_admin only
// //  *     tags: [Prizes]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [locationId, name, ticket_cost]
// //  *             properties:
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               inventory_item_id:
// //  *                 type: string
// //  *                 format: uuid
// //  *                 nullable: true
// //  *                 description: Optional - links this prize to a real Inventory item so redeeming it also depletes the shared physical stock
// //  *               name:
// //  *                 type: string
// //  *               category:
// //  *                 type: string
// //  *                 example: Toys
// //  *               ticket_cost:
// //  *                 type: integer
// //  *               stock:
// //  *                 type: integer
// //  *               min_stock:
// //  *                 type: integer
// //  *     responses:
// //  *       201:
// //  *         description: Prize created
// //  */
// // prizeRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   requirePermission("redemption.manage_prizes"),
// //   validateRequestBody(createPrizeSchema),
// //   createPrizeHandler,
// // );

// // /**
// //  * @openapi
// //  * /prizes/{id}/receive:
// //  *   post:
// //  *     summary: Receive new stock for a prize - any authenticated staff can do this
// //  *     tags: [Prizes]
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
// //  *             required: [qty]
// //  *             properties:
// //  *               qty:
// //  *                 type: integer
// //  *                 example: 10
// //  *     responses:
// //  *       200:
// //  *         description: Stock updated
// //  *       404:
// //  *         description: Prize not found
// //  */
// // prizeRouter.post(
// //   "/:id/receive",
// //   validateRequestBody(receiveStockSchema),
// //   receiveStockHandler,
// // );

// // /**
// //  * @openapi
// //  * /prizes/{id}:
// //  *   patch:
// //  *     summary: Disable/enable a prize or set its stock directly - tenant_super_admin or location_admin only
// //  *     tags: [Prizes]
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
// //  *             properties:
// //  *               is_active:
// //  *                 type: boolean
// //  *                 description: false pulls this prize off the redemption counter immediately, keeping its stock/history intact
// //  *               stock:
// //  *                 type: integer
// //  *                 description: sets stock to this exact value (unlike /receive, which only adds)
// //  *     responses:
// //  *       200:
// //  *         description: Prize updated
// //  *       404:
// //  *         description: Prize not found
// //  */
// // prizeRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   requirePermission("redemption.manage_prizes"),
// //   validateRequestBody(updatePrizeSchema),
// //   updatePrizeHandler,
// // );

// // /**
// //  * @openapi
// //  * /prizes/{id}:
// //  *   delete:
// //  *     summary: Delete a prize from the catalog - tenant_super_admin or location_admin only
// //  *     tags: [Prizes]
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
// //  *         description: Prize deleted
// //  *       404:
// //  *         description: Prize not found
// //  */
// // prizeRouter.delete(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   requirePermission("redemption.manage_prizes"),
// //   deletePrizeHandler,
// // );

// // export default prizeRouter;

// // // import express from "express";
// // // import {
// // //   createPrizeHandler,
// // //   listPrizesHandler,
// // //   receiveStockHandler,
// // //   deletePrizeHandler,
// // // } from "../../controllers/prize.controller";
// // // import { validateRequestBody } from "../../validators";
// // // import { createPrizeSchema, receiveStockSchema } from "../../dto/prize.dto";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const prizeRouter = express.Router();
// // // prizeRouter.use(authenticate);

// // // /**
// // //  * @openapi
// // //  * /prizes:
// // //  *   get:
// // //  *     summary: List the prize catalog (tenant-wide)
// // //  *     tags: [Prizes]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: Array of prizes
// // //  */
// // // prizeRouter.get("/", listPrizesHandler);

// // // /**
// // //  * @openapi
// // //  * /prizes:
// // //  *   post:
// // //  *     summary: Add a new prize to the catalog - tenant_super_admin or location_admin only
// // //  *     tags: [Prizes]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [locationId, name, ticket_cost]
// // //  *             properties:
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               inventory_item_id:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *                 nullable: true
// // //  *                 description: Optional - links this prize to a real Inventory item so redeeming it also depletes the shared physical stock
// // //  *               name:
// // //  *                 type: string
// // //  *               category:
// // //  *                 type: string
// // //  *                 example: Toys
// // //  *               ticket_cost:
// // //  *                 type: integer
// // //  *               stock:
// // //  *                 type: integer
// // //  *               min_stock:
// // //  *                 type: integer
// // //  *     responses:
// // //  *       201:
// // //  *         description: Prize created
// // //  */
// // // prizeRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(createPrizeSchema),
// // //   createPrizeHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /prizes/{id}/receive:
// // //  *   post:
// // //  *     summary: Receive new stock for a prize - any authenticated staff can do this
// // //  *     tags: [Prizes]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [qty]
// // //  *             properties:
// // //  *               qty:
// // //  *                 type: integer
// // //  *                 example: 10
// // //  *     responses:
// // //  *       200:
// // //  *         description: Stock updated
// // //  *       404:
// // //  *         description: Prize not found
// // //  */
// // // prizeRouter.post(
// // //   "/:id/receive",
// // //   validateRequestBody(receiveStockSchema),
// // //   receiveStockHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /prizes/{id}:
// // //  *   delete:
// // //  *     summary: Delete a prize from the catalog - tenant_super_admin or location_admin only
// // //  *     tags: [Prizes]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *     responses:
// // //  *       200:
// // //  *         description: Prize deleted
// // //  *       404:
// // //  *         description: Prize not found
// // //  */
// // // prizeRouter.delete(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   deletePrizeHandler,
// // // );

// // // export default prizeRouter;

// // import express from "express";
// // import {
// //   createPrizeHandler,
// //   listPrizesHandler,
// //   receiveStockHandler,
// //   updatePrizeHandler,
// //   deletePrizeHandler,
// // } from "../../controllers/prize.controller";
// // import { validateRequestBody } from "../../validators";
// // import {
// //   createPrizeSchema,
// //   receiveStockSchema,
// //   updatePrizeSchema,
// // } from "../../dto/prize.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const prizeRouter = express.Router();
// // prizeRouter.use(authenticate);

// // /**
// //  * @openapi
// //  * /prizes:
// //  *   get:
// //  *     summary: List the prize catalog (tenant-wide)
// //  *     tags: [Prizes]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: Array of prizes
// //  */
// // prizeRouter.get("/", listPrizesHandler);

// // /**
// //  * @openapi
// //  * /prizes:
// //  *   post:
// //  *     summary: Add a new prize to the catalog - tenant_super_admin or location_admin only
// //  *     tags: [Prizes]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [locationId, name, ticket_cost]
// //  *             properties:
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               inventory_item_id:
// //  *                 type: string
// //  *                 format: uuid
// //  *                 nullable: true
// //  *                 description: Optional - links this prize to a real Inventory item so redeeming it also depletes the shared physical stock
// //  *               name:
// //  *                 type: string
// //  *               category:
// //  *                 type: string
// //  *                 example: Toys
// //  *               ticket_cost:
// //  *                 type: integer
// //  *               stock:
// //  *                 type: integer
// //  *               min_stock:
// //  *                 type: integer
// //  *     responses:
// //  *       201:
// //  *         description: Prize created
// //  */
// // prizeRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(createPrizeSchema),
// //   createPrizeHandler,
// // );

// // /**
// //  * @openapi
// //  * /prizes/{id}/receive:
// //  *   post:
// //  *     summary: Receive new stock for a prize - any authenticated staff can do this
// //  *     tags: [Prizes]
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
// //  *             required: [qty]
// //  *             properties:
// //  *               qty:
// //  *                 type: integer
// //  *                 example: 10
// //  *     responses:
// //  *       200:
// //  *         description: Stock updated
// //  *       404:
// //  *         description: Prize not found
// //  */
// // prizeRouter.post(
// //   "/:id/receive",
// //   validateRequestBody(receiveStockSchema),
// //   receiveStockHandler,
// // );

// // /**
// //  * @openapi
// //  * /prizes/{id}:
// //  *   patch:
// //  *     summary: Disable/enable a prize or set its stock directly - tenant_super_admin or location_admin only
// //  *     tags: [Prizes]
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
// //  *             properties:
// //  *               is_active:
// //  *                 type: boolean
// //  *                 description: false pulls this prize off the redemption counter immediately, keeping its stock/history intact
// //  *               stock:
// //  *                 type: integer
// //  *                 description: sets stock to this exact value (unlike /receive, which only adds)
// //  *     responses:
// //  *       200:
// //  *         description: Prize updated
// //  *       404:
// //  *         description: Prize not found
// //  */
// // prizeRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(updatePrizeSchema),
// //   updatePrizeHandler,
// // );

// // /**
// //  * @openapi
// //  * /prizes/{id}:
// //  *   delete:
// //  *     summary: Delete a prize from the catalog - tenant_super_admin or location_admin only
// //  *     tags: [Prizes]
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
// //  *         description: Prize deleted
// //  *       404:
// //  *         description: Prize not found
// //  */
// // prizeRouter.delete(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   deletePrizeHandler,
// // );

// // export default prizeRouter;

// // import express from "express";
// // import {
// //   createPrizeHandler,
// //   listPrizesHandler,
// //   receiveStockHandler,
// //   deletePrizeHandler,
// // } from "../../controllers/prize.controller";
// // import { validateRequestBody } from "../../validators";
// // import { createPrizeSchema, receiveStockSchema } from "../../dto/prize.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const prizeRouter = express.Router();
// // prizeRouter.use(authenticate);

// // /**
// //  * @openapi
// //  * /prizes:
// //  *   get:
// //  *     summary: List the prize catalog (tenant-wide)
// //  *     tags: [Prizes]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: Array of prizes
// //  */
// // prizeRouter.get("/", listPrizesHandler);

// // /**
// //  * @openapi
// //  * /prizes:
// //  *   post:
// //  *     summary: Add a new prize to the catalog - tenant_super_admin or location_admin only
// //  *     tags: [Prizes]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [locationId, name, ticket_cost]
// //  *             properties:
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               inventory_item_id:
// //  *                 type: string
// //  *                 format: uuid
// //  *                 nullable: true
// //  *                 description: Optional - links this prize to a real Inventory item so redeeming it also depletes the shared physical stock
// //  *               name:
// //  *                 type: string
// //  *               category:
// //  *                 type: string
// //  *                 example: Toys
// //  *               ticket_cost:
// //  *                 type: integer
// //  *               stock:
// //  *                 type: integer
// //  *               min_stock:
// //  *                 type: integer
// //  *     responses:
// //  *       201:
// //  *         description: Prize created
// //  */
// // prizeRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(createPrizeSchema),
// //   createPrizeHandler,
// // );

// // /**
// //  * @openapi
// //  * /prizes/{id}/receive:
// //  *   post:
// //  *     summary: Receive new stock for a prize - any authenticated staff can do this
// //  *     tags: [Prizes]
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
// //  *             required: [qty]
// //  *             properties:
// //  *               qty:
// //  *                 type: integer
// //  *                 example: 10
// //  *     responses:
// //  *       200:
// //  *         description: Stock updated
// //  *       404:
// //  *         description: Prize not found
// //  */
// // prizeRouter.post(
// //   "/:id/receive",
// //   validateRequestBody(receiveStockSchema),
// //   receiveStockHandler,
// // );

// // /**
// //  * @openapi
// //  * /prizes/{id}:
// //  *   delete:
// //  *     summary: Delete a prize from the catalog - tenant_super_admin or location_admin only
// //  *     tags: [Prizes]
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
// //  *         description: Prize deleted
// //  *       404:
// //  *         description: Prize not found
// //  */
// // prizeRouter.delete(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   deletePrizeHandler,
// // );

// // export default prizeRouter;

// import express from "express";
// import { requirePermission } from "../../middlewares/requirePermission.middleware";
// import {
//   createPrizeHandler,
//   listPrizesHandler,
//   receiveStockHandler,
//   updatePrizeHandler,
//   deletePrizeHandler,
// } from "../../controllers/prize.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   createPrizeSchema,
//   receiveStockSchema,
//   updatePrizeSchema,
// } from "../../dto/prize.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const prizeRouter = express.Router();
// prizeRouter.use(authenticate);

// /**
//  * @openapi
//  * /prizes:
//  *   get:
//  *     summary: List the prize catalog (tenant-wide)
//  *     tags: [Prizes]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: Array of prizes
//  */
// prizeRouter.get("/", listPrizesHandler);

// /**
//  * @openapi
//  * /prizes:
//  *   post:
//  *     summary: Add a new prize to the catalog - tenant_super_admin or location_admin only
//  *     tags: [Prizes]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [locationId, name, ticket_cost]
//  *             properties:
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *               inventory_item_id:
//  *                 type: string
//  *                 format: uuid
//  *                 nullable: true
//  *                 description: Optional - links this prize to a real Inventory item so redeeming it also depletes the shared physical stock
//  *               name:
//  *                 type: string
//  *               category:
//  *                 type: string
//  *                 example: Toys
//  *               ticket_cost:
//  *                 type: integer
//  *               stock:
//  *                 type: integer
//  *               min_stock:
//  *                 type: integer
//  *     responses:
//  *       201:
//  *         description: Prize created
//  */
// prizeRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   requirePermission("redemption.manage_prizes"),
//   validateRequestBody(createPrizeSchema),
//   createPrizeHandler,
// );

// /**
//  * @openapi
//  * /prizes/{id}/receive:
//  *   post:
//  *     summary: Receive new stock for a prize - any authenticated staff can do this
//  *     tags: [Prizes]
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
//  *             required: [qty]
//  *             properties:
//  *               qty:
//  *                 type: integer
//  *                 example: 10
//  *     responses:
//  *       200:
//  *         description: Stock updated
//  *       404:
//  *         description: Prize not found
//  */
// prizeRouter.post(
//   "/:id/receive",
//   validateRequestBody(receiveStockSchema),
//   receiveStockHandler,
// );

// /**
//  * @openapi
//  * /prizes/{id}:
//  *   patch:
//  *     summary: Disable/enable a prize or set its stock directly - tenant_super_admin or location_admin only
//  *     tags: [Prizes]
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
//  *               is_active:
//  *                 type: boolean
//  *                 description: false pulls this prize off the redemption counter immediately, keeping its stock/history intact
//  *               stock:
//  *                 type: integer
//  *                 description: sets stock to this exact value (unlike /receive, which only adds)
//  *     responses:
//  *       200:
//  *         description: Prize updated
//  *       404:
//  *         description: Prize not found
//  */
// prizeRouter.patch(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   requirePermission("redemption.manage_prizes"),
//   validateRequestBody(updatePrizeSchema),
//   updatePrizeHandler,
// );

// /**
//  * @openapi
//  * /prizes/{id}:
//  *   delete:
//  *     summary: Delete a prize from the catalog - tenant_super_admin or location_admin only
//  *     tags: [Prizes]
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
//  *         description: Prize deleted
//  *       404:
//  *         description: Prize not found
//  */
// prizeRouter.delete(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   requirePermission("redemption.manage_prizes"),
//   deletePrizeHandler,
// );

// export default prizeRouter;

// // // import express from "express";
// // // import {
// // //   createPrizeHandler,
// // //   listPrizesHandler,
// // //   receiveStockHandler,
// // //   deletePrizeHandler,
// // // } from "../../controllers/prize.controller";
// // // import { validateRequestBody } from "../../validators";
// // // import { createPrizeSchema, receiveStockSchema } from "../../dto/prize.dto";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const prizeRouter = express.Router();
// // // prizeRouter.use(authenticate);

// // // /**
// // //  * @openapi
// // //  * /prizes:
// // //  *   get:
// // //  *     summary: List the prize catalog (tenant-wide)
// // //  *     tags: [Prizes]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: Array of prizes
// // //  */
// // // prizeRouter.get("/", listPrizesHandler);

// // // /**
// // //  * @openapi
// // //  * /prizes:
// // //  *   post:
// // //  *     summary: Add a new prize to the catalog - tenant_super_admin or location_admin only
// // //  *     tags: [Prizes]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [locationId, name, ticket_cost]
// // //  *             properties:
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               inventory_item_id:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *                 nullable: true
// // //  *                 description: Optional - links this prize to a real Inventory item so redeeming it also depletes the shared physical stock
// // //  *               name:
// // //  *                 type: string
// // //  *               category:
// // //  *                 type: string
// // //  *                 example: Toys
// // //  *               ticket_cost:
// // //  *                 type: integer
// // //  *               stock:
// // //  *                 type: integer
// // //  *               min_stock:
// // //  *                 type: integer
// // //  *     responses:
// // //  *       201:
// // //  *         description: Prize created
// // //  */
// // // prizeRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(createPrizeSchema),
// // //   createPrizeHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /prizes/{id}/receive:
// // //  *   post:
// // //  *     summary: Receive new stock for a prize - any authenticated staff can do this
// // //  *     tags: [Prizes]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [qty]
// // //  *             properties:
// // //  *               qty:
// // //  *                 type: integer
// // //  *                 example: 10
// // //  *     responses:
// // //  *       200:
// // //  *         description: Stock updated
// // //  *       404:
// // //  *         description: Prize not found
// // //  */
// // // prizeRouter.post(
// // //   "/:id/receive",
// // //   validateRequestBody(receiveStockSchema),
// // //   receiveStockHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /prizes/{id}:
// // //  *   delete:
// // //  *     summary: Delete a prize from the catalog - tenant_super_admin or location_admin only
// // //  *     tags: [Prizes]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *     responses:
// // //  *       200:
// // //  *         description: Prize deleted
// // //  *       404:
// // //  *         description: Prize not found
// // //  */
// // // prizeRouter.delete(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   deletePrizeHandler,
// // // );

// // // export default prizeRouter;

// // import express from "express";
// // import {
// //   createPrizeHandler,
// //   listPrizesHandler,
// //   receiveStockHandler,
// //   updatePrizeHandler,
// //   deletePrizeHandler,
// // } from "../../controllers/prize.controller";
// // import { validateRequestBody } from "../../validators";
// // import {
// //   createPrizeSchema,
// //   receiveStockSchema,
// //   updatePrizeSchema,
// // } from "../../dto/prize.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const prizeRouter = express.Router();
// // prizeRouter.use(authenticate);

// // /**
// //  * @openapi
// //  * /prizes:
// //  *   get:
// //  *     summary: List the prize catalog (tenant-wide)
// //  *     tags: [Prizes]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: Array of prizes
// //  */
// // prizeRouter.get("/", listPrizesHandler);

// // /**
// //  * @openapi
// //  * /prizes:
// //  *   post:
// //  *     summary: Add a new prize to the catalog - tenant_super_admin or location_admin only
// //  *     tags: [Prizes]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [locationId, name, ticket_cost]
// //  *             properties:
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               inventory_item_id:
// //  *                 type: string
// //  *                 format: uuid
// //  *                 nullable: true
// //  *                 description: Optional - links this prize to a real Inventory item so redeeming it also depletes the shared physical stock
// //  *               name:
// //  *                 type: string
// //  *               category:
// //  *                 type: string
// //  *                 example: Toys
// //  *               ticket_cost:
// //  *                 type: integer
// //  *               stock:
// //  *                 type: integer
// //  *               min_stock:
// //  *                 type: integer
// //  *     responses:
// //  *       201:
// //  *         description: Prize created
// //  */
// // prizeRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(createPrizeSchema),
// //   createPrizeHandler,
// // );

// // /**
// //  * @openapi
// //  * /prizes/{id}/receive:
// //  *   post:
// //  *     summary: Receive new stock for a prize - any authenticated staff can do this
// //  *     tags: [Prizes]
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
// //  *             required: [qty]
// //  *             properties:
// //  *               qty:
// //  *                 type: integer
// //  *                 example: 10
// //  *     responses:
// //  *       200:
// //  *         description: Stock updated
// //  *       404:
// //  *         description: Prize not found
// //  */
// // prizeRouter.post(
// //   "/:id/receive",
// //   validateRequestBody(receiveStockSchema),
// //   receiveStockHandler,
// // );

// // /**
// //  * @openapi
// //  * /prizes/{id}:
// //  *   patch:
// //  *     summary: Disable/enable a prize or set its stock directly - tenant_super_admin or location_admin only
// //  *     tags: [Prizes]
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
// //  *             properties:
// //  *               is_active:
// //  *                 type: boolean
// //  *                 description: false pulls this prize off the redemption counter immediately, keeping its stock/history intact
// //  *               stock:
// //  *                 type: integer
// //  *                 description: sets stock to this exact value (unlike /receive, which only adds)
// //  *     responses:
// //  *       200:
// //  *         description: Prize updated
// //  *       404:
// //  *         description: Prize not found
// //  */
// // prizeRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(updatePrizeSchema),
// //   updatePrizeHandler,
// // );

// // /**
// //  * @openapi
// //  * /prizes/{id}:
// //  *   delete:
// //  *     summary: Delete a prize from the catalog - tenant_super_admin or location_admin only
// //  *     tags: [Prizes]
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
// //  *         description: Prize deleted
// //  *       404:
// //  *         description: Prize not found
// //  */
// // prizeRouter.delete(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   deletePrizeHandler,
// // );

// // export default prizeRouter;

// // import express from "express";
// // import {
// //   createPrizeHandler,
// //   listPrizesHandler,
// //   receiveStockHandler,
// //   deletePrizeHandler,
// // } from "../../controllers/prize.controller";
// // import { validateRequestBody } from "../../validators";
// // import { createPrizeSchema, receiveStockSchema } from "../../dto/prize.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const prizeRouter = express.Router();
// // prizeRouter.use(authenticate);

// // /**
// //  * @openapi
// //  * /prizes:
// //  *   get:
// //  *     summary: List the prize catalog (tenant-wide)
// //  *     tags: [Prizes]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: Array of prizes
// //  */
// // prizeRouter.get("/", listPrizesHandler);

// // /**
// //  * @openapi
// //  * /prizes:
// //  *   post:
// //  *     summary: Add a new prize to the catalog - tenant_super_admin or location_admin only
// //  *     tags: [Prizes]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [locationId, name, ticket_cost]
// //  *             properties:
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               inventory_item_id:
// //  *                 type: string
// //  *                 format: uuid
// //  *                 nullable: true
// //  *                 description: Optional - links this prize to a real Inventory item so redeeming it also depletes the shared physical stock
// //  *               name:
// //  *                 type: string
// //  *               category:
// //  *                 type: string
// //  *                 example: Toys
// //  *               ticket_cost:
// //  *                 type: integer
// //  *               stock:
// //  *                 type: integer
// //  *               min_stock:
// //  *                 type: integer
// //  *     responses:
// //  *       201:
// //  *         description: Prize created
// //  */
// // prizeRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(createPrizeSchema),
// //   createPrizeHandler,
// // );

// // /**
// //  * @openapi
// //  * /prizes/{id}/receive:
// //  *   post:
// //  *     summary: Receive new stock for a prize - any authenticated staff can do this
// //  *     tags: [Prizes]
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
// //  *             required: [qty]
// //  *             properties:
// //  *               qty:
// //  *                 type: integer
// //  *                 example: 10
// //  *     responses:
// //  *       200:
// //  *         description: Stock updated
// //  *       404:
// //  *         description: Prize not found
// //  */
// // prizeRouter.post(
// //   "/:id/receive",
// //   validateRequestBody(receiveStockSchema),
// //   receiveStockHandler,
// // );

// // /**
// //  * @openapi
// //  * /prizes/{id}:
// //  *   delete:
// //  *     summary: Delete a prize from the catalog - tenant_super_admin or location_admin only
// //  *     tags: [Prizes]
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
// //  *         description: Prize deleted
// //  *       404:
// //  *         description: Prize not found
// //  */
// // prizeRouter.delete(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   deletePrizeHandler,
// // );

// // export default prizeRouter;

// import express from "express";
// import { requirePermission } from "../../middlewares/requirePermission.middleware";
// import {
//   createPrizeHandler,
//   listPrizesHandler,
//   receiveStockHandler,
//   updatePrizeHandler,
//   deletePrizeHandler,
// } from "../../controllers/prize.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   createPrizeSchema,
//   receiveStockSchema,
//   updatePrizeSchema,
// } from "../../dto/prize.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const prizeRouter = express.Router();
// prizeRouter.use(authenticate);

// /**
//  * @openapi
//  * /prizes:
//  *   get:
//  *     summary: List the prize catalog (tenant-wide)
//  *     tags: [Prizes]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: Array of prizes
//  */
// prizeRouter.get("/", listPrizesHandler);

// /**
//  * @openapi
//  * /prizes:
//  *   post:
//  *     summary: Add a new prize to the catalog - tenant_super_admin or location_admin only
//  *     tags: [Prizes]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [locationId, name, ticket_cost]
//  *             properties:
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *               inventory_item_id:
//  *                 type: string
//  *                 format: uuid
//  *                 nullable: true
//  *                 description: Optional - links this prize to a real Inventory item so redeeming it also depletes the shared physical stock
//  *               name:
//  *                 type: string
//  *               category:
//  *                 type: string
//  *                 example: Toys
//  *               ticket_cost:
//  *                 type: integer
//  *               stock:
//  *                 type: integer
//  *               min_stock:
//  *                 type: integer
//  *     responses:
//  *       201:
//  *         description: Prize created
//  */
// prizeRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("redemption.manage_prizes"),
//   validateRequestBody(createPrizeSchema),
//   createPrizeHandler,
// );

// /**
//  * @openapi
//  * /prizes/{id}/receive:
//  *   post:
//  *     summary: Receive new stock for a prize - any authenticated staff can do this
//  *     tags: [Prizes]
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
//  *             required: [qty]
//  *             properties:
//  *               qty:
//  *                 type: integer
//  *                 example: 10
//  *     responses:
//  *       200:
//  *         description: Stock updated
//  *       404:
//  *         description: Prize not found
//  */
// prizeRouter.post(
//   "/:id/receive",
//   validateRequestBody(receiveStockSchema),
//   receiveStockHandler,
// );

// /**
//  * @openapi
//  * /prizes/{id}:
//  *   patch:
//  *     summary: Disable/enable a prize or set its stock directly - tenant_super_admin or location_admin only
//  *     tags: [Prizes]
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
//  *               is_active:
//  *                 type: boolean
//  *                 description: false pulls this prize off the redemption counter immediately, keeping its stock/history intact
//  *               stock:
//  *                 type: integer
//  *                 description: sets stock to this exact value (unlike /receive, which only adds)
//  *     responses:
//  *       200:
//  *         description: Prize updated
//  *       404:
//  *         description: Prize not found
//  */
// prizeRouter.patch(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("redemption.manage_prizes"),
//   validateRequestBody(updatePrizeSchema),
//   updatePrizeHandler,
// );

// /**
//  * @openapi
//  * /prizes/{id}:
//  *   delete:
//  *     summary: Delete a prize from the catalog - tenant_super_admin or location_admin only
//  *     tags: [Prizes]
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
//  *         description: Prize deleted
//  *       404:
//  *         description: Prize not found
//  */
// prizeRouter.delete(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("redemption.manage_prizes"),
//   deletePrizeHandler,
// );

// export default prizeRouter;

// // import express from "express";
// // import {
// //   createPrizeHandler,
// //   listPrizesHandler,
// //   receiveStockHandler,
// //   deletePrizeHandler,
// // } from "../../controllers/prize.controller";
// // import { validateRequestBody } from "../../validators";
// // import { createPrizeSchema, receiveStockSchema } from "../../dto/prize.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const prizeRouter = express.Router();
// // prizeRouter.use(authenticate);

// // /**
// //  * @openapi
// //  * /prizes:
// //  *   get:
// //  *     summary: List the prize catalog (tenant-wide)
// //  *     tags: [Prizes]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: Array of prizes
// //  */
// // prizeRouter.get("/", listPrizesHandler);

// // /**
// //  * @openapi
// //  * /prizes:
// //  *   post:
// //  *     summary: Add a new prize to the catalog - tenant_super_admin or location_admin only
// //  *     tags: [Prizes]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [locationId, name, ticket_cost]
// //  *             properties:
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               inventory_item_id:
// //  *                 type: string
// //  *                 format: uuid
// //  *                 nullable: true
// //  *                 description: Optional - links this prize to a real Inventory item so redeeming it also depletes the shared physical stock
// //  *               name:
// //  *                 type: string
// //  *               category:
// //  *                 type: string
// //  *                 example: Toys
// //  *               ticket_cost:
// //  *                 type: integer
// //  *               stock:
// //  *                 type: integer
// //  *               min_stock:
// //  *                 type: integer
// //  *     responses:
// //  *       201:
// //  *         description: Prize created
// //  */
// // prizeRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(createPrizeSchema),
// //   createPrizeHandler,
// // );

// // /**
// //  * @openapi
// //  * /prizes/{id}/receive:
// //  *   post:
// //  *     summary: Receive new stock for a prize - any authenticated staff can do this
// //  *     tags: [Prizes]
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
// //  *             required: [qty]
// //  *             properties:
// //  *               qty:
// //  *                 type: integer
// //  *                 example: 10
// //  *     responses:
// //  *       200:
// //  *         description: Stock updated
// //  *       404:
// //  *         description: Prize not found
// //  */
// // prizeRouter.post(
// //   "/:id/receive",
// //   validateRequestBody(receiveStockSchema),
// //   receiveStockHandler,
// // );

// // /**
// //  * @openapi
// //  * /prizes/{id}:
// //  *   delete:
// //  *     summary: Delete a prize from the catalog - tenant_super_admin or location_admin only
// //  *     tags: [Prizes]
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
// //  *         description: Prize deleted
// //  *       404:
// //  *         description: Prize not found
// //  */
// // prizeRouter.delete(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   deletePrizeHandler,
// // );

// // export default prizeRouter;

// import express from "express";
// import {
//   createPrizeHandler,
//   listPrizesHandler,
//   receiveStockHandler,
//   updatePrizeHandler,
//   deletePrizeHandler,
// } from "../../controllers/prize.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   createPrizeSchema,
//   receiveStockSchema,
//   updatePrizeSchema,
// } from "../../dto/prize.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const prizeRouter = express.Router();
// prizeRouter.use(authenticate);

// /**
//  * @openapi
//  * /prizes:
//  *   get:
//  *     summary: List the prize catalog (tenant-wide)
//  *     tags: [Prizes]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: Array of prizes
//  */
// prizeRouter.get("/", listPrizesHandler);

// /**
//  * @openapi
//  * /prizes:
//  *   post:
//  *     summary: Add a new prize to the catalog - tenant_super_admin or location_admin only
//  *     tags: [Prizes]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [locationId, name, ticket_cost]
//  *             properties:
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *               inventory_item_id:
//  *                 type: string
//  *                 format: uuid
//  *                 nullable: true
//  *                 description: Optional - links this prize to a real Inventory item so redeeming it also depletes the shared physical stock
//  *               name:
//  *                 type: string
//  *               category:
//  *                 type: string
//  *                 example: Toys
//  *               ticket_cost:
//  *                 type: integer
//  *               stock:
//  *                 type: integer
//  *               min_stock:
//  *                 type: integer
//  *     responses:
//  *       201:
//  *         description: Prize created
//  */
// prizeRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(createPrizeSchema),
//   createPrizeHandler,
// );

// /**
//  * @openapi
//  * /prizes/{id}/receive:
//  *   post:
//  *     summary: Receive new stock for a prize - any authenticated staff can do this
//  *     tags: [Prizes]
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
//  *             required: [qty]
//  *             properties:
//  *               qty:
//  *                 type: integer
//  *                 example: 10
//  *     responses:
//  *       200:
//  *         description: Stock updated
//  *       404:
//  *         description: Prize not found
//  */
// prizeRouter.post(
//   "/:id/receive",
//   validateRequestBody(receiveStockSchema),
//   receiveStockHandler,
// );

// /**
//  * @openapi
//  * /prizes/{id}:
//  *   patch:
//  *     summary: Disable/enable a prize or set its stock directly - tenant_super_admin or location_admin only
//  *     tags: [Prizes]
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
//  *               is_active:
//  *                 type: boolean
//  *                 description: false pulls this prize off the redemption counter immediately, keeping its stock/history intact
//  *               stock:
//  *                 type: integer
//  *                 description: sets stock to this exact value (unlike /receive, which only adds)
//  *     responses:
//  *       200:
//  *         description: Prize updated
//  *       404:
//  *         description: Prize not found
//  */
// prizeRouter.patch(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(updatePrizeSchema),
//   updatePrizeHandler,
// );

// /**
//  * @openapi
//  * /prizes/{id}:
//  *   delete:
//  *     summary: Delete a prize from the catalog - tenant_super_admin or location_admin only
//  *     tags: [Prizes]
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
//  *         description: Prize deleted
//  *       404:
//  *         description: Prize not found
//  */
// prizeRouter.delete(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   deletePrizeHandler,
// );

// export default prizeRouter;

// import express from "express";
// import {
//   createPrizeHandler,
//   listPrizesHandler,
//   receiveStockHandler,
//   deletePrizeHandler,
// } from "../../controllers/prize.controller";
// import { validateRequestBody } from "../../validators";
// import { createPrizeSchema, receiveStockSchema } from "../../dto/prize.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const prizeRouter = express.Router();
// prizeRouter.use(authenticate);

// /**
//  * @openapi
//  * /prizes:
//  *   get:
//  *     summary: List the prize catalog (tenant-wide)
//  *     tags: [Prizes]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: Array of prizes
//  */
// prizeRouter.get("/", listPrizesHandler);

// /**
//  * @openapi
//  * /prizes:
//  *   post:
//  *     summary: Add a new prize to the catalog - tenant_super_admin or location_admin only
//  *     tags: [Prizes]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [locationId, name, ticket_cost]
//  *             properties:
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *               inventory_item_id:
//  *                 type: string
//  *                 format: uuid
//  *                 nullable: true
//  *                 description: Optional - links this prize to a real Inventory item so redeeming it also depletes the shared physical stock
//  *               name:
//  *                 type: string
//  *               category:
//  *                 type: string
//  *                 example: Toys
//  *               ticket_cost:
//  *                 type: integer
//  *               stock:
//  *                 type: integer
//  *               min_stock:
//  *                 type: integer
//  *     responses:
//  *       201:
//  *         description: Prize created
//  */
// prizeRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(createPrizeSchema),
//   createPrizeHandler,
// );

// /**
//  * @openapi
//  * /prizes/{id}/receive:
//  *   post:
//  *     summary: Receive new stock for a prize - any authenticated staff can do this
//  *     tags: [Prizes]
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
//  *             required: [qty]
//  *             properties:
//  *               qty:
//  *                 type: integer
//  *                 example: 10
//  *     responses:
//  *       200:
//  *         description: Stock updated
//  *       404:
//  *         description: Prize not found
//  */
// prizeRouter.post(
//   "/:id/receive",
//   validateRequestBody(receiveStockSchema),
//   receiveStockHandler,
// );

// /**
//  * @openapi
//  * /prizes/{id}:
//  *   delete:
//  *     summary: Delete a prize from the catalog - tenant_super_admin or location_admin only
//  *     tags: [Prizes]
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
//  *         description: Prize deleted
//  *       404:
//  *         description: Prize not found
//  */
// prizeRouter.delete(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   deletePrizeHandler,
// );

// export default prizeRouter;

import express from "express";
import { requirePermission } from "../../middlewares/requirePermission.middleware";
import {
  listPrizeCategoriesHandler,
  createPrizeCategoryHandler,
  deletePrizeCategoryHandler,
  createPrizeHandler,
  listPrizesHandler,
  receiveStockHandler,
  updatePrizeHandler,
  deletePrizeHandler,
} from "../../controllers/prize.controller";
import { validateRequestBody } from "../../validators";
import {
  createPrizeSchema,
  receiveStockSchema,
  updatePrizeSchema,
} from "../../dto/prize.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const prizeRouter = express.Router();
prizeRouter.use(authenticate);

/**
 * @openapi
 * /prizes:
 *   get:
 *     summary: List the prize catalog (tenant-wide)
 *     tags: [Prizes]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Array of prizes
 */
prizeRouter.get("/", listPrizesHandler);

// Prize categories (Redemption -> Manage categories). Registered before the
// "/:id" routes so "categories" is never read as a prize id.
prizeRouter.get("/categories", listPrizeCategoriesHandler);
prizeRouter.post(
  "/categories",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("redemption.manage_prizes"),
  createPrizeCategoryHandler,
);
prizeRouter.delete(
  "/categories/:name",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("redemption.manage_prizes"),
  deletePrizeCategoryHandler,
);

/**
 * @openapi
 * /prizes:
 *   post:
 *     summary: Add a new prize to the catalog - tenant_super_admin or location_admin only
 *     tags: [Prizes]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [locationId, name, ticket_cost]
 *             properties:
 *               locationId:
 *                 type: string
 *                 format: uuid
 *               inventory_item_id:
 *                 type: string
 *                 format: uuid
 *                 nullable: true
 *                 description: Optional - links this prize to a real Inventory item so redeeming it also depletes the shared physical stock
 *               name:
 *                 type: string
 *               category:
 *                 type: string
 *                 example: Toys
 *               ticket_cost:
 *                 type: integer
 *               stock:
 *                 type: integer
 *               min_stock:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Prize created
 */
prizeRouter.post(
  "/",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("redemption.manage_prizes"),
  validateRequestBody(createPrizeSchema),
  createPrizeHandler,
);

/**
 * @openapi
 * /prizes/{id}/receive:
 *   post:
 *     summary: Receive new stock for a prize - any authenticated staff can do this
 *     tags: [Prizes]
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
 *             required: [qty]
 *             properties:
 *               qty:
 *                 type: integer
 *                 example: 10
 *     responses:
 *       200:
 *         description: Stock updated
 *       404:
 *         description: Prize not found
 */
prizeRouter.post(
  "/:id/receive",
  validateRequestBody(receiveStockSchema),
  receiveStockHandler,
);

/**
 * @openapi
 * /prizes/{id}:
 *   patch:
 *     summary: Disable/enable a prize or set its stock directly - tenant_super_admin or location_admin only
 *     tags: [Prizes]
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
 *               is_active:
 *                 type: boolean
 *                 description: false pulls this prize off the redemption counter immediately, keeping its stock/history intact
 *               stock:
 *                 type: integer
 *                 description: sets stock to this exact value (unlike /receive, which only adds)
 *     responses:
 *       200:
 *         description: Prize updated
 *       404:
 *         description: Prize not found
 */
prizeRouter.patch(
  "/:id",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("redemption.manage_prizes"),
  validateRequestBody(updatePrizeSchema),
  updatePrizeHandler,
);

/**
 * @openapi
 * /prizes/{id}:
 *   delete:
 *     summary: Delete a prize from the catalog - tenant_super_admin or location_admin only
 *     tags: [Prizes]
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
 *         description: Prize deleted
 *       404:
 *         description: Prize not found
 */
prizeRouter.delete(
  "/:id",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("redemption.manage_prizes"),
  deletePrizeHandler,
);

export default prizeRouter;
