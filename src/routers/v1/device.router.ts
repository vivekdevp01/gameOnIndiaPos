// src/routes/v1/device.route.ts
import express from "express";
import {
  listDevicesHandler,
  listUnlistedDevicesHandler,
  createDeviceHandler,
  updateDeviceHandler,
} from "../../controllers/device.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const deviceRouter = express.Router();
deviceRouter.use(authenticate);

/**
 * @openapi
 * /devices/unlisted:
 *   get:
 *     summary: Devices seen calling the reader-gateway that aren't registered yet
 *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
 *     tags: [Devices]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of unregistered devices seen so far
 *         content:
 *           application/json:
 *             example:
 *               message: Unlisted devices found successfully
 *               success: true
 *               data:
 *                 - macAddress: "02-05-EF-51-18-74"
 *                   deviceId: ABCDEF
 *                   firstSeen: "2026-08-10T09:12:03.000Z"
 *                   lastSeen: "2026-08-10T09:41:17.000Z"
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
 *             example:
 *               message: Devices found successfully
 *               success: true
 *               data:
 *                 - id: 3f6b2a10-1111-4444-8888-000000000001
 *                   name: Card Reader - Front Counter
 *                   macAddress: "02-05-EF-51-18-74"
 *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
 *                   price: "2.50"
 *                   status: active
 *                   deviceId: ABCDEF
 *                   balanceCheckDevice: 0
 *                 - id: 7c1e9b40-2222-4444-8888-000000000002
 *                   name: Go Karting
 *                   macAddress: "C4:D8:D5:20:5D:1E"
 *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
 *                   price: "449.00"
 *                   status: active
 *                   deviceId: KART01
 *                   balanceCheckDevice: 0
 */
deviceRouter.get("/", listDevicesHandler);

/**
 * @openapi
 * /devices:
 *   post:
 *     summary: Register a new device - tenant_super_admin or location_admin only
 *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
 *     tags: [Devices]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, macAddress, locationId, price, deviceId]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Card Reader - Front Counter
 *               macAddress:
 *                 type: string
 *                 example: "02-05-EF-51-18-74"
 *               locationId:
 *                 type: string
 *                 format: uuid
 *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
 *               price:
 *                 type: number
 *                 example: 2.5
 *               deviceId:
 *                 type: string
 *                 description: Vendor's own device identifier - as sent by the reader itself, not our internal UUID
 *                 example: ABCDEF
 *               machineNo:
 *                 type: string
 *                 example: "50"
 *               secretKey:
 *                 type: string
 *                 description: APIKEY used to verify/generate the reader's sign - configured into the device itself via its USB setup tool
 *                 example: "9f8e7d6c5b4a3210"
 *               balanceCheckDevice:
 *                 type: integer
 *                 enum: [0, 1, 2, 3]
 *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine, 3=choose-option (Check Balance / Play Game buttons)"
 *                 example: 0
 *           example:
 *             name: Card Reader - Front Counter
 *             macAddress: "02-05-EF-51-18-74"
 *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
 *             price: 2.5
 *             deviceId: ABCDEF
 *             machineNo: "50"
 *             secretKey: "9f8e7d6c5b4a3210"
 *             balanceCheckDevice: 0
 *     responses:
 *       201:
 *         description: Device registered
 *         content:
 *           application/json:
 *             example:
 *               message: Device added successfully
 *               success: true
 *               data:
 *                 id: 3f6b2a10-1111-4444-8888-000000000001
 *                 name: Card Reader - Front Counter
 *                 macAddress: "02-05-EF-51-18-74"
 *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
 *                 price: "2.50"
 *                 status: active
 *                 deviceId: ABCDEF
 *                 balanceCheckDevice: 0
 *       400:
 *         description: You can only add devices to your own branch, or this deviceId is already registered
 *         content:
 *           application/json:
 *             example:
 *               message: deviceId "ABCDEF" is already registered to another device
 *               success: false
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
 * /devices/{id}:
 *   patch:
 *     summary: Update a device's price, status, or reader-protocol config
 *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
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
 *         example: 3f6b2a10-1111-4444-8888-000000000001
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               price:
 *                 type: number
 *               status:
 *                 type: string
 *                 enum: [active, inactive]
 *               machineNo:
 *                 type: string
 *               secretKey:
 *                 type: string
 *               balanceCheckDevice:
 *                 type: integer
 *                 enum: [0, 1, 2, 3]
 *           example:
 *             price: 3.0
 *             balanceCheckDevice: 1
 *     responses:
 *       200:
 *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
 *         content:
 *           application/json:
 *             example:
 *               message: Device updated successfully
 *               success: true
 *               data:
 *                 id: 3f6b2a10-1111-4444-8888-000000000001
 *                 name: Card Reader - Front Counter
 *                 macAddress: "02-05-EF-51-18-74"
 *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
 *                 price: "3.00"
 *                 status: active
 *                 deviceId: ABCDEF
 *                 balanceCheckDevice: 1
 *       403:
 *         description: Not authorized (cashiers cannot update devices)
 *       404:
 *         description: Device not found
 *         content:
 *           application/json:
 *             example:
 *               message: Device not found
 *               success: false
 */
deviceRouter.patch(
  "/:id",
  authorize("tenant_super_admin", "location_admin"),
  updateDeviceHandler,
);

export default deviceRouter;
