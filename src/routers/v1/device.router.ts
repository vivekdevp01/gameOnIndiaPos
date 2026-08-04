import express from "express";
import {
  listDevicesHandler,
  listUnlistedDevicesHandler,
  createDeviceHandler,
  syncDeviceHandler,
} from "../../controllers/device.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const deviceRouter = express.Router();
deviceRouter.use(authenticate);

/**
 * @openapi
 * /devices/unlisted:
 *   get:
 *     summary: Devices seen on the network that aren't registered in GameOn yet
 *     description: Cross-references live network scan results against the devices table - anything found on the network but not yet registered shows up here, ready to be added with a name/price.
 *     tags: [Devices]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of unregistered devices detected on the network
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
 *                       macAddress:
 *                         type: string
 *                         example: "24:D7:EB:F2:BE:BE"
 *                       ipAddress:
 *                         type: string
 *                         example: "192.168.3.117"
 */
// IMPORTANT: this must be registered before "/" and any "/:id"-style
// routes below - Express matches routes in order, and "/:id" would
// otherwise never let "/unlisted" through as a literal path.
deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

/**
 * @openapi
 * /devices:
 *   get:
 *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
 *     tags: [Devices]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of registered devices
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
 *                         example: Go Karting
 *                       macAddress:
 *                         type: string
 *                         example: "C4:D8:D5:20:5D:1E"
 *                       locationId:
 *                         type: string
 *                         format: uuid
 *                       price:
 *                         type: string
 *                         example: "449.00"
 *                       status:
 *                         type: string
 *                         enum: [active, inactive]
 */
deviceRouter.get("/", listDevicesHandler);

/**
 * @openapi
 * /devices:
 *   post:
 *     summary: Register a new device - tenant_super_admin or location_admin only
 *     tags: [Devices]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, macAddress, locationId, price]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Go Karting
 *               macAddress:
 *                 type: string
 *                 example: "C4:D8:D5:20:5D:1E"
 *               locationId:
 *                 type: string
 *                 format: uuid
 *               price:
 *                 type: number
 *                 example: 449
 *     responses:
 *       201:
 *         description: Device registered
 *       400:
 *         description: You can only add devices to your own branch
 *       403:
 *         description: Not authorized (cashiers cannot add devices)
 */
deviceRouter.post(
  "/",
  authorize("tenant_super_admin", "location_admin"),
  createDeviceHandler,
);

/**
 * @openapi
 * /devices/{id}/sync:
 *   post:
 *     summary: Push this device's current config to the physical hardware over MQTT
 *     tags: [Devices]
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
 *         description: Sync command published
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     synced:
 *                       type: boolean
 *                     device:
 *                       type: string
 *                     topic:
 *                       type: string
 *                     payload:
 *                       type: string
 *       403:
 *         description: Not authorized (cashiers cannot sync devices)
 *       404:
 *         description: Device not found
 */
deviceRouter.post(
  "/:id/sync",
  authorize("tenant_super_admin", "location_admin"),
  syncDeviceHandler,
);

export default deviceRouter;
