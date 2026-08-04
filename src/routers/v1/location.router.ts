// import express from "express";
// import {
//   createLocationHandler,
//   getLocationByIdHandler,
//   listLocationsHandler,
//   updateLocationHandler,
//   deactivateLocationHandler,
//   activateLocationHandler,
//   deleteLocationHandler,
// } from "../../controllers/location.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   createLocationSchema,
//   updateLocationSchema,
// } from "../../dto/location.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const locationRouter = express.Router();

// // Applies to every route below - anyone hitting /locations must be logged in.
// locationRouter.use(authenticate);

// // Reading the location list/detail is fine for any authenticated role
// // (a cashier's POS screen needs to know its own branch's details too).
// locationRouter.get("/", listLocationsHandler);
// locationRouter.get("/:id", getLocationByIdHandler);

// // Managing branches - creating, editing, opening/closing - is a
// // tenant-level decision only, never a branch admin or cashier's call.
// locationRouter.post(
//   "/",
//   authorize("tenant_super_admin"),
//   validateRequestBody(createLocationSchema),
//   createLocationHandler,
// );
// locationRouter.patch(
//   "/:id",
//   authorize("tenant_super_admin"),
//   validateRequestBody(updateLocationSchema),
//   updateLocationHandler,
// );
// locationRouter.post(
//   "/:id/deactivate",
//   authorize("tenant_super_admin"),
//   deactivateLocationHandler,
// );
// locationRouter.post(
//   "/:id/activate",
//   authorize("tenant_super_admin"),
//   activateLocationHandler,
// );
// locationRouter.delete(
//   "/:id",
//   authorize("tenant_super_admin"),
//   deleteLocationHandler,
// );

// export default locationRouter;

import express from "express";
import {
  createLocationHandler,
  getLocationByIdHandler,
  listLocationsHandler,
  updateLocationHandler,
  deactivateLocationHandler,
  activateLocationHandler,
  deleteLocationHandler,
} from "../../controllers/location.controller";
import { validateRequestBody } from "../../validators";
import {
  createLocationSchema,
  updateLocationSchema,
} from "../../dto/location.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const locationRouter = express.Router();

// Applies to every route below - anyone hitting /locations must be logged in.
locationRouter.use(authenticate);

/**
 * @openapi
 * /locations:
 *   get:
 *     summary: List every branch in the tenant
 *     tags: [Locations]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of branches
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                         format: uuid
 *                       name:
 *                         type: string
 *                         example: GameOn Amritsar
 *                       city:
 *                         type: string
 *                       address:
 *                         type: string
 *                       status:
 *                         type: string
 *                         enum: [active, inactive]
 */
// Reading the location list/detail is fine for any authenticated role
// (a cashier's POS screen needs to know its own branch's details too).
locationRouter.get("/", listLocationsHandler);

/**
 * @openapi
 * /locations/{id}:
 *   get:
 *     summary: Get one branch by ID
 *     tags: [Locations]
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
 *         description: Branch found
 *       404:
 *         description: Branch not found
 */
locationRouter.get("/:id", getLocationByIdHandler);

/**
 * @openapi
 * /locations:
 *   post:
 *     summary: Add a new branch - tenant_super_admin only
 *     tags: [Locations]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, city]
 *             properties:
 *               name:
 *                 type: string
 *                 example: GameOn Jalandhar
 *               city:
 *                 type: string
 *                 example: Jalandhar
 *               address:
 *                 type: string
 *     responses:
 *       201:
 *         description: Branch created
 *       403:
 *         description: Not authorized (only tenant_super_admin can create branches)
 */
// Managing branches - creating, editing, opening/closing - is a
// tenant-level decision only, never a branch admin or cashier's call.
locationRouter.post(
  "/",
  authorize("tenant_super_admin"),
  validateRequestBody(createLocationSchema),
  createLocationHandler,
);

/**
 * @openapi
 * /locations/{id}:
 *   patch:
 *     summary: Update a branch's details - tenant_super_admin only
 *     tags: [Locations]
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
 *               city:
 *                 type: string
 *               address:
 *                 type: string
 *     responses:
 *       200:
 *         description: Branch updated
 *       403:
 *         description: Not authorized
 *       404:
 *         description: Branch not found
 */
locationRouter.patch(
  "/:id",
  authorize("tenant_super_admin"),
  validateRequestBody(updateLocationSchema),
  updateLocationHandler,
);

/**
 * @openapi
 * /locations/{id}/deactivate:
 *   post:
 *     summary: Close a branch - tenant_super_admin only
 *     tags: [Locations]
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
 *         description: Branch deactivated
 *       403:
 *         description: Not authorized
 *       404:
 *         description: Branch not found
 */
locationRouter.post(
  "/:id/deactivate",
  authorize("tenant_super_admin"),
  deactivateLocationHandler,
);

/**
 * @openapi
 * /locations/{id}/activate:
 *   post:
 *     summary: Reopen a previously deactivated branch - tenant_super_admin only
 *     tags: [Locations]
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
 *         description: Branch activated
 *       403:
 *         description: Not authorized
 *       404:
 *         description: Branch not found
 */
locationRouter.post(
  "/:id/activate",
  authorize("tenant_super_admin"),
  activateLocationHandler,
);

/**
 * @openapi
 * /locations/{id}:
 *   delete:
 *     summary: Permanently remove a branch - tenant_super_admin only
 *     tags: [Locations]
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
 *         description: Branch deleted
 *       403:
 *         description: Not authorized
 *       404:
 *         description: Branch not found
 */
locationRouter.delete(
  "/:id",
  authorize("tenant_super_admin"),
  deleteLocationHandler,
);

export default locationRouter;
