// // // // src/routes/v1/device.route.ts
// // // import express from "express";
// // // import multer from "multer";
// // // import {
// // //   listDevicesHandler,
// // //   listUnlistedDevicesHandler,
// // //   createDeviceHandler,
// // //   updateDeviceHandler,
// // //   deleteDeviceHandler,
// // //   updateDeviceThemeHandler,
// // // } from "../../controllers/device.controller";
// // // // NEW - Phase 2 of per-device ticket/gift stock tracking: load stock
// // // // into a device from the central inventory, and read back what's
// // // // currently loaded.
// // // import {
// // //   loadDeviceStockHandler,
// // //   getDeviceStockHandler,
// // //   getLowStockDevicesHandler,
// // // } from "../../controllers/devicestock.controller";
// // // import { validateRequestBody } from "../../validators";
// // // import { loadDeviceStockSchema } from "../../dto/deviceStock.dto";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const deviceRouter = express.Router();
// // // deviceRouter.use(authenticate);

// // // const upload = multer({ storage: multer.memoryStorage() });

// // // /**
// // //  * @openapi
// // //  * /devices/unlisted:
// // //  *   get:
// // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of unregistered devices seen so far
// // //  */
// // // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // // Express matches routes in order, and "/:id" would otherwise never
// // // // let "/unlisted" through as a literal path.
// // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices/low-stock:
// // //  *   get:
// // //  *     summary: Every device currently low on / out of loaded ticket or gift stock (Phase 4)
// // //  *     description: Only devices that ARE currently at or below their own reorder_level show up here - a device with plenty of stock, or one nobody has ever loaded stock into, is simply absent from this list. Branch-scoped - tenant_super_admin sees every branch, location_admin only their own. Same data eod.service.ts's deviceStockAlerts section reuses, so this endpoint and the EOD report can never disagree.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: Array of low/out-of-stock device+item rows, sorted lowest quantity first
// // //  */
// // // // Same reasoning as "/unlisted" just above - registered here, before
// // // // any "/:id"-style route, so Express never tries to match "low-stock"
// // // // as a device id.
// // // // FIXED - the frontend's own CashierPOS.jsx dashboard renders a
// // // // "device stock running low" banner driven directly by this endpoint
// // // // (useLowStockDevices(), see the "NEW - device ticket/gift stock
// // // // running low" block there), built specifically so a cashier sees it
// // // // without leaving the till. But this route only authorized
// // // // tenant_super_admin/location_admin, so every cashier's dashboard was
// // // // 403'ing on this GET the moment it loaded - the restriction and the
// // // // UI that depends on it had drifted out of sync. Added "cashier" here
// // // // (read-only GET, nothing is ever written through this route) so the
// // // // dashboard call succeeds the way it was always meant to.
// // // deviceRouter.get(
// // //   "/low-stock",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   getLowStockDevicesHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   get:
// // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of registered devices
// // //  */
// // // deviceRouter.get("/", listDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   post:
// // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [name, macAddress, locationId, price, deviceId]
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *                 example: Card Reader - Front Counter
// // //  *               macAddress:
// // //  *                 type: string
// // //  *                 example: "02-05-EF-51-18-74"
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               price:
// // //  *                 type: number
// // //  *                 example: 2.5
// // //  *               deviceId:
// // //  *                 type: string
// // //  *                 example: ABCDEF
// // //  *               machineNo:
// // //  *                 type: string
// // //  *                 example: "50"
// // //  *               secretKey:
// // //  *                 type: string
// // //  *                 example: "9f8e7d6c5b4a3210"
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// // //  *                 example: 0
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2]
// // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // //  *                 example: 1
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *                 description: Seconds between the reader's own GET_BPARAM polls
// // //  *                 example: 60
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *                 example: 1
// // //  *     responses:
// // //  *       201:
// // //  *         description: Device registered
// // //  *       400:
// // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot add devices)
// // //  */
// // // deviceRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   createDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   patch:
// // //  *     summary: Update a device's price, status, or reader-protocol config
// // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // //  *     tags: [Devices]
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
// // //  *               name:
// // //  *                 type: string
// // //  *               price:
// // //  *                 type: number
// // //  *               status:
// // //  *                 type: string
// // //  *                 enum: [active, inactive]
// // //  *               machineNo:
// // //  *                 type: string
// // //  *               secretKey:
// // //  *                 type: string
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2]
// // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *     responses:
// // //  *       200:
// // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot update devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   updateDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   delete:
// // //  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
// // //  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
// // //  *     tags: [Devices]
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
// // //  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
// // //  *       400:
// // //  *         description: This device has play/ticket history and can't be deleted - disable it instead
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot delete devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.delete(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   deleteDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}/theme:
// // //  *   patch:
// // //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// // //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// // //  *     tags: [Devices]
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
// // //  *         multipart/form-data:
// // //  *           schema:
// // //  *             type: object
// // //  *             properties:
// // //  *               logo:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Recommended 200x200px, under 65KB
// // //  *               background:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Must be 480x800px, under 100KB
// // //  *               ads:
// // //  *                 type: array
// // //  *                 items:
// // //  *                   type: string
// // //  *                   format: binary
// // //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// // //  *               frontColor:
// // //  *                 type: string
// // //  *                 example: "#FFFFFF"
// // //  *               idleAdState:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               idleAdInterval:
// // //  *                 type: integer
// // //  *                 example: 3
// // //  *               soundCoin:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               soundTicket:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *     responses:
// // //  *       200:
// // //  *         description: Theme updated
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id/theme",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   upload.fields([
// // //     { name: "logo", maxCount: 1 },
// // //     { name: "background", maxCount: 1 },
// // //     { name: "ads", maxCount: 3 },
// // //   ]),
// // //   updateDeviceThemeHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}/stock:
// // //  *   get:
// // //  *     summary: Current ticket/gift stock loaded into this device
// // //  *     description: Only items that have EVER been loaded into this device show up here - a device nobody has loaded stock into simply has an empty list, which is the normal/expected state for most game machines (this feature is opt-in per device).
// // //  *     tags: [Devices]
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
// // //  *         description: Array of this device's own stock rows, each with low_stock/out_of_stock flags
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.get(
// // //   "/:id/stock",
// // //   // FIXED - this was tenant_super_admin/location_admin only, so a
// // //   // cashier's GET request here always 403'd. The frontend's per-card
// // //   // DeviceStockBadges on the Devices page treated that error exactly
// // //   // like genuinely-empty stock, so every device showed "No
// // //   // ticket/gift stock loaded" to a cashier regardless of the truth.
// // //   // Cashiers only ever READ this (loading stock and the low-stock
// // //   // alert list below both stay admin-only, unchanged), so giving them
// // //   // real-count visibility here carries no extra risk.
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   getDeviceStockHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}/stock:
// // //  *   post:
// // //  *     summary: Load tickets/gifts into this device from the branch's central inventory
// // //  *     description: Atomically deducts `quantity` from the central InventoryItem's stock_qty and adds it to this device's own running balance. Fails with 400 if the central item doesn't have enough stock, or if the item belongs to a different branch than this device.
// // //  *     tags: [Devices]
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
// // //  *             required: [itemId, quantity]
// // //  *             properties:
// // //  *               itemId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *                 description: The central inventory item being loaded (tickets, a specific gift SKU, ...)
// // //  *               quantity:
// // //  *                 type: integer
// // //  *                 example: 5000
// // //  *               reorderLevel:
// // //  *                 type: integer
// // //  *                 description: Optional - this device's own low-stock threshold for this item (default 20)
// // //  *     responses:
// // //  *       201:
// // //  *         description: Stock loaded - returns the updated device stock row, the central item's new stock_qty, and the movement recorded
// // //  *       400:
// // //  *         description: Not enough central stock, or item belongs to a different branch
// // //  *       404:
// // //  *         description: Device or inventory item not found
// // //  */
// // // deviceRouter.post(
// // //   "/:id/stock",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(loadDeviceStockSchema),
// // //   loadDeviceStockHandler,
// // // );

// // // export default deviceRouter;

// // // // // src/routes/v1/device.route.ts
// // // // import express from "express";
// // // // import multer from "multer";
// // // // import {
// // // //   listDevicesHandler,
// // // //   listUnlistedDevicesHandler,
// // // //   createDeviceHandler,
// // // //   updateDeviceHandler,
// // // //   deleteDeviceHandler,
// // // //   updateDeviceThemeHandler,
// // // // } from "../../controllers/device.controller";
// // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // import { authorize } from "../../middlewares/authorize.middleware";

// // // // const deviceRouter = express.Router();
// // // // deviceRouter.use(authenticate);

// // // // const upload = multer({ storage: multer.memoryStorage() });

// // // // /**
// // // //  * @openapi
// // // //  * /devices/unlisted:
// // // //  *   get:
// // // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of unregistered devices seen so far
// // // //  */
// // // // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // // // Express matches routes in order, and "/:id" would otherwise never
// // // // // let "/unlisted" through as a literal path.
// // // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   get:
// // // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of registered devices
// // // //  */
// // // // deviceRouter.get("/", listDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   post:
// // // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             required: [name, macAddress, locationId, price, deviceId]
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *                 example: Card Reader - Front Counter
// // // //  *               macAddress:
// // // //  *                 type: string
// // // //  *                 example: "02-05-EF-51-18-74"
// // // //  *               locationId:
// // // //  *                 type: string
// // // //  *                 format: uuid
// // // //  *               price:
// // // //  *                 type: number
// // // //  *                 example: 2.5
// // // //  *               deviceId:
// // // //  *                 type: string
// // // //  *                 example: ABCDEF
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *                 example: "50"
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *                 example: "9f8e7d6c5b4a3210"
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// // // //  *                 example: 0
// // // //  *               ticketType:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2]
// // // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // // //  *                 example: 1
// // // //  *               dbpInterval:
// // // //  *                 type: integer
// // // //  *                 description: Seconds between the reader's own GET_BPARAM polls
// // // //  *                 example: 60
// // // //  *               numberOfPulses:
// // // //  *                 type: integer
// // // //  *                 example: 1
// // // //  *     responses:
// // // //  *       201:
// // // //  *         description: Device registered
// // // //  *       400:
// // // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot add devices)
// // // //  */
// // // // deviceRouter.post(
// // // //   "/",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   createDeviceHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /devices/{id}:
// // // //  *   patch:
// // // //  *     summary: Update a device's price, status, or reader-protocol config
// // // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // // //  *     tags: [Devices]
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
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *               price:
// // // //  *                 type: number
// // // //  *               status:
// // // //  *                 type: string
// // // //  *                 enum: [active, inactive]
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *               ticketType:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2]
// // // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // // //  *               dbpInterval:
// // // //  *                 type: integer
// // // //  *               numberOfPulses:
// // // //  *                 type: integer
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot update devices)
// // // //  *       404:
// // // //  *         description: Device not found
// // // //  */
// // // // deviceRouter.patch(
// // // //   "/:id",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   updateDeviceHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /devices/{id}:
// // // //  *   delete:
// // // //  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
// // // //  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
// // // //  *     tags: [Devices]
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
// // // //  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
// // // //  *       400:
// // // //  *         description: This device has play/ticket history and can't be deleted - disable it instead
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot delete devices)
// // // //  *       404:
// // // //  *         description: Device not found
// // // //  */
// // // // deviceRouter.delete(
// // // //   "/:id",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   deleteDeviceHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /devices/{id}/theme:
// // // //  *   patch:
// // // //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// // // //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// // // //  *     tags: [Devices]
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
// // // //  *         multipart/form-data:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             properties:
// // // //  *               logo:
// // // //  *                 type: string
// // // //  *                 format: binary
// // // //  *                 description: Recommended 200x200px, under 65KB
// // // //  *               background:
// // // //  *                 type: string
// // // //  *                 format: binary
// // // //  *                 description: Must be 480x800px, under 100KB
// // // //  *               ads:
// // // //  *                 type: array
// // // //  *                 items:
// // // //  *                   type: string
// // // //  *                   format: binary
// // // //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// // // //  *               frontColor:
// // // //  *                 type: string
// // // //  *                 example: "#FFFFFF"
// // // //  *               idleAdState:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1]
// // // //  *               idleAdInterval:
// // // //  *                 type: integer
// // // //  *                 example: 3
// // // //  *               soundCoin:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1]
// // // //  *               soundTicket:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1]
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Theme updated
// // // //  *       404:
// // // //  *         description: Device not found
// // // //  */
// // // // deviceRouter.patch(
// // // //   "/:id/theme",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   upload.fields([
// // // //     { name: "logo", maxCount: 1 },
// // // //     { name: "background", maxCount: 1 },
// // // //     { name: "ads", maxCount: 3 },
// // // //   ]),
// // // //   updateDeviceThemeHandler,
// // // // );

// // // // /**
// // // // // src/routes/v1/device.route.ts
// // // // import express from "express";
// // // // import multer from "multer";
// // // // import {
// // // //   listDevicesHandler,
// // // //   listUnlistedDevicesHandler,
// // // //   createDeviceHandler,
// // // //   updateDeviceHandler,
// // // //   deleteDeviceHandler,
// // // //   updateDeviceThemeHandler,
// // // // } from "../../controllers/device.controller";
// // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // import { authorize } from "../../middlewares/authorize.middleware";

// // // // const deviceRouter = express.Router();
// // // // deviceRouter.use(authenticate);

// // // // const upload = multer({ storage: multer.memoryStorage() });

// // // // /**
// // // //  * @openapi
// // // //  * /devices/unlisted:
// // // //  *   get:
// // // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of unregistered devices seen so far
// // // //  */
// // // // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // // // Express matches routes in order, and "/:id" would otherwise never
// // // // // let "/unlisted" through as a literal path.
// // // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   get:
// // // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of registered devices
// // // //  */
// // // // deviceRouter.get("/", listDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   post:
// // // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             required: [name, macAddress, locationId, price, deviceId]
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *                 example: Card Reader - Front Counter
// // // //  *               macAddress:
// // // //  *                 type: string
// // // //  *                 example: "02-05-EF-51-18-74"
// // // //  *               locationId:
// // // //  *                 type: string
// // // //  *                 format: uuid
// // // //  *               price:
// // // //  *                 type: number
// // // //  *                 example: 2.5
// // // //  *               deviceId:
// // // //  *                 type: string
// // // //  *                 example: ABCDEF
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *                 example: "50"
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *                 example: "9f8e7d6c5b4a3210"
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// // // //  *                 example: 0
// // // //  *               ticketType:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2]
// // // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // // //  *                 example: 1
// // // //  *               dbpInterval:
// // // //  *                 type: integer
// // // //  *                 description: Seconds between the reader's own GET_BPARAM polls
// // // //  *                 example: 60
// // // //  *               numberOfPulses:
// // // //  *                 type: integer
// // // //  *                 example: 1
// // // //  *     responses:
// // // //  *       201:
// // // //  *         description: Device registered
// // // //  *       400:
// // // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot add devices)
// // // //  */
// // // // deviceRouter.post(
// // // //   "/",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   createDeviceHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /devices/{id}:
// // // //  *   patch:
// // // //  *     summary: Update a device's price, status, or reader-protocol config
// // // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // // //  *     tags: [Devices]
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
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *               price:
// // // //  *                 type: number
// // // //  *               status:
// // // //  *                 type: string
// // // //  *                 enum: [active, inactive]
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *               ticketType:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2]
// // // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // // //  *               dbpInterval:
// // // //  *                 type: integer
// // // //  *               numberOfPulses:
// // // //  *                 type: integer
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot update devices)
// // // //  *       404:
// // // //  *         description: Device not found
// // // //  */
// // // // deviceRouter.patch(
// // // //   "/:id",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   updateDeviceHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /devices/{id}:
// // // //  *   delete:
// // // //  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
// // // //  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
// // // //  *     tags: [Devices]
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
// // // //  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
// // // //  *       400:
// // // //  *         description: This device has play/ticket history and can't be deleted - disable it instead
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot delete devices)
// // // //  *       404:
// // // //  *         description: Device not found
// // // //  */
// // // // deviceRouter.delete(
// // // //   "/:id",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   deleteDeviceHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /devices/{id}/theme:
// // // //  *   patch:
// // // //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// // // //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// // // //  *     tags: [Devices]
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
// // // //  *         multipart/form-data:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             properties:
// // // //  *               logo:
// // // //  *                 type: string
// // // //  *                 format: binary
// // // //  *                 description: Recommended 200x200px, under 65KB
// // // //  *               background:
// // // //  *                 type: string
// // // //  *                 format: binary
// // // //  *                 description: Must be 480x800px, under 100KB
// // // //  *               ads:
// // // //  *                 type: array
// // // //  *                 items:
// // // //  *                   type: string
// // // //  *                   format: binary
// // // //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// // // //  *               frontColor:
// // // //  *                 type: string
// // // //  *                 example: "#FFFFFF"
// // // //  *               idleAdState:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1]
// // // //  *               idleAdInterval:
// // // //  *                 type: integer
// // // //  *                 example: 3
// // // //  *               soundCoin:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1]
// // // //  *               soundTicket:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1]
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Theme updated
// // // //  *       404:
// // // //  *         description: Device not found
// // // //  */
// // // // deviceRouter.patch(
// // // //   "/:id/theme",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   upload.fields([
// // // //     { name: "logo", maxCount: 1 },
// // // //     { name: "background", maxCount: 1 },
// // // //     { name: "ads", maxCount: 3 },
// // // //   ]),
// // // //   updateDeviceThemeHandler,
// // // // );

// // // // export default deviceRouter;

// // // // // // // src/routes/v1/device.route.ts
// // // // // // import express from "express";
// // // // // // import {
// // // // // //   listDevicesHandler,
// // // // // //   listUnlistedDevicesHandler,
// // // // // //   createDeviceHandler,
// // // // // //   updateDeviceHandler,
// // // // // // } from "../../controllers/device.controller";
// // // // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // // // import { authorize } from "../../middlewares/authorize.middleware";

// // // // // // const deviceRouter = express.Router();
// // // // // // deviceRouter.use(authenticate);

// // // // // // /**
// // // // // //  * @openapi
// // // // // //  * /devices/unlisted:
// // // // // //  *   get:
// // // // // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // // // // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // // // // //  *     tags: [Devices]
// // // // // //  *     security:
// // // // // //  *       - bearerAuth: []
// // // // // //  *     responses:
// // // // // //  *       200:
// // // // // //  *         description: List of unregistered devices seen so far
// // // // // //  *         content:
// // // // // //  *           application/json:
// // // // // //  *             example:
// // // // // //  *               message: Unlisted devices found successfully
// // // // // //  *               success: true
// // // // // //  *               data:
// // // // // //  *                 - macAddress: "02-05-EF-51-18-74"
// // // // // //  *                   deviceId: ABCDEF
// // // // // //  *                   firstSeen: "2026-08-10T09:12:03.000Z"
// // // // // //  *                   lastSeen: "2026-08-10T09:41:17.000Z"
// // // // // //  */
// // // // // // // IMPORTANT: this must be registered before "/" and any "/:id"-style
// // // // // // // routes below - Express matches routes in order, and "/:id" would
// // // // // // // otherwise never let "/unlisted" through as a literal path.
// // // // // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // // // // /**
// // // // // //  * @openapi
// // // // // //  * /devices:
// // // // // //  *   get:
// // // // // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // // // // //  *     tags: [Devices]
// // // // // //  *     security:
// // // // // //  *       - bearerAuth: []
// // // // // //  *     responses:
// // // // // //  *       200:
// // // // // //  *         description: List of registered devices
// // // // // //  *         content:
// // // // // //  *           application/json:
// // // // // //  *             example:
// // // // // //  *               message: Devices found successfully
// // // // // //  *               success: true
// // // // // //  *               data:
// // // // // //  *                 - id: 3f6b2a10-1111-4444-8888-000000000001
// // // // // //  *                   name: Card Reader - Front Counter
// // // // // //  *                   macAddress: "02-05-EF-51-18-74"
// // // // // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // // //  *                   price: "2.50"
// // // // // //  *                   status: active
// // // // // //  *                   deviceId: ABCDEF
// // // // // //  *                   balanceCheckDevice: 0
// // // // // //  *                 - id: 7c1e9b40-2222-4444-8888-000000000002
// // // // // //  *                   name: Go Karting
// // // // // //  *                   macAddress: "C4:D8:D5:20:5D:1E"
// // // // // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // // //  *                   price: "449.00"
// // // // // //  *                   status: active
// // // // // //  *                   deviceId: KART01
// // // // // //  *                   balanceCheckDevice: 0
// // // // // //  */
// // // // // // deviceRouter.get("/", listDevicesHandler);

// // // // // // /**
// // // // // //  * @openapi
// // // // // //  * /devices:
// // // // // //  *   post:
// // // // // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // // // // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // // // // //  *     tags: [Devices]
// // // // // //  *     security:
// // // // // //  *       - bearerAuth: []
// // // // // //  *     requestBody:
// // // // // //  *       required: true
// // // // // //  *       content:
// // // // // //  *         application/json:
// // // // // //  *           schema:
// // // // // //  *             type: object
// // // // // //  *             required: [name, macAddress, locationId, price, deviceId]
// // // // // //  *             properties:
// // // // // //  *               name:
// // // // // //  *                 type: string
// // // // // //  *                 example: Card Reader - Front Counter
// // // // // //  *               macAddress:
// // // // // //  *                 type: string
// // // // // //  *                 example: "02-05-EF-51-18-74"
// // // // // //  *               locationId:
// // // // // //  *                 type: string
// // // // // //  *                 format: uuid
// // // // // //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // // //  *               price:
// // // // // //  *                 type: number
// // // // // //  *                 example: 2.5
// // // // // //  *               deviceId:
// // // // // //  *                 type: string
// // // // // //  *                 description: Vendor's own device identifier - as sent by the reader itself, not our internal UUID
// // // // // //  *                 example: ABCDEF
// // // // // //  *               machineNo:
// // // // // //  *                 type: string
// // // // // //  *                 example: "50"
// // // // // //  *               secretKey:
// // // // // //  *                 type: string
// // // // // //  *                 description: APIKEY used to verify/generate the reader's sign - configured into the device itself via its USB setup tool
// // // // // //  *                 example: "9f8e7d6c5b4a3210"
// // // // // //  *               balanceCheckDevice:
// // // // // //  *                 type: integer
// // // // // //  *                 enum: [0, 1, 2, 3]
// // // // // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine, 3=choose-option (Check Balance / Play Game buttons)"
// // // // // //  *                 example: 0
// // // // // //  *           example:
// // // // // //  *             name: Card Reader - Front Counter
// // // // // //  *             macAddress: "02-05-EF-51-18-74"
// // // // // //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // // //  *             price: 2.5
// // // // // //  *             deviceId: ABCDEF
// // // // // //  *             machineNo: "50"
// // // // // //  *             secretKey: "9f8e7d6c5b4a3210"
// // // // // //  *             balanceCheckDevice: 0
// // // // // //  *     responses:
// // // // // //  *       201:
// // // // // //  *         description: Device registered
// // // // // //  *         content:
// // // // // //  *           application/json:
// // // // // //  *             example:
// // // // // //  *               message: Device added successfully
// // // // // //  *               success: true
// // // // // //  *               data:
// // // // // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // // // // //  *                 name: Card Reader - Front Counter
// // // // // //  *                 macAddress: "02-05-EF-51-18-74"
// // // // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // // //  *                 price: "2.50"
// // // // // //  *                 status: active
// // // // // //  *                 deviceId: ABCDEF
// // // // // //  *                 balanceCheckDevice: 0
// // // // // //  *       400:
// // // // // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // // // // //  *         content:
// // // // // //  *           application/json:
// // // // // //  *             example:
// // // // // //  *               message: deviceId "ABCDEF" is already registered to another device
// // // // // //  *               success: false
// // // // // //  *       403:
// // // // // //  *         description: Not authorized (cashiers cannot add devices)
// // // // // //  */
// // // // // // deviceRouter.post(
// // // // // //   "/",
// // // // // //   authorize("tenant_super_admin", "location_admin"),
// // // // // //   createDeviceHandler,
// // // // // // );

// // // // // // /**
// // // // // //  * @openapi
// // // // // //  * /devices/{id}:
// // // // // //  *   patch:
// // // // // //  *     summary: Update a device's price, status, or reader-protocol config
// // // // // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // // // // //  *     tags: [Devices]
// // // // // //  *     security:
// // // // // //  *       - bearerAuth: []
// // // // // //  *     parameters:
// // // // // //  *       - in: path
// // // // // //  *         name: id
// // // // // //  *         required: true
// // // // // //  *         schema:
// // // // // //  *           type: string
// // // // // //  *           format: uuid
// // // // // //  *         example: 3f6b2a10-1111-4444-8888-000000000001
// // // // // //  *     requestBody:
// // // // // //  *       required: true
// // // // // //  *       content:
// // // // // //  *         application/json:
// // // // // //  *           schema:
// // // // // //  *             type: object
// // // // // //  *             properties:
// // // // // //  *               name:
// // // // // //  *                 type: string
// // // // // //  *               price:
// // // // // //  *                 type: number
// // // // // //  *               status:
// // // // // //  *                 type: string
// // // // // //  *                 enum: [active, inactive]
// // // // // //  *               machineNo:
// // // // // //  *                 type: string
// // // // // //  *               secretKey:
// // // // // //  *                 type: string
// // // // // //  *               balanceCheckDevice:
// // // // // //  *                 type: integer
// // // // // //  *                 enum: [0, 1, 2, 3]
// // // // // //  *           example:
// // // // // //  *             price: 3.0
// // // // // //  *             balanceCheckDevice: 1
// // // // // //  *     responses:
// // // // // //  *       200:
// // // // // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // // // // //  *         content:
// // // // // //  *           application/json:
// // // // // //  *             example:
// // // // // //  *               message: Device updated successfully
// // // // // //  *               success: true
// // // // // //  *               data:
// // // // // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // // // // //  *                 name: Card Reader - Front Counter
// // // // // //  *                 macAddress: "02-05-EF-51-18-74"
// // // // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // // //  *                 price: "3.00"
// // // // // //  *                 status: active
// // // // // //  *                 deviceId: ABCDEF
// // // // // //  *                 balanceCheckDevice: 1
// // // // // //  *       403:
// // // // // //  *         description: Not authorized (cashiers cannot update devices)
// // // // // //  *       404:
// // // // // //  *         description: Device not found
// // // // // //  *         content:
// // // // // //  *           application/json:
// // // // // //  *             example:
// // // // // //  *               message: Device not found
// // // // // //  *               success: false
// // // // // //  */
// // // // // // deviceRouter.patch(
// // // // // //   "/:id",
// // // // // //   authorize("tenant_super_admin", "location_admin"),
// // // // // //   updateDeviceHandler,
// // // // // // );

// // // // // // export default deviceRouter;

// // // // // // src/routes/v1/device.route.ts
// // // // // import express from "express";
// // // // // import multer from "multer";
// // // // // import {
// // // // //   listDevicesHandler,
// // // // //   listUnlistedDevicesHandler,
// // // // //   createDeviceHandler,
// // // // //   updateDeviceHandler,
// // // // //   updateDeviceThemeHandler,
// // // // // } from "../../controllers/device.controller";
// // // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // // import { authorize } from "../../middlewares/authorize.middleware";

// // // // // const deviceRouter = express.Router();
// // // // // deviceRouter.use(authenticate);

// // // // // const upload = multer({ storage: multer.memoryStorage() });

// // // // // /**
// // // // //  * @openapi
// // // // //  * /devices/unlisted:
// // // // //  *   get:
// // // // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // // // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // // // //  *     tags: [Devices]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     responses:
// // // // //  *       200:
// // // // //  *         description: List of unregistered devices seen so far
// // // // //  */
// // // // // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // // // // Express matches routes in order, and "/:id" would otherwise never
// // // // // // let "/unlisted" through as a literal path.
// // // // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // // // /**
// // // // //  * @openapi
// // // // //  * /devices:
// // // // //  *   get:
// // // // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // // // //  *     tags: [Devices]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     responses:
// // // // //  *       200:
// // // // //  *         description: List of registered devices
// // // // //  */
// // // // // deviceRouter.get("/", listDevicesHandler);

// // // // // /**
// // // // //  * @openapi
// // // // //  * /devices:
// // // // //  *   post:
// // // // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // // // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // // // //  *     tags: [Devices]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     requestBody:
// // // // //  *       required: true
// // // // //  *       content:
// // // // //  *         application/json:
// // // // //  *           schema:
// // // // //  *             type: object
// // // // //  *             required: [name, macAddress, locationId, price, deviceId]
// // // // //  *             properties:
// // // // //  *               name:
// // // // //  *                 type: string
// // // // //  *                 example: Card Reader - Front Counter
// // // // //  *               macAddress:
// // // // //  *                 type: string
// // // // //  *                 example: "02-05-EF-51-18-74"
// // // // //  *               locationId:
// // // // //  *                 type: string
// // // // //  *                 format: uuid
// // // // //  *               price:
// // // // //  *                 type: number
// // // // //  *                 example: 2.5
// // // // //  *               deviceId:
// // // // //  *                 type: string
// // // // //  *                 example: ABCDEF
// // // // //  *               machineNo:
// // // // //  *                 type: string
// // // // //  *                 example: "50"
// // // // //  *               secretKey:
// // // // //  *                 type: string
// // // // //  *                 example: "9f8e7d6c5b4a3210"
// // // // //  *               balanceCheckDevice:
// // // // //  *                 type: integer
// // // // //  *                 enum: [0, 1, 2, 3]
// // // // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// // // // //  *                 example: 0
// // // // //  *               ticketType:
// // // // //  *                 type: integer
// // // // //  *                 enum: [0, 1]
// // // // //  *                 description: "0=E-ticket, 1=Physical ticket"
// // // // //  *                 example: 1
// // // // //  *               dbpInterval:
// // // // //  *                 type: integer
// // // // //  *                 description: Seconds between the reader's own GET_BPARAM polls
// // // // //  *                 example: 60
// // // // //  *               numberOfPulses:
// // // // //  *                 type: integer
// // // // //  *                 example: 1
// // // // //  *     responses:
// // // // //  *       201:
// // // // //  *         description: Device registered
// // // // //  *       400:
// // // // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // // // //  *       403:
// // // // //  *         description: Not authorized (cashiers cannot add devices)
// // // // //  */
// // // // // deviceRouter.post(
// // // // //   "/",
// // // // //   authorize("tenant_super_admin", "location_admin"),
// // // // //   createDeviceHandler,
// // // // // );

// // // // // /**
// // // // //  * @openapi
// // // // //  * /devices/{id}:
// // // // //  *   patch:
// // // // //  *     summary: Update a device's price, status, or reader-protocol config
// // // // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // // // //  *     tags: [Devices]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     parameters:
// // // // //  *       - in: path
// // // // //  *         name: id
// // // // //  *         required: true
// // // // //  *         schema:
// // // // //  *           type: string
// // // // //  *           format: uuid
// // // // //  *     requestBody:
// // // // //  *       required: true
// // // // //  *       content:
// // // // //  *         application/json:
// // // // //  *           schema:
// // // // //  *             type: object
// // // // //  *             properties:
// // // // //  *               name:
// // // // //  *                 type: string
// // // // //  *               price:
// // // // //  *                 type: number
// // // // //  *               status:
// // // // //  *                 type: string
// // // // //  *                 enum: [active, inactive]
// // // // //  *               machineNo:
// // // // //  *                 type: string
// // // // //  *               secretKey:
// // // // //  *                 type: string
// // // // //  *               balanceCheckDevice:
// // // // //  *                 type: integer
// // // // //  *                 enum: [0, 1, 2, 3]
// // // // //  *               ticketType:
// // // // //  *                 type: integer
// // // // //  *                 enum: [0, 1]
// // // // //  *               dbpInterval:
// // // // //  *                 type: integer
// // // // //  *               numberOfPulses:
// // // // //  *                 type: integer
// // // // //  *     responses:
// // // // //  *       200:
// // // // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // // // //  *       403:
// // // // //  *         description: Not authorized (cashiers cannot update devices)
// // // // //  *       404:
// // // // //  *         description: Device not found
// // // // //  */
// // // // // deviceRouter.patch(
// // // // //   "/:id",
// // // // //   authorize("tenant_super_admin", "location_admin"),
// // // // //   updateDeviceHandler,
// // // // // );

// // // // // /**
// // // // //  * @openapi
// // // // //  * /devices/{id}/theme:
// // // // //  *   patch:
// // // // //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// // // // //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// // // // //  *     tags: [Devices]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     parameters:
// // // // //  *       - in: path
// // // // //  *         name: id
// // // // //  *         required: true
// // // // //  *         schema:
// // // // //  *           type: string
// // // // //  *           format: uuid
// // // // //  *     requestBody:
// // // // //  *       required: true
// // // // //  *       content:
// // // // //  *         multipart/form-data:
// // // // //  *           schema:
// // // // //  *             type: object
// // // // //  *             properties:
// // // // //  *               logo:
// // // // //  *                 type: string
// // // // //  *                 format: binary
// // // // //  *                 description: Recommended 200x200px, under 65KB
// // // // //  *               background:
// // // // //  *                 type: string
// // // // //  *                 format: binary
// // // // //  *                 description: Must be 480x800px, under 100KB
// // // // //  *               ads:
// // // // //  *                 type: array
// // // // //  *                 items:
// // // // //  *                   type: string
// // // // //  *                   format: binary
// // // // //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// // // // //  *               frontColor:
// // // // //  *                 type: string
// // // // //  *                 example: "#FFFFFF"
// // // // //  *               idleAdState:
// // // // //  *                 type: integer
// // // // //  *                 enum: [0, 1]
// // // // //  *               idleAdInterval:
// // // // //  *                 type: integer
// // // // //  *                 example: 3
// // // // //  *               soundCoin:
// // // // //  *                 type: integer
// // // // //  *                 enum: [0, 1]
// // // // //  *               soundTicket:
// // // // //  *                 type: integer
// // // // //  *                 enum: [0, 1]
// // // // //  *     responses:
// // // // //  *       200:
// // // // //  *         description: Theme updated
// // // // //  *       404:
// // // // //  *         description: Device not found
// // // // //  */
// // // // // deviceRouter.patch(
// // // // //   "/:id/theme",
// // // // //   authorize("tenant_super_admin", "location_admin"),
// // // // //   upload.fields([
// // // // //     { name: "logo", maxCount: 1 },
// // // // //     { name: "background", maxCount: 1 },
// // // // //     { name: "ads", maxCount: 3 },
// // // // //   ]),
// // // // //   updateDeviceThemeHandler,
// // // // // );

// // // // // export default deviceRouter;

// // // // // // src/routes/v1/device.route.ts
// // // // // import express from "express";
// // // // // import {
// // // // //   listDevicesHandler,
// // // // //   listUnlistedDevicesHandler,
// // // // //   createDeviceHandler,
// // // // //   updateDeviceHandler,
// // // // // } from "../../controllers/device.controller";
// // // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // // import { authorize } from "../../middlewares/authorize.middleware";

// // // // // const deviceRouter = express.Router();
// // // // // deviceRouter.use(authenticate);

// // // // // /**
// // // // //  * @openapi
// // // // //  * /devices/unlisted:
// // // // //  *   get:
// // // // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // // // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // // // //  *     tags: [Devices]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     responses:
// // // // //  *       200:
// // // // //  *         description: List of unregistered devices seen so far
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: Unlisted devices found successfully
// // // // //  *               success: true
// // // // //  *               data:
// // // // //  *                 - macAddress: "02-05-EF-51-18-74"
// // // // //  *                   deviceId: ABCDEF
// // // // //  *                   firstSeen: "2026-08-10T09:12:03.000Z"
// // // // //  *                   lastSeen: "2026-08-10T09:41:17.000Z"
// // // // //  */
// // // // // // IMPORTANT: this must be registered before "/" and any "/:id"-style
// // // // // // routes below - Express matches routes in order, and "/:id" would
// // // // // // otherwise never let "/unlisted" through as a literal path.
// // // // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // // // /**
// // // // //  * @openapi
// // // // //  * /devices:
// // // // //  *   get:
// // // // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // // // //  *     tags: [Devices]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     responses:
// // // // //  *       200:
// // // // //  *         description: List of registered devices
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: Devices found successfully
// // // // //  *               success: true
// // // // //  *               data:
// // // // //  *                 - id: 3f6b2a10-1111-4444-8888-000000000001
// // // // //  *                   name: Card Reader - Front Counter
// // // // //  *                   macAddress: "02-05-EF-51-18-74"
// // // // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *                   price: "2.50"
// // // // //  *                   status: active
// // // // //  *                   deviceId: ABCDEF
// // // // //  *                   balanceCheckDevice: 0
// // // // //  *                 - id: 7c1e9b40-2222-4444-8888-000000000002
// // // // //  *                   name: Go Karting
// // // // //  *                   macAddress: "C4:D8:D5:20:5D:1E"
// // // // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *                   price: "449.00"
// // // // //  *                   status: active
// // // // //  *                   deviceId: KART01
// // // // //  *                   balanceCheckDevice: 0
// // // // //  */
// // // // // deviceRouter.get("/", listDevicesHandler);

// // // // // /**
// // // // //  * @openapi
// // // // //  * /devices:
// // // // //  *   post:
// // // // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // // // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // // // //  *     tags: [Devices]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     requestBody:
// // // // //  *       required: true
// // // // //  *       content:
// // // // //  *         application/json:
// // // // //  *           schema:
// // // // //  *             type: object
// // // // //  *             required: [name, macAddress, locationId, price, deviceId]
// // // // //  *             properties:
// // // // //  *               name:
// // // // //  *                 type: string
// // // // //  *                 example: Card Reader - Front Counter
// // // // //  *               macAddress:
// // // // //  *                 type: string
// // // // //  *                 example: "02-05-EF-51-18-74"
// // // // //  *               locationId:
// // // // //  *                 type: string
// // // // //  *                 format: uuid
// // // // //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *               price:
// // // // //  *                 type: number
// // // // //  *                 example: 2.5
// // // // //  *               deviceId:
// // // // //  *                 type: string
// // // // //  *                 description: Vendor's own device identifier - as sent by the reader itself, not our internal UUID
// // // // //  *                 example: ABCDEF
// // // // //  *               machineNo:
// // // // //  *                 type: string
// // // // //  *                 example: "50"
// // // // //  *               secretKey:
// // // // //  *                 type: string
// // // // //  *                 description: APIKEY used to verify/generate the reader's sign - configured into the device itself via its USB setup tool
// // // // //  *                 example: "9f8e7d6c5b4a3210"
// // // // //  *               balanceCheckDevice:
// // // // //  *                 type: integer
// // // // //  *                 enum: [0, 1, 2, 3]
// // // // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine, 3=choose-option (Check Balance / Play Game buttons)"
// // // // //  *                 example: 0
// // // // //  *           example:
// // // // //  *             name: Card Reader - Front Counter
// // // // //  *             macAddress: "02-05-EF-51-18-74"
// // // // //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *             price: 2.5
// // // // //  *             deviceId: ABCDEF
// // // // //  *             machineNo: "50"
// // // // //  *             secretKey: "9f8e7d6c5b4a3210"
// // // // //  *             balanceCheckDevice: 0
// // // // //  *     responses:
// // // // //  *       201:
// // // // //  *         description: Device registered
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: Device added successfully
// // // // //  *               success: true
// // // // //  *               data:
// // // // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // // // //  *                 name: Card Reader - Front Counter
// // // // //  *                 macAddress: "02-05-EF-51-18-74"
// // // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *                 price: "2.50"
// // // // //  *                 status: active
// // // // //  *                 deviceId: ABCDEF
// // // // //  *                 balanceCheckDevice: 0
// // // // //  *       400:
// // // // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: deviceId "ABCDEF" is already registered to another device
// // // // //  *               success: false
// // // // //  *       403:
// // // // //  *         description: Not authorized (cashiers cannot add devices)
// // // // //  */
// // // // // deviceRouter.post(
// // // // //   "/",
// // // // //   authorize("tenant_super_admin", "location_admin"),
// // // // //   createDeviceHandler,
// // // // // );

// // // // // /**
// // // // //  * @openapi
// // // // //  * /devices/{id}:
// // // // //  *   patch:
// // // // //  *     summary: Update a device's price, status, or reader-protocol config
// // // // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // // // //  *     tags: [Devices]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     parameters:
// // // // //  *       - in: path
// // // // //  *         name: id
// // // // //  *         required: true
// // // // //  *         schema:
// // // // //  *           type: string
// // // // //  *           format: uuid
// // // // //  *         example: 3f6b2a10-1111-4444-8888-000000000001
// // // // //  *     requestBody:
// // // // //  *       required: true
// // // // //  *       content:
// // // // //  *         application/json:
// // // // //  *           schema:
// // // // //  *             type: object
// // // // //  *             properties:
// // // // //  *               name:
// // // // //  *                 type: string
// // // // //  *               price:
// // // // //  *                 type: number
// // // // //  *               status:
// // // // //  *                 type: string
// // // // //  *                 enum: [active, inactive]
// // // // //  *               machineNo:
// // // // //  *                 type: string
// // // // //  *               secretKey:
// // // // //  *                 type: string
// // // // //  *               balanceCheckDevice:
// // // // //  *                 type: integer
// // // // //  *                 enum: [0, 1, 2, 3]
// // // // //  *           example:
// // // // //  *             price: 3.0
// // // // //  *             balanceCheckDevice: 1
// // // // //  *     responses:
// // // // //  *       200:
// // // // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: Device updated successfully
// // // // //  *               success: true
// // // // //  *               data:
// // // // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // // // //  *                 name: Card Reader - Front Counter
// // // // //  *                 macAddress: "02-05-EF-51-18-74"
// // // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *                 price: "3.00"
// // // // //  *                 status: active
// // // // //  *                 deviceId: ABCDEF
// // // // //  *                 balanceCheckDevice: 1
// // // // //  *       403:
// // // // //  *         description: Not authorized (cashiers cannot update devices)
// // // // //  *       404:
// // // // //  *         description: Device not found
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: Device not found
// // // // //  *               success: false
// // // // //  */
// // // // // deviceRouter.patch(
// // // // //   "/:id",
// // // // //   authorize("tenant_super_admin", "location_admin"),
// // // // //   updateDeviceHandler,
// // // // // );

// // // // // export default deviceRouter;

// // // // // src/routes/v1/device.route.ts
// // // // import express from "express";
// // // // import multer from "multer";
// // // // import {
// // // //   listDevicesHandler,
// // // //   listUnlistedDevicesHandler,
// // // //   createDeviceHandler,
// // // //   updateDeviceHandler,
// // // //   updateDeviceThemeHandler,
// // // // } from "../../controllers/device.controller";
// // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // import { authorize } from "../../middlewares/authorize.middleware";

// // // // const deviceRouter = express.Router();
// // // // deviceRouter.use(authenticate);

// // // // const upload = multer({ storage: multer.memoryStorage() });

// // // // /**
// // // //  * @openapi
// // // //  * /devices/unlisted:
// // // //  *   get:
// // // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of unregistered devices seen so far
// // // //  */
// // // // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // // // Express matches routes in order, and "/:id" would otherwise never
// // // // // let "/unlisted" through as a literal path.
// // // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   get:
// // // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of registered devices
// // // //  */
// // // // deviceRouter.get("/", listDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   post:
// // // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             required: [name, macAddress, locationId, price, deviceId]
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *                 example: Card Reader - Front Counter
// // // //  *               macAddress:
// // // //  *                 type: string
// // // //  *                 example: "02-05-EF-51-18-74"
// // // //  *               locationId:
// // // //  *                 type: string
// // // //  *                 format: uuid
// // // //  *               price:
// // // //  *                 type: number
// // // //  *                 example: 2.5
// // // //  *               deviceId:
// // // //  *                 type: string
// // // //  *                 example: ABCDEF
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *                 example: "50"
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *                 example: "9f8e7d6c5b4a3210"
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// // // //  *                 example: 0
// // // //  *               ticketType:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2]
// // // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // // //  *                 example: 1
// // // //  *               dbpInterval:
// // // //  *                 type: integer
// // // //  *                 description: Seconds between the reader's own GET_BPARAM polls
// // // //  *                 example: 60
// // // //  *               numberOfPulses:
// // // //  *                 type: integer
// // // //  *                 example: 1
// // // //  *     responses:
// // // //  *       201:
// // // //  *         description: Device registered
// // // //  *       400:
// // // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot add devices)
// // // //  */
// // // // deviceRouter.post(
// // // //   "/",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   createDeviceHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /devices/{id}:
// // // //  *   patch:
// // // //  *     summary: Update a device's price, status, or reader-protocol config
// // // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // // //  *     tags: [Devices]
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
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *               price:
// // // //  *                 type: number
// // // //  *               status:
// // // //  *                 type: string
// // // //  *                 enum: [active, inactive]
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *               ticketType:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2]
// // // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // // //  *               dbpInterval:
// // // //  *                 type: integer
// // // //  *               numberOfPulses:
// // // //  *                 type: integer
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot update devices)
// // // //  *       404:
// // // //  *         description: Device not found
// // // //  */
// // // // deviceRouter.patch(
// // // //   "/:id",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   updateDeviceHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /devices/{id}/theme:
// // // //  *   patch:
// // // //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// // // //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// // // //  *     tags: [Devices]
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
// // // //  *         multipart/form-data:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             properties:
// // // //  *               logo:
// // // //  *                 type: string
// // // //  *                 format: binary
// // // //  *                 description: Recommended 200x200px, under 65KB
// // // //  *               background:
// // // //  *                 type: string
// // // //  *                 format: binary
// // // //  *                 description: Must be 480x800px, under 100KB
// // // //  *               ads:
// // // //  *                 type: array
// // // //  *                 items:
// // // //  *                   type: string
// // // //  *                   format: binary
// // // //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// // // //  *               frontColor:
// // // //  *                 type: string
// // // //  *                 example: "#FFFFFF"
// // // //  *               idleAdState:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1]
// // // //  *               idleAdInterval:
// // // //  *                 type: integer
// // // //  *                 example: 3
// // // //  *               soundCoin:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1]
// // // //  *               soundTicket:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1]
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Theme updated
// // // //  *       404:
// // // //  *         description: Device not found
// // // //  */
// // // // deviceRouter.patch(
// // // //   "/:id/theme",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   upload.fields([
// // // //     { name: "logo", maxCount: 1 },
// // // //     { name: "background", maxCount: 1 },
// // // //     { name: "ads", maxCount: 3 },
// // // //   ]),
// // // //   updateDeviceThemeHandler,
// // // // );

// // // // export default deviceRouter;

// // // // // src/routes/v1/device.route.ts
// // // // import express from "express";
// // // // import {
// // // //   listDevicesHandler,
// // // //   listUnlistedDevicesHandler,
// // // //   createDeviceHandler,
// // // //   updateDeviceHandler,
// // // // } from "../../controllers/device.controller";
// // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // import { authorize } from "../../middlewares/authorize.middleware";

// // // // const deviceRouter = express.Router();
// // // // deviceRouter.use(authenticate);

// // // // /**
// // // //  * @openapi
// // // //  * /devices/unlisted:
// // // //  *   get:
// // // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of unregistered devices seen so far
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Unlisted devices found successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 - macAddress: "02-05-EF-51-18-74"
// // // //  *                   deviceId: ABCDEF
// // // //  *                   firstSeen: "2026-08-10T09:12:03.000Z"
// // // //  *                   lastSeen: "2026-08-10T09:41:17.000Z"
// // // //  */
// // // // // IMPORTANT: this must be registered before "/" and any "/:id"-style
// // // // // routes below - Express matches routes in order, and "/:id" would
// // // // // otherwise never let "/unlisted" through as a literal path.
// // // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   get:
// // // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of registered devices
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Devices found successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 - id: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *                   name: Card Reader - Front Counter
// // // //  *                   macAddress: "02-05-EF-51-18-74"
// // // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                   price: "2.50"
// // // //  *                   status: active
// // // //  *                   deviceId: ABCDEF
// // // //  *                   balanceCheckDevice: 0
// // // //  *                 - id: 7c1e9b40-2222-4444-8888-000000000002
// // // //  *                   name: Go Karting
// // // //  *                   macAddress: "C4:D8:D5:20:5D:1E"
// // // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                   price: "449.00"
// // // //  *                   status: active
// // // //  *                   deviceId: KART01
// // // //  *                   balanceCheckDevice: 0
// // // //  */
// // // // deviceRouter.get("/", listDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   post:
// // // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             required: [name, macAddress, locationId, price, deviceId]
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *                 example: Card Reader - Front Counter
// // // //  *               macAddress:
// // // //  *                 type: string
// // // //  *                 example: "02-05-EF-51-18-74"
// // // //  *               locationId:
// // // //  *                 type: string
// // // //  *                 format: uuid
// // // //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *               price:
// // // //  *                 type: number
// // // //  *                 example: 2.5
// // // //  *               deviceId:
// // // //  *                 type: string
// // // //  *                 description: Vendor's own device identifier - as sent by the reader itself, not our internal UUID
// // // //  *                 example: ABCDEF
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *                 example: "50"
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *                 description: APIKEY used to verify/generate the reader's sign - configured into the device itself via its USB setup tool
// // // //  *                 example: "9f8e7d6c5b4a3210"
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine, 3=choose-option (Check Balance / Play Game buttons)"
// // // //  *                 example: 0
// // // //  *           example:
// // // //  *             name: Card Reader - Front Counter
// // // //  *             macAddress: "02-05-EF-51-18-74"
// // // //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *             price: 2.5
// // // //  *             deviceId: ABCDEF
// // // //  *             machineNo: "50"
// // // //  *             secretKey: "9f8e7d6c5b4a3210"
// // // //  *             balanceCheckDevice: 0
// // // //  *     responses:
// // // //  *       201:
// // // //  *         description: Device registered
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Device added successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *                 name: Card Reader - Front Counter
// // // //  *                 macAddress: "02-05-EF-51-18-74"
// // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                 price: "2.50"
// // // //  *                 status: active
// // // //  *                 deviceId: ABCDEF
// // // //  *                 balanceCheckDevice: 0
// // // //  *       400:
// // // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: deviceId "ABCDEF" is already registered to another device
// // // //  *               success: false
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot add devices)
// // // //  */
// // // // deviceRouter.post(
// // // //   "/",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   createDeviceHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /devices/{id}:
// // // //  *   patch:
// // // //  *     summary: Update a device's price, status, or reader-protocol config
// // // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     parameters:
// // // //  *       - in: path
// // // //  *         name: id
// // // //  *         required: true
// // // //  *         schema:
// // // //  *           type: string
// // // //  *           format: uuid
// // // //  *         example: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *               price:
// // // //  *                 type: number
// // // //  *               status:
// // // //  *                 type: string
// // // //  *                 enum: [active, inactive]
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *           example:
// // // //  *             price: 3.0
// // // //  *             balanceCheckDevice: 1
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Device updated successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *                 name: Card Reader - Front Counter
// // // //  *                 macAddress: "02-05-EF-51-18-74"
// // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                 price: "3.00"
// // // //  *                 status: active
// // // //  *                 deviceId: ABCDEF
// // // //  *                 balanceCheckDevice: 1
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot update devices)
// // // //  *       404:
// // // //  *         description: Device not found
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Device not found
// // // //  *               success: false
// // // //  */
// // // // deviceRouter.patch(
// // // //   "/:id",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   updateDeviceHandler,
// // // // );

// // // // export default deviceRouter;

// // // // src/routes/v1/device.route.ts
// // // import express from "express";
// // // import multer from "multer";
// // // import {
// // //   listDevicesHandler,
// // //   listUnlistedDevicesHandler,
// // //   createDeviceHandler,
// // //   updateDeviceHandler,
// // //   deleteDeviceHandler,
// // //   updateDeviceThemeHandler,
// // // } from "../../controllers/device.controller";
// // // // NEW - Phase 2 of per-device ticket/gift stock tracking: load stock
// // // // into a device from the central inventory, and read back what's
// // // // currently loaded.
// // // import {
// // //   loadDeviceStockHandler,
// // //   getDeviceStockHandler,
// // //   getLowStockDevicesHandler,
// // // } from "../../controllers/devicestock.controller";
// // // import { validateRequestBody } from "../../validators";
// // // import { loadDeviceStockSchema } from "../../dto/deviceStock.dto";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const deviceRouter = express.Router();
// // // deviceRouter.use(authenticate);

// // // const upload = multer({ storage: multer.memoryStorage() });

// // // /**
// // //  * @openapi
// // //  * /devices/unlisted:
// // //  *   get:
// // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of unregistered devices seen so far
// // //  */
// // // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // // Express matches routes in order, and "/:id" would otherwise never
// // // // let "/unlisted" through as a literal path.
// // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices/low-stock:
// // //  *   get:
// // //  *     summary: Every device currently low on / out of loaded ticket or gift stock (Phase 4)
// // //  *     description: Only devices that ARE currently at or below their own reorder_level show up here - a device with plenty of stock, or one nobody has ever loaded stock into, is simply absent from this list. Branch-scoped - tenant_super_admin sees every branch, location_admin only their own. Same data eod.service.ts's deviceStockAlerts section reuses, so this endpoint and the EOD report can never disagree.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: Array of low/out-of-stock device+item rows, sorted lowest quantity first
// // //  */
// // // // Same reasoning as "/unlisted" just above - registered here, before
// // // // any "/:id"-style route, so Express never tries to match "low-stock"
// // // // as a device id.
// // // deviceRouter.get(
// // //   "/low-stock",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getLowStockDevicesHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   get:
// // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of registered devices
// // //  */
// // // deviceRouter.get("/", listDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   post:
// // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [name, macAddress, locationId, price, deviceId]
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *                 example: Card Reader - Front Counter
// // //  *               macAddress:
// // //  *                 type: string
// // //  *                 example: "02-05-EF-51-18-74"
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               price:
// // //  *                 type: number
// // //  *                 example: 2.5
// // //  *               deviceId:
// // //  *                 type: string
// // //  *                 example: ABCDEF
// // //  *               machineNo:
// // //  *                 type: string
// // //  *                 example: "50"
// // //  *               secretKey:
// // //  *                 type: string
// // //  *                 example: "9f8e7d6c5b4a3210"
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// // //  *                 example: 0
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2]
// // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // //  *                 example: 1
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *                 description: Seconds between the reader's own GET_BPARAM polls
// // //  *                 example: 60
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *                 example: 1
// // //  *     responses:
// // //  *       201:
// // //  *         description: Device registered
// // //  *       400:
// // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot add devices)
// // //  */
// // // deviceRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   createDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   patch:
// // //  *     summary: Update a device's price, status, or reader-protocol config
// // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // //  *     tags: [Devices]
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
// // //  *               name:
// // //  *                 type: string
// // //  *               price:
// // //  *                 type: number
// // //  *               status:
// // //  *                 type: string
// // //  *                 enum: [active, inactive]
// // //  *               machineNo:
// // //  *                 type: string
// // //  *               secretKey:
// // //  *                 type: string
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2]
// // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *     responses:
// // //  *       200:
// // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot update devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   updateDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   delete:
// // //  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
// // //  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
// // //  *     tags: [Devices]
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
// // //  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
// // //  *       400:
// // //  *         description: This device has play/ticket history and can't be deleted - disable it instead
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot delete devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.delete(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   deleteDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}/theme:
// // //  *   patch:
// // //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// // //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// // //  *     tags: [Devices]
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
// // //  *         multipart/form-data:
// // //  *           schema:
// // //  *             type: object
// // //  *             properties:
// // //  *               logo:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Recommended 200x200px, under 65KB
// // //  *               background:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Must be 480x800px, under 100KB
// // //  *               ads:
// // //  *                 type: array
// // //  *                 items:
// // //  *                   type: string
// // //  *                   format: binary
// // //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// // //  *               frontColor:
// // //  *                 type: string
// // //  *                 example: "#FFFFFF"
// // //  *               idleAdState:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               idleAdInterval:
// // //  *                 type: integer
// // //  *                 example: 3
// // //  *               soundCoin:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               soundTicket:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *     responses:
// // //  *       200:
// // //  *         description: Theme updated
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id/theme",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   upload.fields([
// // //     { name: "logo", maxCount: 1 },
// // //     { name: "background", maxCount: 1 },
// // //     { name: "ads", maxCount: 3 },
// // //   ]),
// // //   updateDeviceThemeHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}/stock:
// // //  *   get:
// // //  *     summary: Current ticket/gift stock loaded into this device
// // //  *     description: Only items that have EVER been loaded into this device show up here - a device nobody has loaded stock into simply has an empty list, which is the normal/expected state for most game machines (this feature is opt-in per device).
// // //  *     tags: [Devices]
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
// // //  *         description: Array of this device's own stock rows, each with low_stock/out_of_stock flags
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.get(
// // //   "/:id/stock",
// // //   // FIXED - this was tenant_super_admin/location_admin only, so a
// // //   // cashier's GET request here always 403'd. The frontend's per-card
// // //   // DeviceStockBadges on the Devices page treated that error exactly
// // //   // like genuinely-empty stock, so every device showed "No
// // //   // ticket/gift stock loaded" to a cashier regardless of the truth.
// // //   // Cashiers only ever READ this (loading stock and the low-stock
// // //   // alert list below both stay admin-only, unchanged), so giving them
// // //   // real-count visibility here carries no extra risk.
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   getDeviceStockHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}/stock:
// // //  *   post:
// // //  *     summary: Load tickets/gifts into this device from the branch's central inventory
// // //  *     description: Atomically deducts `quantity` from the central InventoryItem's stock_qty and adds it to this device's own running balance. Fails with 400 if the central item doesn't have enough stock, or if the item belongs to a different branch than this device.
// // //  *     tags: [Devices]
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
// // //  *             required: [itemId, quantity]
// // //  *             properties:
// // //  *               itemId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *                 description: The central inventory item being loaded (tickets, a specific gift SKU, ...)
// // //  *               quantity:
// // //  *                 type: integer
// // //  *                 example: 5000
// // //  *               reorderLevel:
// // //  *                 type: integer
// // //  *                 description: Optional - this device's own low-stock threshold for this item (default 20)
// // //  *     responses:
// // //  *       201:
// // //  *         description: Stock loaded - returns the updated device stock row, the central item's new stock_qty, and the movement recorded
// // //  *       400:
// // //  *         description: Not enough central stock, or item belongs to a different branch
// // //  *       404:
// // //  *         description: Device or inventory item not found
// // //  */
// // // deviceRouter.post(
// // //   "/:id/stock",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(loadDeviceStockSchema),
// // //   loadDeviceStockHandler,
// // // );

// // // export default deviceRouter;

// // // // src/routes/v1/device.route.ts
// // // import express from "express";
// // // import multer from "multer";
// // // import {
// // //   listDevicesHandler,
// // //   listUnlistedDevicesHandler,
// // //   createDeviceHandler,
// // //   updateDeviceHandler,
// // //   deleteDeviceHandler,
// // //   updateDeviceThemeHandler,
// // // } from "../../controllers/device.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const deviceRouter = express.Router();
// // // deviceRouter.use(authenticate);

// // // const upload = multer({ storage: multer.memoryStorage() });

// // // /**
// // //  * @openapi
// // //  * /devices/unlisted:
// // //  *   get:
// // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of unregistered devices seen so far
// // //  */
// // // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // // Express matches routes in order, and "/:id" would otherwise never
// // // // let "/unlisted" through as a literal path.
// // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   get:
// // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of registered devices
// // //  */
// // // deviceRouter.get("/", listDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   post:
// // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [name, macAddress, locationId, price, deviceId]
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *                 example: Card Reader - Front Counter
// // //  *               macAddress:
// // //  *                 type: string
// // //  *                 example: "02-05-EF-51-18-74"
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               price:
// // //  *                 type: number
// // //  *                 example: 2.5
// // //  *               deviceId:
// // //  *                 type: string
// // //  *                 example: ABCDEF
// // //  *               machineNo:
// // //  *                 type: string
// // //  *                 example: "50"
// // //  *               secretKey:
// // //  *                 type: string
// // //  *                 example: "9f8e7d6c5b4a3210"
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// // //  *                 example: 0
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2]
// // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // //  *                 example: 1
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *                 description: Seconds between the reader's own GET_BPARAM polls
// // //  *                 example: 60
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *                 example: 1
// // //  *     responses:
// // //  *       201:
// // //  *         description: Device registered
// // //  *       400:
// // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot add devices)
// // //  */
// // // deviceRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   createDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   patch:
// // //  *     summary: Update a device's price, status, or reader-protocol config
// // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // //  *     tags: [Devices]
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
// // //  *               name:
// // //  *                 type: string
// // //  *               price:
// // //  *                 type: number
// // //  *               status:
// // //  *                 type: string
// // //  *                 enum: [active, inactive]
// // //  *               machineNo:
// // //  *                 type: string
// // //  *               secretKey:
// // //  *                 type: string
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2]
// // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *     responses:
// // //  *       200:
// // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot update devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   updateDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   delete:
// // //  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
// // //  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
// // //  *     tags: [Devices]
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
// // //  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
// // //  *       400:
// // //  *         description: This device has play/ticket history and can't be deleted - disable it instead
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot delete devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.delete(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   deleteDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}/theme:
// // //  *   patch:
// // //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// // //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// // //  *     tags: [Devices]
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
// // //  *         multipart/form-data:
// // //  *           schema:
// // //  *             type: object
// // //  *             properties:
// // //  *               logo:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Recommended 200x200px, under 65KB
// // //  *               background:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Must be 480x800px, under 100KB
// // //  *               ads:
// // //  *                 type: array
// // //  *                 items:
// // //  *                   type: string
// // //  *                   format: binary
// // //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// // //  *               frontColor:
// // //  *                 type: string
// // //  *                 example: "#FFFFFF"
// // //  *               idleAdState:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               idleAdInterval:
// // //  *                 type: integer
// // //  *                 example: 3
// // //  *               soundCoin:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               soundTicket:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *     responses:
// // //  *       200:
// // //  *         description: Theme updated
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id/theme",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   upload.fields([
// // //     { name: "logo", maxCount: 1 },
// // //     { name: "background", maxCount: 1 },
// // //     { name: "ads", maxCount: 3 },
// // //   ]),
// // //   updateDeviceThemeHandler,
// // // );

// // // export default deviceRouter;

// // // // src/routes/v1/device.route.ts
// // // import express from "express";
// // // import multer from "multer";
// // // import {
// // //   listDevicesHandler,
// // //   listUnlistedDevicesHandler,
// // //   createDeviceHandler,
// // //   updateDeviceHandler,
// // //   deleteDeviceHandler,
// // //   updateDeviceThemeHandler,
// // // } from "../../controllers/device.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const deviceRouter = express.Router();
// // // deviceRouter.use(authenticate);

// // // const upload = multer({ storage: multer.memoryStorage() });

// // // /**
// // //  * @openapi
// // //  * /devices/unlisted:
// // //  *   get:
// // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of unregistered devices seen so far
// // //  */
// // // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // // Express matches routes in order, and "/:id" would otherwise never
// // // // let "/unlisted" through as a literal path.
// // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   get:
// // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of registered devices
// // //  */
// // // deviceRouter.get("/", listDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   post:
// // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [name, macAddress, locationId, price, deviceId]
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *                 example: Card Reader - Front Counter
// // //  *               macAddress:
// // //  *                 type: string
// // //  *                 example: "02-05-EF-51-18-74"
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               price:
// // //  *                 type: number
// // //  *                 example: 2.5
// // //  *               deviceId:
// // //  *                 type: string
// // //  *                 example: ABCDEF
// // //  *               machineNo:
// // //  *                 type: string
// // //  *                 example: "50"
// // //  *               secretKey:
// // //  *                 type: string
// // //  *                 example: "9f8e7d6c5b4a3210"
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// // //  *                 example: 0
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2]
// // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // //  *                 example: 1
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *                 description: Seconds between the reader's own GET_BPARAM polls
// // //  *                 example: 60
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *                 example: 1
// // //  *     responses:
// // //  *       201:
// // //  *         description: Device registered
// // //  *       400:
// // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot add devices)
// // //  */
// // // deviceRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   createDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   patch:
// // //  *     summary: Update a device's price, status, or reader-protocol config
// // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // //  *     tags: [Devices]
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
// // //  *               name:
// // //  *                 type: string
// // //  *               price:
// // //  *                 type: number
// // //  *               status:
// // //  *                 type: string
// // //  *                 enum: [active, inactive]
// // //  *               machineNo:
// // //  *                 type: string
// // //  *               secretKey:
// // //  *                 type: string
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2]
// // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *     responses:
// // //  *       200:
// // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot update devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   updateDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   delete:
// // //  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
// // //  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
// // //  *     tags: [Devices]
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
// // //  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
// // //  *       400:
// // //  *         description: This device has play/ticket history and can't be deleted - disable it instead
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot delete devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.delete(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   deleteDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}/theme:
// // //  *   patch:
// // //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// // //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// // //  *     tags: [Devices]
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
// // //  *         multipart/form-data:
// // //  *           schema:
// // //  *             type: object
// // //  *             properties:
// // //  *               logo:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Recommended 200x200px, under 65KB
// // //  *               background:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Must be 480x800px, under 100KB
// // //  *               ads:
// // //  *                 type: array
// // //  *                 items:
// // //  *                   type: string
// // //  *                   format: binary
// // //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// // //  *               frontColor:
// // //  *                 type: string
// // //  *                 example: "#FFFFFF"
// // //  *               idleAdState:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               idleAdInterval:
// // //  *                 type: integer
// // //  *                 example: 3
// // //  *               soundCoin:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               soundTicket:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *     responses:
// // //  *       200:
// // //  *         description: Theme updated
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id/theme",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   upload.fields([
// // //     { name: "logo", maxCount: 1 },
// // //     { name: "background", maxCount: 1 },
// // //     { name: "ads", maxCount: 3 },
// // //   ]),
// // //   updateDeviceThemeHandler,
// // // );

// // // export default deviceRouter;

// // // // // // src/routes/v1/device.route.ts
// // // // // import express from "express";
// // // // // import {
// // // // //   listDevicesHandler,
// // // // //   listUnlistedDevicesHandler,
// // // // //   createDeviceHandler,
// // // // //   updateDeviceHandler,
// // // // // } from "../../controllers/device.controller";
// // // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // // import { authorize } from "../../middlewares/authorize.middleware";

// // // // // const deviceRouter = express.Router();
// // // // // deviceRouter.use(authenticate);

// // // // // /**
// // // // //  * @openapi
// // // // //  * /devices/unlisted:
// // // // //  *   get:
// // // // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // // // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // // // //  *     tags: [Devices]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     responses:
// // // // //  *       200:
// // // // //  *         description: List of unregistered devices seen so far
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: Unlisted devices found successfully
// // // // //  *               success: true
// // // // //  *               data:
// // // // //  *                 - macAddress: "02-05-EF-51-18-74"
// // // // //  *                   deviceId: ABCDEF
// // // // //  *                   firstSeen: "2026-08-10T09:12:03.000Z"
// // // // //  *                   lastSeen: "2026-08-10T09:41:17.000Z"
// // // // //  */
// // // // // // IMPORTANT: this must be registered before "/" and any "/:id"-style
// // // // // // routes below - Express matches routes in order, and "/:id" would
// // // // // // otherwise never let "/unlisted" through as a literal path.
// // // // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // // // /**
// // // // //  * @openapi
// // // // //  * /devices:
// // // // //  *   get:
// // // // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // // // //  *     tags: [Devices]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     responses:
// // // // //  *       200:
// // // // //  *         description: List of registered devices
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: Devices found successfully
// // // // //  *               success: true
// // // // //  *               data:
// // // // //  *                 - id: 3f6b2a10-1111-4444-8888-000000000001
// // // // //  *                   name: Card Reader - Front Counter
// // // // //  *                   macAddress: "02-05-EF-51-18-74"
// // // // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *                   price: "2.50"
// // // // //  *                   status: active
// // // // //  *                   deviceId: ABCDEF
// // // // //  *                   balanceCheckDevice: 0
// // // // //  *                 - id: 7c1e9b40-2222-4444-8888-000000000002
// // // // //  *                   name: Go Karting
// // // // //  *                   macAddress: "C4:D8:D5:20:5D:1E"
// // // // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *                   price: "449.00"
// // // // //  *                   status: active
// // // // //  *                   deviceId: KART01
// // // // //  *                   balanceCheckDevice: 0
// // // // //  */
// // // // // deviceRouter.get("/", listDevicesHandler);

// // // // // /**
// // // // //  * @openapi
// // // // //  * /devices:
// // // // //  *   post:
// // // // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // // // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // // // //  *     tags: [Devices]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     requestBody:
// // // // //  *       required: true
// // // // //  *       content:
// // // // //  *         application/json:
// // // // //  *           schema:
// // // // //  *             type: object
// // // // //  *             required: [name, macAddress, locationId, price, deviceId]
// // // // //  *             properties:
// // // // //  *               name:
// // // // //  *                 type: string
// // // // //  *                 example: Card Reader - Front Counter
// // // // //  *               macAddress:
// // // // //  *                 type: string
// // // // //  *                 example: "02-05-EF-51-18-74"
// // // // //  *               locationId:
// // // // //  *                 type: string
// // // // //  *                 format: uuid
// // // // //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *               price:
// // // // //  *                 type: number
// // // // //  *                 example: 2.5
// // // // //  *               deviceId:
// // // // //  *                 type: string
// // // // //  *                 description: Vendor's own device identifier - as sent by the reader itself, not our internal UUID
// // // // //  *                 example: ABCDEF
// // // // //  *               machineNo:
// // // // //  *                 type: string
// // // // //  *                 example: "50"
// // // // //  *               secretKey:
// // // // //  *                 type: string
// // // // //  *                 description: APIKEY used to verify/generate the reader's sign - configured into the device itself via its USB setup tool
// // // // //  *                 example: "9f8e7d6c5b4a3210"
// // // // //  *               balanceCheckDevice:
// // // // //  *                 type: integer
// // // // //  *                 enum: [0, 1, 2, 3]
// // // // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine, 3=choose-option (Check Balance / Play Game buttons)"
// // // // //  *                 example: 0
// // // // //  *           example:
// // // // //  *             name: Card Reader - Front Counter
// // // // //  *             macAddress: "02-05-EF-51-18-74"
// // // // //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *             price: 2.5
// // // // //  *             deviceId: ABCDEF
// // // // //  *             machineNo: "50"
// // // // //  *             secretKey: "9f8e7d6c5b4a3210"
// // // // //  *             balanceCheckDevice: 0
// // // // //  *     responses:
// // // // //  *       201:
// // // // //  *         description: Device registered
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: Device added successfully
// // // // //  *               success: true
// // // // //  *               data:
// // // // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // // // //  *                 name: Card Reader - Front Counter
// // // // //  *                 macAddress: "02-05-EF-51-18-74"
// // // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *                 price: "2.50"
// // // // //  *                 status: active
// // // // //  *                 deviceId: ABCDEF
// // // // //  *                 balanceCheckDevice: 0
// // // // //  *       400:
// // // // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: deviceId "ABCDEF" is already registered to another device
// // // // //  *               success: false
// // // // //  *       403:
// // // // //  *         description: Not authorized (cashiers cannot add devices)
// // // // //  */
// // // // // deviceRouter.post(
// // // // //   "/",
// // // // //   authorize("tenant_super_admin", "location_admin"),
// // // // //   createDeviceHandler,
// // // // // );

// // // // // /**
// // // // //  * @openapi
// // // // //  * /devices/{id}:
// // // // //  *   patch:
// // // // //  *     summary: Update a device's price, status, or reader-protocol config
// // // // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // // // //  *     tags: [Devices]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     parameters:
// // // // //  *       - in: path
// // // // //  *         name: id
// // // // //  *         required: true
// // // // //  *         schema:
// // // // //  *           type: string
// // // // //  *           format: uuid
// // // // //  *         example: 3f6b2a10-1111-4444-8888-000000000001
// // // // //  *     requestBody:
// // // // //  *       required: true
// // // // //  *       content:
// // // // //  *         application/json:
// // // // //  *           schema:
// // // // //  *             type: object
// // // // //  *             properties:
// // // // //  *               name:
// // // // //  *                 type: string
// // // // //  *               price:
// // // // //  *                 type: number
// // // // //  *               status:
// // // // //  *                 type: string
// // // // //  *                 enum: [active, inactive]
// // // // //  *               machineNo:
// // // // //  *                 type: string
// // // // //  *               secretKey:
// // // // //  *                 type: string
// // // // //  *               balanceCheckDevice:
// // // // //  *                 type: integer
// // // // //  *                 enum: [0, 1, 2, 3]
// // // // //  *           example:
// // // // //  *             price: 3.0
// // // // //  *             balanceCheckDevice: 1
// // // // //  *     responses:
// // // // //  *       200:
// // // // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: Device updated successfully
// // // // //  *               success: true
// // // // //  *               data:
// // // // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // // // //  *                 name: Card Reader - Front Counter
// // // // //  *                 macAddress: "02-05-EF-51-18-74"
// // // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *                 price: "3.00"
// // // // //  *                 status: active
// // // // //  *                 deviceId: ABCDEF
// // // // //  *                 balanceCheckDevice: 1
// // // // //  *       403:
// // // // //  *         description: Not authorized (cashiers cannot update devices)
// // // // //  *       404:
// // // // //  *         description: Device not found
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: Device not found
// // // // //  *               success: false
// // // // //  */
// // // // // deviceRouter.patch(
// // // // //   "/:id",
// // // // //   authorize("tenant_super_admin", "location_admin"),
// // // // //   updateDeviceHandler,
// // // // // );

// // // // // export default deviceRouter;

// // // // // src/routes/v1/device.route.ts
// // // // import express from "express";
// // // // import multer from "multer";
// // // // import {
// // // //   listDevicesHandler,
// // // //   listUnlistedDevicesHandler,
// // // //   createDeviceHandler,
// // // //   updateDeviceHandler,
// // // //   updateDeviceThemeHandler,
// // // // } from "../../controllers/device.controller";
// // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // import { authorize } from "../../middlewares/authorize.middleware";

// // // // const deviceRouter = express.Router();
// // // // deviceRouter.use(authenticate);

// // // // const upload = multer({ storage: multer.memoryStorage() });

// // // // /**
// // // //  * @openapi
// // // //  * /devices/unlisted:
// // // //  *   get:
// // // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of unregistered devices seen so far
// // // //  */
// // // // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // // // Express matches routes in order, and "/:id" would otherwise never
// // // // // let "/unlisted" through as a literal path.
// // // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   get:
// // // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of registered devices
// // // //  */
// // // // deviceRouter.get("/", listDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   post:
// // // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             required: [name, macAddress, locationId, price, deviceId]
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *                 example: Card Reader - Front Counter
// // // //  *               macAddress:
// // // //  *                 type: string
// // // //  *                 example: "02-05-EF-51-18-74"
// // // //  *               locationId:
// // // //  *                 type: string
// // // //  *                 format: uuid
// // // //  *               price:
// // // //  *                 type: number
// // // //  *                 example: 2.5
// // // //  *               deviceId:
// // // //  *                 type: string
// // // //  *                 example: ABCDEF
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *                 example: "50"
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *                 example: "9f8e7d6c5b4a3210"
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// // // //  *                 example: 0
// // // //  *               ticketType:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1]
// // // //  *                 description: "0=E-ticket, 1=Physical ticket"
// // // //  *                 example: 1
// // // //  *               dbpInterval:
// // // //  *                 type: integer
// // // //  *                 description: Seconds between the reader's own GET_BPARAM polls
// // // //  *                 example: 60
// // // //  *               numberOfPulses:
// // // //  *                 type: integer
// // // //  *                 example: 1
// // // //  *     responses:
// // // //  *       201:
// // // //  *         description: Device registered
// // // //  *       400:
// // // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot add devices)
// // // //  */
// // // // deviceRouter.post(
// // // //   "/",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   createDeviceHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /devices/{id}:
// // // //  *   patch:
// // // //  *     summary: Update a device's price, status, or reader-protocol config
// // // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // // //  *     tags: [Devices]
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
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *               price:
// // // //  *                 type: number
// // // //  *               status:
// // // //  *                 type: string
// // // //  *                 enum: [active, inactive]
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *               ticketType:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1]
// // // //  *               dbpInterval:
// // // //  *                 type: integer
// // // //  *               numberOfPulses:
// // // //  *                 type: integer
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot update devices)
// // // //  *       404:
// // // //  *         description: Device not found
// // // //  */
// // // // deviceRouter.patch(
// // // //   "/:id",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   updateDeviceHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /devices/{id}/theme:
// // // //  *   patch:
// // // //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// // // //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// // // //  *     tags: [Devices]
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
// // // //  *         multipart/form-data:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             properties:
// // // //  *               logo:
// // // //  *                 type: string
// // // //  *                 format: binary
// // // //  *                 description: Recommended 200x200px, under 65KB
// // // //  *               background:
// // // //  *                 type: string
// // // //  *                 format: binary
// // // //  *                 description: Must be 480x800px, under 100KB
// // // //  *               ads:
// // // //  *                 type: array
// // // //  *                 items:
// // // //  *                   type: string
// // // //  *                   format: binary
// // // //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// // // //  *               frontColor:
// // // //  *                 type: string
// // // //  *                 example: "#FFFFFF"
// // // //  *               idleAdState:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1]
// // // //  *               idleAdInterval:
// // // //  *                 type: integer
// // // //  *                 example: 3
// // // //  *               soundCoin:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1]
// // // //  *               soundTicket:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1]
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Theme updated
// // // //  *       404:
// // // //  *         description: Device not found
// // // //  */
// // // // deviceRouter.patch(
// // // //   "/:id/theme",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   upload.fields([
// // // //     { name: "logo", maxCount: 1 },
// // // //     { name: "background", maxCount: 1 },
// // // //     { name: "ads", maxCount: 3 },
// // // //   ]),
// // // //   updateDeviceThemeHandler,
// // // // );

// // // // export default deviceRouter;

// // // // // src/routes/v1/device.route.ts
// // // // import express from "express";
// // // // import {
// // // //   listDevicesHandler,
// // // //   listUnlistedDevicesHandler,
// // // //   createDeviceHandler,
// // // //   updateDeviceHandler,
// // // // } from "../../controllers/device.controller";
// // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // import { authorize } from "../../middlewares/authorize.middleware";

// // // // const deviceRouter = express.Router();
// // // // deviceRouter.use(authenticate);

// // // // /**
// // // //  * @openapi
// // // //  * /devices/unlisted:
// // // //  *   get:
// // // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of unregistered devices seen so far
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Unlisted devices found successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 - macAddress: "02-05-EF-51-18-74"
// // // //  *                   deviceId: ABCDEF
// // // //  *                   firstSeen: "2026-08-10T09:12:03.000Z"
// // // //  *                   lastSeen: "2026-08-10T09:41:17.000Z"
// // // //  */
// // // // // IMPORTANT: this must be registered before "/" and any "/:id"-style
// // // // // routes below - Express matches routes in order, and "/:id" would
// // // // // otherwise never let "/unlisted" through as a literal path.
// // // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   get:
// // // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of registered devices
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Devices found successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 - id: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *                   name: Card Reader - Front Counter
// // // //  *                   macAddress: "02-05-EF-51-18-74"
// // // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                   price: "2.50"
// // // //  *                   status: active
// // // //  *                   deviceId: ABCDEF
// // // //  *                   balanceCheckDevice: 0
// // // //  *                 - id: 7c1e9b40-2222-4444-8888-000000000002
// // // //  *                   name: Go Karting
// // // //  *                   macAddress: "C4:D8:D5:20:5D:1E"
// // // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                   price: "449.00"
// // // //  *                   status: active
// // // //  *                   deviceId: KART01
// // // //  *                   balanceCheckDevice: 0
// // // //  */
// // // // deviceRouter.get("/", listDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   post:
// // // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             required: [name, macAddress, locationId, price, deviceId]
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *                 example: Card Reader - Front Counter
// // // //  *               macAddress:
// // // //  *                 type: string
// // // //  *                 example: "02-05-EF-51-18-74"
// // // //  *               locationId:
// // // //  *                 type: string
// // // //  *                 format: uuid
// // // //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *               price:
// // // //  *                 type: number
// // // //  *                 example: 2.5
// // // //  *               deviceId:
// // // //  *                 type: string
// // // //  *                 description: Vendor's own device identifier - as sent by the reader itself, not our internal UUID
// // // //  *                 example: ABCDEF
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *                 example: "50"
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *                 description: APIKEY used to verify/generate the reader's sign - configured into the device itself via its USB setup tool
// // // //  *                 example: "9f8e7d6c5b4a3210"
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine, 3=choose-option (Check Balance / Play Game buttons)"
// // // //  *                 example: 0
// // // //  *           example:
// // // //  *             name: Card Reader - Front Counter
// // // //  *             macAddress: "02-05-EF-51-18-74"
// // // //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *             price: 2.5
// // // //  *             deviceId: ABCDEF
// // // //  *             machineNo: "50"
// // // //  *             secretKey: "9f8e7d6c5b4a3210"
// // // //  *             balanceCheckDevice: 0
// // // //  *     responses:
// // // //  *       201:
// // // //  *         description: Device registered
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Device added successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *                 name: Card Reader - Front Counter
// // // //  *                 macAddress: "02-05-EF-51-18-74"
// // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                 price: "2.50"
// // // //  *                 status: active
// // // //  *                 deviceId: ABCDEF
// // // //  *                 balanceCheckDevice: 0
// // // //  *       400:
// // // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: deviceId "ABCDEF" is already registered to another device
// // // //  *               success: false
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot add devices)
// // // //  */
// // // // deviceRouter.post(
// // // //   "/",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   createDeviceHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /devices/{id}:
// // // //  *   patch:
// // // //  *     summary: Update a device's price, status, or reader-protocol config
// // // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     parameters:
// // // //  *       - in: path
// // // //  *         name: id
// // // //  *         required: true
// // // //  *         schema:
// // // //  *           type: string
// // // //  *           format: uuid
// // // //  *         example: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *               price:
// // // //  *                 type: number
// // // //  *               status:
// // // //  *                 type: string
// // // //  *                 enum: [active, inactive]
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *           example:
// // // //  *             price: 3.0
// // // //  *             balanceCheckDevice: 1
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Device updated successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *                 name: Card Reader - Front Counter
// // // //  *                 macAddress: "02-05-EF-51-18-74"
// // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                 price: "3.00"
// // // //  *                 status: active
// // // //  *                 deviceId: ABCDEF
// // // //  *                 balanceCheckDevice: 1
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot update devices)
// // // //  *       404:
// // // //  *         description: Device not found
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Device not found
// // // //  *               success: false
// // // //  */
// // // // deviceRouter.patch(
// // // //   "/:id",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   updateDeviceHandler,
// // // // );

// // // // export default deviceRouter;

// // // // src/routes/v1/device.route.ts
// // // import express from "express";
// // // import multer from "multer";
// // // import {
// // //   listDevicesHandler,
// // //   listUnlistedDevicesHandler,
// // //   createDeviceHandler,
// // //   updateDeviceHandler,
// // //   updateDeviceThemeHandler,
// // // } from "../../controllers/device.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const deviceRouter = express.Router();
// // // deviceRouter.use(authenticate);

// // // const upload = multer({ storage: multer.memoryStorage() });

// // // /**
// // //  * @openapi
// // //  * /devices/unlisted:
// // //  *   get:
// // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of unregistered devices seen so far
// // //  */
// // // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // // Express matches routes in order, and "/:id" would otherwise never
// // // // let "/unlisted" through as a literal path.
// // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   get:
// // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of registered devices
// // //  */
// // // deviceRouter.get("/", listDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   post:
// // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [name, macAddress, locationId, price, deviceId]
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *                 example: Card Reader - Front Counter
// // //  *               macAddress:
// // //  *                 type: string
// // //  *                 example: "02-05-EF-51-18-74"
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               price:
// // //  *                 type: number
// // //  *                 example: 2.5
// // //  *               deviceId:
// // //  *                 type: string
// // //  *                 example: ABCDEF
// // //  *               machineNo:
// // //  *                 type: string
// // //  *                 example: "50"
// // //  *               secretKey:
// // //  *                 type: string
// // //  *                 example: "9f8e7d6c5b4a3210"
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// // //  *                 example: 0
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2]
// // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // //  *                 example: 1
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *                 description: Seconds between the reader's own GET_BPARAM polls
// // //  *                 example: 60
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *                 example: 1
// // //  *     responses:
// // //  *       201:
// // //  *         description: Device registered
// // //  *       400:
// // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot add devices)
// // //  */
// // // deviceRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   createDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   patch:
// // //  *     summary: Update a device's price, status, or reader-protocol config
// // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // //  *     tags: [Devices]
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
// // //  *               name:
// // //  *                 type: string
// // //  *               price:
// // //  *                 type: number
// // //  *               status:
// // //  *                 type: string
// // //  *                 enum: [active, inactive]
// // //  *               machineNo:
// // //  *                 type: string
// // //  *               secretKey:
// // //  *                 type: string
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2]
// // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *     responses:
// // //  *       200:
// // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot update devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   updateDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}/theme:
// // //  *   patch:
// // //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// // //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// // //  *     tags: [Devices]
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
// // //  *         multipart/form-data:
// // //  *           schema:
// // //  *             type: object
// // //  *             properties:
// // //  *               logo:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Recommended 200x200px, under 65KB
// // //  *               background:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Must be 480x800px, under 100KB
// // //  *               ads:
// // //  *                 type: array
// // //  *                 items:
// // //  *                   type: string
// // //  *                   format: binary
// // //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// // //  *               frontColor:
// // //  *                 type: string
// // //  *                 example: "#FFFFFF"
// // //  *               idleAdState:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               idleAdInterval:
// // //  *                 type: integer
// // //  *                 example: 3
// // //  *               soundCoin:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               soundTicket:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *     responses:
// // //  *       200:
// // //  *         description: Theme updated
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id/theme",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   upload.fields([
// // //     { name: "logo", maxCount: 1 },
// // //     { name: "background", maxCount: 1 },
// // //     { name: "ads", maxCount: 3 },
// // //   ]),
// // //   updateDeviceThemeHandler,
// // // );

// // // export default deviceRouter;

// // // // src/routes/v1/device.route.ts
// // // import express from "express";
// // // import {
// // //   listDevicesHandler,
// // //   listUnlistedDevicesHandler,
// // //   createDeviceHandler,
// // //   updateDeviceHandler,
// // // } from "../../controllers/device.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const deviceRouter = express.Router();
// // // deviceRouter.use(authenticate);

// // // /**
// // //  * @openapi
// // //  * /devices/unlisted:
// // //  *   get:
// // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of unregistered devices seen so far
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Unlisted devices found successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 - macAddress: "02-05-EF-51-18-74"
// // //  *                   deviceId: ABCDEF
// // //  *                   firstSeen: "2026-08-10T09:12:03.000Z"
// // //  *                   lastSeen: "2026-08-10T09:41:17.000Z"
// // //  */
// // // // IMPORTANT: this must be registered before "/" and any "/:id"-style
// // // // routes below - Express matches routes in order, and "/:id" would
// // // // otherwise never let "/unlisted" through as a literal path.
// // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   get:
// // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of registered devices
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Devices found successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 - id: 3f6b2a10-1111-4444-8888-000000000001
// // //  *                   name: Card Reader - Front Counter
// // //  *                   macAddress: "02-05-EF-51-18-74"
// // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                   price: "2.50"
// // //  *                   status: active
// // //  *                   deviceId: ABCDEF
// // //  *                   balanceCheckDevice: 0
// // //  *                 - id: 7c1e9b40-2222-4444-8888-000000000002
// // //  *                   name: Go Karting
// // //  *                   macAddress: "C4:D8:D5:20:5D:1E"
// // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                   price: "449.00"
// // //  *                   status: active
// // //  *                   deviceId: KART01
// // //  *                   balanceCheckDevice: 0
// // //  */
// // // deviceRouter.get("/", listDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   post:
// // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [name, macAddress, locationId, price, deviceId]
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *                 example: Card Reader - Front Counter
// // //  *               macAddress:
// // //  *                 type: string
// // //  *                 example: "02-05-EF-51-18-74"
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *               price:
// // //  *                 type: number
// // //  *                 example: 2.5
// // //  *               deviceId:
// // //  *                 type: string
// // //  *                 description: Vendor's own device identifier - as sent by the reader itself, not our internal UUID
// // //  *                 example: ABCDEF
// // //  *               machineNo:
// // //  *                 type: string
// // //  *                 example: "50"
// // //  *               secretKey:
// // //  *                 type: string
// // //  *                 description: APIKEY used to verify/generate the reader's sign - configured into the device itself via its USB setup tool
// // //  *                 example: "9f8e7d6c5b4a3210"
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine, 3=choose-option (Check Balance / Play Game buttons)"
// // //  *                 example: 0
// // //  *           example:
// // //  *             name: Card Reader - Front Counter
// // //  *             macAddress: "02-05-EF-51-18-74"
// // //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *             price: 2.5
// // //  *             deviceId: ABCDEF
// // //  *             machineNo: "50"
// // //  *             secretKey: "9f8e7d6c5b4a3210"
// // //  *             balanceCheckDevice: 0
// // //  *     responses:
// // //  *       201:
// // //  *         description: Device registered
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Device added successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // //  *                 name: Card Reader - Front Counter
// // //  *                 macAddress: "02-05-EF-51-18-74"
// // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                 price: "2.50"
// // //  *                 status: active
// // //  *                 deviceId: ABCDEF
// // //  *                 balanceCheckDevice: 0
// // //  *       400:
// // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: deviceId "ABCDEF" is already registered to another device
// // //  *               success: false
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot add devices)
// // //  */
// // // deviceRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   createDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   patch:
// // //  *     summary: Update a device's price, status, or reader-protocol config
// // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *         example: 3f6b2a10-1111-4444-8888-000000000001
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *               price:
// // //  *                 type: number
// // //  *               status:
// // //  *                 type: string
// // //  *                 enum: [active, inactive]
// // //  *               machineNo:
// // //  *                 type: string
// // //  *               secretKey:
// // //  *                 type: string
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *           example:
// // //  *             price: 3.0
// // //  *             balanceCheckDevice: 1
// // //  *     responses:
// // //  *       200:
// // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Device updated successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // //  *                 name: Card Reader - Front Counter
// // //  *                 macAddress: "02-05-EF-51-18-74"
// // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                 price: "3.00"
// // //  *                 status: active
// // //  *                 deviceId: ABCDEF
// // //  *                 balanceCheckDevice: 1
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot update devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Device not found
// // //  *               success: false
// // //  */
// // // deviceRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   updateDeviceHandler,
// // // );

// // // export default deviceRouter;

// // // src/routes/v1/device.route.ts
// // import express from "express";
// // import multer from "multer";
// // import {
// //   listDevicesHandler,
// //   listUnlistedDevicesHandler,
// //   createDeviceHandler,
// //   updateDeviceHandler,
// //   deleteDeviceHandler,
// //   updateDeviceThemeHandler,
// //   rebootDeviceHandler,
// //   cancelDeviceRebootHandler,
// // } from "../../controllers/device.controller";
// // // NEW - Phase 2 of per-device ticket/gift stock tracking: load stock
// // // into a device from the central inventory, and read back what's
// // // currently loaded.
// // import {
// //   loadDeviceStockHandler,
// //   getDeviceStockHandler,
// //   getLowStockDevicesHandler,
// // } from "../../controllers/devicestock.controller";
// // import { validateRequestBody } from "../../validators";
// // import { loadDeviceStockSchema } from "../../dto/deviceStock.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const deviceRouter = express.Router();
// // deviceRouter.use(authenticate);

// // const upload = multer({ storage: multer.memoryStorage() });

// // /**
// //  * @openapi
// //  * /devices/unlisted:
// //  *   get:
// //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of unregistered devices seen so far
// //  */
// // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // Express matches routes in order, and "/:id" would otherwise never
// // // let "/unlisted" through as a literal path.
// // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices/low-stock:
// //  *   get:
// //  *     summary: Every device currently low on / out of loaded ticket or gift stock (Phase 4)
// //  *     description: Only devices that ARE currently at or below their own reorder_level show up here - a device with plenty of stock, or one nobody has ever loaded stock into, is simply absent from this list. Branch-scoped - tenant_super_admin sees every branch, location_admin only their own. Same data eod.service.ts's deviceStockAlerts section reuses, so this endpoint and the EOD report can never disagree.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: Array of low/out-of-stock device+item rows, sorted lowest quantity first
// //  */
// // // Same reasoning as "/unlisted" just above - registered here, before
// // // any "/:id"-style route, so Express never tries to match "low-stock"
// // // as a device id.
// // // FIXED - the frontend's own CashierPOS.jsx dashboard renders a
// // // "device stock running low" banner driven directly by this endpoint
// // // (useLowStockDevices(), see the "NEW - device ticket/gift stock
// // // running low" block there), built specifically so a cashier sees it
// // // without leaving the till. But this route only authorized
// // // tenant_super_admin/location_admin, so every cashier's dashboard was
// // // 403'ing on this GET the moment it loaded - the restriction and the
// // // UI that depends on it had drifted out of sync. Added "cashier" here
// // // (read-only GET, nothing is ever written through this route) so the
// // // dashboard call succeeds the way it was always meant to.
// // deviceRouter.get(
// //   "/low-stock",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getLowStockDevicesHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices:
// //  *   get:
// //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of registered devices
// //  */
// // deviceRouter.get("/", listDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   post:
// //  *     summary: Register a new device - tenant_super_admin or location_admin only
// //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [name, macAddress, locationId, price, deviceId]
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *                 example: Card Reader - Front Counter
// //  *               macAddress:
// //  *                 type: string
// //  *                 example: "02-05-EF-51-18-74"
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               price:
// //  *                 type: number
// //  *                 example: 2.5
// //  *               deviceId:
// //  *                 type: string
// //  *                 example: ABCDEF
// //  *               machineNo:
// //  *                 type: string
// //  *                 example: "50"
// //  *               secretKey:
// //  *                 type: string
// //  *                 example: "9f8e7d6c5b4a3210"
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// //  *                 example: 0
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *                 example: 1
// //  *               dbpInterval:
// //  *                 type: integer
// //  *                 description: Seconds between the reader's own GET_BPARAM polls
// //  *                 example: 60
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *                 example: 1
// //  *     responses:
// //  *       201:
// //  *         description: Device registered
// //  *       400:
// //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// //  *       403:
// //  *         description: Not authorized (cashiers cannot add devices)
// //  */
// // deviceRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   createDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   patch:
// //  *     summary: Update a device's price, status, or reader-protocol config
// //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// //  *     tags: [Devices]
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
// //  *               name:
// //  *                 type: string
// //  *               price:
// //  *                 type: number
// //  *               status:
// //  *                 type: string
// //  *                 enum: [active, inactive]
// //  *               machineNo:
// //  *                 type: string
// //  *               secretKey:
// //  *                 type: string
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *               dbpInterval:
// //  *                 type: integer
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *     responses:
// //  *       200:
// //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// //  *       403:
// //  *         description: Not authorized (cashiers cannot update devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   updateDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   delete:
// //  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
// //  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
// //  *     tags: [Devices]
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
// //  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
// //  *       400:
// //  *         description: This device has play/ticket history and can't be deleted - disable it instead
// //  *       403:
// //  *         description: Not authorized (cashiers cannot delete devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.delete(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   deleteDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/theme:
// //  *   patch:
// //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// //  *     tags: [Devices]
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
// //  *         multipart/form-data:
// //  *           schema:
// //  *             type: object
// //  *             properties:
// //  *               logo:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Recommended 200x200px, under 65KB
// //  *               background:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Must be 480x800px, under 100KB
// //  *               ads:
// //  *                 type: array
// //  *                 items:
// //  *                   type: string
// //  *                   format: binary
// //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// //  *               frontColor:
// //  *                 type: string
// //  *                 example: "#FFFFFF"
// //  *               idleAdState:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               idleAdInterval:
// //  *                 type: integer
// //  *                 example: 3
// //  *               soundCoin:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               soundTicket:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *     responses:
// //  *       200:
// //  *         description: Theme updated
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id/theme",
// //   authorize("tenant_super_admin", "location_admin"),
// //   upload.fields([
// //     { name: "logo", maxCount: 1 },
// //     { name: "background", maxCount: 1 },
// //     { name: "ads", maxCount: 3 },
// //   ]),
// //   updateDeviceThemeHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/stock:
// //  *   get:
// //  *     summary: Current ticket/gift stock loaded into this device
// //  *     description: Only items that have EVER been loaded into this device show up here - a device nobody has loaded stock into simply has an empty list, which is the normal/expected state for most game machines (this feature is opt-in per device).
// //  *     tags: [Devices]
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
// //  *         description: Array of this device's own stock rows, each with low_stock/out_of_stock flags
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.get(
// //   "/:id/stock",
// //   // FIXED - this was tenant_super_admin/location_admin only, so a
// //   // cashier's GET request here always 403'd. The frontend's per-card
// //   // DeviceStockBadges on the Devices page treated that error exactly
// //   // like genuinely-empty stock, so every device showed "No
// //   // ticket/gift stock loaded" to a cashier regardless of the truth.
// //   // Cashiers only ever READ this (loading stock and the low-stock
// //   // alert list below both stay admin-only, unchanged), so giving them
// //   // real-count visibility here carries no extra risk.
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getDeviceStockHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/stock:
// //  *   post:
// //  *     summary: Load tickets/gifts into this device from the branch's central inventory
// //  *     description: Atomically deducts `quantity` from the central InventoryItem's stock_qty and adds it to this device's own running balance. Fails with 400 if the central item doesn't have enough stock, or if the item belongs to a different branch than this device.
// //  *     tags: [Devices]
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
// //  *             required: [itemId, quantity]
// //  *             properties:
// //  *               itemId:
// //  *                 type: string
// //  *                 format: uuid
// //  *                 description: The central inventory item being loaded (tickets, a specific gift SKU, ...)
// //  *               quantity:
// //  *                 type: integer
// //  *                 example: 5000
// //  *               reorderLevel:
// //  *                 type: integer
// //  *                 description: Optional - this device's own low-stock threshold for this item (default 20)
// //  *     responses:
// //  *       201:
// //  *         description: Stock loaded - returns the updated device stock row, the central item's new stock_qty, and the movement recorded
// //  *       400:
// //  *         description: Not enough central stock, or item belongs to a different branch
// //  *       404:
// //  *         description: Device or inventory item not found
// //  */
// // deviceRouter.post(
// //   "/:id/stock",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(loadDeviceStockSchema),
// //   loadDeviceStockHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/reboot:
// //  *   post:
// //  *     summary: Ask a card reader to restart itself (vendor Ver24 GET_BPARAM "reboot")
// //  *     description: Pull-based - this sets a flag and the reader gets reboot=1 on its next GET_BPARAM poll (within its DBPInterval, default 60s). The flag clears itself when the reader's start-up DEV_INFO arrives, and expires after 15 minutes if the reader never restarts.
// //  *     tags: [Devices]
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
// //  *         description: Reboot requested
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.post(
// //   "/:id/reboot",
// //   authorize("tenant_super_admin", "location_admin"),
// //   rebootDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/reboot:
// //  *   delete:
// //  *     summary: Cancel a pending reader reboot request
// //  *     tags: [Devices]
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
// //  *         description: Reboot request cancelled
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.delete(
// //   "/:id/reboot",
// //   authorize("tenant_super_admin", "location_admin"),
// //   cancelDeviceRebootHandler,
// // );

// // export default deviceRouter;

// // // src/routes/v1/device.route.ts
// // import express from "express";
// // import multer from "multer";
// // import {
// //   listDevicesHandler,
// //   listUnlistedDevicesHandler,
// //   createDeviceHandler,
// //   updateDeviceHandler,
// //   deleteDeviceHandler,
// //   updateDeviceThemeHandler,
// // } from "../../controllers/device.controller";
// // // NEW - Phase 2 of per-device ticket/gift stock tracking: load stock
// // // into a device from the central inventory, and read back what's
// // // currently loaded.
// // import {
// //   loadDeviceStockHandler,
// //   getDeviceStockHandler,
// //   getLowStockDevicesHandler,
// // } from "../../controllers/devicestock.controller";
// // import { validateRequestBody } from "../../validators";
// // import { loadDeviceStockSchema } from "../../dto/deviceStock.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const deviceRouter = express.Router();
// // deviceRouter.use(authenticate);

// // const upload = multer({ storage: multer.memoryStorage() });

// // /**
// //  * @openapi
// //  * /devices/unlisted:
// //  *   get:
// //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of unregistered devices seen so far
// //  */
// // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // Express matches routes in order, and "/:id" would otherwise never
// // // let "/unlisted" through as a literal path.
// // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices/low-stock:
// //  *   get:
// //  *     summary: Every device currently low on / out of loaded ticket or gift stock (Phase 4)
// //  *     description: Only devices that ARE currently at or below their own reorder_level show up here - a device with plenty of stock, or one nobody has ever loaded stock into, is simply absent from this list. Branch-scoped - tenant_super_admin sees every branch, location_admin only their own. Same data eod.service.ts's deviceStockAlerts section reuses, so this endpoint and the EOD report can never disagree.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: Array of low/out-of-stock device+item rows, sorted lowest quantity first
// //  */
// // // Same reasoning as "/unlisted" just above - registered here, before
// // // any "/:id"-style route, so Express never tries to match "low-stock"
// // // as a device id.
// // // FIXED - the frontend's own CashierPOS.jsx dashboard renders a
// // // "device stock running low" banner driven directly by this endpoint
// // // (useLowStockDevices(), see the "NEW - device ticket/gift stock
// // // running low" block there), built specifically so a cashier sees it
// // // without leaving the till. But this route only authorized
// // // tenant_super_admin/location_admin, so every cashier's dashboard was
// // // 403'ing on this GET the moment it loaded - the restriction and the
// // // UI that depends on it had drifted out of sync. Added "cashier" here
// // // (read-only GET, nothing is ever written through this route) so the
// // // dashboard call succeeds the way it was always meant to.
// // deviceRouter.get(
// //   "/low-stock",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getLowStockDevicesHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices:
// //  *   get:
// //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of registered devices
// //  */
// // deviceRouter.get("/", listDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   post:
// //  *     summary: Register a new device - tenant_super_admin or location_admin only
// //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [name, macAddress, locationId, price, deviceId]
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *                 example: Card Reader - Front Counter
// //  *               macAddress:
// //  *                 type: string
// //  *                 example: "02-05-EF-51-18-74"
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               price:
// //  *                 type: number
// //  *                 example: 2.5
// //  *               deviceId:
// //  *                 type: string
// //  *                 example: ABCDEF
// //  *               machineNo:
// //  *                 type: string
// //  *                 example: "50"
// //  *               secretKey:
// //  *                 type: string
// //  *                 example: "9f8e7d6c5b4a3210"
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// //  *                 example: 0
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *                 example: 1
// //  *               dbpInterval:
// //  *                 type: integer
// //  *                 description: Seconds between the reader's own GET_BPARAM polls
// //  *                 example: 60
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *                 example: 1
// //  *     responses:
// //  *       201:
// //  *         description: Device registered
// //  *       400:
// //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// //  *       403:
// //  *         description: Not authorized (cashiers cannot add devices)
// //  */
// // deviceRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   createDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   patch:
// //  *     summary: Update a device's price, status, or reader-protocol config
// //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// //  *     tags: [Devices]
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
// //  *               name:
// //  *                 type: string
// //  *               price:
// //  *                 type: number
// //  *               status:
// //  *                 type: string
// //  *                 enum: [active, inactive]
// //  *               machineNo:
// //  *                 type: string
// //  *               secretKey:
// //  *                 type: string
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *               dbpInterval:
// //  *                 type: integer
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *     responses:
// //  *       200:
// //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// //  *       403:
// //  *         description: Not authorized (cashiers cannot update devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   updateDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   delete:
// //  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
// //  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
// //  *     tags: [Devices]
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
// //  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
// //  *       400:
// //  *         description: This device has play/ticket history and can't be deleted - disable it instead
// //  *       403:
// //  *         description: Not authorized (cashiers cannot delete devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.delete(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   deleteDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/theme:
// //  *   patch:
// //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// //  *     tags: [Devices]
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
// //  *         multipart/form-data:
// //  *           schema:
// //  *             type: object
// //  *             properties:
// //  *               logo:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Recommended 200x200px, under 65KB
// //  *               background:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Must be 480x800px, under 100KB
// //  *               ads:
// //  *                 type: array
// //  *                 items:
// //  *                   type: string
// //  *                   format: binary
// //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// //  *               frontColor:
// //  *                 type: string
// //  *                 example: "#FFFFFF"
// //  *               idleAdState:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               idleAdInterval:
// //  *                 type: integer
// //  *                 example: 3
// //  *               soundCoin:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               soundTicket:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *     responses:
// //  *       200:
// //  *         description: Theme updated
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id/theme",
// //   authorize("tenant_super_admin", "location_admin"),
// //   upload.fields([
// //     { name: "logo", maxCount: 1 },
// //     { name: "background", maxCount: 1 },
// //     { name: "ads", maxCount: 3 },
// //   ]),
// //   updateDeviceThemeHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/stock:
// //  *   get:
// //  *     summary: Current ticket/gift stock loaded into this device
// //  *     description: Only items that have EVER been loaded into this device show up here - a device nobody has loaded stock into simply has an empty list, which is the normal/expected state for most game machines (this feature is opt-in per device).
// //  *     tags: [Devices]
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
// //  *         description: Array of this device's own stock rows, each with low_stock/out_of_stock flags
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.get(
// //   "/:id/stock",
// //   // FIXED - this was tenant_super_admin/location_admin only, so a
// //   // cashier's GET request here always 403'd. The frontend's per-card
// //   // DeviceStockBadges on the Devices page treated that error exactly
// //   // like genuinely-empty stock, so every device showed "No
// //   // ticket/gift stock loaded" to a cashier regardless of the truth.
// //   // Cashiers only ever READ this (loading stock and the low-stock
// //   // alert list below both stay admin-only, unchanged), so giving them
// //   // real-count visibility here carries no extra risk.
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getDeviceStockHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/stock:
// //  *   post:
// //  *     summary: Load tickets/gifts into this device from the branch's central inventory
// //  *     description: Atomically deducts `quantity` from the central InventoryItem's stock_qty and adds it to this device's own running balance. Fails with 400 if the central item doesn't have enough stock, or if the item belongs to a different branch than this device.
// //  *     tags: [Devices]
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
// //  *             required: [itemId, quantity]
// //  *             properties:
// //  *               itemId:
// //  *                 type: string
// //  *                 format: uuid
// //  *                 description: The central inventory item being loaded (tickets, a specific gift SKU, ...)
// //  *               quantity:
// //  *                 type: integer
// //  *                 example: 5000
// //  *               reorderLevel:
// //  *                 type: integer
// //  *                 description: Optional - this device's own low-stock threshold for this item (default 20)
// //  *     responses:
// //  *       201:
// //  *         description: Stock loaded - returns the updated device stock row, the central item's new stock_qty, and the movement recorded
// //  *       400:
// //  *         description: Not enough central stock, or item belongs to a different branch
// //  *       404:
// //  *         description: Device or inventory item not found
// //  */
// // deviceRouter.post(
// //   "/:id/stock",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(loadDeviceStockSchema),
// //   loadDeviceStockHandler,
// // );

// // export default deviceRouter;

// // // // src/routes/v1/device.route.ts
// // // import express from "express";
// // // import multer from "multer";
// // // import {
// // //   listDevicesHandler,
// // //   listUnlistedDevicesHandler,
// // //   createDeviceHandler,
// // //   updateDeviceHandler,
// // //   deleteDeviceHandler,
// // //   updateDeviceThemeHandler,
// // // } from "../../controllers/device.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const deviceRouter = express.Router();
// // // deviceRouter.use(authenticate);

// // // const upload = multer({ storage: multer.memoryStorage() });

// // // /**
// // //  * @openapi
// // //  * /devices/unlisted:
// // //  *   get:
// // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of unregistered devices seen so far
// // //  */
// // // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // // Express matches routes in order, and "/:id" would otherwise never
// // // // let "/unlisted" through as a literal path.
// // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   get:
// // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of registered devices
// // //  */
// // // deviceRouter.get("/", listDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   post:
// // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [name, macAddress, locationId, price, deviceId]
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *                 example: Card Reader - Front Counter
// // //  *               macAddress:
// // //  *                 type: string
// // //  *                 example: "02-05-EF-51-18-74"
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               price:
// // //  *                 type: number
// // //  *                 example: 2.5
// // //  *               deviceId:
// // //  *                 type: string
// // //  *                 example: ABCDEF
// // //  *               machineNo:
// // //  *                 type: string
// // //  *                 example: "50"
// // //  *               secretKey:
// // //  *                 type: string
// // //  *                 example: "9f8e7d6c5b4a3210"
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// // //  *                 example: 0
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2]
// // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // //  *                 example: 1
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *                 description: Seconds between the reader's own GET_BPARAM polls
// // //  *                 example: 60
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *                 example: 1
// // //  *     responses:
// // //  *       201:
// // //  *         description: Device registered
// // //  *       400:
// // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot add devices)
// // //  */
// // // deviceRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   createDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   patch:
// // //  *     summary: Update a device's price, status, or reader-protocol config
// // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // //  *     tags: [Devices]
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
// // //  *               name:
// // //  *                 type: string
// // //  *               price:
// // //  *                 type: number
// // //  *               status:
// // //  *                 type: string
// // //  *                 enum: [active, inactive]
// // //  *               machineNo:
// // //  *                 type: string
// // //  *               secretKey:
// // //  *                 type: string
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2]
// // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *     responses:
// // //  *       200:
// // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot update devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   updateDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   delete:
// // //  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
// // //  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
// // //  *     tags: [Devices]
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
// // //  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
// // //  *       400:
// // //  *         description: This device has play/ticket history and can't be deleted - disable it instead
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot delete devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.delete(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   deleteDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}/theme:
// // //  *   patch:
// // //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// // //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// // //  *     tags: [Devices]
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
// // //  *         multipart/form-data:
// // //  *           schema:
// // //  *             type: object
// // //  *             properties:
// // //  *               logo:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Recommended 200x200px, under 65KB
// // //  *               background:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Must be 480x800px, under 100KB
// // //  *               ads:
// // //  *                 type: array
// // //  *                 items:
// // //  *                   type: string
// // //  *                   format: binary
// // //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// // //  *               frontColor:
// // //  *                 type: string
// // //  *                 example: "#FFFFFF"
// // //  *               idleAdState:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               idleAdInterval:
// // //  *                 type: integer
// // //  *                 example: 3
// // //  *               soundCoin:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               soundTicket:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *     responses:
// // //  *       200:
// // //  *         description: Theme updated
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id/theme",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   upload.fields([
// // //     { name: "logo", maxCount: 1 },
// // //     { name: "background", maxCount: 1 },
// // //     { name: "ads", maxCount: 3 },
// // //   ]),
// // //   updateDeviceThemeHandler,
// // // );

// // // /**
// // // // src/routes/v1/device.route.ts
// // // import express from "express";
// // // import multer from "multer";
// // // import {
// // //   listDevicesHandler,
// // //   listUnlistedDevicesHandler,
// // //   createDeviceHandler,
// // //   updateDeviceHandler,
// // //   deleteDeviceHandler,
// // //   updateDeviceThemeHandler,
// // // } from "../../controllers/device.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const deviceRouter = express.Router();
// // // deviceRouter.use(authenticate);

// // // const upload = multer({ storage: multer.memoryStorage() });

// // // /**
// // //  * @openapi
// // //  * /devices/unlisted:
// // //  *   get:
// // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of unregistered devices seen so far
// // //  */
// // // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // // Express matches routes in order, and "/:id" would otherwise never
// // // // let "/unlisted" through as a literal path.
// // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   get:
// // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of registered devices
// // //  */
// // // deviceRouter.get("/", listDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   post:
// // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [name, macAddress, locationId, price, deviceId]
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *                 example: Card Reader - Front Counter
// // //  *               macAddress:
// // //  *                 type: string
// // //  *                 example: "02-05-EF-51-18-74"
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               price:
// // //  *                 type: number
// // //  *                 example: 2.5
// // //  *               deviceId:
// // //  *                 type: string
// // //  *                 example: ABCDEF
// // //  *               machineNo:
// // //  *                 type: string
// // //  *                 example: "50"
// // //  *               secretKey:
// // //  *                 type: string
// // //  *                 example: "9f8e7d6c5b4a3210"
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// // //  *                 example: 0
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2]
// // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // //  *                 example: 1
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *                 description: Seconds between the reader's own GET_BPARAM polls
// // //  *                 example: 60
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *                 example: 1
// // //  *     responses:
// // //  *       201:
// // //  *         description: Device registered
// // //  *       400:
// // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot add devices)
// // //  */
// // // deviceRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   createDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   patch:
// // //  *     summary: Update a device's price, status, or reader-protocol config
// // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // //  *     tags: [Devices]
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
// // //  *               name:
// // //  *                 type: string
// // //  *               price:
// // //  *                 type: number
// // //  *               status:
// // //  *                 type: string
// // //  *                 enum: [active, inactive]
// // //  *               machineNo:
// // //  *                 type: string
// // //  *               secretKey:
// // //  *                 type: string
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2]
// // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *     responses:
// // //  *       200:
// // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot update devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   updateDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   delete:
// // //  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
// // //  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
// // //  *     tags: [Devices]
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
// // //  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
// // //  *       400:
// // //  *         description: This device has play/ticket history and can't be deleted - disable it instead
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot delete devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.delete(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   deleteDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}/theme:
// // //  *   patch:
// // //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// // //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// // //  *     tags: [Devices]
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
// // //  *         multipart/form-data:
// // //  *           schema:
// // //  *             type: object
// // //  *             properties:
// // //  *               logo:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Recommended 200x200px, under 65KB
// // //  *               background:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Must be 480x800px, under 100KB
// // //  *               ads:
// // //  *                 type: array
// // //  *                 items:
// // //  *                   type: string
// // //  *                   format: binary
// // //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// // //  *               frontColor:
// // //  *                 type: string
// // //  *                 example: "#FFFFFF"
// // //  *               idleAdState:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               idleAdInterval:
// // //  *                 type: integer
// // //  *                 example: 3
// // //  *               soundCoin:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               soundTicket:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *     responses:
// // //  *       200:
// // //  *         description: Theme updated
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id/theme",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   upload.fields([
// // //     { name: "logo", maxCount: 1 },
// // //     { name: "background", maxCount: 1 },
// // //     { name: "ads", maxCount: 3 },
// // //   ]),
// // //   updateDeviceThemeHandler,
// // // );

// // // export default deviceRouter;

// // // // // // src/routes/v1/device.route.ts
// // // // // import express from "express";
// // // // // import {
// // // // //   listDevicesHandler,
// // // // //   listUnlistedDevicesHandler,
// // // // //   createDeviceHandler,
// // // // //   updateDeviceHandler,
// // // // // } from "../../controllers/device.controller";
// // // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // // import { authorize } from "../../middlewares/authorize.middleware";

// // // // // const deviceRouter = express.Router();
// // // // // deviceRouter.use(authenticate);

// // // // // /**
// // // // //  * @openapi
// // // // //  * /devices/unlisted:
// // // // //  *   get:
// // // // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // // // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // // // //  *     tags: [Devices]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     responses:
// // // // //  *       200:
// // // // //  *         description: List of unregistered devices seen so far
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: Unlisted devices found successfully
// // // // //  *               success: true
// // // // //  *               data:
// // // // //  *                 - macAddress: "02-05-EF-51-18-74"
// // // // //  *                   deviceId: ABCDEF
// // // // //  *                   firstSeen: "2026-08-10T09:12:03.000Z"
// // // // //  *                   lastSeen: "2026-08-10T09:41:17.000Z"
// // // // //  */
// // // // // // IMPORTANT: this must be registered before "/" and any "/:id"-style
// // // // // // routes below - Express matches routes in order, and "/:id" would
// // // // // // otherwise never let "/unlisted" through as a literal path.
// // // // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // // // /**
// // // // //  * @openapi
// // // // //  * /devices:
// // // // //  *   get:
// // // // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // // // //  *     tags: [Devices]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     responses:
// // // // //  *       200:
// // // // //  *         description: List of registered devices
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: Devices found successfully
// // // // //  *               success: true
// // // // //  *               data:
// // // // //  *                 - id: 3f6b2a10-1111-4444-8888-000000000001
// // // // //  *                   name: Card Reader - Front Counter
// // // // //  *                   macAddress: "02-05-EF-51-18-74"
// // // // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *                   price: "2.50"
// // // // //  *                   status: active
// // // // //  *                   deviceId: ABCDEF
// // // // //  *                   balanceCheckDevice: 0
// // // // //  *                 - id: 7c1e9b40-2222-4444-8888-000000000002
// // // // //  *                   name: Go Karting
// // // // //  *                   macAddress: "C4:D8:D5:20:5D:1E"
// // // // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *                   price: "449.00"
// // // // //  *                   status: active
// // // // //  *                   deviceId: KART01
// // // // //  *                   balanceCheckDevice: 0
// // // // //  */
// // // // // deviceRouter.get("/", listDevicesHandler);

// // // // // /**
// // // // //  * @openapi
// // // // //  * /devices:
// // // // //  *   post:
// // // // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // // // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // // // //  *     tags: [Devices]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     requestBody:
// // // // //  *       required: true
// // // // //  *       content:
// // // // //  *         application/json:
// // // // //  *           schema:
// // // // //  *             type: object
// // // // //  *             required: [name, macAddress, locationId, price, deviceId]
// // // // //  *             properties:
// // // // //  *               name:
// // // // //  *                 type: string
// // // // //  *                 example: Card Reader - Front Counter
// // // // //  *               macAddress:
// // // // //  *                 type: string
// // // // //  *                 example: "02-05-EF-51-18-74"
// // // // //  *               locationId:
// // // // //  *                 type: string
// // // // //  *                 format: uuid
// // // // //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *               price:
// // // // //  *                 type: number
// // // // //  *                 example: 2.5
// // // // //  *               deviceId:
// // // // //  *                 type: string
// // // // //  *                 description: Vendor's own device identifier - as sent by the reader itself, not our internal UUID
// // // // //  *                 example: ABCDEF
// // // // //  *               machineNo:
// // // // //  *                 type: string
// // // // //  *                 example: "50"
// // // // //  *               secretKey:
// // // // //  *                 type: string
// // // // //  *                 description: APIKEY used to verify/generate the reader's sign - configured into the device itself via its USB setup tool
// // // // //  *                 example: "9f8e7d6c5b4a3210"
// // // // //  *               balanceCheckDevice:
// // // // //  *                 type: integer
// // // // //  *                 enum: [0, 1, 2, 3]
// // // // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine, 3=choose-option (Check Balance / Play Game buttons)"
// // // // //  *                 example: 0
// // // // //  *           example:
// // // // //  *             name: Card Reader - Front Counter
// // // // //  *             macAddress: "02-05-EF-51-18-74"
// // // // //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *             price: 2.5
// // // // //  *             deviceId: ABCDEF
// // // // //  *             machineNo: "50"
// // // // //  *             secretKey: "9f8e7d6c5b4a3210"
// // // // //  *             balanceCheckDevice: 0
// // // // //  *     responses:
// // // // //  *       201:
// // // // //  *         description: Device registered
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: Device added successfully
// // // // //  *               success: true
// // // // //  *               data:
// // // // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // // // //  *                 name: Card Reader - Front Counter
// // // // //  *                 macAddress: "02-05-EF-51-18-74"
// // // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *                 price: "2.50"
// // // // //  *                 status: active
// // // // //  *                 deviceId: ABCDEF
// // // // //  *                 balanceCheckDevice: 0
// // // // //  *       400:
// // // // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: deviceId "ABCDEF" is already registered to another device
// // // // //  *               success: false
// // // // //  *       403:
// // // // //  *         description: Not authorized (cashiers cannot add devices)
// // // // //  */
// // // // // deviceRouter.post(
// // // // //   "/",
// // // // //   authorize("tenant_super_admin", "location_admin"),
// // // // //   createDeviceHandler,
// // // // // );

// // // // // /**
// // // // //  * @openapi
// // // // //  * /devices/{id}:
// // // // //  *   patch:
// // // // //  *     summary: Update a device's price, status, or reader-protocol config
// // // // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // // // //  *     tags: [Devices]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     parameters:
// // // // //  *       - in: path
// // // // //  *         name: id
// // // // //  *         required: true
// // // // //  *         schema:
// // // // //  *           type: string
// // // // //  *           format: uuid
// // // // //  *         example: 3f6b2a10-1111-4444-8888-000000000001
// // // // //  *     requestBody:
// // // // //  *       required: true
// // // // //  *       content:
// // // // //  *         application/json:
// // // // //  *           schema:
// // // // //  *             type: object
// // // // //  *             properties:
// // // // //  *               name:
// // // // //  *                 type: string
// // // // //  *               price:
// // // // //  *                 type: number
// // // // //  *               status:
// // // // //  *                 type: string
// // // // //  *                 enum: [active, inactive]
// // // // //  *               machineNo:
// // // // //  *                 type: string
// // // // //  *               secretKey:
// // // // //  *                 type: string
// // // // //  *               balanceCheckDevice:
// // // // //  *                 type: integer
// // // // //  *                 enum: [0, 1, 2, 3]
// // // // //  *           example:
// // // // //  *             price: 3.0
// // // // //  *             balanceCheckDevice: 1
// // // // //  *     responses:
// // // // //  *       200:
// // // // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: Device updated successfully
// // // // //  *               success: true
// // // // //  *               data:
// // // // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // // // //  *                 name: Card Reader - Front Counter
// // // // //  *                 macAddress: "02-05-EF-51-18-74"
// // // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *                 price: "3.00"
// // // // //  *                 status: active
// // // // //  *                 deviceId: ABCDEF
// // // // //  *                 balanceCheckDevice: 1
// // // // //  *       403:
// // // // //  *         description: Not authorized (cashiers cannot update devices)
// // // // //  *       404:
// // // // //  *         description: Device not found
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: Device not found
// // // // //  *               success: false
// // // // //  */
// // // // // deviceRouter.patch(
// // // // //   "/:id",
// // // // //   authorize("tenant_super_admin", "location_admin"),
// // // // //   updateDeviceHandler,
// // // // // );

// // // // // export default deviceRouter;

// // // // // src/routes/v1/device.route.ts
// // // // import express from "express";
// // // // import multer from "multer";
// // // // import {
// // // //   listDevicesHandler,
// // // //   listUnlistedDevicesHandler,
// // // //   createDeviceHandler,
// // // //   updateDeviceHandler,
// // // //   updateDeviceThemeHandler,
// // // // } from "../../controllers/device.controller";
// // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // import { authorize } from "../../middlewares/authorize.middleware";

// // // // const deviceRouter = express.Router();
// // // // deviceRouter.use(authenticate);

// // // // const upload = multer({ storage: multer.memoryStorage() });

// // // // /**
// // // //  * @openapi
// // // //  * /devices/unlisted:
// // // //  *   get:
// // // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of unregistered devices seen so far
// // // //  */
// // // // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // // // Express matches routes in order, and "/:id" would otherwise never
// // // // // let "/unlisted" through as a literal path.
// // // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   get:
// // // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of registered devices
// // // //  */
// // // // deviceRouter.get("/", listDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   post:
// // // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             required: [name, macAddress, locationId, price, deviceId]
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *                 example: Card Reader - Front Counter
// // // //  *               macAddress:
// // // //  *                 type: string
// // // //  *                 example: "02-05-EF-51-18-74"
// // // //  *               locationId:
// // // //  *                 type: string
// // // //  *                 format: uuid
// // // //  *               price:
// // // //  *                 type: number
// // // //  *                 example: 2.5
// // // //  *               deviceId:
// // // //  *                 type: string
// // // //  *                 example: ABCDEF
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *                 example: "50"
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *                 example: "9f8e7d6c5b4a3210"
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// // // //  *                 example: 0
// // // //  *               ticketType:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1]
// // // //  *                 description: "0=E-ticket, 1=Physical ticket"
// // // //  *                 example: 1
// // // //  *               dbpInterval:
// // // //  *                 type: integer
// // // //  *                 description: Seconds between the reader's own GET_BPARAM polls
// // // //  *                 example: 60
// // // //  *               numberOfPulses:
// // // //  *                 type: integer
// // // //  *                 example: 1
// // // //  *     responses:
// // // //  *       201:
// // // //  *         description: Device registered
// // // //  *       400:
// // // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot add devices)
// // // //  */
// // // // deviceRouter.post(
// // // //   "/",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   createDeviceHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /devices/{id}:
// // // //  *   patch:
// // // //  *     summary: Update a device's price, status, or reader-protocol config
// // // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // // //  *     tags: [Devices]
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
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *               price:
// // // //  *                 type: number
// // // //  *               status:
// // // //  *                 type: string
// // // //  *                 enum: [active, inactive]
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *               ticketType:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1]
// // // //  *               dbpInterval:
// // // //  *                 type: integer
// // // //  *               numberOfPulses:
// // // //  *                 type: integer
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot update devices)
// // // //  *       404:
// // // //  *         description: Device not found
// // // //  */
// // // // deviceRouter.patch(
// // // //   "/:id",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   updateDeviceHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /devices/{id}/theme:
// // // //  *   patch:
// // // //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// // // //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// // // //  *     tags: [Devices]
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
// // // //  *         multipart/form-data:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             properties:
// // // //  *               logo:
// // // //  *                 type: string
// // // //  *                 format: binary
// // // //  *                 description: Recommended 200x200px, under 65KB
// // // //  *               background:
// // // //  *                 type: string
// // // //  *                 format: binary
// // // //  *                 description: Must be 480x800px, under 100KB
// // // //  *               ads:
// // // //  *                 type: array
// // // //  *                 items:
// // // //  *                   type: string
// // // //  *                   format: binary
// // // //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// // // //  *               frontColor:
// // // //  *                 type: string
// // // //  *                 example: "#FFFFFF"
// // // //  *               idleAdState:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1]
// // // //  *               idleAdInterval:
// // // //  *                 type: integer
// // // //  *                 example: 3
// // // //  *               soundCoin:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1]
// // // //  *               soundTicket:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1]
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Theme updated
// // // //  *       404:
// // // //  *         description: Device not found
// // // //  */
// // // // deviceRouter.patch(
// // // //   "/:id/theme",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   upload.fields([
// // // //     { name: "logo", maxCount: 1 },
// // // //     { name: "background", maxCount: 1 },
// // // //     { name: "ads", maxCount: 3 },
// // // //   ]),
// // // //   updateDeviceThemeHandler,
// // // // );

// // // // export default deviceRouter;

// // // // // src/routes/v1/device.route.ts
// // // // import express from "express";
// // // // import {
// // // //   listDevicesHandler,
// // // //   listUnlistedDevicesHandler,
// // // //   createDeviceHandler,
// // // //   updateDeviceHandler,
// // // // } from "../../controllers/device.controller";
// // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // import { authorize } from "../../middlewares/authorize.middleware";

// // // // const deviceRouter = express.Router();
// // // // deviceRouter.use(authenticate);

// // // // /**
// // // //  * @openapi
// // // //  * /devices/unlisted:
// // // //  *   get:
// // // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of unregistered devices seen so far
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Unlisted devices found successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 - macAddress: "02-05-EF-51-18-74"
// // // //  *                   deviceId: ABCDEF
// // // //  *                   firstSeen: "2026-08-10T09:12:03.000Z"
// // // //  *                   lastSeen: "2026-08-10T09:41:17.000Z"
// // // //  */
// // // // // IMPORTANT: this must be registered before "/" and any "/:id"-style
// // // // // routes below - Express matches routes in order, and "/:id" would
// // // // // otherwise never let "/unlisted" through as a literal path.
// // // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   get:
// // // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of registered devices
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Devices found successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 - id: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *                   name: Card Reader - Front Counter
// // // //  *                   macAddress: "02-05-EF-51-18-74"
// // // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                   price: "2.50"
// // // //  *                   status: active
// // // //  *                   deviceId: ABCDEF
// // // //  *                   balanceCheckDevice: 0
// // // //  *                 - id: 7c1e9b40-2222-4444-8888-000000000002
// // // //  *                   name: Go Karting
// // // //  *                   macAddress: "C4:D8:D5:20:5D:1E"
// // // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                   price: "449.00"
// // // //  *                   status: active
// // // //  *                   deviceId: KART01
// // // //  *                   balanceCheckDevice: 0
// // // //  */
// // // // deviceRouter.get("/", listDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   post:
// // // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             required: [name, macAddress, locationId, price, deviceId]
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *                 example: Card Reader - Front Counter
// // // //  *               macAddress:
// // // //  *                 type: string
// // // //  *                 example: "02-05-EF-51-18-74"
// // // //  *               locationId:
// // // //  *                 type: string
// // // //  *                 format: uuid
// // // //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *               price:
// // // //  *                 type: number
// // // //  *                 example: 2.5
// // // //  *               deviceId:
// // // //  *                 type: string
// // // //  *                 description: Vendor's own device identifier - as sent by the reader itself, not our internal UUID
// // // //  *                 example: ABCDEF
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *                 example: "50"
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *                 description: APIKEY used to verify/generate the reader's sign - configured into the device itself via its USB setup tool
// // // //  *                 example: "9f8e7d6c5b4a3210"
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine, 3=choose-option (Check Balance / Play Game buttons)"
// // // //  *                 example: 0
// // // //  *           example:
// // // //  *             name: Card Reader - Front Counter
// // // //  *             macAddress: "02-05-EF-51-18-74"
// // // //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *             price: 2.5
// // // //  *             deviceId: ABCDEF
// // // //  *             machineNo: "50"
// // // //  *             secretKey: "9f8e7d6c5b4a3210"
// // // //  *             balanceCheckDevice: 0
// // // //  *     responses:
// // // //  *       201:
// // // //  *         description: Device registered
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Device added successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *                 name: Card Reader - Front Counter
// // // //  *                 macAddress: "02-05-EF-51-18-74"
// // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                 price: "2.50"
// // // //  *                 status: active
// // // //  *                 deviceId: ABCDEF
// // // //  *                 balanceCheckDevice: 0
// // // //  *       400:
// // // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: deviceId "ABCDEF" is already registered to another device
// // // //  *               success: false
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot add devices)
// // // //  */
// // // // deviceRouter.post(
// // // //   "/",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   createDeviceHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /devices/{id}:
// // // //  *   patch:
// // // //  *     summary: Update a device's price, status, or reader-protocol config
// // // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     parameters:
// // // //  *       - in: path
// // // //  *         name: id
// // // //  *         required: true
// // // //  *         schema:
// // // //  *           type: string
// // // //  *           format: uuid
// // // //  *         example: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *               price:
// // // //  *                 type: number
// // // //  *               status:
// // // //  *                 type: string
// // // //  *                 enum: [active, inactive]
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *           example:
// // // //  *             price: 3.0
// // // //  *             balanceCheckDevice: 1
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Device updated successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *                 name: Card Reader - Front Counter
// // // //  *                 macAddress: "02-05-EF-51-18-74"
// // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                 price: "3.00"
// // // //  *                 status: active
// // // //  *                 deviceId: ABCDEF
// // // //  *                 balanceCheckDevice: 1
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot update devices)
// // // //  *       404:
// // // //  *         description: Device not found
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Device not found
// // // //  *               success: false
// // // //  */
// // // // deviceRouter.patch(
// // // //   "/:id",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   updateDeviceHandler,
// // // // );

// // // // export default deviceRouter;

// // // // src/routes/v1/device.route.ts
// // // import express from "express";
// // // import multer from "multer";
// // // import {
// // //   listDevicesHandler,
// // //   listUnlistedDevicesHandler,
// // //   createDeviceHandler,
// // //   updateDeviceHandler,
// // //   updateDeviceThemeHandler,
// // // } from "../../controllers/device.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const deviceRouter = express.Router();
// // // deviceRouter.use(authenticate);

// // // const upload = multer({ storage: multer.memoryStorage() });

// // // /**
// // //  * @openapi
// // //  * /devices/unlisted:
// // //  *   get:
// // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of unregistered devices seen so far
// // //  */
// // // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // // Express matches routes in order, and "/:id" would otherwise never
// // // // let "/unlisted" through as a literal path.
// // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   get:
// // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of registered devices
// // //  */
// // // deviceRouter.get("/", listDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   post:
// // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [name, macAddress, locationId, price, deviceId]
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *                 example: Card Reader - Front Counter
// // //  *               macAddress:
// // //  *                 type: string
// // //  *                 example: "02-05-EF-51-18-74"
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               price:
// // //  *                 type: number
// // //  *                 example: 2.5
// // //  *               deviceId:
// // //  *                 type: string
// // //  *                 example: ABCDEF
// // //  *               machineNo:
// // //  *                 type: string
// // //  *                 example: "50"
// // //  *               secretKey:
// // //  *                 type: string
// // //  *                 example: "9f8e7d6c5b4a3210"
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// // //  *                 example: 0
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2]
// // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // //  *                 example: 1
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *                 description: Seconds between the reader's own GET_BPARAM polls
// // //  *                 example: 60
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *                 example: 1
// // //  *     responses:
// // //  *       201:
// // //  *         description: Device registered
// // //  *       400:
// // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot add devices)
// // //  */
// // // deviceRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   createDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   patch:
// // //  *     summary: Update a device's price, status, or reader-protocol config
// // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // //  *     tags: [Devices]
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
// // //  *               name:
// // //  *                 type: string
// // //  *               price:
// // //  *                 type: number
// // //  *               status:
// // //  *                 type: string
// // //  *                 enum: [active, inactive]
// // //  *               machineNo:
// // //  *                 type: string
// // //  *               secretKey:
// // //  *                 type: string
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2]
// // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *     responses:
// // //  *       200:
// // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot update devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   updateDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}/theme:
// // //  *   patch:
// // //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// // //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// // //  *     tags: [Devices]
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
// // //  *         multipart/form-data:
// // //  *           schema:
// // //  *             type: object
// // //  *             properties:
// // //  *               logo:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Recommended 200x200px, under 65KB
// // //  *               background:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Must be 480x800px, under 100KB
// // //  *               ads:
// // //  *                 type: array
// // //  *                 items:
// // //  *                   type: string
// // //  *                   format: binary
// // //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// // //  *               frontColor:
// // //  *                 type: string
// // //  *                 example: "#FFFFFF"
// // //  *               idleAdState:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               idleAdInterval:
// // //  *                 type: integer
// // //  *                 example: 3
// // //  *               soundCoin:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               soundTicket:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *     responses:
// // //  *       200:
// // //  *         description: Theme updated
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id/theme",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   upload.fields([
// // //     { name: "logo", maxCount: 1 },
// // //     { name: "background", maxCount: 1 },
// // //     { name: "ads", maxCount: 3 },
// // //   ]),
// // //   updateDeviceThemeHandler,
// // // );

// // // export default deviceRouter;

// // // // src/routes/v1/device.route.ts
// // // import express from "express";
// // // import {
// // //   listDevicesHandler,
// // //   listUnlistedDevicesHandler,
// // //   createDeviceHandler,
// // //   updateDeviceHandler,
// // // } from "../../controllers/device.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const deviceRouter = express.Router();
// // // deviceRouter.use(authenticate);

// // // /**
// // //  * @openapi
// // //  * /devices/unlisted:
// // //  *   get:
// // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of unregistered devices seen so far
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Unlisted devices found successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 - macAddress: "02-05-EF-51-18-74"
// // //  *                   deviceId: ABCDEF
// // //  *                   firstSeen: "2026-08-10T09:12:03.000Z"
// // //  *                   lastSeen: "2026-08-10T09:41:17.000Z"
// // //  */
// // // // IMPORTANT: this must be registered before "/" and any "/:id"-style
// // // // routes below - Express matches routes in order, and "/:id" would
// // // // otherwise never let "/unlisted" through as a literal path.
// // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   get:
// // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of registered devices
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Devices found successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 - id: 3f6b2a10-1111-4444-8888-000000000001
// // //  *                   name: Card Reader - Front Counter
// // //  *                   macAddress: "02-05-EF-51-18-74"
// // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                   price: "2.50"
// // //  *                   status: active
// // //  *                   deviceId: ABCDEF
// // //  *                   balanceCheckDevice: 0
// // //  *                 - id: 7c1e9b40-2222-4444-8888-000000000002
// // //  *                   name: Go Karting
// // //  *                   macAddress: "C4:D8:D5:20:5D:1E"
// // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                   price: "449.00"
// // //  *                   status: active
// // //  *                   deviceId: KART01
// // //  *                   balanceCheckDevice: 0
// // //  */
// // // deviceRouter.get("/", listDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   post:
// // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [name, macAddress, locationId, price, deviceId]
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *                 example: Card Reader - Front Counter
// // //  *               macAddress:
// // //  *                 type: string
// // //  *                 example: "02-05-EF-51-18-74"
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *               price:
// // //  *                 type: number
// // //  *                 example: 2.5
// // //  *               deviceId:
// // //  *                 type: string
// // //  *                 description: Vendor's own device identifier - as sent by the reader itself, not our internal UUID
// // //  *                 example: ABCDEF
// // //  *               machineNo:
// // //  *                 type: string
// // //  *                 example: "50"
// // //  *               secretKey:
// // //  *                 type: string
// // //  *                 description: APIKEY used to verify/generate the reader's sign - configured into the device itself via its USB setup tool
// // //  *                 example: "9f8e7d6c5b4a3210"
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine, 3=choose-option (Check Balance / Play Game buttons)"
// // //  *                 example: 0
// // //  *           example:
// // //  *             name: Card Reader - Front Counter
// // //  *             macAddress: "02-05-EF-51-18-74"
// // //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *             price: 2.5
// // //  *             deviceId: ABCDEF
// // //  *             machineNo: "50"
// // //  *             secretKey: "9f8e7d6c5b4a3210"
// // //  *             balanceCheckDevice: 0
// // //  *     responses:
// // //  *       201:
// // //  *         description: Device registered
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Device added successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // //  *                 name: Card Reader - Front Counter
// // //  *                 macAddress: "02-05-EF-51-18-74"
// // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                 price: "2.50"
// // //  *                 status: active
// // //  *                 deviceId: ABCDEF
// // //  *                 balanceCheckDevice: 0
// // //  *       400:
// // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: deviceId "ABCDEF" is already registered to another device
// // //  *               success: false
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot add devices)
// // //  */
// // // deviceRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   createDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   patch:
// // //  *     summary: Update a device's price, status, or reader-protocol config
// // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *         example: 3f6b2a10-1111-4444-8888-000000000001
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *               price:
// // //  *                 type: number
// // //  *               status:
// // //  *                 type: string
// // //  *                 enum: [active, inactive]
// // //  *               machineNo:
// // //  *                 type: string
// // //  *               secretKey:
// // //  *                 type: string
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *           example:
// // //  *             price: 3.0
// // //  *             balanceCheckDevice: 1
// // //  *     responses:
// // //  *       200:
// // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Device updated successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // //  *                 name: Card Reader - Front Counter
// // //  *                 macAddress: "02-05-EF-51-18-74"
// // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                 price: "3.00"
// // //  *                 status: active
// // //  *                 deviceId: ABCDEF
// // //  *                 balanceCheckDevice: 1
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot update devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Device not found
// // //  *               success: false
// // //  */
// // // deviceRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   updateDeviceHandler,
// // // );

// // // export default deviceRouter;

// // // src/routes/v1/device.route.ts
// // import express from "express";
// // import multer from "multer";
// // import {
// //   listDevicesHandler,
// //   listUnlistedDevicesHandler,
// //   createDeviceHandler,
// //   updateDeviceHandler,
// //   deleteDeviceHandler,
// //   updateDeviceThemeHandler,
// // } from "../../controllers/device.controller";
// // // NEW - Phase 2 of per-device ticket/gift stock tracking: load stock
// // // into a device from the central inventory, and read back what's
// // // currently loaded.
// // import {
// //   loadDeviceStockHandler,
// //   getDeviceStockHandler,
// //   getLowStockDevicesHandler,
// // } from "../../controllers/devicestock.controller";
// // import { validateRequestBody } from "../../validators";
// // import { loadDeviceStockSchema } from "../../dto/deviceStock.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const deviceRouter = express.Router();
// // deviceRouter.use(authenticate);

// // const upload = multer({ storage: multer.memoryStorage() });

// // /**
// //  * @openapi
// //  * /devices/unlisted:
// //  *   get:
// //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of unregistered devices seen so far
// //  */
// // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // Express matches routes in order, and "/:id" would otherwise never
// // // let "/unlisted" through as a literal path.
// // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices/low-stock:
// //  *   get:
// //  *     summary: Every device currently low on / out of loaded ticket or gift stock (Phase 4)
// //  *     description: Only devices that ARE currently at or below their own reorder_level show up here - a device with plenty of stock, or one nobody has ever loaded stock into, is simply absent from this list. Branch-scoped - tenant_super_admin sees every branch, location_admin only their own. Same data eod.service.ts's deviceStockAlerts section reuses, so this endpoint and the EOD report can never disagree.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: Array of low/out-of-stock device+item rows, sorted lowest quantity first
// //  */
// // // Same reasoning as "/unlisted" just above - registered here, before
// // // any "/:id"-style route, so Express never tries to match "low-stock"
// // // as a device id.
// // deviceRouter.get(
// //   "/low-stock",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getLowStockDevicesHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices:
// //  *   get:
// //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of registered devices
// //  */
// // deviceRouter.get("/", listDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   post:
// //  *     summary: Register a new device - tenant_super_admin or location_admin only
// //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [name, macAddress, locationId, price, deviceId]
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *                 example: Card Reader - Front Counter
// //  *               macAddress:
// //  *                 type: string
// //  *                 example: "02-05-EF-51-18-74"
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               price:
// //  *                 type: number
// //  *                 example: 2.5
// //  *               deviceId:
// //  *                 type: string
// //  *                 example: ABCDEF
// //  *               machineNo:
// //  *                 type: string
// //  *                 example: "50"
// //  *               secretKey:
// //  *                 type: string
// //  *                 example: "9f8e7d6c5b4a3210"
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// //  *                 example: 0
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *                 example: 1
// //  *               dbpInterval:
// //  *                 type: integer
// //  *                 description: Seconds between the reader's own GET_BPARAM polls
// //  *                 example: 60
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *                 example: 1
// //  *     responses:
// //  *       201:
// //  *         description: Device registered
// //  *       400:
// //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// //  *       403:
// //  *         description: Not authorized (cashiers cannot add devices)
// //  */
// // deviceRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   createDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   patch:
// //  *     summary: Update a device's price, status, or reader-protocol config
// //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// //  *     tags: [Devices]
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
// //  *               name:
// //  *                 type: string
// //  *               price:
// //  *                 type: number
// //  *               status:
// //  *                 type: string
// //  *                 enum: [active, inactive]
// //  *               machineNo:
// //  *                 type: string
// //  *               secretKey:
// //  *                 type: string
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *               dbpInterval:
// //  *                 type: integer
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *     responses:
// //  *       200:
// //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// //  *       403:
// //  *         description: Not authorized (cashiers cannot update devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   updateDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   delete:
// //  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
// //  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
// //  *     tags: [Devices]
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
// //  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
// //  *       400:
// //  *         description: This device has play/ticket history and can't be deleted - disable it instead
// //  *       403:
// //  *         description: Not authorized (cashiers cannot delete devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.delete(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   deleteDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/theme:
// //  *   patch:
// //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// //  *     tags: [Devices]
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
// //  *         multipart/form-data:
// //  *           schema:
// //  *             type: object
// //  *             properties:
// //  *               logo:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Recommended 200x200px, under 65KB
// //  *               background:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Must be 480x800px, under 100KB
// //  *               ads:
// //  *                 type: array
// //  *                 items:
// //  *                   type: string
// //  *                   format: binary
// //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// //  *               frontColor:
// //  *                 type: string
// //  *                 example: "#FFFFFF"
// //  *               idleAdState:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               idleAdInterval:
// //  *                 type: integer
// //  *                 example: 3
// //  *               soundCoin:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               soundTicket:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *     responses:
// //  *       200:
// //  *         description: Theme updated
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id/theme",
// //   authorize("tenant_super_admin", "location_admin"),
// //   upload.fields([
// //     { name: "logo", maxCount: 1 },
// //     { name: "background", maxCount: 1 },
// //     { name: "ads", maxCount: 3 },
// //   ]),
// //   updateDeviceThemeHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/stock:
// //  *   get:
// //  *     summary: Current ticket/gift stock loaded into this device
// //  *     description: Only items that have EVER been loaded into this device show up here - a device nobody has loaded stock into simply has an empty list, which is the normal/expected state for most game machines (this feature is opt-in per device).
// //  *     tags: [Devices]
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
// //  *         description: Array of this device's own stock rows, each with low_stock/out_of_stock flags
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.get(
// //   "/:id/stock",
// //   // FIXED - this was tenant_super_admin/location_admin only, so a
// //   // cashier's GET request here always 403'd. The frontend's per-card
// //   // DeviceStockBadges on the Devices page treated that error exactly
// //   // like genuinely-empty stock, so every device showed "No
// //   // ticket/gift stock loaded" to a cashier regardless of the truth.
// //   // Cashiers only ever READ this (loading stock and the low-stock
// //   // alert list below both stay admin-only, unchanged), so giving them
// //   // real-count visibility here carries no extra risk.
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getDeviceStockHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/stock:
// //  *   post:
// //  *     summary: Load tickets/gifts into this device from the branch's central inventory
// //  *     description: Atomically deducts `quantity` from the central InventoryItem's stock_qty and adds it to this device's own running balance. Fails with 400 if the central item doesn't have enough stock, or if the item belongs to a different branch than this device.
// //  *     tags: [Devices]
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
// //  *             required: [itemId, quantity]
// //  *             properties:
// //  *               itemId:
// //  *                 type: string
// //  *                 format: uuid
// //  *                 description: The central inventory item being loaded (tickets, a specific gift SKU, ...)
// //  *               quantity:
// //  *                 type: integer
// //  *                 example: 5000
// //  *               reorderLevel:
// //  *                 type: integer
// //  *                 description: Optional - this device's own low-stock threshold for this item (default 20)
// //  *     responses:
// //  *       201:
// //  *         description: Stock loaded - returns the updated device stock row, the central item's new stock_qty, and the movement recorded
// //  *       400:
// //  *         description: Not enough central stock, or item belongs to a different branch
// //  *       404:
// //  *         description: Device or inventory item not found
// //  */
// // deviceRouter.post(
// //   "/:id/stock",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(loadDeviceStockSchema),
// //   loadDeviceStockHandler,
// // );

// // export default deviceRouter;

// // // src/routes/v1/device.route.ts
// // import express from "express";
// // import multer from "multer";
// // import {
// //   listDevicesHandler,
// //   listUnlistedDevicesHandler,
// //   createDeviceHandler,
// //   updateDeviceHandler,
// //   deleteDeviceHandler,
// //   updateDeviceThemeHandler,
// // } from "../../controllers/device.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const deviceRouter = express.Router();
// // deviceRouter.use(authenticate);

// // const upload = multer({ storage: multer.memoryStorage() });

// // /**
// //  * @openapi
// //  * /devices/unlisted:
// //  *   get:
// //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of unregistered devices seen so far
// //  */
// // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // Express matches routes in order, and "/:id" would otherwise never
// // // let "/unlisted" through as a literal path.
// // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   get:
// //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of registered devices
// //  */
// // deviceRouter.get("/", listDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   post:
// //  *     summary: Register a new device - tenant_super_admin or location_admin only
// //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [name, macAddress, locationId, price, deviceId]
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *                 example: Card Reader - Front Counter
// //  *               macAddress:
// //  *                 type: string
// //  *                 example: "02-05-EF-51-18-74"
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               price:
// //  *                 type: number
// //  *                 example: 2.5
// //  *               deviceId:
// //  *                 type: string
// //  *                 example: ABCDEF
// //  *               machineNo:
// //  *                 type: string
// //  *                 example: "50"
// //  *               secretKey:
// //  *                 type: string
// //  *                 example: "9f8e7d6c5b4a3210"
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// //  *                 example: 0
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *                 example: 1
// //  *               dbpInterval:
// //  *                 type: integer
// //  *                 description: Seconds between the reader's own GET_BPARAM polls
// //  *                 example: 60
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *                 example: 1
// //  *     responses:
// //  *       201:
// //  *         description: Device registered
// //  *       400:
// //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// //  *       403:
// //  *         description: Not authorized (cashiers cannot add devices)
// //  */
// // deviceRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   createDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   patch:
// //  *     summary: Update a device's price, status, or reader-protocol config
// //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// //  *     tags: [Devices]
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
// //  *               name:
// //  *                 type: string
// //  *               price:
// //  *                 type: number
// //  *               status:
// //  *                 type: string
// //  *                 enum: [active, inactive]
// //  *               machineNo:
// //  *                 type: string
// //  *               secretKey:
// //  *                 type: string
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *               dbpInterval:
// //  *                 type: integer
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *     responses:
// //  *       200:
// //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// //  *       403:
// //  *         description: Not authorized (cashiers cannot update devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   updateDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   delete:
// //  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
// //  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
// //  *     tags: [Devices]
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
// //  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
// //  *       400:
// //  *         description: This device has play/ticket history and can't be deleted - disable it instead
// //  *       403:
// //  *         description: Not authorized (cashiers cannot delete devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.delete(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   deleteDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/theme:
// //  *   patch:
// //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// //  *     tags: [Devices]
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
// //  *         multipart/form-data:
// //  *           schema:
// //  *             type: object
// //  *             properties:
// //  *               logo:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Recommended 200x200px, under 65KB
// //  *               background:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Must be 480x800px, under 100KB
// //  *               ads:
// //  *                 type: array
// //  *                 items:
// //  *                   type: string
// //  *                   format: binary
// //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// //  *               frontColor:
// //  *                 type: string
// //  *                 example: "#FFFFFF"
// //  *               idleAdState:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               idleAdInterval:
// //  *                 type: integer
// //  *                 example: 3
// //  *               soundCoin:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               soundTicket:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *     responses:
// //  *       200:
// //  *         description: Theme updated
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id/theme",
// //   authorize("tenant_super_admin", "location_admin"),
// //   upload.fields([
// //     { name: "logo", maxCount: 1 },
// //     { name: "background", maxCount: 1 },
// //     { name: "ads", maxCount: 3 },
// //   ]),
// //   updateDeviceThemeHandler,
// // );

// // export default deviceRouter;

// // // src/routes/v1/device.route.ts
// // import express from "express";
// // import multer from "multer";
// // import {
// //   listDevicesHandler,
// //   listUnlistedDevicesHandler,
// //   createDeviceHandler,
// //   updateDeviceHandler,
// //   deleteDeviceHandler,
// //   updateDeviceThemeHandler,
// // } from "../../controllers/device.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const deviceRouter = express.Router();
// // deviceRouter.use(authenticate);

// // const upload = multer({ storage: multer.memoryStorage() });

// // /**
// //  * @openapi
// //  * /devices/unlisted:
// //  *   get:
// //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of unregistered devices seen so far
// //  */
// // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // Express matches routes in order, and "/:id" would otherwise never
// // // let "/unlisted" through as a literal path.
// // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   get:
// //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of registered devices
// //  */
// // deviceRouter.get("/", listDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   post:
// //  *     summary: Register a new device - tenant_super_admin or location_admin only
// //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [name, macAddress, locationId, price, deviceId]
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *                 example: Card Reader - Front Counter
// //  *               macAddress:
// //  *                 type: string
// //  *                 example: "02-05-EF-51-18-74"
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               price:
// //  *                 type: number
// //  *                 example: 2.5
// //  *               deviceId:
// //  *                 type: string
// //  *                 example: ABCDEF
// //  *               machineNo:
// //  *                 type: string
// //  *                 example: "50"
// //  *               secretKey:
// //  *                 type: string
// //  *                 example: "9f8e7d6c5b4a3210"
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// //  *                 example: 0
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *                 example: 1
// //  *               dbpInterval:
// //  *                 type: integer
// //  *                 description: Seconds between the reader's own GET_BPARAM polls
// //  *                 example: 60
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *                 example: 1
// //  *     responses:
// //  *       201:
// //  *         description: Device registered
// //  *       400:
// //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// //  *       403:
// //  *         description: Not authorized (cashiers cannot add devices)
// //  */
// // deviceRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   createDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   patch:
// //  *     summary: Update a device's price, status, or reader-protocol config
// //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// //  *     tags: [Devices]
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
// //  *               name:
// //  *                 type: string
// //  *               price:
// //  *                 type: number
// //  *               status:
// //  *                 type: string
// //  *                 enum: [active, inactive]
// //  *               machineNo:
// //  *                 type: string
// //  *               secretKey:
// //  *                 type: string
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *               dbpInterval:
// //  *                 type: integer
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *     responses:
// //  *       200:
// //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// //  *       403:
// //  *         description: Not authorized (cashiers cannot update devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   updateDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   delete:
// //  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
// //  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
// //  *     tags: [Devices]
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
// //  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
// //  *       400:
// //  *         description: This device has play/ticket history and can't be deleted - disable it instead
// //  *       403:
// //  *         description: Not authorized (cashiers cannot delete devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.delete(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   deleteDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/theme:
// //  *   patch:
// //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// //  *     tags: [Devices]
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
// //  *         multipart/form-data:
// //  *           schema:
// //  *             type: object
// //  *             properties:
// //  *               logo:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Recommended 200x200px, under 65KB
// //  *               background:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Must be 480x800px, under 100KB
// //  *               ads:
// //  *                 type: array
// //  *                 items:
// //  *                   type: string
// //  *                   format: binary
// //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// //  *               frontColor:
// //  *                 type: string
// //  *                 example: "#FFFFFF"
// //  *               idleAdState:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               idleAdInterval:
// //  *                 type: integer
// //  *                 example: 3
// //  *               soundCoin:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               soundTicket:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *     responses:
// //  *       200:
// //  *         description: Theme updated
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id/theme",
// //   authorize("tenant_super_admin", "location_admin"),
// //   upload.fields([
// //     { name: "logo", maxCount: 1 },
// //     { name: "background", maxCount: 1 },
// //     { name: "ads", maxCount: 3 },
// //   ]),
// //   updateDeviceThemeHandler,
// // );

// // export default deviceRouter;

// // // // // src/routes/v1/device.route.ts
// // // // import express from "express";
// // // // import {
// // // //   listDevicesHandler,
// // // //   listUnlistedDevicesHandler,
// // // //   createDeviceHandler,
// // // //   updateDeviceHandler,
// // // // } from "../../controllers/device.controller";
// // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // import { authorize } from "../../middlewares/authorize.middleware";

// // // // const deviceRouter = express.Router();
// // // // deviceRouter.use(authenticate);

// // // // /**
// // // //  * @openapi
// // // //  * /devices/unlisted:
// // // //  *   get:
// // // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of unregistered devices seen so far
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Unlisted devices found successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 - macAddress: "02-05-EF-51-18-74"
// // // //  *                   deviceId: ABCDEF
// // // //  *                   firstSeen: "2026-08-10T09:12:03.000Z"
// // // //  *                   lastSeen: "2026-08-10T09:41:17.000Z"
// // // //  */
// // // // // IMPORTANT: this must be registered before "/" and any "/:id"-style
// // // // // routes below - Express matches routes in order, and "/:id" would
// // // // // otherwise never let "/unlisted" through as a literal path.
// // // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   get:
// // // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of registered devices
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Devices found successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 - id: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *                   name: Card Reader - Front Counter
// // // //  *                   macAddress: "02-05-EF-51-18-74"
// // // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                   price: "2.50"
// // // //  *                   status: active
// // // //  *                   deviceId: ABCDEF
// // // //  *                   balanceCheckDevice: 0
// // // //  *                 - id: 7c1e9b40-2222-4444-8888-000000000002
// // // //  *                   name: Go Karting
// // // //  *                   macAddress: "C4:D8:D5:20:5D:1E"
// // // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                   price: "449.00"
// // // //  *                   status: active
// // // //  *                   deviceId: KART01
// // // //  *                   balanceCheckDevice: 0
// // // //  */
// // // // deviceRouter.get("/", listDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   post:
// // // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             required: [name, macAddress, locationId, price, deviceId]
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *                 example: Card Reader - Front Counter
// // // //  *               macAddress:
// // // //  *                 type: string
// // // //  *                 example: "02-05-EF-51-18-74"
// // // //  *               locationId:
// // // //  *                 type: string
// // // //  *                 format: uuid
// // // //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *               price:
// // // //  *                 type: number
// // // //  *                 example: 2.5
// // // //  *               deviceId:
// // // //  *                 type: string
// // // //  *                 description: Vendor's own device identifier - as sent by the reader itself, not our internal UUID
// // // //  *                 example: ABCDEF
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *                 example: "50"
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *                 description: APIKEY used to verify/generate the reader's sign - configured into the device itself via its USB setup tool
// // // //  *                 example: "9f8e7d6c5b4a3210"
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine, 3=choose-option (Check Balance / Play Game buttons)"
// // // //  *                 example: 0
// // // //  *           example:
// // // //  *             name: Card Reader - Front Counter
// // // //  *             macAddress: "02-05-EF-51-18-74"
// // // //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *             price: 2.5
// // // //  *             deviceId: ABCDEF
// // // //  *             machineNo: "50"
// // // //  *             secretKey: "9f8e7d6c5b4a3210"
// // // //  *             balanceCheckDevice: 0
// // // //  *     responses:
// // // //  *       201:
// // // //  *         description: Device registered
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Device added successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *                 name: Card Reader - Front Counter
// // // //  *                 macAddress: "02-05-EF-51-18-74"
// // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                 price: "2.50"
// // // //  *                 status: active
// // // //  *                 deviceId: ABCDEF
// // // //  *                 balanceCheckDevice: 0
// // // //  *       400:
// // // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: deviceId "ABCDEF" is already registered to another device
// // // //  *               success: false
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot add devices)
// // // //  */
// // // // deviceRouter.post(
// // // //   "/",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   createDeviceHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /devices/{id}:
// // // //  *   patch:
// // // //  *     summary: Update a device's price, status, or reader-protocol config
// // // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     parameters:
// // // //  *       - in: path
// // // //  *         name: id
// // // //  *         required: true
// // // //  *         schema:
// // // //  *           type: string
// // // //  *           format: uuid
// // // //  *         example: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *               price:
// // // //  *                 type: number
// // // //  *               status:
// // // //  *                 type: string
// // // //  *                 enum: [active, inactive]
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *           example:
// // // //  *             price: 3.0
// // // //  *             balanceCheckDevice: 1
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Device updated successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *                 name: Card Reader - Front Counter
// // // //  *                 macAddress: "02-05-EF-51-18-74"
// // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                 price: "3.00"
// // // //  *                 status: active
// // // //  *                 deviceId: ABCDEF
// // // //  *                 balanceCheckDevice: 1
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot update devices)
// // // //  *       404:
// // // //  *         description: Device not found
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Device not found
// // // //  *               success: false
// // // //  */
// // // // deviceRouter.patch(
// // // //   "/:id",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   updateDeviceHandler,
// // // // );

// // // // export default deviceRouter;

// // // // src/routes/v1/device.route.ts
// // // import express from "express";
// // // import multer from "multer";
// // // import {
// // //   listDevicesHandler,
// // //   listUnlistedDevicesHandler,
// // //   createDeviceHandler,
// // //   updateDeviceHandler,
// // //   updateDeviceThemeHandler,
// // // } from "../../controllers/device.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const deviceRouter = express.Router();
// // // deviceRouter.use(authenticate);

// // // const upload = multer({ storage: multer.memoryStorage() });

// // // /**
// // //  * @openapi
// // //  * /devices/unlisted:
// // //  *   get:
// // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of unregistered devices seen so far
// // //  */
// // // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // // Express matches routes in order, and "/:id" would otherwise never
// // // // let "/unlisted" through as a literal path.
// // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   get:
// // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of registered devices
// // //  */
// // // deviceRouter.get("/", listDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   post:
// // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [name, macAddress, locationId, price, deviceId]
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *                 example: Card Reader - Front Counter
// // //  *               macAddress:
// // //  *                 type: string
// // //  *                 example: "02-05-EF-51-18-74"
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               price:
// // //  *                 type: number
// // //  *                 example: 2.5
// // //  *               deviceId:
// // //  *                 type: string
// // //  *                 example: ABCDEF
// // //  *               machineNo:
// // //  *                 type: string
// // //  *                 example: "50"
// // //  *               secretKey:
// // //  *                 type: string
// // //  *                 example: "9f8e7d6c5b4a3210"
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// // //  *                 example: 0
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *                 description: "0=E-ticket, 1=Physical ticket"
// // //  *                 example: 1
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *                 description: Seconds between the reader's own GET_BPARAM polls
// // //  *                 example: 60
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *                 example: 1
// // //  *     responses:
// // //  *       201:
// // //  *         description: Device registered
// // //  *       400:
// // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot add devices)
// // //  */
// // // deviceRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   createDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   patch:
// // //  *     summary: Update a device's price, status, or reader-protocol config
// // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // //  *     tags: [Devices]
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
// // //  *               name:
// // //  *                 type: string
// // //  *               price:
// // //  *                 type: number
// // //  *               status:
// // //  *                 type: string
// // //  *                 enum: [active, inactive]
// // //  *               machineNo:
// // //  *                 type: string
// // //  *               secretKey:
// // //  *                 type: string
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *     responses:
// // //  *       200:
// // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot update devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   updateDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}/theme:
// // //  *   patch:
// // //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// // //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// // //  *     tags: [Devices]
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
// // //  *         multipart/form-data:
// // //  *           schema:
// // //  *             type: object
// // //  *             properties:
// // //  *               logo:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Recommended 200x200px, under 65KB
// // //  *               background:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Must be 480x800px, under 100KB
// // //  *               ads:
// // //  *                 type: array
// // //  *                 items:
// // //  *                   type: string
// // //  *                   format: binary
// // //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// // //  *               frontColor:
// // //  *                 type: string
// // //  *                 example: "#FFFFFF"
// // //  *               idleAdState:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               idleAdInterval:
// // //  *                 type: integer
// // //  *                 example: 3
// // //  *               soundCoin:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               soundTicket:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *     responses:
// // //  *       200:
// // //  *         description: Theme updated
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id/theme",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   upload.fields([
// // //     { name: "logo", maxCount: 1 },
// // //     { name: "background", maxCount: 1 },
// // //     { name: "ads", maxCount: 3 },
// // //   ]),
// // //   updateDeviceThemeHandler,
// // // );

// // // export default deviceRouter;

// // // // src/routes/v1/device.route.ts
// // // import express from "express";
// // // import {
// // //   listDevicesHandler,
// // //   listUnlistedDevicesHandler,
// // //   createDeviceHandler,
// // //   updateDeviceHandler,
// // // } from "../../controllers/device.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const deviceRouter = express.Router();
// // // deviceRouter.use(authenticate);

// // // /**
// // //  * @openapi
// // //  * /devices/unlisted:
// // //  *   get:
// // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of unregistered devices seen so far
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Unlisted devices found successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 - macAddress: "02-05-EF-51-18-74"
// // //  *                   deviceId: ABCDEF
// // //  *                   firstSeen: "2026-08-10T09:12:03.000Z"
// // //  *                   lastSeen: "2026-08-10T09:41:17.000Z"
// // //  */
// // // // IMPORTANT: this must be registered before "/" and any "/:id"-style
// // // // routes below - Express matches routes in order, and "/:id" would
// // // // otherwise never let "/unlisted" through as a literal path.
// // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   get:
// // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of registered devices
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Devices found successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 - id: 3f6b2a10-1111-4444-8888-000000000001
// // //  *                   name: Card Reader - Front Counter
// // //  *                   macAddress: "02-05-EF-51-18-74"
// // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                   price: "2.50"
// // //  *                   status: active
// // //  *                   deviceId: ABCDEF
// // //  *                   balanceCheckDevice: 0
// // //  *                 - id: 7c1e9b40-2222-4444-8888-000000000002
// // //  *                   name: Go Karting
// // //  *                   macAddress: "C4:D8:D5:20:5D:1E"
// // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                   price: "449.00"
// // //  *                   status: active
// // //  *                   deviceId: KART01
// // //  *                   balanceCheckDevice: 0
// // //  */
// // // deviceRouter.get("/", listDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   post:
// // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [name, macAddress, locationId, price, deviceId]
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *                 example: Card Reader - Front Counter
// // //  *               macAddress:
// // //  *                 type: string
// // //  *                 example: "02-05-EF-51-18-74"
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *               price:
// // //  *                 type: number
// // //  *                 example: 2.5
// // //  *               deviceId:
// // //  *                 type: string
// // //  *                 description: Vendor's own device identifier - as sent by the reader itself, not our internal UUID
// // //  *                 example: ABCDEF
// // //  *               machineNo:
// // //  *                 type: string
// // //  *                 example: "50"
// // //  *               secretKey:
// // //  *                 type: string
// // //  *                 description: APIKEY used to verify/generate the reader's sign - configured into the device itself via its USB setup tool
// // //  *                 example: "9f8e7d6c5b4a3210"
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine, 3=choose-option (Check Balance / Play Game buttons)"
// // //  *                 example: 0
// // //  *           example:
// // //  *             name: Card Reader - Front Counter
// // //  *             macAddress: "02-05-EF-51-18-74"
// // //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *             price: 2.5
// // //  *             deviceId: ABCDEF
// // //  *             machineNo: "50"
// // //  *             secretKey: "9f8e7d6c5b4a3210"
// // //  *             balanceCheckDevice: 0
// // //  *     responses:
// // //  *       201:
// // //  *         description: Device registered
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Device added successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // //  *                 name: Card Reader - Front Counter
// // //  *                 macAddress: "02-05-EF-51-18-74"
// // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                 price: "2.50"
// // //  *                 status: active
// // //  *                 deviceId: ABCDEF
// // //  *                 balanceCheckDevice: 0
// // //  *       400:
// // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: deviceId "ABCDEF" is already registered to another device
// // //  *               success: false
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot add devices)
// // //  */
// // // deviceRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   createDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   patch:
// // //  *     summary: Update a device's price, status, or reader-protocol config
// // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *         example: 3f6b2a10-1111-4444-8888-000000000001
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *               price:
// // //  *                 type: number
// // //  *               status:
// // //  *                 type: string
// // //  *                 enum: [active, inactive]
// // //  *               machineNo:
// // //  *                 type: string
// // //  *               secretKey:
// // //  *                 type: string
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *           example:
// // //  *             price: 3.0
// // //  *             balanceCheckDevice: 1
// // //  *     responses:
// // //  *       200:
// // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Device updated successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // //  *                 name: Card Reader - Front Counter
// // //  *                 macAddress: "02-05-EF-51-18-74"
// // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                 price: "3.00"
// // //  *                 status: active
// // //  *                 deviceId: ABCDEF
// // //  *                 balanceCheckDevice: 1
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot update devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Device not found
// // //  *               success: false
// // //  */
// // // deviceRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   updateDeviceHandler,
// // // );

// // // export default deviceRouter;

// // // src/routes/v1/device.route.ts
// // import express from "express";
// // import multer from "multer";
// // import {
// //   listDevicesHandler,
// //   listUnlistedDevicesHandler,
// //   createDeviceHandler,
// //   updateDeviceHandler,
// //   updateDeviceThemeHandler,
// // } from "../../controllers/device.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const deviceRouter = express.Router();
// // deviceRouter.use(authenticate);

// // const upload = multer({ storage: multer.memoryStorage() });

// // /**
// //  * @openapi
// //  * /devices/unlisted:
// //  *   get:
// //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of unregistered devices seen so far
// //  */
// // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // Express matches routes in order, and "/:id" would otherwise never
// // // let "/unlisted" through as a literal path.
// // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   get:
// //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of registered devices
// //  */
// // deviceRouter.get("/", listDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   post:
// //  *     summary: Register a new device - tenant_super_admin or location_admin only
// //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [name, macAddress, locationId, price, deviceId]
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *                 example: Card Reader - Front Counter
// //  *               macAddress:
// //  *                 type: string
// //  *                 example: "02-05-EF-51-18-74"
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               price:
// //  *                 type: number
// //  *                 example: 2.5
// //  *               deviceId:
// //  *                 type: string
// //  *                 example: ABCDEF
// //  *               machineNo:
// //  *                 type: string
// //  *                 example: "50"
// //  *               secretKey:
// //  *                 type: string
// //  *                 example: "9f8e7d6c5b4a3210"
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// //  *                 example: 0
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *                 example: 1
// //  *               dbpInterval:
// //  *                 type: integer
// //  *                 description: Seconds between the reader's own GET_BPARAM polls
// //  *                 example: 60
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *                 example: 1
// //  *     responses:
// //  *       201:
// //  *         description: Device registered
// //  *       400:
// //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// //  *       403:
// //  *         description: Not authorized (cashiers cannot add devices)
// //  */
// // deviceRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   createDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   patch:
// //  *     summary: Update a device's price, status, or reader-protocol config
// //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// //  *     tags: [Devices]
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
// //  *               name:
// //  *                 type: string
// //  *               price:
// //  *                 type: number
// //  *               status:
// //  *                 type: string
// //  *                 enum: [active, inactive]
// //  *               machineNo:
// //  *                 type: string
// //  *               secretKey:
// //  *                 type: string
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *               dbpInterval:
// //  *                 type: integer
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *     responses:
// //  *       200:
// //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// //  *       403:
// //  *         description: Not authorized (cashiers cannot update devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   updateDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/theme:
// //  *   patch:
// //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// //  *     tags: [Devices]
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
// //  *         multipart/form-data:
// //  *           schema:
// //  *             type: object
// //  *             properties:
// //  *               logo:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Recommended 200x200px, under 65KB
// //  *               background:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Must be 480x800px, under 100KB
// //  *               ads:
// //  *                 type: array
// //  *                 items:
// //  *                   type: string
// //  *                   format: binary
// //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// //  *               frontColor:
// //  *                 type: string
// //  *                 example: "#FFFFFF"
// //  *               idleAdState:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               idleAdInterval:
// //  *                 type: integer
// //  *                 example: 3
// //  *               soundCoin:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               soundTicket:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *     responses:
// //  *       200:
// //  *         description: Theme updated
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id/theme",
// //   authorize("tenant_super_admin", "location_admin"),
// //   upload.fields([
// //     { name: "logo", maxCount: 1 },
// //     { name: "background", maxCount: 1 },
// //     { name: "ads", maxCount: 3 },
// //   ]),
// //   updateDeviceThemeHandler,
// // );

// // export default deviceRouter;

// // // src/routes/v1/device.route.ts
// // import express from "express";
// // import {
// //   listDevicesHandler,
// //   listUnlistedDevicesHandler,
// //   createDeviceHandler,
// //   updateDeviceHandler,
// // } from "../../controllers/device.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const deviceRouter = express.Router();
// // deviceRouter.use(authenticate);

// // /**
// //  * @openapi
// //  * /devices/unlisted:
// //  *   get:
// //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of unregistered devices seen so far
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: Unlisted devices found successfully
// //  *               success: true
// //  *               data:
// //  *                 - macAddress: "02-05-EF-51-18-74"
// //  *                   deviceId: ABCDEF
// //  *                   firstSeen: "2026-08-10T09:12:03.000Z"
// //  *                   lastSeen: "2026-08-10T09:41:17.000Z"
// //  */
// // // IMPORTANT: this must be registered before "/" and any "/:id"-style
// // // routes below - Express matches routes in order, and "/:id" would
// // // otherwise never let "/unlisted" through as a literal path.
// // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   get:
// //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of registered devices
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: Devices found successfully
// //  *               success: true
// //  *               data:
// //  *                 - id: 3f6b2a10-1111-4444-8888-000000000001
// //  *                   name: Card Reader - Front Counter
// //  *                   macAddress: "02-05-EF-51-18-74"
// //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *                   price: "2.50"
// //  *                   status: active
// //  *                   deviceId: ABCDEF
// //  *                   balanceCheckDevice: 0
// //  *                 - id: 7c1e9b40-2222-4444-8888-000000000002
// //  *                   name: Go Karting
// //  *                   macAddress: "C4:D8:D5:20:5D:1E"
// //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *                   price: "449.00"
// //  *                   status: active
// //  *                   deviceId: KART01
// //  *                   balanceCheckDevice: 0
// //  */
// // deviceRouter.get("/", listDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   post:
// //  *     summary: Register a new device - tenant_super_admin or location_admin only
// //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [name, macAddress, locationId, price, deviceId]
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *                 example: Card Reader - Front Counter
// //  *               macAddress:
// //  *                 type: string
// //  *                 example: "02-05-EF-51-18-74"
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *               price:
// //  *                 type: number
// //  *                 example: 2.5
// //  *               deviceId:
// //  *                 type: string
// //  *                 description: Vendor's own device identifier - as sent by the reader itself, not our internal UUID
// //  *                 example: ABCDEF
// //  *               machineNo:
// //  *                 type: string
// //  *                 example: "50"
// //  *               secretKey:
// //  *                 type: string
// //  *                 description: APIKEY used to verify/generate the reader's sign - configured into the device itself via its USB setup tool
// //  *                 example: "9f8e7d6c5b4a3210"
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine, 3=choose-option (Check Balance / Play Game buttons)"
// //  *                 example: 0
// //  *           example:
// //  *             name: Card Reader - Front Counter
// //  *             macAddress: "02-05-EF-51-18-74"
// //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *             price: 2.5
// //  *             deviceId: ABCDEF
// //  *             machineNo: "50"
// //  *             secretKey: "9f8e7d6c5b4a3210"
// //  *             balanceCheckDevice: 0
// //  *     responses:
// //  *       201:
// //  *         description: Device registered
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: Device added successfully
// //  *               success: true
// //  *               data:
// //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// //  *                 name: Card Reader - Front Counter
// //  *                 macAddress: "02-05-EF-51-18-74"
// //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *                 price: "2.50"
// //  *                 status: active
// //  *                 deviceId: ABCDEF
// //  *                 balanceCheckDevice: 0
// //  *       400:
// //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: deviceId "ABCDEF" is already registered to another device
// //  *               success: false
// //  *       403:
// //  *         description: Not authorized (cashiers cannot add devices)
// //  */
// // deviceRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   createDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   patch:
// //  *     summary: Update a device's price, status, or reader-protocol config
// //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *         example: 3f6b2a10-1111-4444-8888-000000000001
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *               price:
// //  *                 type: number
// //  *               status:
// //  *                 type: string
// //  *                 enum: [active, inactive]
// //  *               machineNo:
// //  *                 type: string
// //  *               secretKey:
// //  *                 type: string
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *           example:
// //  *             price: 3.0
// //  *             balanceCheckDevice: 1
// //  *     responses:
// //  *       200:
// //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: Device updated successfully
// //  *               success: true
// //  *               data:
// //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// //  *                 name: Card Reader - Front Counter
// //  *                 macAddress: "02-05-EF-51-18-74"
// //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *                 price: "3.00"
// //  *                 status: active
// //  *                 deviceId: ABCDEF
// //  *                 balanceCheckDevice: 1
// //  *       403:
// //  *         description: Not authorized (cashiers cannot update devices)
// //  *       404:
// //  *         description: Device not found
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: Device not found
// //  *               success: false
// //  */
// // deviceRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   updateDeviceHandler,
// // );

// // export default deviceRouter;

// // src/routes/v1/device.route.ts
// import express from "express";
// import { requirePermission } from "../../middlewares/requirePermission.middleware";
// import multer from "multer";
// import {
//   listDevicesHandler,
//   listUnlistedDevicesHandler,
//   createDeviceHandler,
//   updateDeviceHandler,
//   deleteDeviceHandler,
//   updateDeviceThemeHandler,
//   rebootDeviceHandler,
//   cancelDeviceRebootHandler,
// } from "../../controllers/device.controller";
// // NEW - Phase 2 of per-device ticket/gift stock tracking: load stock
// // into a device from the central inventory, and read back what's
// // currently loaded.
// import {
//   loadDeviceStockHandler,
//   getDeviceStockHandler,
//   getLowStockDevicesHandler,
// } from "../../controllers/devicestock.controller";
// import { validateRequestBody } from "../../validators";
// import { loadDeviceStockSchema } from "../../dto/deviceStock.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const deviceRouter = express.Router();
// deviceRouter.use(authenticate);

// const upload = multer({ storage: multer.memoryStorage() });

// /**
//  * @openapi
//  * /devices/unlisted:
//  *   get:
//  *     summary: Devices seen calling the reader-gateway that aren't registered yet
//  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: List of unregistered devices seen so far
//  */
// // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // Express matches routes in order, and "/:id" would otherwise never
// // let "/unlisted" through as a literal path.
// deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// /**
//  * @openapi
//  * /devices/low-stock:
//  *   get:
//  *     summary: Every device currently low on / out of loaded ticket or gift stock (Phase 4)
//  *     description: Only devices that ARE currently at or below their own reorder_level show up here - a device with plenty of stock, or one nobody has ever loaded stock into, is simply absent from this list. Branch-scoped - tenant_super_admin sees every branch, location_admin only their own. Same data eod.service.ts's deviceStockAlerts section reuses, so this endpoint and the EOD report can never disagree.
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: Array of low/out-of-stock device+item rows, sorted lowest quantity first
//  */
// // Same reasoning as "/unlisted" just above - registered here, before
// // any "/:id"-style route, so Express never tries to match "low-stock"
// // as a device id.
// // FIXED - the frontend's own CashierPOS.jsx dashboard renders a
// // "device stock running low" banner driven directly by this endpoint
// // (useLowStockDevices(), see the "NEW - device ticket/gift stock
// // running low" block there), built specifically so a cashier sees it
// // without leaving the till. But this route only authorized
// // tenant_super_admin/location_admin, so every cashier's dashboard was
// // 403'ing on this GET the moment it loaded - the restriction and the
// // UI that depends on it had drifted out of sync. Added "cashier" here
// // (read-only GET, nothing is ever written through this route) so the
// // dashboard call succeeds the way it was always meant to.
// deviceRouter.get(
//   "/low-stock",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getLowStockDevicesHandler,
// );

// /**
//  * @openapi
//  * /devices:
//  *   get:
//  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: List of registered devices
//  */
// deviceRouter.get("/", listDevicesHandler);

// /**
//  * @openapi
//  * /devices:
//  *   post:
//  *     summary: Register a new device - tenant_super_admin or location_admin only
//  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [name, macAddress, locationId, price, deviceId]
//  *             properties:
//  *               name:
//  *                 type: string
//  *                 example: Card Reader - Front Counter
//  *               macAddress:
//  *                 type: string
//  *                 example: "02-05-EF-51-18-74"
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *               price:
//  *                 type: number
//  *                 example: 2.5
//  *               deviceId:
//  *                 type: string
//  *                 example: ABCDEF
//  *               machineNo:
//  *                 type: string
//  *                 example: "50"
//  *               secretKey:
//  *                 type: string
//  *                 example: "9f8e7d6c5b4a3210"
//  *               balanceCheckDevice:
//  *                 type: integer
//  *                 enum: [0, 1, 2, 3]
//  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
//  *                 example: 0
//  *               ticketType:
//  *                 type: integer
//  *                 enum: [0, 1, 2]
//  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
//  *                 example: 1
//  *               dbpInterval:
//  *                 type: integer
//  *                 description: Seconds between the reader's own GET_BPARAM polls
//  *                 example: 60
//  *               numberOfPulses:
//  *                 type: integer
//  *                 example: 1
//  *     responses:
//  *       201:
//  *         description: Device registered
//  *       400:
//  *         description: You can only add devices to your own branch, or this deviceId is already registered
//  *       403:
//  *         description: Not authorized (cashiers cannot add devices)
//  */
// deviceRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("devices.manage"),
//   createDeviceHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}:
//  *   patch:
//  *     summary: Update a device's price, status, or reader-protocol config
//  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
//  *     tags: [Devices]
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
//  *               price:
//  *                 type: number
//  *               status:
//  *                 type: string
//  *                 enum: [active, inactive]
//  *               machineNo:
//  *                 type: string
//  *               secretKey:
//  *                 type: string
//  *               balanceCheckDevice:
//  *                 type: integer
//  *                 enum: [0, 1, 2, 3]
//  *               ticketType:
//  *                 type: integer
//  *                 enum: [0, 1, 2]
//  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
//  *               dbpInterval:
//  *                 type: integer
//  *               numberOfPulses:
//  *                 type: integer
//  *     responses:
//  *       200:
//  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
//  *       403:
//  *         description: Not authorized (cashiers cannot update devices)
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.patch(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("devices.manage"),
//   updateDeviceHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}:
//  *   delete:
//  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
//  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
//  *     tags: [Devices]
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
//  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
//  *       400:
//  *         description: This device has play/ticket history and can't be deleted - disable it instead
//  *       403:
//  *         description: Not authorized (cashiers cannot delete devices)
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.delete(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("devices.manage"),
//   deleteDeviceHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}/theme:
//  *   patch:
//  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
//  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
//  *     tags: [Devices]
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
//  *         multipart/form-data:
//  *           schema:
//  *             type: object
//  *             properties:
//  *               logo:
//  *                 type: string
//  *                 format: binary
//  *                 description: Recommended 200x200px, under 65KB
//  *               background:
//  *                 type: string
//  *                 format: binary
//  *                 description: Must be 480x800px, under 100KB
//  *               ads:
//  *                 type: array
//  *                 items:
//  *                   type: string
//  *                   format: binary
//  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
//  *               frontColor:
//  *                 type: string
//  *                 example: "#FFFFFF"
//  *               idleAdState:
//  *                 type: integer
//  *                 enum: [0, 1]
//  *               idleAdInterval:
//  *                 type: integer
//  *                 example: 3
//  *               soundCoin:
//  *                 type: integer
//  *                 enum: [0, 1]
//  *               soundTicket:
//  *                 type: integer
//  *                 enum: [0, 1]
//  *     responses:
//  *       200:
//  *         description: Theme updated
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.patch(
//   "/:id/theme",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("devices.manage"),
//   upload.fields([
//     { name: "logo", maxCount: 1 },
//     { name: "background", maxCount: 1 },
//     { name: "ads", maxCount: 3 },
//   ]),
//   updateDeviceThemeHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}/stock:
//  *   get:
//  *     summary: Current ticket/gift stock loaded into this device
//  *     description: Only items that have EVER been loaded into this device show up here - a device nobody has loaded stock into simply has an empty list, which is the normal/expected state for most game machines (this feature is opt-in per device).
//  *     tags: [Devices]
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
//  *         description: Array of this device's own stock rows, each with low_stock/out_of_stock flags
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.get(
//   "/:id/stock",
//   // FIXED - this was tenant_super_admin/location_admin only, so a
//   // cashier's GET request here always 403'd. The frontend's per-card
//   // DeviceStockBadges on the Devices page treated that error exactly
//   // like genuinely-empty stock, so every device showed "No
//   // ticket/gift stock loaded" to a cashier regardless of the truth.
//   // Cashiers only ever READ this (loading stock and the low-stock
//   // alert list below both stay admin-only, unchanged), so giving them
//   // real-count visibility here carries no extra risk.
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getDeviceStockHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}/stock:
//  *   post:
//  *     summary: Load tickets/gifts into this device from the branch's central inventory
//  *     description: Atomically deducts `quantity` from the central InventoryItem's stock_qty and adds it to this device's own running balance. Fails with 400 if the central item doesn't have enough stock, or if the item belongs to a different branch than this device.
//  *     tags: [Devices]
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
//  *             required: [itemId, quantity]
//  *             properties:
//  *               itemId:
//  *                 type: string
//  *                 format: uuid
//  *                 description: The central inventory item being loaded (tickets, a specific gift SKU, ...)
//  *               quantity:
//  *                 type: integer
//  *                 example: 5000
//  *               reorderLevel:
//  *                 type: integer
//  *                 description: Optional - this device's own low-stock threshold for this item (default 20)
//  *     responses:
//  *       201:
//  *         description: Stock loaded - returns the updated device stock row, the central item's new stock_qty, and the movement recorded
//  *       400:
//  *         description: Not enough central stock, or item belongs to a different branch
//  *       404:
//  *         description: Device or inventory item not found
//  */
// deviceRouter.post(
//   "/:id/stock",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("devices.manage"),
//   validateRequestBody(loadDeviceStockSchema),
//   loadDeviceStockHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}/reboot:
//  *   post:
//  *     summary: Ask a card reader to restart itself (vendor Ver24 GET_BPARAM "reboot")
//  *     description: Pull-based - this sets a flag and the reader gets reboot=1 on its next GET_BPARAM poll (within its DBPInterval, default 60s). The flag clears itself when the reader's start-up DEV_INFO arrives, and expires after 15 minutes if the reader never restarts.
//  *     tags: [Devices]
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
//  *         description: Reboot requested
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.post(
//   "/:id/reboot",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("devices.manage"),
//   rebootDeviceHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}/reboot:
//  *   delete:
//  *     summary: Cancel a pending reader reboot request
//  *     tags: [Devices]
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
//  *         description: Reboot request cancelled
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.delete(
//   "/:id/reboot",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("devices.manage"),
//   cancelDeviceRebootHandler,
// );

// export default deviceRouter;

// // // src/routes/v1/device.route.ts
// // import express from "express";
// // import multer from "multer";
// // import {
// //   listDevicesHandler,
// //   listUnlistedDevicesHandler,
// //   createDeviceHandler,
// //   updateDeviceHandler,
// //   deleteDeviceHandler,
// //   updateDeviceThemeHandler,
// // } from "../../controllers/device.controller";
// // // NEW - Phase 2 of per-device ticket/gift stock tracking: load stock
// // // into a device from the central inventory, and read back what's
// // // currently loaded.
// // import {
// //   loadDeviceStockHandler,
// //   getDeviceStockHandler,
// //   getLowStockDevicesHandler,
// // } from "../../controllers/devicestock.controller";
// // import { validateRequestBody } from "../../validators";
// // import { loadDeviceStockSchema } from "../../dto/deviceStock.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const deviceRouter = express.Router();
// // deviceRouter.use(authenticate);

// // const upload = multer({ storage: multer.memoryStorage() });

// // /**
// //  * @openapi
// //  * /devices/unlisted:
// //  *   get:
// //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of unregistered devices seen so far
// //  */
// // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // Express matches routes in order, and "/:id" would otherwise never
// // // let "/unlisted" through as a literal path.
// // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices/low-stock:
// //  *   get:
// //  *     summary: Every device currently low on / out of loaded ticket or gift stock (Phase 4)
// //  *     description: Only devices that ARE currently at or below their own reorder_level show up here - a device with plenty of stock, or one nobody has ever loaded stock into, is simply absent from this list. Branch-scoped - tenant_super_admin sees every branch, location_admin only their own. Same data eod.service.ts's deviceStockAlerts section reuses, so this endpoint and the EOD report can never disagree.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: Array of low/out-of-stock device+item rows, sorted lowest quantity first
// //  */
// // // Same reasoning as "/unlisted" just above - registered here, before
// // // any "/:id"-style route, so Express never tries to match "low-stock"
// // // as a device id.
// // // FIXED - the frontend's own CashierPOS.jsx dashboard renders a
// // // "device stock running low" banner driven directly by this endpoint
// // // (useLowStockDevices(), see the "NEW - device ticket/gift stock
// // // running low" block there), built specifically so a cashier sees it
// // // without leaving the till. But this route only authorized
// // // tenant_super_admin/location_admin, so every cashier's dashboard was
// // // 403'ing on this GET the moment it loaded - the restriction and the
// // // UI that depends on it had drifted out of sync. Added "cashier" here
// // // (read-only GET, nothing is ever written through this route) so the
// // // dashboard call succeeds the way it was always meant to.
// // deviceRouter.get(
// //   "/low-stock",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getLowStockDevicesHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices:
// //  *   get:
// //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of registered devices
// //  */
// // deviceRouter.get("/", listDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   post:
// //  *     summary: Register a new device - tenant_super_admin or location_admin only
// //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [name, macAddress, locationId, price, deviceId]
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *                 example: Card Reader - Front Counter
// //  *               macAddress:
// //  *                 type: string
// //  *                 example: "02-05-EF-51-18-74"
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               price:
// //  *                 type: number
// //  *                 example: 2.5
// //  *               deviceId:
// //  *                 type: string
// //  *                 example: ABCDEF
// //  *               machineNo:
// //  *                 type: string
// //  *                 example: "50"
// //  *               secretKey:
// //  *                 type: string
// //  *                 example: "9f8e7d6c5b4a3210"
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// //  *                 example: 0
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *                 example: 1
// //  *               dbpInterval:
// //  *                 type: integer
// //  *                 description: Seconds between the reader's own GET_BPARAM polls
// //  *                 example: 60
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *                 example: 1
// //  *     responses:
// //  *       201:
// //  *         description: Device registered
// //  *       400:
// //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// //  *       403:
// //  *         description: Not authorized (cashiers cannot add devices)
// //  */
// // deviceRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   createDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   patch:
// //  *     summary: Update a device's price, status, or reader-protocol config
// //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// //  *     tags: [Devices]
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
// //  *               name:
// //  *                 type: string
// //  *               price:
// //  *                 type: number
// //  *               status:
// //  *                 type: string
// //  *                 enum: [active, inactive]
// //  *               machineNo:
// //  *                 type: string
// //  *               secretKey:
// //  *                 type: string
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *               dbpInterval:
// //  *                 type: integer
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *     responses:
// //  *       200:
// //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// //  *       403:
// //  *         description: Not authorized (cashiers cannot update devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   updateDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   delete:
// //  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
// //  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
// //  *     tags: [Devices]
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
// //  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
// //  *       400:
// //  *         description: This device has play/ticket history and can't be deleted - disable it instead
// //  *       403:
// //  *         description: Not authorized (cashiers cannot delete devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.delete(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   deleteDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/theme:
// //  *   patch:
// //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// //  *     tags: [Devices]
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
// //  *         multipart/form-data:
// //  *           schema:
// //  *             type: object
// //  *             properties:
// //  *               logo:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Recommended 200x200px, under 65KB
// //  *               background:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Must be 480x800px, under 100KB
// //  *               ads:
// //  *                 type: array
// //  *                 items:
// //  *                   type: string
// //  *                   format: binary
// //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// //  *               frontColor:
// //  *                 type: string
// //  *                 example: "#FFFFFF"
// //  *               idleAdState:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               idleAdInterval:
// //  *                 type: integer
// //  *                 example: 3
// //  *               soundCoin:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               soundTicket:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *     responses:
// //  *       200:
// //  *         description: Theme updated
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id/theme",
// //   authorize("tenant_super_admin", "location_admin"),
// //   upload.fields([
// //     { name: "logo", maxCount: 1 },
// //     { name: "background", maxCount: 1 },
// //     { name: "ads", maxCount: 3 },
// //   ]),
// //   updateDeviceThemeHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/stock:
// //  *   get:
// //  *     summary: Current ticket/gift stock loaded into this device
// //  *     description: Only items that have EVER been loaded into this device show up here - a device nobody has loaded stock into simply has an empty list, which is the normal/expected state for most game machines (this feature is opt-in per device).
// //  *     tags: [Devices]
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
// //  *         description: Array of this device's own stock rows, each with low_stock/out_of_stock flags
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.get(
// //   "/:id/stock",
// //   // FIXED - this was tenant_super_admin/location_admin only, so a
// //   // cashier's GET request here always 403'd. The frontend's per-card
// //   // DeviceStockBadges on the Devices page treated that error exactly
// //   // like genuinely-empty stock, so every device showed "No
// //   // ticket/gift stock loaded" to a cashier regardless of the truth.
// //   // Cashiers only ever READ this (loading stock and the low-stock
// //   // alert list below both stay admin-only, unchanged), so giving them
// //   // real-count visibility here carries no extra risk.
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getDeviceStockHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/stock:
// //  *   post:
// //  *     summary: Load tickets/gifts into this device from the branch's central inventory
// //  *     description: Atomically deducts `quantity` from the central InventoryItem's stock_qty and adds it to this device's own running balance. Fails with 400 if the central item doesn't have enough stock, or if the item belongs to a different branch than this device.
// //  *     tags: [Devices]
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
// //  *             required: [itemId, quantity]
// //  *             properties:
// //  *               itemId:
// //  *                 type: string
// //  *                 format: uuid
// //  *                 description: The central inventory item being loaded (tickets, a specific gift SKU, ...)
// //  *               quantity:
// //  *                 type: integer
// //  *                 example: 5000
// //  *               reorderLevel:
// //  *                 type: integer
// //  *                 description: Optional - this device's own low-stock threshold for this item (default 20)
// //  *     responses:
// //  *       201:
// //  *         description: Stock loaded - returns the updated device stock row, the central item's new stock_qty, and the movement recorded
// //  *       400:
// //  *         description: Not enough central stock, or item belongs to a different branch
// //  *       404:
// //  *         description: Device or inventory item not found
// //  */
// // deviceRouter.post(
// //   "/:id/stock",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(loadDeviceStockSchema),
// //   loadDeviceStockHandler,
// // );

// // export default deviceRouter;

// // // // src/routes/v1/device.route.ts
// // // import express from "express";
// // // import multer from "multer";
// // // import {
// // //   listDevicesHandler,
// // //   listUnlistedDevicesHandler,
// // //   createDeviceHandler,
// // //   updateDeviceHandler,
// // //   deleteDeviceHandler,
// // //   updateDeviceThemeHandler,
// // // } from "../../controllers/device.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const deviceRouter = express.Router();
// // // deviceRouter.use(authenticate);

// // // const upload = multer({ storage: multer.memoryStorage() });

// // // /**
// // //  * @openapi
// // //  * /devices/unlisted:
// // //  *   get:
// // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of unregistered devices seen so far
// // //  */
// // // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // // Express matches routes in order, and "/:id" would otherwise never
// // // // let "/unlisted" through as a literal path.
// // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   get:
// // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of registered devices
// // //  */
// // // deviceRouter.get("/", listDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   post:
// // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [name, macAddress, locationId, price, deviceId]
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *                 example: Card Reader - Front Counter
// // //  *               macAddress:
// // //  *                 type: string
// // //  *                 example: "02-05-EF-51-18-74"
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               price:
// // //  *                 type: number
// // //  *                 example: 2.5
// // //  *               deviceId:
// // //  *                 type: string
// // //  *                 example: ABCDEF
// // //  *               machineNo:
// // //  *                 type: string
// // //  *                 example: "50"
// // //  *               secretKey:
// // //  *                 type: string
// // //  *                 example: "9f8e7d6c5b4a3210"
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// // //  *                 example: 0
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2]
// // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // //  *                 example: 1
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *                 description: Seconds between the reader's own GET_BPARAM polls
// // //  *                 example: 60
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *                 example: 1
// // //  *     responses:
// // //  *       201:
// // //  *         description: Device registered
// // //  *       400:
// // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot add devices)
// // //  */
// // // deviceRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   createDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   patch:
// // //  *     summary: Update a device's price, status, or reader-protocol config
// // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // //  *     tags: [Devices]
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
// // //  *               name:
// // //  *                 type: string
// // //  *               price:
// // //  *                 type: number
// // //  *               status:
// // //  *                 type: string
// // //  *                 enum: [active, inactive]
// // //  *               machineNo:
// // //  *                 type: string
// // //  *               secretKey:
// // //  *                 type: string
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2]
// // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *     responses:
// // //  *       200:
// // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot update devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   updateDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   delete:
// // //  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
// // //  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
// // //  *     tags: [Devices]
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
// // //  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
// // //  *       400:
// // //  *         description: This device has play/ticket history and can't be deleted - disable it instead
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot delete devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.delete(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   deleteDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}/theme:
// // //  *   patch:
// // //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// // //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// // //  *     tags: [Devices]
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
// // //  *         multipart/form-data:
// // //  *           schema:
// // //  *             type: object
// // //  *             properties:
// // //  *               logo:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Recommended 200x200px, under 65KB
// // //  *               background:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Must be 480x800px, under 100KB
// // //  *               ads:
// // //  *                 type: array
// // //  *                 items:
// // //  *                   type: string
// // //  *                   format: binary
// // //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// // //  *               frontColor:
// // //  *                 type: string
// // //  *                 example: "#FFFFFF"
// // //  *               idleAdState:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               idleAdInterval:
// // //  *                 type: integer
// // //  *                 example: 3
// // //  *               soundCoin:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               soundTicket:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *     responses:
// // //  *       200:
// // //  *         description: Theme updated
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id/theme",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   upload.fields([
// // //     { name: "logo", maxCount: 1 },
// // //     { name: "background", maxCount: 1 },
// // //     { name: "ads", maxCount: 3 },
// // //   ]),
// // //   updateDeviceThemeHandler,
// // // );

// // // /**
// // // // src/routes/v1/device.route.ts
// // // import express from "express";
// // // import multer from "multer";
// // // import {
// // //   listDevicesHandler,
// // //   listUnlistedDevicesHandler,
// // //   createDeviceHandler,
// // //   updateDeviceHandler,
// // //   deleteDeviceHandler,
// // //   updateDeviceThemeHandler,
// // // } from "../../controllers/device.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const deviceRouter = express.Router();
// // // deviceRouter.use(authenticate);

// // // const upload = multer({ storage: multer.memoryStorage() });

// // // /**
// // //  * @openapi
// // //  * /devices/unlisted:
// // //  *   get:
// // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of unregistered devices seen so far
// // //  */
// // // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // // Express matches routes in order, and "/:id" would otherwise never
// // // // let "/unlisted" through as a literal path.
// // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   get:
// // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of registered devices
// // //  */
// // // deviceRouter.get("/", listDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   post:
// // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [name, macAddress, locationId, price, deviceId]
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *                 example: Card Reader - Front Counter
// // //  *               macAddress:
// // //  *                 type: string
// // //  *                 example: "02-05-EF-51-18-74"
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               price:
// // //  *                 type: number
// // //  *                 example: 2.5
// // //  *               deviceId:
// // //  *                 type: string
// // //  *                 example: ABCDEF
// // //  *               machineNo:
// // //  *                 type: string
// // //  *                 example: "50"
// // //  *               secretKey:
// // //  *                 type: string
// // //  *                 example: "9f8e7d6c5b4a3210"
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// // //  *                 example: 0
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2]
// // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // //  *                 example: 1
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *                 description: Seconds between the reader's own GET_BPARAM polls
// // //  *                 example: 60
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *                 example: 1
// // //  *     responses:
// // //  *       201:
// // //  *         description: Device registered
// // //  *       400:
// // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot add devices)
// // //  */
// // // deviceRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   createDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   patch:
// // //  *     summary: Update a device's price, status, or reader-protocol config
// // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // //  *     tags: [Devices]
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
// // //  *               name:
// // //  *                 type: string
// // //  *               price:
// // //  *                 type: number
// // //  *               status:
// // //  *                 type: string
// // //  *                 enum: [active, inactive]
// // //  *               machineNo:
// // //  *                 type: string
// // //  *               secretKey:
// // //  *                 type: string
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2]
// // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *     responses:
// // //  *       200:
// // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot update devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   updateDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   delete:
// // //  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
// // //  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
// // //  *     tags: [Devices]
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
// // //  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
// // //  *       400:
// // //  *         description: This device has play/ticket history and can't be deleted - disable it instead
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot delete devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.delete(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   deleteDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}/theme:
// // //  *   patch:
// // //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// // //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// // //  *     tags: [Devices]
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
// // //  *         multipart/form-data:
// // //  *           schema:
// // //  *             type: object
// // //  *             properties:
// // //  *               logo:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Recommended 200x200px, under 65KB
// // //  *               background:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Must be 480x800px, under 100KB
// // //  *               ads:
// // //  *                 type: array
// // //  *                 items:
// // //  *                   type: string
// // //  *                   format: binary
// // //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// // //  *               frontColor:
// // //  *                 type: string
// // //  *                 example: "#FFFFFF"
// // //  *               idleAdState:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               idleAdInterval:
// // //  *                 type: integer
// // //  *                 example: 3
// // //  *               soundCoin:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               soundTicket:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *     responses:
// // //  *       200:
// // //  *         description: Theme updated
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id/theme",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   upload.fields([
// // //     { name: "logo", maxCount: 1 },
// // //     { name: "background", maxCount: 1 },
// // //     { name: "ads", maxCount: 3 },
// // //   ]),
// // //   updateDeviceThemeHandler,
// // // );

// // // export default deviceRouter;

// // // // // // src/routes/v1/device.route.ts
// // // // // import express from "express";
// // // // // import {
// // // // //   listDevicesHandler,
// // // // //   listUnlistedDevicesHandler,
// // // // //   createDeviceHandler,
// // // // //   updateDeviceHandler,
// // // // // } from "../../controllers/device.controller";
// // // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // // import { authorize } from "../../middlewares/authorize.middleware";

// // // // // const deviceRouter = express.Router();
// // // // // deviceRouter.use(authenticate);

// // // // // /**
// // // // //  * @openapi
// // // // //  * /devices/unlisted:
// // // // //  *   get:
// // // // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // // // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // // // //  *     tags: [Devices]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     responses:
// // // // //  *       200:
// // // // //  *         description: List of unregistered devices seen so far
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: Unlisted devices found successfully
// // // // //  *               success: true
// // // // //  *               data:
// // // // //  *                 - macAddress: "02-05-EF-51-18-74"
// // // // //  *                   deviceId: ABCDEF
// // // // //  *                   firstSeen: "2026-08-10T09:12:03.000Z"
// // // // //  *                   lastSeen: "2026-08-10T09:41:17.000Z"
// // // // //  */
// // // // // // IMPORTANT: this must be registered before "/" and any "/:id"-style
// // // // // // routes below - Express matches routes in order, and "/:id" would
// // // // // // otherwise never let "/unlisted" through as a literal path.
// // // // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // // // /**
// // // // //  * @openapi
// // // // //  * /devices:
// // // // //  *   get:
// // // // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // // // //  *     tags: [Devices]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     responses:
// // // // //  *       200:
// // // // //  *         description: List of registered devices
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: Devices found successfully
// // // // //  *               success: true
// // // // //  *               data:
// // // // //  *                 - id: 3f6b2a10-1111-4444-8888-000000000001
// // // // //  *                   name: Card Reader - Front Counter
// // // // //  *                   macAddress: "02-05-EF-51-18-74"
// // // // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *                   price: "2.50"
// // // // //  *                   status: active
// // // // //  *                   deviceId: ABCDEF
// // // // //  *                   balanceCheckDevice: 0
// // // // //  *                 - id: 7c1e9b40-2222-4444-8888-000000000002
// // // // //  *                   name: Go Karting
// // // // //  *                   macAddress: "C4:D8:D5:20:5D:1E"
// // // // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *                   price: "449.00"
// // // // //  *                   status: active
// // // // //  *                   deviceId: KART01
// // // // //  *                   balanceCheckDevice: 0
// // // // //  */
// // // // // deviceRouter.get("/", listDevicesHandler);

// // // // // /**
// // // // //  * @openapi
// // // // //  * /devices:
// // // // //  *   post:
// // // // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // // // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // // // //  *     tags: [Devices]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     requestBody:
// // // // //  *       required: true
// // // // //  *       content:
// // // // //  *         application/json:
// // // // //  *           schema:
// // // // //  *             type: object
// // // // //  *             required: [name, macAddress, locationId, price, deviceId]
// // // // //  *             properties:
// // // // //  *               name:
// // // // //  *                 type: string
// // // // //  *                 example: Card Reader - Front Counter
// // // // //  *               macAddress:
// // // // //  *                 type: string
// // // // //  *                 example: "02-05-EF-51-18-74"
// // // // //  *               locationId:
// // // // //  *                 type: string
// // // // //  *                 format: uuid
// // // // //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *               price:
// // // // //  *                 type: number
// // // // //  *                 example: 2.5
// // // // //  *               deviceId:
// // // // //  *                 type: string
// // // // //  *                 description: Vendor's own device identifier - as sent by the reader itself, not our internal UUID
// // // // //  *                 example: ABCDEF
// // // // //  *               machineNo:
// // // // //  *                 type: string
// // // // //  *                 example: "50"
// // // // //  *               secretKey:
// // // // //  *                 type: string
// // // // //  *                 description: APIKEY used to verify/generate the reader's sign - configured into the device itself via its USB setup tool
// // // // //  *                 example: "9f8e7d6c5b4a3210"
// // // // //  *               balanceCheckDevice:
// // // // //  *                 type: integer
// // // // //  *                 enum: [0, 1, 2, 3]
// // // // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine, 3=choose-option (Check Balance / Play Game buttons)"
// // // // //  *                 example: 0
// // // // //  *           example:
// // // // //  *             name: Card Reader - Front Counter
// // // // //  *             macAddress: "02-05-EF-51-18-74"
// // // // //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *             price: 2.5
// // // // //  *             deviceId: ABCDEF
// // // // //  *             machineNo: "50"
// // // // //  *             secretKey: "9f8e7d6c5b4a3210"
// // // // //  *             balanceCheckDevice: 0
// // // // //  *     responses:
// // // // //  *       201:
// // // // //  *         description: Device registered
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: Device added successfully
// // // // //  *               success: true
// // // // //  *               data:
// // // // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // // // //  *                 name: Card Reader - Front Counter
// // // // //  *                 macAddress: "02-05-EF-51-18-74"
// // // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *                 price: "2.50"
// // // // //  *                 status: active
// // // // //  *                 deviceId: ABCDEF
// // // // //  *                 balanceCheckDevice: 0
// // // // //  *       400:
// // // // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: deviceId "ABCDEF" is already registered to another device
// // // // //  *               success: false
// // // // //  *       403:
// // // // //  *         description: Not authorized (cashiers cannot add devices)
// // // // //  */
// // // // // deviceRouter.post(
// // // // //   "/",
// // // // //   authorize("tenant_super_admin", "location_admin"),
// // // // //   createDeviceHandler,
// // // // // );

// // // // // /**
// // // // //  * @openapi
// // // // //  * /devices/{id}:
// // // // //  *   patch:
// // // // //  *     summary: Update a device's price, status, or reader-protocol config
// // // // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // // // //  *     tags: [Devices]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     parameters:
// // // // //  *       - in: path
// // // // //  *         name: id
// // // // //  *         required: true
// // // // //  *         schema:
// // // // //  *           type: string
// // // // //  *           format: uuid
// // // // //  *         example: 3f6b2a10-1111-4444-8888-000000000001
// // // // //  *     requestBody:
// // // // //  *       required: true
// // // // //  *       content:
// // // // //  *         application/json:
// // // // //  *           schema:
// // // // //  *             type: object
// // // // //  *             properties:
// // // // //  *               name:
// // // // //  *                 type: string
// // // // //  *               price:
// // // // //  *                 type: number
// // // // //  *               status:
// // // // //  *                 type: string
// // // // //  *                 enum: [active, inactive]
// // // // //  *               machineNo:
// // // // //  *                 type: string
// // // // //  *               secretKey:
// // // // //  *                 type: string
// // // // //  *               balanceCheckDevice:
// // // // //  *                 type: integer
// // // // //  *                 enum: [0, 1, 2, 3]
// // // // //  *           example:
// // // // //  *             price: 3.0
// // // // //  *             balanceCheckDevice: 1
// // // // //  *     responses:
// // // // //  *       200:
// // // // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: Device updated successfully
// // // // //  *               success: true
// // // // //  *               data:
// // // // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // // // //  *                 name: Card Reader - Front Counter
// // // // //  *                 macAddress: "02-05-EF-51-18-74"
// // // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *                 price: "3.00"
// // // // //  *                 status: active
// // // // //  *                 deviceId: ABCDEF
// // // // //  *                 balanceCheckDevice: 1
// // // // //  *       403:
// // // // //  *         description: Not authorized (cashiers cannot update devices)
// // // // //  *       404:
// // // // //  *         description: Device not found
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: Device not found
// // // // //  *               success: false
// // // // //  */
// // // // // deviceRouter.patch(
// // // // //   "/:id",
// // // // //   authorize("tenant_super_admin", "location_admin"),
// // // // //   updateDeviceHandler,
// // // // // );

// // // // // export default deviceRouter;

// // // // // src/routes/v1/device.route.ts
// // // // import express from "express";
// // // // import multer from "multer";
// // // // import {
// // // //   listDevicesHandler,
// // // //   listUnlistedDevicesHandler,
// // // //   createDeviceHandler,
// // // //   updateDeviceHandler,
// // // //   updateDeviceThemeHandler,
// // // // } from "../../controllers/device.controller";
// // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // import { authorize } from "../../middlewares/authorize.middleware";

// // // // const deviceRouter = express.Router();
// // // // deviceRouter.use(authenticate);

// // // // const upload = multer({ storage: multer.memoryStorage() });

// // // // /**
// // // //  * @openapi
// // // //  * /devices/unlisted:
// // // //  *   get:
// // // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of unregistered devices seen so far
// // // //  */
// // // // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // // // Express matches routes in order, and "/:id" would otherwise never
// // // // // let "/unlisted" through as a literal path.
// // // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   get:
// // // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of registered devices
// // // //  */
// // // // deviceRouter.get("/", listDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   post:
// // // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             required: [name, macAddress, locationId, price, deviceId]
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *                 example: Card Reader - Front Counter
// // // //  *               macAddress:
// // // //  *                 type: string
// // // //  *                 example: "02-05-EF-51-18-74"
// // // //  *               locationId:
// // // //  *                 type: string
// // // //  *                 format: uuid
// // // //  *               price:
// // // //  *                 type: number
// // // //  *                 example: 2.5
// // // //  *               deviceId:
// // // //  *                 type: string
// // // //  *                 example: ABCDEF
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *                 example: "50"
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *                 example: "9f8e7d6c5b4a3210"
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// // // //  *                 example: 0
// // // //  *               ticketType:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1]
// // // //  *                 description: "0=E-ticket, 1=Physical ticket"
// // // //  *                 example: 1
// // // //  *               dbpInterval:
// // // //  *                 type: integer
// // // //  *                 description: Seconds between the reader's own GET_BPARAM polls
// // // //  *                 example: 60
// // // //  *               numberOfPulses:
// // // //  *                 type: integer
// // // //  *                 example: 1
// // // //  *     responses:
// // // //  *       201:
// // // //  *         description: Device registered
// // // //  *       400:
// // // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot add devices)
// // // //  */
// // // // deviceRouter.post(
// // // //   "/",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   createDeviceHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /devices/{id}:
// // // //  *   patch:
// // // //  *     summary: Update a device's price, status, or reader-protocol config
// // // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // // //  *     tags: [Devices]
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
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *               price:
// // // //  *                 type: number
// // // //  *               status:
// // // //  *                 type: string
// // // //  *                 enum: [active, inactive]
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *               ticketType:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1]
// // // //  *               dbpInterval:
// // // //  *                 type: integer
// // // //  *               numberOfPulses:
// // // //  *                 type: integer
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot update devices)
// // // //  *       404:
// // // //  *         description: Device not found
// // // //  */
// // // // deviceRouter.patch(
// // // //   "/:id",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   updateDeviceHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /devices/{id}/theme:
// // // //  *   patch:
// // // //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// // // //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// // // //  *     tags: [Devices]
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
// // // //  *         multipart/form-data:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             properties:
// // // //  *               logo:
// // // //  *                 type: string
// // // //  *                 format: binary
// // // //  *                 description: Recommended 200x200px, under 65KB
// // // //  *               background:
// // // //  *                 type: string
// // // //  *                 format: binary
// // // //  *                 description: Must be 480x800px, under 100KB
// // // //  *               ads:
// // // //  *                 type: array
// // // //  *                 items:
// // // //  *                   type: string
// // // //  *                   format: binary
// // // //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// // // //  *               frontColor:
// // // //  *                 type: string
// // // //  *                 example: "#FFFFFF"
// // // //  *               idleAdState:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1]
// // // //  *               idleAdInterval:
// // // //  *                 type: integer
// // // //  *                 example: 3
// // // //  *               soundCoin:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1]
// // // //  *               soundTicket:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1]
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Theme updated
// // // //  *       404:
// // // //  *         description: Device not found
// // // //  */
// // // // deviceRouter.patch(
// // // //   "/:id/theme",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   upload.fields([
// // // //     { name: "logo", maxCount: 1 },
// // // //     { name: "background", maxCount: 1 },
// // // //     { name: "ads", maxCount: 3 },
// // // //   ]),
// // // //   updateDeviceThemeHandler,
// // // // );

// // // // export default deviceRouter;

// // // // // src/routes/v1/device.route.ts
// // // // import express from "express";
// // // // import {
// // // //   listDevicesHandler,
// // // //   listUnlistedDevicesHandler,
// // // //   createDeviceHandler,
// // // //   updateDeviceHandler,
// // // // } from "../../controllers/device.controller";
// // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // import { authorize } from "../../middlewares/authorize.middleware";

// // // // const deviceRouter = express.Router();
// // // // deviceRouter.use(authenticate);

// // // // /**
// // // //  * @openapi
// // // //  * /devices/unlisted:
// // // //  *   get:
// // // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of unregistered devices seen so far
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Unlisted devices found successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 - macAddress: "02-05-EF-51-18-74"
// // // //  *                   deviceId: ABCDEF
// // // //  *                   firstSeen: "2026-08-10T09:12:03.000Z"
// // // //  *                   lastSeen: "2026-08-10T09:41:17.000Z"
// // // //  */
// // // // // IMPORTANT: this must be registered before "/" and any "/:id"-style
// // // // // routes below - Express matches routes in order, and "/:id" would
// // // // // otherwise never let "/unlisted" through as a literal path.
// // // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   get:
// // // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of registered devices
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Devices found successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 - id: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *                   name: Card Reader - Front Counter
// // // //  *                   macAddress: "02-05-EF-51-18-74"
// // // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                   price: "2.50"
// // // //  *                   status: active
// // // //  *                   deviceId: ABCDEF
// // // //  *                   balanceCheckDevice: 0
// // // //  *                 - id: 7c1e9b40-2222-4444-8888-000000000002
// // // //  *                   name: Go Karting
// // // //  *                   macAddress: "C4:D8:D5:20:5D:1E"
// // // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                   price: "449.00"
// // // //  *                   status: active
// // // //  *                   deviceId: KART01
// // // //  *                   balanceCheckDevice: 0
// // // //  */
// // // // deviceRouter.get("/", listDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   post:
// // // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             required: [name, macAddress, locationId, price, deviceId]
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *                 example: Card Reader - Front Counter
// // // //  *               macAddress:
// // // //  *                 type: string
// // // //  *                 example: "02-05-EF-51-18-74"
// // // //  *               locationId:
// // // //  *                 type: string
// // // //  *                 format: uuid
// // // //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *               price:
// // // //  *                 type: number
// // // //  *                 example: 2.5
// // // //  *               deviceId:
// // // //  *                 type: string
// // // //  *                 description: Vendor's own device identifier - as sent by the reader itself, not our internal UUID
// // // //  *                 example: ABCDEF
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *                 example: "50"
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *                 description: APIKEY used to verify/generate the reader's sign - configured into the device itself via its USB setup tool
// // // //  *                 example: "9f8e7d6c5b4a3210"
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine, 3=choose-option (Check Balance / Play Game buttons)"
// // // //  *                 example: 0
// // // //  *           example:
// // // //  *             name: Card Reader - Front Counter
// // // //  *             macAddress: "02-05-EF-51-18-74"
// // // //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *             price: 2.5
// // // //  *             deviceId: ABCDEF
// // // //  *             machineNo: "50"
// // // //  *             secretKey: "9f8e7d6c5b4a3210"
// // // //  *             balanceCheckDevice: 0
// // // //  *     responses:
// // // //  *       201:
// // // //  *         description: Device registered
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Device added successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *                 name: Card Reader - Front Counter
// // // //  *                 macAddress: "02-05-EF-51-18-74"
// // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                 price: "2.50"
// // // //  *                 status: active
// // // //  *                 deviceId: ABCDEF
// // // //  *                 balanceCheckDevice: 0
// // // //  *       400:
// // // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: deviceId "ABCDEF" is already registered to another device
// // // //  *               success: false
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot add devices)
// // // //  */
// // // // deviceRouter.post(
// // // //   "/",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   createDeviceHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /devices/{id}:
// // // //  *   patch:
// // // //  *     summary: Update a device's price, status, or reader-protocol config
// // // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     parameters:
// // // //  *       - in: path
// // // //  *         name: id
// // // //  *         required: true
// // // //  *         schema:
// // // //  *           type: string
// // // //  *           format: uuid
// // // //  *         example: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *               price:
// // // //  *                 type: number
// // // //  *               status:
// // // //  *                 type: string
// // // //  *                 enum: [active, inactive]
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *           example:
// // // //  *             price: 3.0
// // // //  *             balanceCheckDevice: 1
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Device updated successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *                 name: Card Reader - Front Counter
// // // //  *                 macAddress: "02-05-EF-51-18-74"
// // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                 price: "3.00"
// // // //  *                 status: active
// // // //  *                 deviceId: ABCDEF
// // // //  *                 balanceCheckDevice: 1
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot update devices)
// // // //  *       404:
// // // //  *         description: Device not found
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Device not found
// // // //  *               success: false
// // // //  */
// // // // deviceRouter.patch(
// // // //   "/:id",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   updateDeviceHandler,
// // // // );

// // // // export default deviceRouter;

// // // // src/routes/v1/device.route.ts
// // // import express from "express";
// // // import multer from "multer";
// // // import {
// // //   listDevicesHandler,
// // //   listUnlistedDevicesHandler,
// // //   createDeviceHandler,
// // //   updateDeviceHandler,
// // //   updateDeviceThemeHandler,
// // // } from "../../controllers/device.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const deviceRouter = express.Router();
// // // deviceRouter.use(authenticate);

// // // const upload = multer({ storage: multer.memoryStorage() });

// // // /**
// // //  * @openapi
// // //  * /devices/unlisted:
// // //  *   get:
// // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of unregistered devices seen so far
// // //  */
// // // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // // Express matches routes in order, and "/:id" would otherwise never
// // // // let "/unlisted" through as a literal path.
// // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   get:
// // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of registered devices
// // //  */
// // // deviceRouter.get("/", listDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   post:
// // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [name, macAddress, locationId, price, deviceId]
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *                 example: Card Reader - Front Counter
// // //  *               macAddress:
// // //  *                 type: string
// // //  *                 example: "02-05-EF-51-18-74"
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               price:
// // //  *                 type: number
// // //  *                 example: 2.5
// // //  *               deviceId:
// // //  *                 type: string
// // //  *                 example: ABCDEF
// // //  *               machineNo:
// // //  *                 type: string
// // //  *                 example: "50"
// // //  *               secretKey:
// // //  *                 type: string
// // //  *                 example: "9f8e7d6c5b4a3210"
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// // //  *                 example: 0
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2]
// // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // //  *                 example: 1
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *                 description: Seconds between the reader's own GET_BPARAM polls
// // //  *                 example: 60
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *                 example: 1
// // //  *     responses:
// // //  *       201:
// // //  *         description: Device registered
// // //  *       400:
// // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot add devices)
// // //  */
// // // deviceRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   createDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   patch:
// // //  *     summary: Update a device's price, status, or reader-protocol config
// // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // //  *     tags: [Devices]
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
// // //  *               name:
// // //  *                 type: string
// // //  *               price:
// // //  *                 type: number
// // //  *               status:
// // //  *                 type: string
// // //  *                 enum: [active, inactive]
// // //  *               machineNo:
// // //  *                 type: string
// // //  *               secretKey:
// // //  *                 type: string
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2]
// // //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *     responses:
// // //  *       200:
// // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot update devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   updateDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}/theme:
// // //  *   patch:
// // //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// // //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// // //  *     tags: [Devices]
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
// // //  *         multipart/form-data:
// // //  *           schema:
// // //  *             type: object
// // //  *             properties:
// // //  *               logo:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Recommended 200x200px, under 65KB
// // //  *               background:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Must be 480x800px, under 100KB
// // //  *               ads:
// // //  *                 type: array
// // //  *                 items:
// // //  *                   type: string
// // //  *                   format: binary
// // //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// // //  *               frontColor:
// // //  *                 type: string
// // //  *                 example: "#FFFFFF"
// // //  *               idleAdState:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               idleAdInterval:
// // //  *                 type: integer
// // //  *                 example: 3
// // //  *               soundCoin:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               soundTicket:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *     responses:
// // //  *       200:
// // //  *         description: Theme updated
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id/theme",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   upload.fields([
// // //     { name: "logo", maxCount: 1 },
// // //     { name: "background", maxCount: 1 },
// // //     { name: "ads", maxCount: 3 },
// // //   ]),
// // //   updateDeviceThemeHandler,
// // // );

// // // export default deviceRouter;

// // // // src/routes/v1/device.route.ts
// // // import express from "express";
// // // import {
// // //   listDevicesHandler,
// // //   listUnlistedDevicesHandler,
// // //   createDeviceHandler,
// // //   updateDeviceHandler,
// // // } from "../../controllers/device.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const deviceRouter = express.Router();
// // // deviceRouter.use(authenticate);

// // // /**
// // //  * @openapi
// // //  * /devices/unlisted:
// // //  *   get:
// // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of unregistered devices seen so far
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Unlisted devices found successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 - macAddress: "02-05-EF-51-18-74"
// // //  *                   deviceId: ABCDEF
// // //  *                   firstSeen: "2026-08-10T09:12:03.000Z"
// // //  *                   lastSeen: "2026-08-10T09:41:17.000Z"
// // //  */
// // // // IMPORTANT: this must be registered before "/" and any "/:id"-style
// // // // routes below - Express matches routes in order, and "/:id" would
// // // // otherwise never let "/unlisted" through as a literal path.
// // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   get:
// // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of registered devices
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Devices found successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 - id: 3f6b2a10-1111-4444-8888-000000000001
// // //  *                   name: Card Reader - Front Counter
// // //  *                   macAddress: "02-05-EF-51-18-74"
// // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                   price: "2.50"
// // //  *                   status: active
// // //  *                   deviceId: ABCDEF
// // //  *                   balanceCheckDevice: 0
// // //  *                 - id: 7c1e9b40-2222-4444-8888-000000000002
// // //  *                   name: Go Karting
// // //  *                   macAddress: "C4:D8:D5:20:5D:1E"
// // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                   price: "449.00"
// // //  *                   status: active
// // //  *                   deviceId: KART01
// // //  *                   balanceCheckDevice: 0
// // //  */
// // // deviceRouter.get("/", listDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   post:
// // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [name, macAddress, locationId, price, deviceId]
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *                 example: Card Reader - Front Counter
// // //  *               macAddress:
// // //  *                 type: string
// // //  *                 example: "02-05-EF-51-18-74"
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *               price:
// // //  *                 type: number
// // //  *                 example: 2.5
// // //  *               deviceId:
// // //  *                 type: string
// // //  *                 description: Vendor's own device identifier - as sent by the reader itself, not our internal UUID
// // //  *                 example: ABCDEF
// // //  *               machineNo:
// // //  *                 type: string
// // //  *                 example: "50"
// // //  *               secretKey:
// // //  *                 type: string
// // //  *                 description: APIKEY used to verify/generate the reader's sign - configured into the device itself via its USB setup tool
// // //  *                 example: "9f8e7d6c5b4a3210"
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine, 3=choose-option (Check Balance / Play Game buttons)"
// // //  *                 example: 0
// // //  *           example:
// // //  *             name: Card Reader - Front Counter
// // //  *             macAddress: "02-05-EF-51-18-74"
// // //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *             price: 2.5
// // //  *             deviceId: ABCDEF
// // //  *             machineNo: "50"
// // //  *             secretKey: "9f8e7d6c5b4a3210"
// // //  *             balanceCheckDevice: 0
// // //  *     responses:
// // //  *       201:
// // //  *         description: Device registered
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Device added successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // //  *                 name: Card Reader - Front Counter
// // //  *                 macAddress: "02-05-EF-51-18-74"
// // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                 price: "2.50"
// // //  *                 status: active
// // //  *                 deviceId: ABCDEF
// // //  *                 balanceCheckDevice: 0
// // //  *       400:
// // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: deviceId "ABCDEF" is already registered to another device
// // //  *               success: false
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot add devices)
// // //  */
// // // deviceRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   createDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   patch:
// // //  *     summary: Update a device's price, status, or reader-protocol config
// // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *         example: 3f6b2a10-1111-4444-8888-000000000001
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *               price:
// // //  *                 type: number
// // //  *               status:
// // //  *                 type: string
// // //  *                 enum: [active, inactive]
// // //  *               machineNo:
// // //  *                 type: string
// // //  *               secretKey:
// // //  *                 type: string
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *           example:
// // //  *             price: 3.0
// // //  *             balanceCheckDevice: 1
// // //  *     responses:
// // //  *       200:
// // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Device updated successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // //  *                 name: Card Reader - Front Counter
// // //  *                 macAddress: "02-05-EF-51-18-74"
// // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                 price: "3.00"
// // //  *                 status: active
// // //  *                 deviceId: ABCDEF
// // //  *                 balanceCheckDevice: 1
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot update devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Device not found
// // //  *               success: false
// // //  */
// // // deviceRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   updateDeviceHandler,
// // // );

// // // export default deviceRouter;

// // // src/routes/v1/device.route.ts
// // import express from "express";
// // import multer from "multer";
// // import {
// //   listDevicesHandler,
// //   listUnlistedDevicesHandler,
// //   createDeviceHandler,
// //   updateDeviceHandler,
// //   deleteDeviceHandler,
// //   updateDeviceThemeHandler,
// // } from "../../controllers/device.controller";
// // // NEW - Phase 2 of per-device ticket/gift stock tracking: load stock
// // // into a device from the central inventory, and read back what's
// // // currently loaded.
// // import {
// //   loadDeviceStockHandler,
// //   getDeviceStockHandler,
// //   getLowStockDevicesHandler,
// // } from "../../controllers/devicestock.controller";
// // import { validateRequestBody } from "../../validators";
// // import { loadDeviceStockSchema } from "../../dto/deviceStock.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const deviceRouter = express.Router();
// // deviceRouter.use(authenticate);

// // const upload = multer({ storage: multer.memoryStorage() });

// // /**
// //  * @openapi
// //  * /devices/unlisted:
// //  *   get:
// //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of unregistered devices seen so far
// //  */
// // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // Express matches routes in order, and "/:id" would otherwise never
// // // let "/unlisted" through as a literal path.
// // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices/low-stock:
// //  *   get:
// //  *     summary: Every device currently low on / out of loaded ticket or gift stock (Phase 4)
// //  *     description: Only devices that ARE currently at or below their own reorder_level show up here - a device with plenty of stock, or one nobody has ever loaded stock into, is simply absent from this list. Branch-scoped - tenant_super_admin sees every branch, location_admin only their own. Same data eod.service.ts's deviceStockAlerts section reuses, so this endpoint and the EOD report can never disagree.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: Array of low/out-of-stock device+item rows, sorted lowest quantity first
// //  */
// // // Same reasoning as "/unlisted" just above - registered here, before
// // // any "/:id"-style route, so Express never tries to match "low-stock"
// // // as a device id.
// // deviceRouter.get(
// //   "/low-stock",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getLowStockDevicesHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices:
// //  *   get:
// //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of registered devices
// //  */
// // deviceRouter.get("/", listDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   post:
// //  *     summary: Register a new device - tenant_super_admin or location_admin only
// //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [name, macAddress, locationId, price, deviceId]
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *                 example: Card Reader - Front Counter
// //  *               macAddress:
// //  *                 type: string
// //  *                 example: "02-05-EF-51-18-74"
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               price:
// //  *                 type: number
// //  *                 example: 2.5
// //  *               deviceId:
// //  *                 type: string
// //  *                 example: ABCDEF
// //  *               machineNo:
// //  *                 type: string
// //  *                 example: "50"
// //  *               secretKey:
// //  *                 type: string
// //  *                 example: "9f8e7d6c5b4a3210"
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// //  *                 example: 0
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *                 example: 1
// //  *               dbpInterval:
// //  *                 type: integer
// //  *                 description: Seconds between the reader's own GET_BPARAM polls
// //  *                 example: 60
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *                 example: 1
// //  *     responses:
// //  *       201:
// //  *         description: Device registered
// //  *       400:
// //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// //  *       403:
// //  *         description: Not authorized (cashiers cannot add devices)
// //  */
// // deviceRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   createDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   patch:
// //  *     summary: Update a device's price, status, or reader-protocol config
// //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// //  *     tags: [Devices]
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
// //  *               name:
// //  *                 type: string
// //  *               price:
// //  *                 type: number
// //  *               status:
// //  *                 type: string
// //  *                 enum: [active, inactive]
// //  *               machineNo:
// //  *                 type: string
// //  *               secretKey:
// //  *                 type: string
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *               dbpInterval:
// //  *                 type: integer
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *     responses:
// //  *       200:
// //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// //  *       403:
// //  *         description: Not authorized (cashiers cannot update devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   updateDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   delete:
// //  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
// //  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
// //  *     tags: [Devices]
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
// //  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
// //  *       400:
// //  *         description: This device has play/ticket history and can't be deleted - disable it instead
// //  *       403:
// //  *         description: Not authorized (cashiers cannot delete devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.delete(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   deleteDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/theme:
// //  *   patch:
// //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// //  *     tags: [Devices]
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
// //  *         multipart/form-data:
// //  *           schema:
// //  *             type: object
// //  *             properties:
// //  *               logo:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Recommended 200x200px, under 65KB
// //  *               background:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Must be 480x800px, under 100KB
// //  *               ads:
// //  *                 type: array
// //  *                 items:
// //  *                   type: string
// //  *                   format: binary
// //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// //  *               frontColor:
// //  *                 type: string
// //  *                 example: "#FFFFFF"
// //  *               idleAdState:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               idleAdInterval:
// //  *                 type: integer
// //  *                 example: 3
// //  *               soundCoin:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               soundTicket:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *     responses:
// //  *       200:
// //  *         description: Theme updated
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id/theme",
// //   authorize("tenant_super_admin", "location_admin"),
// //   upload.fields([
// //     { name: "logo", maxCount: 1 },
// //     { name: "background", maxCount: 1 },
// //     { name: "ads", maxCount: 3 },
// //   ]),
// //   updateDeviceThemeHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/stock:
// //  *   get:
// //  *     summary: Current ticket/gift stock loaded into this device
// //  *     description: Only items that have EVER been loaded into this device show up here - a device nobody has loaded stock into simply has an empty list, which is the normal/expected state for most game machines (this feature is opt-in per device).
// //  *     tags: [Devices]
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
// //  *         description: Array of this device's own stock rows, each with low_stock/out_of_stock flags
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.get(
// //   "/:id/stock",
// //   // FIXED - this was tenant_super_admin/location_admin only, so a
// //   // cashier's GET request here always 403'd. The frontend's per-card
// //   // DeviceStockBadges on the Devices page treated that error exactly
// //   // like genuinely-empty stock, so every device showed "No
// //   // ticket/gift stock loaded" to a cashier regardless of the truth.
// //   // Cashiers only ever READ this (loading stock and the low-stock
// //   // alert list below both stay admin-only, unchanged), so giving them
// //   // real-count visibility here carries no extra risk.
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getDeviceStockHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/stock:
// //  *   post:
// //  *     summary: Load tickets/gifts into this device from the branch's central inventory
// //  *     description: Atomically deducts `quantity` from the central InventoryItem's stock_qty and adds it to this device's own running balance. Fails with 400 if the central item doesn't have enough stock, or if the item belongs to a different branch than this device.
// //  *     tags: [Devices]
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
// //  *             required: [itemId, quantity]
// //  *             properties:
// //  *               itemId:
// //  *                 type: string
// //  *                 format: uuid
// //  *                 description: The central inventory item being loaded (tickets, a specific gift SKU, ...)
// //  *               quantity:
// //  *                 type: integer
// //  *                 example: 5000
// //  *               reorderLevel:
// //  *                 type: integer
// //  *                 description: Optional - this device's own low-stock threshold for this item (default 20)
// //  *     responses:
// //  *       201:
// //  *         description: Stock loaded - returns the updated device stock row, the central item's new stock_qty, and the movement recorded
// //  *       400:
// //  *         description: Not enough central stock, or item belongs to a different branch
// //  *       404:
// //  *         description: Device or inventory item not found
// //  */
// // deviceRouter.post(
// //   "/:id/stock",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(loadDeviceStockSchema),
// //   loadDeviceStockHandler,
// // );

// // export default deviceRouter;

// // // src/routes/v1/device.route.ts
// // import express from "express";
// // import multer from "multer";
// // import {
// //   listDevicesHandler,
// //   listUnlistedDevicesHandler,
// //   createDeviceHandler,
// //   updateDeviceHandler,
// //   deleteDeviceHandler,
// //   updateDeviceThemeHandler,
// // } from "../../controllers/device.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const deviceRouter = express.Router();
// // deviceRouter.use(authenticate);

// // const upload = multer({ storage: multer.memoryStorage() });

// // /**
// //  * @openapi
// //  * /devices/unlisted:
// //  *   get:
// //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of unregistered devices seen so far
// //  */
// // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // Express matches routes in order, and "/:id" would otherwise never
// // // let "/unlisted" through as a literal path.
// // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   get:
// //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of registered devices
// //  */
// // deviceRouter.get("/", listDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   post:
// //  *     summary: Register a new device - tenant_super_admin or location_admin only
// //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [name, macAddress, locationId, price, deviceId]
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *                 example: Card Reader - Front Counter
// //  *               macAddress:
// //  *                 type: string
// //  *                 example: "02-05-EF-51-18-74"
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               price:
// //  *                 type: number
// //  *                 example: 2.5
// //  *               deviceId:
// //  *                 type: string
// //  *                 example: ABCDEF
// //  *               machineNo:
// //  *                 type: string
// //  *                 example: "50"
// //  *               secretKey:
// //  *                 type: string
// //  *                 example: "9f8e7d6c5b4a3210"
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// //  *                 example: 0
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *                 example: 1
// //  *               dbpInterval:
// //  *                 type: integer
// //  *                 description: Seconds between the reader's own GET_BPARAM polls
// //  *                 example: 60
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *                 example: 1
// //  *     responses:
// //  *       201:
// //  *         description: Device registered
// //  *       400:
// //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// //  *       403:
// //  *         description: Not authorized (cashiers cannot add devices)
// //  */
// // deviceRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   createDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   patch:
// //  *     summary: Update a device's price, status, or reader-protocol config
// //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// //  *     tags: [Devices]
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
// //  *               name:
// //  *                 type: string
// //  *               price:
// //  *                 type: number
// //  *               status:
// //  *                 type: string
// //  *                 enum: [active, inactive]
// //  *               machineNo:
// //  *                 type: string
// //  *               secretKey:
// //  *                 type: string
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *               dbpInterval:
// //  *                 type: integer
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *     responses:
// //  *       200:
// //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// //  *       403:
// //  *         description: Not authorized (cashiers cannot update devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   updateDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   delete:
// //  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
// //  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
// //  *     tags: [Devices]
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
// //  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
// //  *       400:
// //  *         description: This device has play/ticket history and can't be deleted - disable it instead
// //  *       403:
// //  *         description: Not authorized (cashiers cannot delete devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.delete(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   deleteDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/theme:
// //  *   patch:
// //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// //  *     tags: [Devices]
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
// //  *         multipart/form-data:
// //  *           schema:
// //  *             type: object
// //  *             properties:
// //  *               logo:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Recommended 200x200px, under 65KB
// //  *               background:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Must be 480x800px, under 100KB
// //  *               ads:
// //  *                 type: array
// //  *                 items:
// //  *                   type: string
// //  *                   format: binary
// //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// //  *               frontColor:
// //  *                 type: string
// //  *                 example: "#FFFFFF"
// //  *               idleAdState:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               idleAdInterval:
// //  *                 type: integer
// //  *                 example: 3
// //  *               soundCoin:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               soundTicket:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *     responses:
// //  *       200:
// //  *         description: Theme updated
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id/theme",
// //   authorize("tenant_super_admin", "location_admin"),
// //   upload.fields([
// //     { name: "logo", maxCount: 1 },
// //     { name: "background", maxCount: 1 },
// //     { name: "ads", maxCount: 3 },
// //   ]),
// //   updateDeviceThemeHandler,
// // );

// // export default deviceRouter;

// // // src/routes/v1/device.route.ts
// // import express from "express";
// // import multer from "multer";
// // import {
// //   listDevicesHandler,
// //   listUnlistedDevicesHandler,
// //   createDeviceHandler,
// //   updateDeviceHandler,
// //   deleteDeviceHandler,
// //   updateDeviceThemeHandler,
// // } from "../../controllers/device.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const deviceRouter = express.Router();
// // deviceRouter.use(authenticate);

// // const upload = multer({ storage: multer.memoryStorage() });

// // /**
// //  * @openapi
// //  * /devices/unlisted:
// //  *   get:
// //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of unregistered devices seen so far
// //  */
// // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // Express matches routes in order, and "/:id" would otherwise never
// // // let "/unlisted" through as a literal path.
// // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   get:
// //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of registered devices
// //  */
// // deviceRouter.get("/", listDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   post:
// //  *     summary: Register a new device - tenant_super_admin or location_admin only
// //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [name, macAddress, locationId, price, deviceId]
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *                 example: Card Reader - Front Counter
// //  *               macAddress:
// //  *                 type: string
// //  *                 example: "02-05-EF-51-18-74"
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               price:
// //  *                 type: number
// //  *                 example: 2.5
// //  *               deviceId:
// //  *                 type: string
// //  *                 example: ABCDEF
// //  *               machineNo:
// //  *                 type: string
// //  *                 example: "50"
// //  *               secretKey:
// //  *                 type: string
// //  *                 example: "9f8e7d6c5b4a3210"
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// //  *                 example: 0
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *                 example: 1
// //  *               dbpInterval:
// //  *                 type: integer
// //  *                 description: Seconds between the reader's own GET_BPARAM polls
// //  *                 example: 60
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *                 example: 1
// //  *     responses:
// //  *       201:
// //  *         description: Device registered
// //  *       400:
// //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// //  *       403:
// //  *         description: Not authorized (cashiers cannot add devices)
// //  */
// // deviceRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   createDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   patch:
// //  *     summary: Update a device's price, status, or reader-protocol config
// //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// //  *     tags: [Devices]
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
// //  *               name:
// //  *                 type: string
// //  *               price:
// //  *                 type: number
// //  *               status:
// //  *                 type: string
// //  *                 enum: [active, inactive]
// //  *               machineNo:
// //  *                 type: string
// //  *               secretKey:
// //  *                 type: string
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *               dbpInterval:
// //  *                 type: integer
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *     responses:
// //  *       200:
// //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// //  *       403:
// //  *         description: Not authorized (cashiers cannot update devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   updateDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   delete:
// //  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
// //  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
// //  *     tags: [Devices]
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
// //  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
// //  *       400:
// //  *         description: This device has play/ticket history and can't be deleted - disable it instead
// //  *       403:
// //  *         description: Not authorized (cashiers cannot delete devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.delete(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   deleteDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/theme:
// //  *   patch:
// //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// //  *     tags: [Devices]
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
// //  *         multipart/form-data:
// //  *           schema:
// //  *             type: object
// //  *             properties:
// //  *               logo:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Recommended 200x200px, under 65KB
// //  *               background:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Must be 480x800px, under 100KB
// //  *               ads:
// //  *                 type: array
// //  *                 items:
// //  *                   type: string
// //  *                   format: binary
// //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// //  *               frontColor:
// //  *                 type: string
// //  *                 example: "#FFFFFF"
// //  *               idleAdState:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               idleAdInterval:
// //  *                 type: integer
// //  *                 example: 3
// //  *               soundCoin:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               soundTicket:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *     responses:
// //  *       200:
// //  *         description: Theme updated
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id/theme",
// //   authorize("tenant_super_admin", "location_admin"),
// //   upload.fields([
// //     { name: "logo", maxCount: 1 },
// //     { name: "background", maxCount: 1 },
// //     { name: "ads", maxCount: 3 },
// //   ]),
// //   updateDeviceThemeHandler,
// // );

// // export default deviceRouter;

// // // // // src/routes/v1/device.route.ts
// // // // import express from "express";
// // // // import {
// // // //   listDevicesHandler,
// // // //   listUnlistedDevicesHandler,
// // // //   createDeviceHandler,
// // // //   updateDeviceHandler,
// // // // } from "../../controllers/device.controller";
// // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // import { authorize } from "../../middlewares/authorize.middleware";

// // // // const deviceRouter = express.Router();
// // // // deviceRouter.use(authenticate);

// // // // /**
// // // //  * @openapi
// // // //  * /devices/unlisted:
// // // //  *   get:
// // // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of unregistered devices seen so far
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Unlisted devices found successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 - macAddress: "02-05-EF-51-18-74"
// // // //  *                   deviceId: ABCDEF
// // // //  *                   firstSeen: "2026-08-10T09:12:03.000Z"
// // // //  *                   lastSeen: "2026-08-10T09:41:17.000Z"
// // // //  */
// // // // // IMPORTANT: this must be registered before "/" and any "/:id"-style
// // // // // routes below - Express matches routes in order, and "/:id" would
// // // // // otherwise never let "/unlisted" through as a literal path.
// // // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   get:
// // // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of registered devices
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Devices found successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 - id: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *                   name: Card Reader - Front Counter
// // // //  *                   macAddress: "02-05-EF-51-18-74"
// // // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                   price: "2.50"
// // // //  *                   status: active
// // // //  *                   deviceId: ABCDEF
// // // //  *                   balanceCheckDevice: 0
// // // //  *                 - id: 7c1e9b40-2222-4444-8888-000000000002
// // // //  *                   name: Go Karting
// // // //  *                   macAddress: "C4:D8:D5:20:5D:1E"
// // // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                   price: "449.00"
// // // //  *                   status: active
// // // //  *                   deviceId: KART01
// // // //  *                   balanceCheckDevice: 0
// // // //  */
// // // // deviceRouter.get("/", listDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   post:
// // // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             required: [name, macAddress, locationId, price, deviceId]
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *                 example: Card Reader - Front Counter
// // // //  *               macAddress:
// // // //  *                 type: string
// // // //  *                 example: "02-05-EF-51-18-74"
// // // //  *               locationId:
// // // //  *                 type: string
// // // //  *                 format: uuid
// // // //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *               price:
// // // //  *                 type: number
// // // //  *                 example: 2.5
// // // //  *               deviceId:
// // // //  *                 type: string
// // // //  *                 description: Vendor's own device identifier - as sent by the reader itself, not our internal UUID
// // // //  *                 example: ABCDEF
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *                 example: "50"
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *                 description: APIKEY used to verify/generate the reader's sign - configured into the device itself via its USB setup tool
// // // //  *                 example: "9f8e7d6c5b4a3210"
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine, 3=choose-option (Check Balance / Play Game buttons)"
// // // //  *                 example: 0
// // // //  *           example:
// // // //  *             name: Card Reader - Front Counter
// // // //  *             macAddress: "02-05-EF-51-18-74"
// // // //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *             price: 2.5
// // // //  *             deviceId: ABCDEF
// // // //  *             machineNo: "50"
// // // //  *             secretKey: "9f8e7d6c5b4a3210"
// // // //  *             balanceCheckDevice: 0
// // // //  *     responses:
// // // //  *       201:
// // // //  *         description: Device registered
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Device added successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *                 name: Card Reader - Front Counter
// // // //  *                 macAddress: "02-05-EF-51-18-74"
// // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                 price: "2.50"
// // // //  *                 status: active
// // // //  *                 deviceId: ABCDEF
// // // //  *                 balanceCheckDevice: 0
// // // //  *       400:
// // // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: deviceId "ABCDEF" is already registered to another device
// // // //  *               success: false
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot add devices)
// // // //  */
// // // // deviceRouter.post(
// // // //   "/",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   createDeviceHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /devices/{id}:
// // // //  *   patch:
// // // //  *     summary: Update a device's price, status, or reader-protocol config
// // // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     parameters:
// // // //  *       - in: path
// // // //  *         name: id
// // // //  *         required: true
// // // //  *         schema:
// // // //  *           type: string
// // // //  *           format: uuid
// // // //  *         example: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *               price:
// // // //  *                 type: number
// // // //  *               status:
// // // //  *                 type: string
// // // //  *                 enum: [active, inactive]
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *           example:
// // // //  *             price: 3.0
// // // //  *             balanceCheckDevice: 1
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Device updated successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *                 name: Card Reader - Front Counter
// // // //  *                 macAddress: "02-05-EF-51-18-74"
// // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                 price: "3.00"
// // // //  *                 status: active
// // // //  *                 deviceId: ABCDEF
// // // //  *                 balanceCheckDevice: 1
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot update devices)
// // // //  *       404:
// // // //  *         description: Device not found
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Device not found
// // // //  *               success: false
// // // //  */
// // // // deviceRouter.patch(
// // // //   "/:id",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   updateDeviceHandler,
// // // // );

// // // // export default deviceRouter;

// // // // src/routes/v1/device.route.ts
// // // import express from "express";
// // // import multer from "multer";
// // // import {
// // //   listDevicesHandler,
// // //   listUnlistedDevicesHandler,
// // //   createDeviceHandler,
// // //   updateDeviceHandler,
// // //   updateDeviceThemeHandler,
// // // } from "../../controllers/device.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const deviceRouter = express.Router();
// // // deviceRouter.use(authenticate);

// // // const upload = multer({ storage: multer.memoryStorage() });

// // // /**
// // //  * @openapi
// // //  * /devices/unlisted:
// // //  *   get:
// // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of unregistered devices seen so far
// // //  */
// // // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // // Express matches routes in order, and "/:id" would otherwise never
// // // // let "/unlisted" through as a literal path.
// // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   get:
// // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of registered devices
// // //  */
// // // deviceRouter.get("/", listDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   post:
// // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [name, macAddress, locationId, price, deviceId]
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *                 example: Card Reader - Front Counter
// // //  *               macAddress:
// // //  *                 type: string
// // //  *                 example: "02-05-EF-51-18-74"
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               price:
// // //  *                 type: number
// // //  *                 example: 2.5
// // //  *               deviceId:
// // //  *                 type: string
// // //  *                 example: ABCDEF
// // //  *               machineNo:
// // //  *                 type: string
// // //  *                 example: "50"
// // //  *               secretKey:
// // //  *                 type: string
// // //  *                 example: "9f8e7d6c5b4a3210"
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// // //  *                 example: 0
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *                 description: "0=E-ticket, 1=Physical ticket"
// // //  *                 example: 1
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *                 description: Seconds between the reader's own GET_BPARAM polls
// // //  *                 example: 60
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *                 example: 1
// // //  *     responses:
// // //  *       201:
// // //  *         description: Device registered
// // //  *       400:
// // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot add devices)
// // //  */
// // // deviceRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   createDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   patch:
// // //  *     summary: Update a device's price, status, or reader-protocol config
// // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // //  *     tags: [Devices]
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
// // //  *               name:
// // //  *                 type: string
// // //  *               price:
// // //  *                 type: number
// // //  *               status:
// // //  *                 type: string
// // //  *                 enum: [active, inactive]
// // //  *               machineNo:
// // //  *                 type: string
// // //  *               secretKey:
// // //  *                 type: string
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *     responses:
// // //  *       200:
// // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot update devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   updateDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}/theme:
// // //  *   patch:
// // //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// // //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// // //  *     tags: [Devices]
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
// // //  *         multipart/form-data:
// // //  *           schema:
// // //  *             type: object
// // //  *             properties:
// // //  *               logo:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Recommended 200x200px, under 65KB
// // //  *               background:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Must be 480x800px, under 100KB
// // //  *               ads:
// // //  *                 type: array
// // //  *                 items:
// // //  *                   type: string
// // //  *                   format: binary
// // //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// // //  *               frontColor:
// // //  *                 type: string
// // //  *                 example: "#FFFFFF"
// // //  *               idleAdState:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               idleAdInterval:
// // //  *                 type: integer
// // //  *                 example: 3
// // //  *               soundCoin:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               soundTicket:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *     responses:
// // //  *       200:
// // //  *         description: Theme updated
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id/theme",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   upload.fields([
// // //     { name: "logo", maxCount: 1 },
// // //     { name: "background", maxCount: 1 },
// // //     { name: "ads", maxCount: 3 },
// // //   ]),
// // //   updateDeviceThemeHandler,
// // // );

// // // export default deviceRouter;

// // // // src/routes/v1/device.route.ts
// // // import express from "express";
// // // import {
// // //   listDevicesHandler,
// // //   listUnlistedDevicesHandler,
// // //   createDeviceHandler,
// // //   updateDeviceHandler,
// // // } from "../../controllers/device.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const deviceRouter = express.Router();
// // // deviceRouter.use(authenticate);

// // // /**
// // //  * @openapi
// // //  * /devices/unlisted:
// // //  *   get:
// // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of unregistered devices seen so far
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Unlisted devices found successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 - macAddress: "02-05-EF-51-18-74"
// // //  *                   deviceId: ABCDEF
// // //  *                   firstSeen: "2026-08-10T09:12:03.000Z"
// // //  *                   lastSeen: "2026-08-10T09:41:17.000Z"
// // //  */
// // // // IMPORTANT: this must be registered before "/" and any "/:id"-style
// // // // routes below - Express matches routes in order, and "/:id" would
// // // // otherwise never let "/unlisted" through as a literal path.
// // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   get:
// // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of registered devices
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Devices found successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 - id: 3f6b2a10-1111-4444-8888-000000000001
// // //  *                   name: Card Reader - Front Counter
// // //  *                   macAddress: "02-05-EF-51-18-74"
// // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                   price: "2.50"
// // //  *                   status: active
// // //  *                   deviceId: ABCDEF
// // //  *                   balanceCheckDevice: 0
// // //  *                 - id: 7c1e9b40-2222-4444-8888-000000000002
// // //  *                   name: Go Karting
// // //  *                   macAddress: "C4:D8:D5:20:5D:1E"
// // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                   price: "449.00"
// // //  *                   status: active
// // //  *                   deviceId: KART01
// // //  *                   balanceCheckDevice: 0
// // //  */
// // // deviceRouter.get("/", listDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   post:
// // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [name, macAddress, locationId, price, deviceId]
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *                 example: Card Reader - Front Counter
// // //  *               macAddress:
// // //  *                 type: string
// // //  *                 example: "02-05-EF-51-18-74"
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *               price:
// // //  *                 type: number
// // //  *                 example: 2.5
// // //  *               deviceId:
// // //  *                 type: string
// // //  *                 description: Vendor's own device identifier - as sent by the reader itself, not our internal UUID
// // //  *                 example: ABCDEF
// // //  *               machineNo:
// // //  *                 type: string
// // //  *                 example: "50"
// // //  *               secretKey:
// // //  *                 type: string
// // //  *                 description: APIKEY used to verify/generate the reader's sign - configured into the device itself via its USB setup tool
// // //  *                 example: "9f8e7d6c5b4a3210"
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine, 3=choose-option (Check Balance / Play Game buttons)"
// // //  *                 example: 0
// // //  *           example:
// // //  *             name: Card Reader - Front Counter
// // //  *             macAddress: "02-05-EF-51-18-74"
// // //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *             price: 2.5
// // //  *             deviceId: ABCDEF
// // //  *             machineNo: "50"
// // //  *             secretKey: "9f8e7d6c5b4a3210"
// // //  *             balanceCheckDevice: 0
// // //  *     responses:
// // //  *       201:
// // //  *         description: Device registered
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Device added successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // //  *                 name: Card Reader - Front Counter
// // //  *                 macAddress: "02-05-EF-51-18-74"
// // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                 price: "2.50"
// // //  *                 status: active
// // //  *                 deviceId: ABCDEF
// // //  *                 balanceCheckDevice: 0
// // //  *       400:
// // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: deviceId "ABCDEF" is already registered to another device
// // //  *               success: false
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot add devices)
// // //  */
// // // deviceRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   createDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   patch:
// // //  *     summary: Update a device's price, status, or reader-protocol config
// // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *         example: 3f6b2a10-1111-4444-8888-000000000001
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *               price:
// // //  *                 type: number
// // //  *               status:
// // //  *                 type: string
// // //  *                 enum: [active, inactive]
// // //  *               machineNo:
// // //  *                 type: string
// // //  *               secretKey:
// // //  *                 type: string
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *           example:
// // //  *             price: 3.0
// // //  *             balanceCheckDevice: 1
// // //  *     responses:
// // //  *       200:
// // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Device updated successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // //  *                 name: Card Reader - Front Counter
// // //  *                 macAddress: "02-05-EF-51-18-74"
// // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                 price: "3.00"
// // //  *                 status: active
// // //  *                 deviceId: ABCDEF
// // //  *                 balanceCheckDevice: 1
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot update devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Device not found
// // //  *               success: false
// // //  */
// // // deviceRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   updateDeviceHandler,
// // // );

// // // export default deviceRouter;

// // // src/routes/v1/device.route.ts
// // import express from "express";
// // import multer from "multer";
// // import {
// //   listDevicesHandler,
// //   listUnlistedDevicesHandler,
// //   createDeviceHandler,
// //   updateDeviceHandler,
// //   updateDeviceThemeHandler,
// // } from "../../controllers/device.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const deviceRouter = express.Router();
// // deviceRouter.use(authenticate);

// // const upload = multer({ storage: multer.memoryStorage() });

// // /**
// //  * @openapi
// //  * /devices/unlisted:
// //  *   get:
// //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of unregistered devices seen so far
// //  */
// // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // Express matches routes in order, and "/:id" would otherwise never
// // // let "/unlisted" through as a literal path.
// // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   get:
// //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of registered devices
// //  */
// // deviceRouter.get("/", listDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   post:
// //  *     summary: Register a new device - tenant_super_admin or location_admin only
// //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [name, macAddress, locationId, price, deviceId]
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *                 example: Card Reader - Front Counter
// //  *               macAddress:
// //  *                 type: string
// //  *                 example: "02-05-EF-51-18-74"
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               price:
// //  *                 type: number
// //  *                 example: 2.5
// //  *               deviceId:
// //  *                 type: string
// //  *                 example: ABCDEF
// //  *               machineNo:
// //  *                 type: string
// //  *                 example: "50"
// //  *               secretKey:
// //  *                 type: string
// //  *                 example: "9f8e7d6c5b4a3210"
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// //  *                 example: 0
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *                 example: 1
// //  *               dbpInterval:
// //  *                 type: integer
// //  *                 description: Seconds between the reader's own GET_BPARAM polls
// //  *                 example: 60
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *                 example: 1
// //  *     responses:
// //  *       201:
// //  *         description: Device registered
// //  *       400:
// //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// //  *       403:
// //  *         description: Not authorized (cashiers cannot add devices)
// //  */
// // deviceRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   createDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   patch:
// //  *     summary: Update a device's price, status, or reader-protocol config
// //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// //  *     tags: [Devices]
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
// //  *               name:
// //  *                 type: string
// //  *               price:
// //  *                 type: number
// //  *               status:
// //  *                 type: string
// //  *                 enum: [active, inactive]
// //  *               machineNo:
// //  *                 type: string
// //  *               secretKey:
// //  *                 type: string
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *               dbpInterval:
// //  *                 type: integer
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *     responses:
// //  *       200:
// //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// //  *       403:
// //  *         description: Not authorized (cashiers cannot update devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   updateDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/theme:
// //  *   patch:
// //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// //  *     tags: [Devices]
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
// //  *         multipart/form-data:
// //  *           schema:
// //  *             type: object
// //  *             properties:
// //  *               logo:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Recommended 200x200px, under 65KB
// //  *               background:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Must be 480x800px, under 100KB
// //  *               ads:
// //  *                 type: array
// //  *                 items:
// //  *                   type: string
// //  *                   format: binary
// //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// //  *               frontColor:
// //  *                 type: string
// //  *                 example: "#FFFFFF"
// //  *               idleAdState:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               idleAdInterval:
// //  *                 type: integer
// //  *                 example: 3
// //  *               soundCoin:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               soundTicket:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *     responses:
// //  *       200:
// //  *         description: Theme updated
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id/theme",
// //   authorize("tenant_super_admin", "location_admin"),
// //   upload.fields([
// //     { name: "logo", maxCount: 1 },
// //     { name: "background", maxCount: 1 },
// //     { name: "ads", maxCount: 3 },
// //   ]),
// //   updateDeviceThemeHandler,
// // );

// // export default deviceRouter;

// // // src/routes/v1/device.route.ts
// // import express from "express";
// // import {
// //   listDevicesHandler,
// //   listUnlistedDevicesHandler,
// //   createDeviceHandler,
// //   updateDeviceHandler,
// // } from "../../controllers/device.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const deviceRouter = express.Router();
// // deviceRouter.use(authenticate);

// // /**
// //  * @openapi
// //  * /devices/unlisted:
// //  *   get:
// //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of unregistered devices seen so far
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: Unlisted devices found successfully
// //  *               success: true
// //  *               data:
// //  *                 - macAddress: "02-05-EF-51-18-74"
// //  *                   deviceId: ABCDEF
// //  *                   firstSeen: "2026-08-10T09:12:03.000Z"
// //  *                   lastSeen: "2026-08-10T09:41:17.000Z"
// //  */
// // // IMPORTANT: this must be registered before "/" and any "/:id"-style
// // // routes below - Express matches routes in order, and "/:id" would
// // // otherwise never let "/unlisted" through as a literal path.
// // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   get:
// //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of registered devices
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: Devices found successfully
// //  *               success: true
// //  *               data:
// //  *                 - id: 3f6b2a10-1111-4444-8888-000000000001
// //  *                   name: Card Reader - Front Counter
// //  *                   macAddress: "02-05-EF-51-18-74"
// //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *                   price: "2.50"
// //  *                   status: active
// //  *                   deviceId: ABCDEF
// //  *                   balanceCheckDevice: 0
// //  *                 - id: 7c1e9b40-2222-4444-8888-000000000002
// //  *                   name: Go Karting
// //  *                   macAddress: "C4:D8:D5:20:5D:1E"
// //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *                   price: "449.00"
// //  *                   status: active
// //  *                   deviceId: KART01
// //  *                   balanceCheckDevice: 0
// //  */
// // deviceRouter.get("/", listDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   post:
// //  *     summary: Register a new device - tenant_super_admin or location_admin only
// //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [name, macAddress, locationId, price, deviceId]
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *                 example: Card Reader - Front Counter
// //  *               macAddress:
// //  *                 type: string
// //  *                 example: "02-05-EF-51-18-74"
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *               price:
// //  *                 type: number
// //  *                 example: 2.5
// //  *               deviceId:
// //  *                 type: string
// //  *                 description: Vendor's own device identifier - as sent by the reader itself, not our internal UUID
// //  *                 example: ABCDEF
// //  *               machineNo:
// //  *                 type: string
// //  *                 example: "50"
// //  *               secretKey:
// //  *                 type: string
// //  *                 description: APIKEY used to verify/generate the reader's sign - configured into the device itself via its USB setup tool
// //  *                 example: "9f8e7d6c5b4a3210"
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine, 3=choose-option (Check Balance / Play Game buttons)"
// //  *                 example: 0
// //  *           example:
// //  *             name: Card Reader - Front Counter
// //  *             macAddress: "02-05-EF-51-18-74"
// //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *             price: 2.5
// //  *             deviceId: ABCDEF
// //  *             machineNo: "50"
// //  *             secretKey: "9f8e7d6c5b4a3210"
// //  *             balanceCheckDevice: 0
// //  *     responses:
// //  *       201:
// //  *         description: Device registered
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: Device added successfully
// //  *               success: true
// //  *               data:
// //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// //  *                 name: Card Reader - Front Counter
// //  *                 macAddress: "02-05-EF-51-18-74"
// //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *                 price: "2.50"
// //  *                 status: active
// //  *                 deviceId: ABCDEF
// //  *                 balanceCheckDevice: 0
// //  *       400:
// //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: deviceId "ABCDEF" is already registered to another device
// //  *               success: false
// //  *       403:
// //  *         description: Not authorized (cashiers cannot add devices)
// //  */
// // deviceRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   createDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   patch:
// //  *     summary: Update a device's price, status, or reader-protocol config
// //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *         example: 3f6b2a10-1111-4444-8888-000000000001
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *               price:
// //  *                 type: number
// //  *               status:
// //  *                 type: string
// //  *                 enum: [active, inactive]
// //  *               machineNo:
// //  *                 type: string
// //  *               secretKey:
// //  *                 type: string
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *           example:
// //  *             price: 3.0
// //  *             balanceCheckDevice: 1
// //  *     responses:
// //  *       200:
// //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: Device updated successfully
// //  *               success: true
// //  *               data:
// //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// //  *                 name: Card Reader - Front Counter
// //  *                 macAddress: "02-05-EF-51-18-74"
// //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *                 price: "3.00"
// //  *                 status: active
// //  *                 deviceId: ABCDEF
// //  *                 balanceCheckDevice: 1
// //  *       403:
// //  *         description: Not authorized (cashiers cannot update devices)
// //  *       404:
// //  *         description: Device not found
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: Device not found
// //  *               success: false
// //  */
// // deviceRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   updateDeviceHandler,
// // );

// // export default deviceRouter;

// // src/routes/v1/device.route.ts
// import express from "express";
// import multer from "multer";
// import {
//   listDevicesHandler,
//   listUnlistedDevicesHandler,
//   createDeviceHandler,
//   updateDeviceHandler,
//   deleteDeviceHandler,
//   updateDeviceThemeHandler,
//   rebootDeviceHandler,
//   cancelDeviceRebootHandler,
// } from "../../controllers/device.controller";
// // NEW - Phase 2 of per-device ticket/gift stock tracking: load stock
// // into a device from the central inventory, and read back what's
// // currently loaded.
// import {
//   loadDeviceStockHandler,
//   getDeviceStockHandler,
//   getLowStockDevicesHandler,
// } from "../../controllers/devicestock.controller";
// import { validateRequestBody } from "../../validators";
// import { loadDeviceStockSchema } from "../../dto/deviceStock.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const deviceRouter = express.Router();
// deviceRouter.use(authenticate);

// const upload = multer({ storage: multer.memoryStorage() });

// /**
//  * @openapi
//  * /devices/unlisted:
//  *   get:
//  *     summary: Devices seen calling the reader-gateway that aren't registered yet
//  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: List of unregistered devices seen so far
//  */
// // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // Express matches routes in order, and "/:id" would otherwise never
// // let "/unlisted" through as a literal path.
// deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// /**
//  * @openapi
//  * /devices/low-stock:
//  *   get:
//  *     summary: Every device currently low on / out of loaded ticket or gift stock (Phase 4)
//  *     description: Only devices that ARE currently at or below their own reorder_level show up here - a device with plenty of stock, or one nobody has ever loaded stock into, is simply absent from this list. Branch-scoped - tenant_super_admin sees every branch, location_admin only their own. Same data eod.service.ts's deviceStockAlerts section reuses, so this endpoint and the EOD report can never disagree.
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: Array of low/out-of-stock device+item rows, sorted lowest quantity first
//  */
// // Same reasoning as "/unlisted" just above - registered here, before
// // any "/:id"-style route, so Express never tries to match "low-stock"
// // as a device id.
// // FIXED - the frontend's own CashierPOS.jsx dashboard renders a
// // "device stock running low" banner driven directly by this endpoint
// // (useLowStockDevices(), see the "NEW - device ticket/gift stock
// // running low" block there), built specifically so a cashier sees it
// // without leaving the till. But this route only authorized
// // tenant_super_admin/location_admin, so every cashier's dashboard was
// // 403'ing on this GET the moment it loaded - the restriction and the
// // UI that depends on it had drifted out of sync. Added "cashier" here
// // (read-only GET, nothing is ever written through this route) so the
// // dashboard call succeeds the way it was always meant to.
// deviceRouter.get(
//   "/low-stock",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getLowStockDevicesHandler,
// );

// /**
//  * @openapi
//  * /devices:
//  *   get:
//  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: List of registered devices
//  */
// deviceRouter.get("/", listDevicesHandler);

// /**
//  * @openapi
//  * /devices:
//  *   post:
//  *     summary: Register a new device - tenant_super_admin or location_admin only
//  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [name, macAddress, locationId, price, deviceId]
//  *             properties:
//  *               name:
//  *                 type: string
//  *                 example: Card Reader - Front Counter
//  *               macAddress:
//  *                 type: string
//  *                 example: "02-05-EF-51-18-74"
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *               price:
//  *                 type: number
//  *                 example: 2.5
//  *               deviceId:
//  *                 type: string
//  *                 example: ABCDEF
//  *               machineNo:
//  *                 type: string
//  *                 example: "50"
//  *               secretKey:
//  *                 type: string
//  *                 example: "9f8e7d6c5b4a3210"
//  *               balanceCheckDevice:
//  *                 type: integer
//  *                 enum: [0, 1, 2, 3]
//  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
//  *                 example: 0
//  *               ticketType:
//  *                 type: integer
//  *                 enum: [0, 1, 2]
//  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
//  *                 example: 1
//  *               dbpInterval:
//  *                 type: integer
//  *                 description: Seconds between the reader's own GET_BPARAM polls
//  *                 example: 60
//  *               numberOfPulses:
//  *                 type: integer
//  *                 example: 1
//  *     responses:
//  *       201:
//  *         description: Device registered
//  *       400:
//  *         description: You can only add devices to your own branch, or this deviceId is already registered
//  *       403:
//  *         description: Not authorized (cashiers cannot add devices)
//  */
// deviceRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   createDeviceHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}:
//  *   patch:
//  *     summary: Update a device's price, status, or reader-protocol config
//  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
//  *     tags: [Devices]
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
//  *               price:
//  *                 type: number
//  *               status:
//  *                 type: string
//  *                 enum: [active, inactive]
//  *               machineNo:
//  *                 type: string
//  *               secretKey:
//  *                 type: string
//  *               balanceCheckDevice:
//  *                 type: integer
//  *                 enum: [0, 1, 2, 3]
//  *               ticketType:
//  *                 type: integer
//  *                 enum: [0, 1, 2]
//  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
//  *               dbpInterval:
//  *                 type: integer
//  *               numberOfPulses:
//  *                 type: integer
//  *     responses:
//  *       200:
//  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
//  *       403:
//  *         description: Not authorized (cashiers cannot update devices)
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.patch(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   updateDeviceHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}:
//  *   delete:
//  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
//  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
//  *     tags: [Devices]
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
//  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
//  *       400:
//  *         description: This device has play/ticket history and can't be deleted - disable it instead
//  *       403:
//  *         description: Not authorized (cashiers cannot delete devices)
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.delete(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   deleteDeviceHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}/theme:
//  *   patch:
//  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
//  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
//  *     tags: [Devices]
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
//  *         multipart/form-data:
//  *           schema:
//  *             type: object
//  *             properties:
//  *               logo:
//  *                 type: string
//  *                 format: binary
//  *                 description: Recommended 200x200px, under 65KB
//  *               background:
//  *                 type: string
//  *                 format: binary
//  *                 description: Must be 480x800px, under 100KB
//  *               ads:
//  *                 type: array
//  *                 items:
//  *                   type: string
//  *                   format: binary
//  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
//  *               frontColor:
//  *                 type: string
//  *                 example: "#FFFFFF"
//  *               idleAdState:
//  *                 type: integer
//  *                 enum: [0, 1]
//  *               idleAdInterval:
//  *                 type: integer
//  *                 example: 3
//  *               soundCoin:
//  *                 type: integer
//  *                 enum: [0, 1]
//  *               soundTicket:
//  *                 type: integer
//  *                 enum: [0, 1]
//  *     responses:
//  *       200:
//  *         description: Theme updated
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.patch(
//   "/:id/theme",
//   authorize("tenant_super_admin", "location_admin"),
//   upload.fields([
//     { name: "logo", maxCount: 1 },
//     { name: "background", maxCount: 1 },
//     { name: "ads", maxCount: 3 },
//   ]),
//   updateDeviceThemeHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}/stock:
//  *   get:
//  *     summary: Current ticket/gift stock loaded into this device
//  *     description: Only items that have EVER been loaded into this device show up here - a device nobody has loaded stock into simply has an empty list, which is the normal/expected state for most game machines (this feature is opt-in per device).
//  *     tags: [Devices]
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
//  *         description: Array of this device's own stock rows, each with low_stock/out_of_stock flags
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.get(
//   "/:id/stock",
//   // FIXED - this was tenant_super_admin/location_admin only, so a
//   // cashier's GET request here always 403'd. The frontend's per-card
//   // DeviceStockBadges on the Devices page treated that error exactly
//   // like genuinely-empty stock, so every device showed "No
//   // ticket/gift stock loaded" to a cashier regardless of the truth.
//   // Cashiers only ever READ this (loading stock and the low-stock
//   // alert list below both stay admin-only, unchanged), so giving them
//   // real-count visibility here carries no extra risk.
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getDeviceStockHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}/stock:
//  *   post:
//  *     summary: Load tickets/gifts into this device from the branch's central inventory
//  *     description: Atomically deducts `quantity` from the central InventoryItem's stock_qty and adds it to this device's own running balance. Fails with 400 if the central item doesn't have enough stock, or if the item belongs to a different branch than this device.
//  *     tags: [Devices]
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
//  *             required: [itemId, quantity]
//  *             properties:
//  *               itemId:
//  *                 type: string
//  *                 format: uuid
//  *                 description: The central inventory item being loaded (tickets, a specific gift SKU, ...)
//  *               quantity:
//  *                 type: integer
//  *                 example: 5000
//  *               reorderLevel:
//  *                 type: integer
//  *                 description: Optional - this device's own low-stock threshold for this item (default 20)
//  *     responses:
//  *       201:
//  *         description: Stock loaded - returns the updated device stock row, the central item's new stock_qty, and the movement recorded
//  *       400:
//  *         description: Not enough central stock, or item belongs to a different branch
//  *       404:
//  *         description: Device or inventory item not found
//  */
// deviceRouter.post(
//   "/:id/stock",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(loadDeviceStockSchema),
//   loadDeviceStockHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}/reboot:
//  *   post:
//  *     summary: Ask a card reader to restart itself (vendor Ver24 GET_BPARAM "reboot")
//  *     description: Pull-based - this sets a flag and the reader gets reboot=1 on its next GET_BPARAM poll (within its DBPInterval, default 60s). The flag clears itself when the reader's start-up DEV_INFO arrives, and expires after 15 minutes if the reader never restarts.
//  *     tags: [Devices]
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
//  *         description: Reboot requested
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.post(
//   "/:id/reboot",
//   authorize("tenant_super_admin", "location_admin"),
//   rebootDeviceHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}/reboot:
//  *   delete:
//  *     summary: Cancel a pending reader reboot request
//  *     tags: [Devices]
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
//  *         description: Reboot request cancelled
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.delete(
//   "/:id/reboot",
//   authorize("tenant_super_admin", "location_admin"),
//   cancelDeviceRebootHandler,
// );

// export default deviceRouter;

// // src/routes/v1/device.route.ts
// import express from "express";
// import multer from "multer";
// import {
//   listDevicesHandler,
//   listUnlistedDevicesHandler,
//   createDeviceHandler,
//   updateDeviceHandler,
//   deleteDeviceHandler,
//   updateDeviceThemeHandler,
// } from "../../controllers/device.controller";
// // NEW - Phase 2 of per-device ticket/gift stock tracking: load stock
// // into a device from the central inventory, and read back what's
// // currently loaded.
// import {
//   loadDeviceStockHandler,
//   getDeviceStockHandler,
//   getLowStockDevicesHandler,
// } from "../../controllers/devicestock.controller";
// import { validateRequestBody } from "../../validators";
// import { loadDeviceStockSchema } from "../../dto/deviceStock.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const deviceRouter = express.Router();
// deviceRouter.use(authenticate);

// const upload = multer({ storage: multer.memoryStorage() });

// /**
//  * @openapi
//  * /devices/unlisted:
//  *   get:
//  *     summary: Devices seen calling the reader-gateway that aren't registered yet
//  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: List of unregistered devices seen so far
//  */
// // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // Express matches routes in order, and "/:id" would otherwise never
// // let "/unlisted" through as a literal path.
// deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// /**
//  * @openapi
//  * /devices/low-stock:
//  *   get:
//  *     summary: Every device currently low on / out of loaded ticket or gift stock (Phase 4)
//  *     description: Only devices that ARE currently at or below their own reorder_level show up here - a device with plenty of stock, or one nobody has ever loaded stock into, is simply absent from this list. Branch-scoped - tenant_super_admin sees every branch, location_admin only their own. Same data eod.service.ts's deviceStockAlerts section reuses, so this endpoint and the EOD report can never disagree.
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: Array of low/out-of-stock device+item rows, sorted lowest quantity first
//  */
// // Same reasoning as "/unlisted" just above - registered here, before
// // any "/:id"-style route, so Express never tries to match "low-stock"
// // as a device id.
// // FIXED - the frontend's own CashierPOS.jsx dashboard renders a
// // "device stock running low" banner driven directly by this endpoint
// // (useLowStockDevices(), see the "NEW - device ticket/gift stock
// // running low" block there), built specifically so a cashier sees it
// // without leaving the till. But this route only authorized
// // tenant_super_admin/location_admin, so every cashier's dashboard was
// // 403'ing on this GET the moment it loaded - the restriction and the
// // UI that depends on it had drifted out of sync. Added "cashier" here
// // (read-only GET, nothing is ever written through this route) so the
// // dashboard call succeeds the way it was always meant to.
// deviceRouter.get(
//   "/low-stock",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getLowStockDevicesHandler,
// );

// /**
//  * @openapi
//  * /devices:
//  *   get:
//  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: List of registered devices
//  */
// deviceRouter.get("/", listDevicesHandler);

// /**
//  * @openapi
//  * /devices:
//  *   post:
//  *     summary: Register a new device - tenant_super_admin or location_admin only
//  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [name, macAddress, locationId, price, deviceId]
//  *             properties:
//  *               name:
//  *                 type: string
//  *                 example: Card Reader - Front Counter
//  *               macAddress:
//  *                 type: string
//  *                 example: "02-05-EF-51-18-74"
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *               price:
//  *                 type: number
//  *                 example: 2.5
//  *               deviceId:
//  *                 type: string
//  *                 example: ABCDEF
//  *               machineNo:
//  *                 type: string
//  *                 example: "50"
//  *               secretKey:
//  *                 type: string
//  *                 example: "9f8e7d6c5b4a3210"
//  *               balanceCheckDevice:
//  *                 type: integer
//  *                 enum: [0, 1, 2, 3]
//  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
//  *                 example: 0
//  *               ticketType:
//  *                 type: integer
//  *                 enum: [0, 1, 2]
//  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
//  *                 example: 1
//  *               dbpInterval:
//  *                 type: integer
//  *                 description: Seconds between the reader's own GET_BPARAM polls
//  *                 example: 60
//  *               numberOfPulses:
//  *                 type: integer
//  *                 example: 1
//  *     responses:
//  *       201:
//  *         description: Device registered
//  *       400:
//  *         description: You can only add devices to your own branch, or this deviceId is already registered
//  *       403:
//  *         description: Not authorized (cashiers cannot add devices)
//  */
// deviceRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   createDeviceHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}:
//  *   patch:
//  *     summary: Update a device's price, status, or reader-protocol config
//  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
//  *     tags: [Devices]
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
//  *               price:
//  *                 type: number
//  *               status:
//  *                 type: string
//  *                 enum: [active, inactive]
//  *               machineNo:
//  *                 type: string
//  *               secretKey:
//  *                 type: string
//  *               balanceCheckDevice:
//  *                 type: integer
//  *                 enum: [0, 1, 2, 3]
//  *               ticketType:
//  *                 type: integer
//  *                 enum: [0, 1, 2]
//  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
//  *               dbpInterval:
//  *                 type: integer
//  *               numberOfPulses:
//  *                 type: integer
//  *     responses:
//  *       200:
//  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
//  *       403:
//  *         description: Not authorized (cashiers cannot update devices)
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.patch(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   updateDeviceHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}:
//  *   delete:
//  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
//  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
//  *     tags: [Devices]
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
//  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
//  *       400:
//  *         description: This device has play/ticket history and can't be deleted - disable it instead
//  *       403:
//  *         description: Not authorized (cashiers cannot delete devices)
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.delete(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   deleteDeviceHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}/theme:
//  *   patch:
//  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
//  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
//  *     tags: [Devices]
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
//  *         multipart/form-data:
//  *           schema:
//  *             type: object
//  *             properties:
//  *               logo:
//  *                 type: string
//  *                 format: binary
//  *                 description: Recommended 200x200px, under 65KB
//  *               background:
//  *                 type: string
//  *                 format: binary
//  *                 description: Must be 480x800px, under 100KB
//  *               ads:
//  *                 type: array
//  *                 items:
//  *                   type: string
//  *                   format: binary
//  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
//  *               frontColor:
//  *                 type: string
//  *                 example: "#FFFFFF"
//  *               idleAdState:
//  *                 type: integer
//  *                 enum: [0, 1]
//  *               idleAdInterval:
//  *                 type: integer
//  *                 example: 3
//  *               soundCoin:
//  *                 type: integer
//  *                 enum: [0, 1]
//  *               soundTicket:
//  *                 type: integer
//  *                 enum: [0, 1]
//  *     responses:
//  *       200:
//  *         description: Theme updated
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.patch(
//   "/:id/theme",
//   authorize("tenant_super_admin", "location_admin"),
//   upload.fields([
//     { name: "logo", maxCount: 1 },
//     { name: "background", maxCount: 1 },
//     { name: "ads", maxCount: 3 },
//   ]),
//   updateDeviceThemeHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}/stock:
//  *   get:
//  *     summary: Current ticket/gift stock loaded into this device
//  *     description: Only items that have EVER been loaded into this device show up here - a device nobody has loaded stock into simply has an empty list, which is the normal/expected state for most game machines (this feature is opt-in per device).
//  *     tags: [Devices]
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
//  *         description: Array of this device's own stock rows, each with low_stock/out_of_stock flags
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.get(
//   "/:id/stock",
//   // FIXED - this was tenant_super_admin/location_admin only, so a
//   // cashier's GET request here always 403'd. The frontend's per-card
//   // DeviceStockBadges on the Devices page treated that error exactly
//   // like genuinely-empty stock, so every device showed "No
//   // ticket/gift stock loaded" to a cashier regardless of the truth.
//   // Cashiers only ever READ this (loading stock and the low-stock
//   // alert list below both stay admin-only, unchanged), so giving them
//   // real-count visibility here carries no extra risk.
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getDeviceStockHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}/stock:
//  *   post:
//  *     summary: Load tickets/gifts into this device from the branch's central inventory
//  *     description: Atomically deducts `quantity` from the central InventoryItem's stock_qty and adds it to this device's own running balance. Fails with 400 if the central item doesn't have enough stock, or if the item belongs to a different branch than this device.
//  *     tags: [Devices]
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
//  *             required: [itemId, quantity]
//  *             properties:
//  *               itemId:
//  *                 type: string
//  *                 format: uuid
//  *                 description: The central inventory item being loaded (tickets, a specific gift SKU, ...)
//  *               quantity:
//  *                 type: integer
//  *                 example: 5000
//  *               reorderLevel:
//  *                 type: integer
//  *                 description: Optional - this device's own low-stock threshold for this item (default 20)
//  *     responses:
//  *       201:
//  *         description: Stock loaded - returns the updated device stock row, the central item's new stock_qty, and the movement recorded
//  *       400:
//  *         description: Not enough central stock, or item belongs to a different branch
//  *       404:
//  *         description: Device or inventory item not found
//  */
// deviceRouter.post(
//   "/:id/stock",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(loadDeviceStockSchema),
//   loadDeviceStockHandler,
// );

// export default deviceRouter;

// // // src/routes/v1/device.route.ts
// // import express from "express";
// // import multer from "multer";
// // import {
// //   listDevicesHandler,
// //   listUnlistedDevicesHandler,
// //   createDeviceHandler,
// //   updateDeviceHandler,
// //   deleteDeviceHandler,
// //   updateDeviceThemeHandler,
// // } from "../../controllers/device.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const deviceRouter = express.Router();
// // deviceRouter.use(authenticate);

// // const upload = multer({ storage: multer.memoryStorage() });

// // /**
// //  * @openapi
// //  * /devices/unlisted:
// //  *   get:
// //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of unregistered devices seen so far
// //  */
// // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // Express matches routes in order, and "/:id" would otherwise never
// // // let "/unlisted" through as a literal path.
// // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   get:
// //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of registered devices
// //  */
// // deviceRouter.get("/", listDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   post:
// //  *     summary: Register a new device - tenant_super_admin or location_admin only
// //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [name, macAddress, locationId, price, deviceId]
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *                 example: Card Reader - Front Counter
// //  *               macAddress:
// //  *                 type: string
// //  *                 example: "02-05-EF-51-18-74"
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               price:
// //  *                 type: number
// //  *                 example: 2.5
// //  *               deviceId:
// //  *                 type: string
// //  *                 example: ABCDEF
// //  *               machineNo:
// //  *                 type: string
// //  *                 example: "50"
// //  *               secretKey:
// //  *                 type: string
// //  *                 example: "9f8e7d6c5b4a3210"
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// //  *                 example: 0
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *                 example: 1
// //  *               dbpInterval:
// //  *                 type: integer
// //  *                 description: Seconds between the reader's own GET_BPARAM polls
// //  *                 example: 60
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *                 example: 1
// //  *     responses:
// //  *       201:
// //  *         description: Device registered
// //  *       400:
// //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// //  *       403:
// //  *         description: Not authorized (cashiers cannot add devices)
// //  */
// // deviceRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   createDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   patch:
// //  *     summary: Update a device's price, status, or reader-protocol config
// //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// //  *     tags: [Devices]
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
// //  *               name:
// //  *                 type: string
// //  *               price:
// //  *                 type: number
// //  *               status:
// //  *                 type: string
// //  *                 enum: [active, inactive]
// //  *               machineNo:
// //  *                 type: string
// //  *               secretKey:
// //  *                 type: string
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *               dbpInterval:
// //  *                 type: integer
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *     responses:
// //  *       200:
// //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// //  *       403:
// //  *         description: Not authorized (cashiers cannot update devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   updateDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   delete:
// //  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
// //  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
// //  *     tags: [Devices]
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
// //  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
// //  *       400:
// //  *         description: This device has play/ticket history and can't be deleted - disable it instead
// //  *       403:
// //  *         description: Not authorized (cashiers cannot delete devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.delete(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   deleteDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/theme:
// //  *   patch:
// //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// //  *     tags: [Devices]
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
// //  *         multipart/form-data:
// //  *           schema:
// //  *             type: object
// //  *             properties:
// //  *               logo:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Recommended 200x200px, under 65KB
// //  *               background:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Must be 480x800px, under 100KB
// //  *               ads:
// //  *                 type: array
// //  *                 items:
// //  *                   type: string
// //  *                   format: binary
// //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// //  *               frontColor:
// //  *                 type: string
// //  *                 example: "#FFFFFF"
// //  *               idleAdState:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               idleAdInterval:
// //  *                 type: integer
// //  *                 example: 3
// //  *               soundCoin:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               soundTicket:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *     responses:
// //  *       200:
// //  *         description: Theme updated
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id/theme",
// //   authorize("tenant_super_admin", "location_admin"),
// //   upload.fields([
// //     { name: "logo", maxCount: 1 },
// //     { name: "background", maxCount: 1 },
// //     { name: "ads", maxCount: 3 },
// //   ]),
// //   updateDeviceThemeHandler,
// // );

// // /**
// // // src/routes/v1/device.route.ts
// // import express from "express";
// // import multer from "multer";
// // import {
// //   listDevicesHandler,
// //   listUnlistedDevicesHandler,
// //   createDeviceHandler,
// //   updateDeviceHandler,
// //   deleteDeviceHandler,
// //   updateDeviceThemeHandler,
// // } from "../../controllers/device.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const deviceRouter = express.Router();
// // deviceRouter.use(authenticate);

// // const upload = multer({ storage: multer.memoryStorage() });

// // /**
// //  * @openapi
// //  * /devices/unlisted:
// //  *   get:
// //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of unregistered devices seen so far
// //  */
// // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // Express matches routes in order, and "/:id" would otherwise never
// // // let "/unlisted" through as a literal path.
// // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   get:
// //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of registered devices
// //  */
// // deviceRouter.get("/", listDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   post:
// //  *     summary: Register a new device - tenant_super_admin or location_admin only
// //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [name, macAddress, locationId, price, deviceId]
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *                 example: Card Reader - Front Counter
// //  *               macAddress:
// //  *                 type: string
// //  *                 example: "02-05-EF-51-18-74"
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               price:
// //  *                 type: number
// //  *                 example: 2.5
// //  *               deviceId:
// //  *                 type: string
// //  *                 example: ABCDEF
// //  *               machineNo:
// //  *                 type: string
// //  *                 example: "50"
// //  *               secretKey:
// //  *                 type: string
// //  *                 example: "9f8e7d6c5b4a3210"
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// //  *                 example: 0
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *                 example: 1
// //  *               dbpInterval:
// //  *                 type: integer
// //  *                 description: Seconds between the reader's own GET_BPARAM polls
// //  *                 example: 60
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *                 example: 1
// //  *     responses:
// //  *       201:
// //  *         description: Device registered
// //  *       400:
// //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// //  *       403:
// //  *         description: Not authorized (cashiers cannot add devices)
// //  */
// // deviceRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   createDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   patch:
// //  *     summary: Update a device's price, status, or reader-protocol config
// //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// //  *     tags: [Devices]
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
// //  *               name:
// //  *                 type: string
// //  *               price:
// //  *                 type: number
// //  *               status:
// //  *                 type: string
// //  *                 enum: [active, inactive]
// //  *               machineNo:
// //  *                 type: string
// //  *               secretKey:
// //  *                 type: string
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *               dbpInterval:
// //  *                 type: integer
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *     responses:
// //  *       200:
// //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// //  *       403:
// //  *         description: Not authorized (cashiers cannot update devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   updateDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   delete:
// //  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
// //  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
// //  *     tags: [Devices]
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
// //  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
// //  *       400:
// //  *         description: This device has play/ticket history and can't be deleted - disable it instead
// //  *       403:
// //  *         description: Not authorized (cashiers cannot delete devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.delete(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   deleteDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/theme:
// //  *   patch:
// //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// //  *     tags: [Devices]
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
// //  *         multipart/form-data:
// //  *           schema:
// //  *             type: object
// //  *             properties:
// //  *               logo:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Recommended 200x200px, under 65KB
// //  *               background:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Must be 480x800px, under 100KB
// //  *               ads:
// //  *                 type: array
// //  *                 items:
// //  *                   type: string
// //  *                   format: binary
// //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// //  *               frontColor:
// //  *                 type: string
// //  *                 example: "#FFFFFF"
// //  *               idleAdState:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               idleAdInterval:
// //  *                 type: integer
// //  *                 example: 3
// //  *               soundCoin:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               soundTicket:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *     responses:
// //  *       200:
// //  *         description: Theme updated
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id/theme",
// //   authorize("tenant_super_admin", "location_admin"),
// //   upload.fields([
// //     { name: "logo", maxCount: 1 },
// //     { name: "background", maxCount: 1 },
// //     { name: "ads", maxCount: 3 },
// //   ]),
// //   updateDeviceThemeHandler,
// // );

// // export default deviceRouter;

// // // // // src/routes/v1/device.route.ts
// // // // import express from "express";
// // // // import {
// // // //   listDevicesHandler,
// // // //   listUnlistedDevicesHandler,
// // // //   createDeviceHandler,
// // // //   updateDeviceHandler,
// // // // } from "../../controllers/device.controller";
// // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // import { authorize } from "../../middlewares/authorize.middleware";

// // // // const deviceRouter = express.Router();
// // // // deviceRouter.use(authenticate);

// // // // /**
// // // //  * @openapi
// // // //  * /devices/unlisted:
// // // //  *   get:
// // // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of unregistered devices seen so far
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Unlisted devices found successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 - macAddress: "02-05-EF-51-18-74"
// // // //  *                   deviceId: ABCDEF
// // // //  *                   firstSeen: "2026-08-10T09:12:03.000Z"
// // // //  *                   lastSeen: "2026-08-10T09:41:17.000Z"
// // // //  */
// // // // // IMPORTANT: this must be registered before "/" and any "/:id"-style
// // // // // routes below - Express matches routes in order, and "/:id" would
// // // // // otherwise never let "/unlisted" through as a literal path.
// // // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   get:
// // // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of registered devices
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Devices found successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 - id: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *                   name: Card Reader - Front Counter
// // // //  *                   macAddress: "02-05-EF-51-18-74"
// // // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                   price: "2.50"
// // // //  *                   status: active
// // // //  *                   deviceId: ABCDEF
// // // //  *                   balanceCheckDevice: 0
// // // //  *                 - id: 7c1e9b40-2222-4444-8888-000000000002
// // // //  *                   name: Go Karting
// // // //  *                   macAddress: "C4:D8:D5:20:5D:1E"
// // // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                   price: "449.00"
// // // //  *                   status: active
// // // //  *                   deviceId: KART01
// // // //  *                   balanceCheckDevice: 0
// // // //  */
// // // // deviceRouter.get("/", listDevicesHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /devices:
// // // //  *   post:
// // // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             required: [name, macAddress, locationId, price, deviceId]
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *                 example: Card Reader - Front Counter
// // // //  *               macAddress:
// // // //  *                 type: string
// // // //  *                 example: "02-05-EF-51-18-74"
// // // //  *               locationId:
// // // //  *                 type: string
// // // //  *                 format: uuid
// // // //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *               price:
// // // //  *                 type: number
// // // //  *                 example: 2.5
// // // //  *               deviceId:
// // // //  *                 type: string
// // // //  *                 description: Vendor's own device identifier - as sent by the reader itself, not our internal UUID
// // // //  *                 example: ABCDEF
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *                 example: "50"
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *                 description: APIKEY used to verify/generate the reader's sign - configured into the device itself via its USB setup tool
// // // //  *                 example: "9f8e7d6c5b4a3210"
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine, 3=choose-option (Check Balance / Play Game buttons)"
// // // //  *                 example: 0
// // // //  *           example:
// // // //  *             name: Card Reader - Front Counter
// // // //  *             macAddress: "02-05-EF-51-18-74"
// // // //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *             price: 2.5
// // // //  *             deviceId: ABCDEF
// // // //  *             machineNo: "50"
// // // //  *             secretKey: "9f8e7d6c5b4a3210"
// // // //  *             balanceCheckDevice: 0
// // // //  *     responses:
// // // //  *       201:
// // // //  *         description: Device registered
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Device added successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *                 name: Card Reader - Front Counter
// // // //  *                 macAddress: "02-05-EF-51-18-74"
// // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                 price: "2.50"
// // // //  *                 status: active
// // // //  *                 deviceId: ABCDEF
// // // //  *                 balanceCheckDevice: 0
// // // //  *       400:
// // // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: deviceId "ABCDEF" is already registered to another device
// // // //  *               success: false
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot add devices)
// // // //  */
// // // // deviceRouter.post(
// // // //   "/",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   createDeviceHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /devices/{id}:
// // // //  *   patch:
// // // //  *     summary: Update a device's price, status, or reader-protocol config
// // // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // // //  *     tags: [Devices]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     parameters:
// // // //  *       - in: path
// // // //  *         name: id
// // // //  *         required: true
// // // //  *         schema:
// // // //  *           type: string
// // // //  *           format: uuid
// // // //  *         example: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *               price:
// // // //  *                 type: number
// // // //  *               status:
// // // //  *                 type: string
// // // //  *                 enum: [active, inactive]
// // // //  *               machineNo:
// // // //  *                 type: string
// // // //  *               secretKey:
// // // //  *                 type: string
// // // //  *               balanceCheckDevice:
// // // //  *                 type: integer
// // // //  *                 enum: [0, 1, 2, 3]
// // // //  *           example:
// // // //  *             price: 3.0
// // // //  *             balanceCheckDevice: 1
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Device updated successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // // //  *                 name: Card Reader - Front Counter
// // // //  *                 macAddress: "02-05-EF-51-18-74"
// // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                 price: "3.00"
// // // //  *                 status: active
// // // //  *                 deviceId: ABCDEF
// // // //  *                 balanceCheckDevice: 1
// // // //  *       403:
// // // //  *         description: Not authorized (cashiers cannot update devices)
// // // //  *       404:
// // // //  *         description: Device not found
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Device not found
// // // //  *               success: false
// // // //  */
// // // // deviceRouter.patch(
// // // //   "/:id",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   updateDeviceHandler,
// // // // );

// // // // export default deviceRouter;

// // // // src/routes/v1/device.route.ts
// // // import express from "express";
// // // import multer from "multer";
// // // import {
// // //   listDevicesHandler,
// // //   listUnlistedDevicesHandler,
// // //   createDeviceHandler,
// // //   updateDeviceHandler,
// // //   updateDeviceThemeHandler,
// // // } from "../../controllers/device.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const deviceRouter = express.Router();
// // // deviceRouter.use(authenticate);

// // // const upload = multer({ storage: multer.memoryStorage() });

// // // /**
// // //  * @openapi
// // //  * /devices/unlisted:
// // //  *   get:
// // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of unregistered devices seen so far
// // //  */
// // // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // // Express matches routes in order, and "/:id" would otherwise never
// // // // let "/unlisted" through as a literal path.
// // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   get:
// // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of registered devices
// // //  */
// // // deviceRouter.get("/", listDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   post:
// // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [name, macAddress, locationId, price, deviceId]
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *                 example: Card Reader - Front Counter
// // //  *               macAddress:
// // //  *                 type: string
// // //  *                 example: "02-05-EF-51-18-74"
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               price:
// // //  *                 type: number
// // //  *                 example: 2.5
// // //  *               deviceId:
// // //  *                 type: string
// // //  *                 example: ABCDEF
// // //  *               machineNo:
// // //  *                 type: string
// // //  *                 example: "50"
// // //  *               secretKey:
// // //  *                 type: string
// // //  *                 example: "9f8e7d6c5b4a3210"
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// // //  *                 example: 0
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *                 description: "0=E-ticket, 1=Physical ticket"
// // //  *                 example: 1
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *                 description: Seconds between the reader's own GET_BPARAM polls
// // //  *                 example: 60
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *                 example: 1
// // //  *     responses:
// // //  *       201:
// // //  *         description: Device registered
// // //  *       400:
// // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot add devices)
// // //  */
// // // deviceRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   createDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   patch:
// // //  *     summary: Update a device's price, status, or reader-protocol config
// // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // //  *     tags: [Devices]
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
// // //  *               name:
// // //  *                 type: string
// // //  *               price:
// // //  *                 type: number
// // //  *               status:
// // //  *                 type: string
// // //  *                 enum: [active, inactive]
// // //  *               machineNo:
// // //  *                 type: string
// // //  *               secretKey:
// // //  *                 type: string
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *               ticketType:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               dbpInterval:
// // //  *                 type: integer
// // //  *               numberOfPulses:
// // //  *                 type: integer
// // //  *     responses:
// // //  *       200:
// // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot update devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   updateDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}/theme:
// // //  *   patch:
// // //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// // //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// // //  *     tags: [Devices]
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
// // //  *         multipart/form-data:
// // //  *           schema:
// // //  *             type: object
// // //  *             properties:
// // //  *               logo:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Recommended 200x200px, under 65KB
// // //  *               background:
// // //  *                 type: string
// // //  *                 format: binary
// // //  *                 description: Must be 480x800px, under 100KB
// // //  *               ads:
// // //  *                 type: array
// // //  *                 items:
// // //  *                   type: string
// // //  *                   format: binary
// // //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// // //  *               frontColor:
// // //  *                 type: string
// // //  *                 example: "#FFFFFF"
// // //  *               idleAdState:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               idleAdInterval:
// // //  *                 type: integer
// // //  *                 example: 3
// // //  *               soundCoin:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *               soundTicket:
// // //  *                 type: integer
// // //  *                 enum: [0, 1]
// // //  *     responses:
// // //  *       200:
// // //  *         description: Theme updated
// // //  *       404:
// // //  *         description: Device not found
// // //  */
// // // deviceRouter.patch(
// // //   "/:id/theme",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   upload.fields([
// // //     { name: "logo", maxCount: 1 },
// // //     { name: "background", maxCount: 1 },
// // //     { name: "ads", maxCount: 3 },
// // //   ]),
// // //   updateDeviceThemeHandler,
// // // );

// // // export default deviceRouter;

// // // // src/routes/v1/device.route.ts
// // // import express from "express";
// // // import {
// // //   listDevicesHandler,
// // //   listUnlistedDevicesHandler,
// // //   createDeviceHandler,
// // //   updateDeviceHandler,
// // // } from "../../controllers/device.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const deviceRouter = express.Router();
// // // deviceRouter.use(authenticate);

// // // /**
// // //  * @openapi
// // //  * /devices/unlisted:
// // //  *   get:
// // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of unregistered devices seen so far
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Unlisted devices found successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 - macAddress: "02-05-EF-51-18-74"
// // //  *                   deviceId: ABCDEF
// // //  *                   firstSeen: "2026-08-10T09:12:03.000Z"
// // //  *                   lastSeen: "2026-08-10T09:41:17.000Z"
// // //  */
// // // // IMPORTANT: this must be registered before "/" and any "/:id"-style
// // // // routes below - Express matches routes in order, and "/:id" would
// // // // otherwise never let "/unlisted" through as a literal path.
// // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   get:
// // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of registered devices
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Devices found successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 - id: 3f6b2a10-1111-4444-8888-000000000001
// // //  *                   name: Card Reader - Front Counter
// // //  *                   macAddress: "02-05-EF-51-18-74"
// // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                   price: "2.50"
// // //  *                   status: active
// // //  *                   deviceId: ABCDEF
// // //  *                   balanceCheckDevice: 0
// // //  *                 - id: 7c1e9b40-2222-4444-8888-000000000002
// // //  *                   name: Go Karting
// // //  *                   macAddress: "C4:D8:D5:20:5D:1E"
// // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                   price: "449.00"
// // //  *                   status: active
// // //  *                   deviceId: KART01
// // //  *                   balanceCheckDevice: 0
// // //  */
// // // deviceRouter.get("/", listDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   post:
// // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [name, macAddress, locationId, price, deviceId]
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *                 example: Card Reader - Front Counter
// // //  *               macAddress:
// // //  *                 type: string
// // //  *                 example: "02-05-EF-51-18-74"
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *               price:
// // //  *                 type: number
// // //  *                 example: 2.5
// // //  *               deviceId:
// // //  *                 type: string
// // //  *                 description: Vendor's own device identifier - as sent by the reader itself, not our internal UUID
// // //  *                 example: ABCDEF
// // //  *               machineNo:
// // //  *                 type: string
// // //  *                 example: "50"
// // //  *               secretKey:
// // //  *                 type: string
// // //  *                 description: APIKEY used to verify/generate the reader's sign - configured into the device itself via its USB setup tool
// // //  *                 example: "9f8e7d6c5b4a3210"
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine, 3=choose-option (Check Balance / Play Game buttons)"
// // //  *                 example: 0
// // //  *           example:
// // //  *             name: Card Reader - Front Counter
// // //  *             macAddress: "02-05-EF-51-18-74"
// // //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *             price: 2.5
// // //  *             deviceId: ABCDEF
// // //  *             machineNo: "50"
// // //  *             secretKey: "9f8e7d6c5b4a3210"
// // //  *             balanceCheckDevice: 0
// // //  *     responses:
// // //  *       201:
// // //  *         description: Device registered
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Device added successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // //  *                 name: Card Reader - Front Counter
// // //  *                 macAddress: "02-05-EF-51-18-74"
// // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                 price: "2.50"
// // //  *                 status: active
// // //  *                 deviceId: ABCDEF
// // //  *                 balanceCheckDevice: 0
// // //  *       400:
// // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: deviceId "ABCDEF" is already registered to another device
// // //  *               success: false
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot add devices)
// // //  */
// // // deviceRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   createDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   patch:
// // //  *     summary: Update a device's price, status, or reader-protocol config
// // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *         example: 3f6b2a10-1111-4444-8888-000000000001
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *               price:
// // //  *                 type: number
// // //  *               status:
// // //  *                 type: string
// // //  *                 enum: [active, inactive]
// // //  *               machineNo:
// // //  *                 type: string
// // //  *               secretKey:
// // //  *                 type: string
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *           example:
// // //  *             price: 3.0
// // //  *             balanceCheckDevice: 1
// // //  *     responses:
// // //  *       200:
// // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Device updated successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // //  *                 name: Card Reader - Front Counter
// // //  *                 macAddress: "02-05-EF-51-18-74"
// // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                 price: "3.00"
// // //  *                 status: active
// // //  *                 deviceId: ABCDEF
// // //  *                 balanceCheckDevice: 1
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot update devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Device not found
// // //  *               success: false
// // //  */
// // // deviceRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   updateDeviceHandler,
// // // );

// // // export default deviceRouter;

// // // src/routes/v1/device.route.ts
// // import express from "express";
// // import multer from "multer";
// // import {
// //   listDevicesHandler,
// //   listUnlistedDevicesHandler,
// //   createDeviceHandler,
// //   updateDeviceHandler,
// //   updateDeviceThemeHandler,
// // } from "../../controllers/device.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const deviceRouter = express.Router();
// // deviceRouter.use(authenticate);

// // const upload = multer({ storage: multer.memoryStorage() });

// // /**
// //  * @openapi
// //  * /devices/unlisted:
// //  *   get:
// //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of unregistered devices seen so far
// //  */
// // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // Express matches routes in order, and "/:id" would otherwise never
// // // let "/unlisted" through as a literal path.
// // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   get:
// //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of registered devices
// //  */
// // deviceRouter.get("/", listDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   post:
// //  *     summary: Register a new device - tenant_super_admin or location_admin only
// //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [name, macAddress, locationId, price, deviceId]
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *                 example: Card Reader - Front Counter
// //  *               macAddress:
// //  *                 type: string
// //  *                 example: "02-05-EF-51-18-74"
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               price:
// //  *                 type: number
// //  *                 example: 2.5
// //  *               deviceId:
// //  *                 type: string
// //  *                 example: ABCDEF
// //  *               machineNo:
// //  *                 type: string
// //  *                 example: "50"
// //  *               secretKey:
// //  *                 type: string
// //  *                 example: "9f8e7d6c5b4a3210"
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// //  *                 example: 0
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *                 example: 1
// //  *               dbpInterval:
// //  *                 type: integer
// //  *                 description: Seconds between the reader's own GET_BPARAM polls
// //  *                 example: 60
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *                 example: 1
// //  *     responses:
// //  *       201:
// //  *         description: Device registered
// //  *       400:
// //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// //  *       403:
// //  *         description: Not authorized (cashiers cannot add devices)
// //  */
// // deviceRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   createDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   patch:
// //  *     summary: Update a device's price, status, or reader-protocol config
// //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// //  *     tags: [Devices]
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
// //  *               name:
// //  *                 type: string
// //  *               price:
// //  *                 type: number
// //  *               status:
// //  *                 type: string
// //  *                 enum: [active, inactive]
// //  *               machineNo:
// //  *                 type: string
// //  *               secretKey:
// //  *                 type: string
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2]
// //  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
// //  *               dbpInterval:
// //  *                 type: integer
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *     responses:
// //  *       200:
// //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// //  *       403:
// //  *         description: Not authorized (cashiers cannot update devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   updateDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/theme:
// //  *   patch:
// //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// //  *     tags: [Devices]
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
// //  *         multipart/form-data:
// //  *           schema:
// //  *             type: object
// //  *             properties:
// //  *               logo:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Recommended 200x200px, under 65KB
// //  *               background:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Must be 480x800px, under 100KB
// //  *               ads:
// //  *                 type: array
// //  *                 items:
// //  *                   type: string
// //  *                   format: binary
// //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// //  *               frontColor:
// //  *                 type: string
// //  *                 example: "#FFFFFF"
// //  *               idleAdState:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               idleAdInterval:
// //  *                 type: integer
// //  *                 example: 3
// //  *               soundCoin:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               soundTicket:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *     responses:
// //  *       200:
// //  *         description: Theme updated
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id/theme",
// //   authorize("tenant_super_admin", "location_admin"),
// //   upload.fields([
// //     { name: "logo", maxCount: 1 },
// //     { name: "background", maxCount: 1 },
// //     { name: "ads", maxCount: 3 },
// //   ]),
// //   updateDeviceThemeHandler,
// // );

// // export default deviceRouter;

// // // src/routes/v1/device.route.ts
// // import express from "express";
// // import {
// //   listDevicesHandler,
// //   listUnlistedDevicesHandler,
// //   createDeviceHandler,
// //   updateDeviceHandler,
// // } from "../../controllers/device.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const deviceRouter = express.Router();
// // deviceRouter.use(authenticate);

// // /**
// //  * @openapi
// //  * /devices/unlisted:
// //  *   get:
// //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of unregistered devices seen so far
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: Unlisted devices found successfully
// //  *               success: true
// //  *               data:
// //  *                 - macAddress: "02-05-EF-51-18-74"
// //  *                   deviceId: ABCDEF
// //  *                   firstSeen: "2026-08-10T09:12:03.000Z"
// //  *                   lastSeen: "2026-08-10T09:41:17.000Z"
// //  */
// // // IMPORTANT: this must be registered before "/" and any "/:id"-style
// // // routes below - Express matches routes in order, and "/:id" would
// // // otherwise never let "/unlisted" through as a literal path.
// // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   get:
// //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of registered devices
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: Devices found successfully
// //  *               success: true
// //  *               data:
// //  *                 - id: 3f6b2a10-1111-4444-8888-000000000001
// //  *                   name: Card Reader - Front Counter
// //  *                   macAddress: "02-05-EF-51-18-74"
// //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *                   price: "2.50"
// //  *                   status: active
// //  *                   deviceId: ABCDEF
// //  *                   balanceCheckDevice: 0
// //  *                 - id: 7c1e9b40-2222-4444-8888-000000000002
// //  *                   name: Go Karting
// //  *                   macAddress: "C4:D8:D5:20:5D:1E"
// //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *                   price: "449.00"
// //  *                   status: active
// //  *                   deviceId: KART01
// //  *                   balanceCheckDevice: 0
// //  */
// // deviceRouter.get("/", listDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   post:
// //  *     summary: Register a new device - tenant_super_admin or location_admin only
// //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [name, macAddress, locationId, price, deviceId]
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *                 example: Card Reader - Front Counter
// //  *               macAddress:
// //  *                 type: string
// //  *                 example: "02-05-EF-51-18-74"
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *               price:
// //  *                 type: number
// //  *                 example: 2.5
// //  *               deviceId:
// //  *                 type: string
// //  *                 description: Vendor's own device identifier - as sent by the reader itself, not our internal UUID
// //  *                 example: ABCDEF
// //  *               machineNo:
// //  *                 type: string
// //  *                 example: "50"
// //  *               secretKey:
// //  *                 type: string
// //  *                 description: APIKEY used to verify/generate the reader's sign - configured into the device itself via its USB setup tool
// //  *                 example: "9f8e7d6c5b4a3210"
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine, 3=choose-option (Check Balance / Play Game buttons)"
// //  *                 example: 0
// //  *           example:
// //  *             name: Card Reader - Front Counter
// //  *             macAddress: "02-05-EF-51-18-74"
// //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *             price: 2.5
// //  *             deviceId: ABCDEF
// //  *             machineNo: "50"
// //  *             secretKey: "9f8e7d6c5b4a3210"
// //  *             balanceCheckDevice: 0
// //  *     responses:
// //  *       201:
// //  *         description: Device registered
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: Device added successfully
// //  *               success: true
// //  *               data:
// //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// //  *                 name: Card Reader - Front Counter
// //  *                 macAddress: "02-05-EF-51-18-74"
// //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *                 price: "2.50"
// //  *                 status: active
// //  *                 deviceId: ABCDEF
// //  *                 balanceCheckDevice: 0
// //  *       400:
// //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: deviceId "ABCDEF" is already registered to another device
// //  *               success: false
// //  *       403:
// //  *         description: Not authorized (cashiers cannot add devices)
// //  */
// // deviceRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   createDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   patch:
// //  *     summary: Update a device's price, status, or reader-protocol config
// //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *         example: 3f6b2a10-1111-4444-8888-000000000001
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *               price:
// //  *                 type: number
// //  *               status:
// //  *                 type: string
// //  *                 enum: [active, inactive]
// //  *               machineNo:
// //  *                 type: string
// //  *               secretKey:
// //  *                 type: string
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *           example:
// //  *             price: 3.0
// //  *             balanceCheckDevice: 1
// //  *     responses:
// //  *       200:
// //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: Device updated successfully
// //  *               success: true
// //  *               data:
// //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// //  *                 name: Card Reader - Front Counter
// //  *                 macAddress: "02-05-EF-51-18-74"
// //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *                 price: "3.00"
// //  *                 status: active
// //  *                 deviceId: ABCDEF
// //  *                 balanceCheckDevice: 1
// //  *       403:
// //  *         description: Not authorized (cashiers cannot update devices)
// //  *       404:
// //  *         description: Device not found
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: Device not found
// //  *               success: false
// //  */
// // deviceRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   updateDeviceHandler,
// // );

// // export default deviceRouter;

// // src/routes/v1/device.route.ts
// import express from "express";
// import multer from "multer";
// import {
//   listDevicesHandler,
//   listUnlistedDevicesHandler,
//   createDeviceHandler,
//   updateDeviceHandler,
//   deleteDeviceHandler,
//   updateDeviceThemeHandler,
// } from "../../controllers/device.controller";
// // NEW - Phase 2 of per-device ticket/gift stock tracking: load stock
// // into a device from the central inventory, and read back what's
// // currently loaded.
// import {
//   loadDeviceStockHandler,
//   getDeviceStockHandler,
//   getLowStockDevicesHandler,
// } from "../../controllers/devicestock.controller";
// import { validateRequestBody } from "../../validators";
// import { loadDeviceStockSchema } from "../../dto/deviceStock.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const deviceRouter = express.Router();
// deviceRouter.use(authenticate);

// const upload = multer({ storage: multer.memoryStorage() });

// /**
//  * @openapi
//  * /devices/unlisted:
//  *   get:
//  *     summary: Devices seen calling the reader-gateway that aren't registered yet
//  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: List of unregistered devices seen so far
//  */
// // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // Express matches routes in order, and "/:id" would otherwise never
// // let "/unlisted" through as a literal path.
// deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// /**
//  * @openapi
//  * /devices/low-stock:
//  *   get:
//  *     summary: Every device currently low on / out of loaded ticket or gift stock (Phase 4)
//  *     description: Only devices that ARE currently at or below their own reorder_level show up here - a device with plenty of stock, or one nobody has ever loaded stock into, is simply absent from this list. Branch-scoped - tenant_super_admin sees every branch, location_admin only their own. Same data eod.service.ts's deviceStockAlerts section reuses, so this endpoint and the EOD report can never disagree.
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: Array of low/out-of-stock device+item rows, sorted lowest quantity first
//  */
// // Same reasoning as "/unlisted" just above - registered here, before
// // any "/:id"-style route, so Express never tries to match "low-stock"
// // as a device id.
// deviceRouter.get(
//   "/low-stock",
//   authorize("tenant_super_admin", "location_admin"),
//   getLowStockDevicesHandler,
// );

// /**
//  * @openapi
//  * /devices:
//  *   get:
//  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: List of registered devices
//  */
// deviceRouter.get("/", listDevicesHandler);

// /**
//  * @openapi
//  * /devices:
//  *   post:
//  *     summary: Register a new device - tenant_super_admin or location_admin only
//  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [name, macAddress, locationId, price, deviceId]
//  *             properties:
//  *               name:
//  *                 type: string
//  *                 example: Card Reader - Front Counter
//  *               macAddress:
//  *                 type: string
//  *                 example: "02-05-EF-51-18-74"
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *               price:
//  *                 type: number
//  *                 example: 2.5
//  *               deviceId:
//  *                 type: string
//  *                 example: ABCDEF
//  *               machineNo:
//  *                 type: string
//  *                 example: "50"
//  *               secretKey:
//  *                 type: string
//  *                 example: "9f8e7d6c5b4a3210"
//  *               balanceCheckDevice:
//  *                 type: integer
//  *                 enum: [0, 1, 2, 3]
//  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
//  *                 example: 0
//  *               ticketType:
//  *                 type: integer
//  *                 enum: [0, 1, 2]
//  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
//  *                 example: 1
//  *               dbpInterval:
//  *                 type: integer
//  *                 description: Seconds between the reader's own GET_BPARAM polls
//  *                 example: 60
//  *               numberOfPulses:
//  *                 type: integer
//  *                 example: 1
//  *     responses:
//  *       201:
//  *         description: Device registered
//  *       400:
//  *         description: You can only add devices to your own branch, or this deviceId is already registered
//  *       403:
//  *         description: Not authorized (cashiers cannot add devices)
//  */
// deviceRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   createDeviceHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}:
//  *   patch:
//  *     summary: Update a device's price, status, or reader-protocol config
//  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
//  *     tags: [Devices]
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
//  *               price:
//  *                 type: number
//  *               status:
//  *                 type: string
//  *                 enum: [active, inactive]
//  *               machineNo:
//  *                 type: string
//  *               secretKey:
//  *                 type: string
//  *               balanceCheckDevice:
//  *                 type: integer
//  *                 enum: [0, 1, 2, 3]
//  *               ticketType:
//  *                 type: integer
//  *                 enum: [0, 1, 2]
//  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
//  *               dbpInterval:
//  *                 type: integer
//  *               numberOfPulses:
//  *                 type: integer
//  *     responses:
//  *       200:
//  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
//  *       403:
//  *         description: Not authorized (cashiers cannot update devices)
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.patch(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   updateDeviceHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}:
//  *   delete:
//  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
//  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
//  *     tags: [Devices]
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
//  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
//  *       400:
//  *         description: This device has play/ticket history and can't be deleted - disable it instead
//  *       403:
//  *         description: Not authorized (cashiers cannot delete devices)
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.delete(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   deleteDeviceHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}/theme:
//  *   patch:
//  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
//  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
//  *     tags: [Devices]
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
//  *         multipart/form-data:
//  *           schema:
//  *             type: object
//  *             properties:
//  *               logo:
//  *                 type: string
//  *                 format: binary
//  *                 description: Recommended 200x200px, under 65KB
//  *               background:
//  *                 type: string
//  *                 format: binary
//  *                 description: Must be 480x800px, under 100KB
//  *               ads:
//  *                 type: array
//  *                 items:
//  *                   type: string
//  *                   format: binary
//  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
//  *               frontColor:
//  *                 type: string
//  *                 example: "#FFFFFF"
//  *               idleAdState:
//  *                 type: integer
//  *                 enum: [0, 1]
//  *               idleAdInterval:
//  *                 type: integer
//  *                 example: 3
//  *               soundCoin:
//  *                 type: integer
//  *                 enum: [0, 1]
//  *               soundTicket:
//  *                 type: integer
//  *                 enum: [0, 1]
//  *     responses:
//  *       200:
//  *         description: Theme updated
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.patch(
//   "/:id/theme",
//   authorize("tenant_super_admin", "location_admin"),
//   upload.fields([
//     { name: "logo", maxCount: 1 },
//     { name: "background", maxCount: 1 },
//     { name: "ads", maxCount: 3 },
//   ]),
//   updateDeviceThemeHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}/stock:
//  *   get:
//  *     summary: Current ticket/gift stock loaded into this device
//  *     description: Only items that have EVER been loaded into this device show up here - a device nobody has loaded stock into simply has an empty list, which is the normal/expected state for most game machines (this feature is opt-in per device).
//  *     tags: [Devices]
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
//  *         description: Array of this device's own stock rows, each with low_stock/out_of_stock flags
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.get(
//   "/:id/stock",
//   // FIXED - this was tenant_super_admin/location_admin only, so a
//   // cashier's GET request here always 403'd. The frontend's per-card
//   // DeviceStockBadges on the Devices page treated that error exactly
//   // like genuinely-empty stock, so every device showed "No
//   // ticket/gift stock loaded" to a cashier regardless of the truth.
//   // Cashiers only ever READ this (loading stock and the low-stock
//   // alert list below both stay admin-only, unchanged), so giving them
//   // real-count visibility here carries no extra risk.
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getDeviceStockHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}/stock:
//  *   post:
//  *     summary: Load tickets/gifts into this device from the branch's central inventory
//  *     description: Atomically deducts `quantity` from the central InventoryItem's stock_qty and adds it to this device's own running balance. Fails with 400 if the central item doesn't have enough stock, or if the item belongs to a different branch than this device.
//  *     tags: [Devices]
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
//  *             required: [itemId, quantity]
//  *             properties:
//  *               itemId:
//  *                 type: string
//  *                 format: uuid
//  *                 description: The central inventory item being loaded (tickets, a specific gift SKU, ...)
//  *               quantity:
//  *                 type: integer
//  *                 example: 5000
//  *               reorderLevel:
//  *                 type: integer
//  *                 description: Optional - this device's own low-stock threshold for this item (default 20)
//  *     responses:
//  *       201:
//  *         description: Stock loaded - returns the updated device stock row, the central item's new stock_qty, and the movement recorded
//  *       400:
//  *         description: Not enough central stock, or item belongs to a different branch
//  *       404:
//  *         description: Device or inventory item not found
//  */
// deviceRouter.post(
//   "/:id/stock",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(loadDeviceStockSchema),
//   loadDeviceStockHandler,
// );

// export default deviceRouter;

// // src/routes/v1/device.route.ts
// import express from "express";
// import multer from "multer";
// import {
//   listDevicesHandler,
//   listUnlistedDevicesHandler,
//   createDeviceHandler,
//   updateDeviceHandler,
//   deleteDeviceHandler,
//   updateDeviceThemeHandler,
// } from "../../controllers/device.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const deviceRouter = express.Router();
// deviceRouter.use(authenticate);

// const upload = multer({ storage: multer.memoryStorage() });

// /**
//  * @openapi
//  * /devices/unlisted:
//  *   get:
//  *     summary: Devices seen calling the reader-gateway that aren't registered yet
//  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: List of unregistered devices seen so far
//  */
// // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // Express matches routes in order, and "/:id" would otherwise never
// // let "/unlisted" through as a literal path.
// deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// /**
//  * @openapi
//  * /devices:
//  *   get:
//  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: List of registered devices
//  */
// deviceRouter.get("/", listDevicesHandler);

// /**
//  * @openapi
//  * /devices:
//  *   post:
//  *     summary: Register a new device - tenant_super_admin or location_admin only
//  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [name, macAddress, locationId, price, deviceId]
//  *             properties:
//  *               name:
//  *                 type: string
//  *                 example: Card Reader - Front Counter
//  *               macAddress:
//  *                 type: string
//  *                 example: "02-05-EF-51-18-74"
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *               price:
//  *                 type: number
//  *                 example: 2.5
//  *               deviceId:
//  *                 type: string
//  *                 example: ABCDEF
//  *               machineNo:
//  *                 type: string
//  *                 example: "50"
//  *               secretKey:
//  *                 type: string
//  *                 example: "9f8e7d6c5b4a3210"
//  *               balanceCheckDevice:
//  *                 type: integer
//  *                 enum: [0, 1, 2, 3]
//  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
//  *                 example: 0
//  *               ticketType:
//  *                 type: integer
//  *                 enum: [0, 1, 2]
//  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
//  *                 example: 1
//  *               dbpInterval:
//  *                 type: integer
//  *                 description: Seconds between the reader's own GET_BPARAM polls
//  *                 example: 60
//  *               numberOfPulses:
//  *                 type: integer
//  *                 example: 1
//  *     responses:
//  *       201:
//  *         description: Device registered
//  *       400:
//  *         description: You can only add devices to your own branch, or this deviceId is already registered
//  *       403:
//  *         description: Not authorized (cashiers cannot add devices)
//  */
// deviceRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   createDeviceHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}:
//  *   patch:
//  *     summary: Update a device's price, status, or reader-protocol config
//  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
//  *     tags: [Devices]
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
//  *               price:
//  *                 type: number
//  *               status:
//  *                 type: string
//  *                 enum: [active, inactive]
//  *               machineNo:
//  *                 type: string
//  *               secretKey:
//  *                 type: string
//  *               balanceCheckDevice:
//  *                 type: integer
//  *                 enum: [0, 1, 2, 3]
//  *               ticketType:
//  *                 type: integer
//  *                 enum: [0, 1, 2]
//  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
//  *               dbpInterval:
//  *                 type: integer
//  *               numberOfPulses:
//  *                 type: integer
//  *     responses:
//  *       200:
//  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
//  *       403:
//  *         description: Not authorized (cashiers cannot update devices)
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.patch(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   updateDeviceHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}:
//  *   delete:
//  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
//  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
//  *     tags: [Devices]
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
//  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
//  *       400:
//  *         description: This device has play/ticket history and can't be deleted - disable it instead
//  *       403:
//  *         description: Not authorized (cashiers cannot delete devices)
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.delete(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   deleteDeviceHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}/theme:
//  *   patch:
//  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
//  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
//  *     tags: [Devices]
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
//  *         multipart/form-data:
//  *           schema:
//  *             type: object
//  *             properties:
//  *               logo:
//  *                 type: string
//  *                 format: binary
//  *                 description: Recommended 200x200px, under 65KB
//  *               background:
//  *                 type: string
//  *                 format: binary
//  *                 description: Must be 480x800px, under 100KB
//  *               ads:
//  *                 type: array
//  *                 items:
//  *                   type: string
//  *                   format: binary
//  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
//  *               frontColor:
//  *                 type: string
//  *                 example: "#FFFFFF"
//  *               idleAdState:
//  *                 type: integer
//  *                 enum: [0, 1]
//  *               idleAdInterval:
//  *                 type: integer
//  *                 example: 3
//  *               soundCoin:
//  *                 type: integer
//  *                 enum: [0, 1]
//  *               soundTicket:
//  *                 type: integer
//  *                 enum: [0, 1]
//  *     responses:
//  *       200:
//  *         description: Theme updated
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.patch(
//   "/:id/theme",
//   authorize("tenant_super_admin", "location_admin"),
//   upload.fields([
//     { name: "logo", maxCount: 1 },
//     { name: "background", maxCount: 1 },
//     { name: "ads", maxCount: 3 },
//   ]),
//   updateDeviceThemeHandler,
// );

// export default deviceRouter;

// // src/routes/v1/device.route.ts
// import express from "express";
// import multer from "multer";
// import {
//   listDevicesHandler,
//   listUnlistedDevicesHandler,
//   createDeviceHandler,
//   updateDeviceHandler,
//   deleteDeviceHandler,
//   updateDeviceThemeHandler,
// } from "../../controllers/device.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const deviceRouter = express.Router();
// deviceRouter.use(authenticate);

// const upload = multer({ storage: multer.memoryStorage() });

// /**
//  * @openapi
//  * /devices/unlisted:
//  *   get:
//  *     summary: Devices seen calling the reader-gateway that aren't registered yet
//  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: List of unregistered devices seen so far
//  */
// // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // Express matches routes in order, and "/:id" would otherwise never
// // let "/unlisted" through as a literal path.
// deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// /**
//  * @openapi
//  * /devices:
//  *   get:
//  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: List of registered devices
//  */
// deviceRouter.get("/", listDevicesHandler);

// /**
//  * @openapi
//  * /devices:
//  *   post:
//  *     summary: Register a new device - tenant_super_admin or location_admin only
//  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [name, macAddress, locationId, price, deviceId]
//  *             properties:
//  *               name:
//  *                 type: string
//  *                 example: Card Reader - Front Counter
//  *               macAddress:
//  *                 type: string
//  *                 example: "02-05-EF-51-18-74"
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *               price:
//  *                 type: number
//  *                 example: 2.5
//  *               deviceId:
//  *                 type: string
//  *                 example: ABCDEF
//  *               machineNo:
//  *                 type: string
//  *                 example: "50"
//  *               secretKey:
//  *                 type: string
//  *                 example: "9f8e7d6c5b4a3210"
//  *               balanceCheckDevice:
//  *                 type: integer
//  *                 enum: [0, 1, 2, 3]
//  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
//  *                 example: 0
//  *               ticketType:
//  *                 type: integer
//  *                 enum: [0, 1, 2]
//  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
//  *                 example: 1
//  *               dbpInterval:
//  *                 type: integer
//  *                 description: Seconds between the reader's own GET_BPARAM polls
//  *                 example: 60
//  *               numberOfPulses:
//  *                 type: integer
//  *                 example: 1
//  *     responses:
//  *       201:
//  *         description: Device registered
//  *       400:
//  *         description: You can only add devices to your own branch, or this deviceId is already registered
//  *       403:
//  *         description: Not authorized (cashiers cannot add devices)
//  */
// deviceRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   createDeviceHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}:
//  *   patch:
//  *     summary: Update a device's price, status, or reader-protocol config
//  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
//  *     tags: [Devices]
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
//  *               price:
//  *                 type: number
//  *               status:
//  *                 type: string
//  *                 enum: [active, inactive]
//  *               machineNo:
//  *                 type: string
//  *               secretKey:
//  *                 type: string
//  *               balanceCheckDevice:
//  *                 type: integer
//  *                 enum: [0, 1, 2, 3]
//  *               ticketType:
//  *                 type: integer
//  *                 enum: [0, 1, 2]
//  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
//  *               dbpInterval:
//  *                 type: integer
//  *               numberOfPulses:
//  *                 type: integer
//  *     responses:
//  *       200:
//  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
//  *       403:
//  *         description: Not authorized (cashiers cannot update devices)
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.patch(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   updateDeviceHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}:
//  *   delete:
//  *     summary: Permanently remove a device - tenant_super_admin or location_admin only
//  *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
//  *     tags: [Devices]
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
//  *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
//  *       400:
//  *         description: This device has play/ticket history and can't be deleted - disable it instead
//  *       403:
//  *         description: Not authorized (cashiers cannot delete devices)
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.delete(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   deleteDeviceHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}/theme:
//  *   patch:
//  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
//  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
//  *     tags: [Devices]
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
//  *         multipart/form-data:
//  *           schema:
//  *             type: object
//  *             properties:
//  *               logo:
//  *                 type: string
//  *                 format: binary
//  *                 description: Recommended 200x200px, under 65KB
//  *               background:
//  *                 type: string
//  *                 format: binary
//  *                 description: Must be 480x800px, under 100KB
//  *               ads:
//  *                 type: array
//  *                 items:
//  *                   type: string
//  *                   format: binary
//  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
//  *               frontColor:
//  *                 type: string
//  *                 example: "#FFFFFF"
//  *               idleAdState:
//  *                 type: integer
//  *                 enum: [0, 1]
//  *               idleAdInterval:
//  *                 type: integer
//  *                 example: 3
//  *               soundCoin:
//  *                 type: integer
//  *                 enum: [0, 1]
//  *               soundTicket:
//  *                 type: integer
//  *                 enum: [0, 1]
//  *     responses:
//  *       200:
//  *         description: Theme updated
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.patch(
//   "/:id/theme",
//   authorize("tenant_super_admin", "location_admin"),
//   upload.fields([
//     { name: "logo", maxCount: 1 },
//     { name: "background", maxCount: 1 },
//     { name: "ads", maxCount: 3 },
//   ]),
//   updateDeviceThemeHandler,
// );

// export default deviceRouter;

// // // // src/routes/v1/device.route.ts
// // // import express from "express";
// // // import {
// // //   listDevicesHandler,
// // //   listUnlistedDevicesHandler,
// // //   createDeviceHandler,
// // //   updateDeviceHandler,
// // // } from "../../controllers/device.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const deviceRouter = express.Router();
// // // deviceRouter.use(authenticate);

// // // /**
// // //  * @openapi
// // //  * /devices/unlisted:
// // //  *   get:
// // //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// // //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of unregistered devices seen so far
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Unlisted devices found successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 - macAddress: "02-05-EF-51-18-74"
// // //  *                   deviceId: ABCDEF
// // //  *                   firstSeen: "2026-08-10T09:12:03.000Z"
// // //  *                   lastSeen: "2026-08-10T09:41:17.000Z"
// // //  */
// // // // IMPORTANT: this must be registered before "/" and any "/:id"-style
// // // // routes below - Express matches routes in order, and "/:id" would
// // // // otherwise never let "/unlisted" through as a literal path.
// // // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   get:
// // //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of registered devices
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Devices found successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 - id: 3f6b2a10-1111-4444-8888-000000000001
// // //  *                   name: Card Reader - Front Counter
// // //  *                   macAddress: "02-05-EF-51-18-74"
// // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                   price: "2.50"
// // //  *                   status: active
// // //  *                   deviceId: ABCDEF
// // //  *                   balanceCheckDevice: 0
// // //  *                 - id: 7c1e9b40-2222-4444-8888-000000000002
// // //  *                   name: Go Karting
// // //  *                   macAddress: "C4:D8:D5:20:5D:1E"
// // //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                   price: "449.00"
// // //  *                   status: active
// // //  *                   deviceId: KART01
// // //  *                   balanceCheckDevice: 0
// // //  */
// // // deviceRouter.get("/", listDevicesHandler);

// // // /**
// // //  * @openapi
// // //  * /devices:
// // //  *   post:
// // //  *     summary: Register a new device - tenant_super_admin or location_admin only
// // //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [name, macAddress, locationId, price, deviceId]
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *                 example: Card Reader - Front Counter
// // //  *               macAddress:
// // //  *                 type: string
// // //  *                 example: "02-05-EF-51-18-74"
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *               price:
// // //  *                 type: number
// // //  *                 example: 2.5
// // //  *               deviceId:
// // //  *                 type: string
// // //  *                 description: Vendor's own device identifier - as sent by the reader itself, not our internal UUID
// // //  *                 example: ABCDEF
// // //  *               machineNo:
// // //  *                 type: string
// // //  *                 example: "50"
// // //  *               secretKey:
// // //  *                 type: string
// // //  *                 description: APIKEY used to verify/generate the reader's sign - configured into the device itself via its USB setup tool
// // //  *                 example: "9f8e7d6c5b4a3210"
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine, 3=choose-option (Check Balance / Play Game buttons)"
// // //  *                 example: 0
// // //  *           example:
// // //  *             name: Card Reader - Front Counter
// // //  *             macAddress: "02-05-EF-51-18-74"
// // //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *             price: 2.5
// // //  *             deviceId: ABCDEF
// // //  *             machineNo: "50"
// // //  *             secretKey: "9f8e7d6c5b4a3210"
// // //  *             balanceCheckDevice: 0
// // //  *     responses:
// // //  *       201:
// // //  *         description: Device registered
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Device added successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // //  *                 name: Card Reader - Front Counter
// // //  *                 macAddress: "02-05-EF-51-18-74"
// // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                 price: "2.50"
// // //  *                 status: active
// // //  *                 deviceId: ABCDEF
// // //  *                 balanceCheckDevice: 0
// // //  *       400:
// // //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: deviceId "ABCDEF" is already registered to another device
// // //  *               success: false
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot add devices)
// // //  */
// // // deviceRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   createDeviceHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /devices/{id}:
// // //  *   patch:
// // //  *     summary: Update a device's price, status, or reader-protocol config
// // //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// // //  *     tags: [Devices]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *         example: 3f6b2a10-1111-4444-8888-000000000001
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *               price:
// // //  *                 type: number
// // //  *               status:
// // //  *                 type: string
// // //  *                 enum: [active, inactive]
// // //  *               machineNo:
// // //  *                 type: string
// // //  *               secretKey:
// // //  *                 type: string
// // //  *               balanceCheckDevice:
// // //  *                 type: integer
// // //  *                 enum: [0, 1, 2, 3]
// // //  *           example:
// // //  *             price: 3.0
// // //  *             balanceCheckDevice: 1
// // //  *     responses:
// // //  *       200:
// // //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Device updated successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// // //  *                 name: Card Reader - Front Counter
// // //  *                 macAddress: "02-05-EF-51-18-74"
// // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                 price: "3.00"
// // //  *                 status: active
// // //  *                 deviceId: ABCDEF
// // //  *                 balanceCheckDevice: 1
// // //  *       403:
// // //  *         description: Not authorized (cashiers cannot update devices)
// // //  *       404:
// // //  *         description: Device not found
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Device not found
// // //  *               success: false
// // //  */
// // // deviceRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   updateDeviceHandler,
// // // );

// // // export default deviceRouter;

// // // src/routes/v1/device.route.ts
// // import express from "express";
// // import multer from "multer";
// // import {
// //   listDevicesHandler,
// //   listUnlistedDevicesHandler,
// //   createDeviceHandler,
// //   updateDeviceHandler,
// //   updateDeviceThemeHandler,
// // } from "../../controllers/device.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const deviceRouter = express.Router();
// // deviceRouter.use(authenticate);

// // const upload = multer({ storage: multer.memoryStorage() });

// // /**
// //  * @openapi
// //  * /devices/unlisted:
// //  *   get:
// //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of unregistered devices seen so far
// //  */
// // // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // // Express matches routes in order, and "/:id" would otherwise never
// // // let "/unlisted" through as a literal path.
// // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   get:
// //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of registered devices
// //  */
// // deviceRouter.get("/", listDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   post:
// //  *     summary: Register a new device - tenant_super_admin or location_admin only
// //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [name, macAddress, locationId, price, deviceId]
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *                 example: Card Reader - Front Counter
// //  *               macAddress:
// //  *                 type: string
// //  *                 example: "02-05-EF-51-18-74"
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               price:
// //  *                 type: number
// //  *                 example: 2.5
// //  *               deviceId:
// //  *                 type: string
// //  *                 example: ABCDEF
// //  *               machineNo:
// //  *                 type: string
// //  *                 example: "50"
// //  *               secretKey:
// //  *                 type: string
// //  *                 example: "9f8e7d6c5b4a3210"
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
// //  *                 example: 0
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *                 description: "0=E-ticket, 1=Physical ticket"
// //  *                 example: 1
// //  *               dbpInterval:
// //  *                 type: integer
// //  *                 description: Seconds between the reader's own GET_BPARAM polls
// //  *                 example: 60
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *                 example: 1
// //  *     responses:
// //  *       201:
// //  *         description: Device registered
// //  *       400:
// //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// //  *       403:
// //  *         description: Not authorized (cashiers cannot add devices)
// //  */
// // deviceRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   createDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   patch:
// //  *     summary: Update a device's price, status, or reader-protocol config
// //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// //  *     tags: [Devices]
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
// //  *               name:
// //  *                 type: string
// //  *               price:
// //  *                 type: number
// //  *               status:
// //  *                 type: string
// //  *                 enum: [active, inactive]
// //  *               machineNo:
// //  *                 type: string
// //  *               secretKey:
// //  *                 type: string
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *               ticketType:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               dbpInterval:
// //  *                 type: integer
// //  *               numberOfPulses:
// //  *                 type: integer
// //  *     responses:
// //  *       200:
// //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// //  *       403:
// //  *         description: Not authorized (cashiers cannot update devices)
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   updateDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}/theme:
// //  *   patch:
// //  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
// //  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
// //  *     tags: [Devices]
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
// //  *         multipart/form-data:
// //  *           schema:
// //  *             type: object
// //  *             properties:
// //  *               logo:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Recommended 200x200px, under 65KB
// //  *               background:
// //  *                 type: string
// //  *                 format: binary
// //  *                 description: Must be 480x800px, under 100KB
// //  *               ads:
// //  *                 type: array
// //  *                 items:
// //  *                   type: string
// //  *                   format: binary
// //  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
// //  *               frontColor:
// //  *                 type: string
// //  *                 example: "#FFFFFF"
// //  *               idleAdState:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               idleAdInterval:
// //  *                 type: integer
// //  *                 example: 3
// //  *               soundCoin:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *               soundTicket:
// //  *                 type: integer
// //  *                 enum: [0, 1]
// //  *     responses:
// //  *       200:
// //  *         description: Theme updated
// //  *       404:
// //  *         description: Device not found
// //  */
// // deviceRouter.patch(
// //   "/:id/theme",
// //   authorize("tenant_super_admin", "location_admin"),
// //   upload.fields([
// //     { name: "logo", maxCount: 1 },
// //     { name: "background", maxCount: 1 },
// //     { name: "ads", maxCount: 3 },
// //   ]),
// //   updateDeviceThemeHandler,
// // );

// // export default deviceRouter;

// // // src/routes/v1/device.route.ts
// // import express from "express";
// // import {
// //   listDevicesHandler,
// //   listUnlistedDevicesHandler,
// //   createDeviceHandler,
// //   updateDeviceHandler,
// // } from "../../controllers/device.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const deviceRouter = express.Router();
// // deviceRouter.use(authenticate);

// // /**
// //  * @openapi
// //  * /devices/unlisted:
// //  *   get:
// //  *     summary: Devices seen calling the reader-gateway that aren't registered yet
// //  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of unregistered devices seen so far
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: Unlisted devices found successfully
// //  *               success: true
// //  *               data:
// //  *                 - macAddress: "02-05-EF-51-18-74"
// //  *                   deviceId: ABCDEF
// //  *                   firstSeen: "2026-08-10T09:12:03.000Z"
// //  *                   lastSeen: "2026-08-10T09:41:17.000Z"
// //  */
// // // IMPORTANT: this must be registered before "/" and any "/:id"-style
// // // routes below - Express matches routes in order, and "/:id" would
// // // otherwise never let "/unlisted" through as a literal path.
// // deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   get:
// //  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: List of registered devices
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: Devices found successfully
// //  *               success: true
// //  *               data:
// //  *                 - id: 3f6b2a10-1111-4444-8888-000000000001
// //  *                   name: Card Reader - Front Counter
// //  *                   macAddress: "02-05-EF-51-18-74"
// //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *                   price: "2.50"
// //  *                   status: active
// //  *                   deviceId: ABCDEF
// //  *                   balanceCheckDevice: 0
// //  *                 - id: 7c1e9b40-2222-4444-8888-000000000002
// //  *                   name: Go Karting
// //  *                   macAddress: "C4:D8:D5:20:5D:1E"
// //  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *                   price: "449.00"
// //  *                   status: active
// //  *                   deviceId: KART01
// //  *                   balanceCheckDevice: 0
// //  */
// // deviceRouter.get("/", listDevicesHandler);

// // /**
// //  * @openapi
// //  * /devices:
// //  *   post:
// //  *     summary: Register a new device - tenant_super_admin or location_admin only
// //  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [name, macAddress, locationId, price, deviceId]
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *                 example: Card Reader - Front Counter
// //  *               macAddress:
// //  *                 type: string
// //  *                 example: "02-05-EF-51-18-74"
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *               price:
// //  *                 type: number
// //  *                 example: 2.5
// //  *               deviceId:
// //  *                 type: string
// //  *                 description: Vendor's own device identifier - as sent by the reader itself, not our internal UUID
// //  *                 example: ABCDEF
// //  *               machineNo:
// //  *                 type: string
// //  *                 example: "50"
// //  *               secretKey:
// //  *                 type: string
// //  *                 description: APIKEY used to verify/generate the reader's sign - configured into the device itself via its USB setup tool
// //  *                 example: "9f8e7d6c5b4a3210"
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine, 3=choose-option (Check Balance / Play Game buttons)"
// //  *                 example: 0
// //  *           example:
// //  *             name: Card Reader - Front Counter
// //  *             macAddress: "02-05-EF-51-18-74"
// //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *             price: 2.5
// //  *             deviceId: ABCDEF
// //  *             machineNo: "50"
// //  *             secretKey: "9f8e7d6c5b4a3210"
// //  *             balanceCheckDevice: 0
// //  *     responses:
// //  *       201:
// //  *         description: Device registered
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: Device added successfully
// //  *               success: true
// //  *               data:
// //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// //  *                 name: Card Reader - Front Counter
// //  *                 macAddress: "02-05-EF-51-18-74"
// //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *                 price: "2.50"
// //  *                 status: active
// //  *                 deviceId: ABCDEF
// //  *                 balanceCheckDevice: 0
// //  *       400:
// //  *         description: You can only add devices to your own branch, or this deviceId is already registered
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: deviceId "ABCDEF" is already registered to another device
// //  *               success: false
// //  *       403:
// //  *         description: Not authorized (cashiers cannot add devices)
// //  */
// // deviceRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   createDeviceHandler,
// // );

// // /**
// //  * @openapi
// //  * /devices/{id}:
// //  *   patch:
// //  *     summary: Update a device's price, status, or reader-protocol config
// //  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
// //  *     tags: [Devices]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *         example: 3f6b2a10-1111-4444-8888-000000000001
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *               price:
// //  *                 type: number
// //  *               status:
// //  *                 type: string
// //  *                 enum: [active, inactive]
// //  *               machineNo:
// //  *                 type: string
// //  *               secretKey:
// //  *                 type: string
// //  *               balanceCheckDevice:
// //  *                 type: integer
// //  *                 enum: [0, 1, 2, 3]
// //  *           example:
// //  *             price: 3.0
// //  *             balanceCheckDevice: 1
// //  *     responses:
// //  *       200:
// //  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: Device updated successfully
// //  *               success: true
// //  *               data:
// //  *                 id: 3f6b2a10-1111-4444-8888-000000000001
// //  *                 name: Card Reader - Front Counter
// //  *                 macAddress: "02-05-EF-51-18-74"
// //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *                 price: "3.00"
// //  *                 status: active
// //  *                 deviceId: ABCDEF
// //  *                 balanceCheckDevice: 1
// //  *       403:
// //  *         description: Not authorized (cashiers cannot update devices)
// //  *       404:
// //  *         description: Device not found
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: Device not found
// //  *               success: false
// //  */
// // deviceRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   updateDeviceHandler,
// // );

// // export default deviceRouter;

// // src/routes/v1/device.route.ts
// import express from "express";
// import multer from "multer";
// import {
//   listDevicesHandler,
//   listUnlistedDevicesHandler,
//   createDeviceHandler,
//   updateDeviceHandler,
//   updateDeviceThemeHandler,
// } from "../../controllers/device.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const deviceRouter = express.Router();
// deviceRouter.use(authenticate);

// const upload = multer({ storage: multer.memoryStorage() });

// /**
//  * @openapi
//  * /devices/unlisted:
//  *   get:
//  *     summary: Devices seen calling the reader-gateway that aren't registered yet
//  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: List of unregistered devices seen so far
//  */
// // IMPORTANT: registered before "/" and any "/:id"-style routes -
// // Express matches routes in order, and "/:id" would otherwise never
// // let "/unlisted" through as a literal path.
// deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// /**
//  * @openapi
//  * /devices:
//  *   get:
//  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: List of registered devices
//  */
// deviceRouter.get("/", listDevicesHandler);

// /**
//  * @openapi
//  * /devices:
//  *   post:
//  *     summary: Register a new device - tenant_super_admin or location_admin only
//  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [name, macAddress, locationId, price, deviceId]
//  *             properties:
//  *               name:
//  *                 type: string
//  *                 example: Card Reader - Front Counter
//  *               macAddress:
//  *                 type: string
//  *                 example: "02-05-EF-51-18-74"
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *               price:
//  *                 type: number
//  *                 example: 2.5
//  *               deviceId:
//  *                 type: string
//  *                 example: ABCDEF
//  *               machineNo:
//  *                 type: string
//  *                 example: "50"
//  *               secretKey:
//  *                 type: string
//  *                 example: "9f8e7d6c5b4a3210"
//  *               balanceCheckDevice:
//  *                 type: integer
//  *                 enum: [0, 1, 2, 3]
//  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
//  *                 example: 0
//  *               ticketType:
//  *                 type: integer
//  *                 enum: [0, 1, 2]
//  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
//  *                 example: 1
//  *               dbpInterval:
//  *                 type: integer
//  *                 description: Seconds between the reader's own GET_BPARAM polls
//  *                 example: 60
//  *               numberOfPulses:
//  *                 type: integer
//  *                 example: 1
//  *     responses:
//  *       201:
//  *         description: Device registered
//  *       400:
//  *         description: You can only add devices to your own branch, or this deviceId is already registered
//  *       403:
//  *         description: Not authorized (cashiers cannot add devices)
//  */
// deviceRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   createDeviceHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}:
//  *   patch:
//  *     summary: Update a device's price, status, or reader-protocol config
//  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
//  *     tags: [Devices]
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
//  *               price:
//  *                 type: number
//  *               status:
//  *                 type: string
//  *                 enum: [active, inactive]
//  *               machineNo:
//  *                 type: string
//  *               secretKey:
//  *                 type: string
//  *               balanceCheckDevice:
//  *                 type: integer
//  *                 enum: [0, 1, 2, 3]
//  *               ticketType:
//  *                 type: integer
//  *                 enum: [0, 1, 2]
//  *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
//  *               dbpInterval:
//  *                 type: integer
//  *               numberOfPulses:
//  *                 type: integer
//  *     responses:
//  *       200:
//  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
//  *       403:
//  *         description: Not authorized (cashiers cannot update devices)
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.patch(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   updateDeviceHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}/theme:
//  *   patch:
//  *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
//  *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
//  *     tags: [Devices]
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
//  *         multipart/form-data:
//  *           schema:
//  *             type: object
//  *             properties:
//  *               logo:
//  *                 type: string
//  *                 format: binary
//  *                 description: Recommended 200x200px, under 65KB
//  *               background:
//  *                 type: string
//  *                 format: binary
//  *                 description: Must be 480x800px, under 100KB
//  *               ads:
//  *                 type: array
//  *                 items:
//  *                   type: string
//  *                   format: binary
//  *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
//  *               frontColor:
//  *                 type: string
//  *                 example: "#FFFFFF"
//  *               idleAdState:
//  *                 type: integer
//  *                 enum: [0, 1]
//  *               idleAdInterval:
//  *                 type: integer
//  *                 example: 3
//  *               soundCoin:
//  *                 type: integer
//  *                 enum: [0, 1]
//  *               soundTicket:
//  *                 type: integer
//  *                 enum: [0, 1]
//  *     responses:
//  *       200:
//  *         description: Theme updated
//  *       404:
//  *         description: Device not found
//  */
// deviceRouter.patch(
//   "/:id/theme",
//   authorize("tenant_super_admin", "location_admin"),
//   upload.fields([
//     { name: "logo", maxCount: 1 },
//     { name: "background", maxCount: 1 },
//     { name: "ads", maxCount: 3 },
//   ]),
//   updateDeviceThemeHandler,
// );

// export default deviceRouter;

// // src/routes/v1/device.route.ts
// import express from "express";
// import {
//   listDevicesHandler,
//   listUnlistedDevicesHandler,
//   createDeviceHandler,
//   updateDeviceHandler,
// } from "../../controllers/device.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const deviceRouter = express.Router();
// deviceRouter.use(authenticate);

// /**
//  * @openapi
//  * /devices/unlisted:
//  *   get:
//  *     summary: Devices seen calling the reader-gateway that aren't registered yet
//  *     description: A reader with an unrecognized deviceId gets parked here (keyed by macAddress, when known) instead of erroring outright - ready to be claimed via POST /devices once you know its deviceId and give it a name/price.
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: List of unregistered devices seen so far
//  *         content:
//  *           application/json:
//  *             example:
//  *               message: Unlisted devices found successfully
//  *               success: true
//  *               data:
//  *                 - macAddress: "02-05-EF-51-18-74"
//  *                   deviceId: ABCDEF
//  *                   firstSeen: "2026-08-10T09:12:03.000Z"
//  *                   lastSeen: "2026-08-10T09:41:17.000Z"
//  */
// // IMPORTANT: this must be registered before "/" and any "/:id"-style
// // routes below - Express matches routes in order, and "/:id" would
// // otherwise never let "/unlisted" through as a literal path.
// deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

// /**
//  * @openapi
//  * /devices:
//  *   get:
//  *     summary: List every registered device - branch-scoped for admins/cashiers, tenant-wide for super admin
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: List of registered devices
//  *         content:
//  *           application/json:
//  *             example:
//  *               message: Devices found successfully
//  *               success: true
//  *               data:
//  *                 - id: 3f6b2a10-1111-4444-8888-000000000001
//  *                   name: Card Reader - Front Counter
//  *                   macAddress: "02-05-EF-51-18-74"
//  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
//  *                   price: "2.50"
//  *                   status: active
//  *                   deviceId: ABCDEF
//  *                   balanceCheckDevice: 0
//  *                 - id: 7c1e9b40-2222-4444-8888-000000000002
//  *                   name: Go Karting
//  *                   macAddress: "C4:D8:D5:20:5D:1E"
//  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
//  *                   price: "449.00"
//  *                   status: active
//  *                   deviceId: KART01
//  *                   balanceCheckDevice: 0
//  */
// deviceRouter.get("/", listDevicesHandler);

// /**
//  * @openapi
//  * /devices:
//  *   post:
//  *     summary: Register a new device - tenant_super_admin or location_admin only
//  *     description: For reader-protocol devices, deviceId must match the vendor's device identifier exactly (the value the physical reader sends as "deviceId" in every request) - this is how the reader-gateway looks the device up, separately from macAddress.
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [name, macAddress, locationId, price, deviceId]
//  *             properties:
//  *               name:
//  *                 type: string
//  *                 example: Card Reader - Front Counter
//  *               macAddress:
//  *                 type: string
//  *                 example: "02-05-EF-51-18-74"
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
//  *               price:
//  *                 type: number
//  *                 example: 2.5
//  *               deviceId:
//  *                 type: string
//  *                 description: Vendor's own device identifier - as sent by the reader itself, not our internal UUID
//  *                 example: ABCDEF
//  *               machineNo:
//  *                 type: string
//  *                 example: "50"
//  *               secretKey:
//  *                 type: string
//  *                 description: APIKEY used to verify/generate the reader's sign - configured into the device itself via its USB setup tool
//  *                 example: "9f8e7d6c5b4a3210"
//  *               balanceCheckDevice:
//  *                 type: integer
//  *                 enum: [0, 1, 2, 3]
//  *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine, 3=choose-option (Check Balance / Play Game buttons)"
//  *                 example: 0
//  *           example:
//  *             name: Card Reader - Front Counter
//  *             macAddress: "02-05-EF-51-18-74"
//  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
//  *             price: 2.5
//  *             deviceId: ABCDEF
//  *             machineNo: "50"
//  *             secretKey: "9f8e7d6c5b4a3210"
//  *             balanceCheckDevice: 0
//  *     responses:
//  *       201:
//  *         description: Device registered
//  *         content:
//  *           application/json:
//  *             example:
//  *               message: Device added successfully
//  *               success: true
//  *               data:
//  *                 id: 3f6b2a10-1111-4444-8888-000000000001
//  *                 name: Card Reader - Front Counter
//  *                 macAddress: "02-05-EF-51-18-74"
//  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
//  *                 price: "2.50"
//  *                 status: active
//  *                 deviceId: ABCDEF
//  *                 balanceCheckDevice: 0
//  *       400:
//  *         description: You can only add devices to your own branch, or this deviceId is already registered
//  *         content:
//  *           application/json:
//  *             example:
//  *               message: deviceId "ABCDEF" is already registered to another device
//  *               success: false
//  *       403:
//  *         description: Not authorized (cashiers cannot add devices)
//  */
// deviceRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   createDeviceHandler,
// );

// /**
//  * @openapi
//  * /devices/{id}:
//  *   patch:
//  *     summary: Update a device's price, status, or reader-protocol config
//  *     description: The reader-gateway protocol is pull-based - the physical reader polls GET_BPARAM/DEV_INFO on its own. There is no push/sync step; whatever you change here takes effect on the reader's next poll automatically.
//  *     tags: [Devices]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *         example: 3f6b2a10-1111-4444-8888-000000000001
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             properties:
//  *               name:
//  *                 type: string
//  *               price:
//  *                 type: number
//  *               status:
//  *                 type: string
//  *                 enum: [active, inactive]
//  *               machineNo:
//  *                 type: string
//  *               secretKey:
//  *                 type: string
//  *               balanceCheckDevice:
//  *                 type: integer
//  *                 enum: [0, 1, 2, 3]
//  *           example:
//  *             price: 3.0
//  *             balanceCheckDevice: 1
//  *     responses:
//  *       200:
//  *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
//  *         content:
//  *           application/json:
//  *             example:
//  *               message: Device updated successfully
//  *               success: true
//  *               data:
//  *                 id: 3f6b2a10-1111-4444-8888-000000000001
//  *                 name: Card Reader - Front Counter
//  *                 macAddress: "02-05-EF-51-18-74"
//  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
//  *                 price: "3.00"
//  *                 status: active
//  *                 deviceId: ABCDEF
//  *                 balanceCheckDevice: 1
//  *       403:
//  *         description: Not authorized (cashiers cannot update devices)
//  *       404:
//  *         description: Device not found
//  *         content:
//  *           application/json:
//  *             example:
//  *               message: Device not found
//  *               success: false
//  */
// deviceRouter.patch(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   updateDeviceHandler,
// );

// export default deviceRouter;

// src/routes/v1/device.route.ts
import express from "express";
import { requirePermission } from "../../middlewares/requirePermission.middleware";
import multer from "multer";
import {
  listDevicesHandler,
  listUnlistedDevicesHandler,
  createDeviceHandler,
  updateDeviceHandler,
  deleteDeviceHandler,
  updateDeviceThemeHandler,
  rebootDeviceHandler,
  cancelDeviceRebootHandler,
} from "../../controllers/device.controller";
// NEW - Phase 2 of per-device ticket/gift stock tracking: load stock
// into a device from the central inventory, and read back what's
// currently loaded.
import {
  loadDeviceStockHandler,
  getDeviceStockHandler,
  getLowStockDevicesHandler,
} from "../../controllers/devicestock.controller";
import { validateRequestBody } from "../../validators";
import { loadDeviceStockSchema } from "../../dto/deviceStock.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const deviceRouter = express.Router();
deviceRouter.use(authenticate);

const upload = multer({ storage: multer.memoryStorage() });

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
 */
// IMPORTANT: registered before "/" and any "/:id"-style routes -
// Express matches routes in order, and "/:id" would otherwise never
// let "/unlisted" through as a literal path.
deviceRouter.get("/unlisted", listUnlistedDevicesHandler);

/**
 * @openapi
 * /devices/low-stock:
 *   get:
 *     summary: Every device currently low on / out of loaded ticket or gift stock (Phase 4)
 *     description: Only devices that ARE currently at or below their own reorder_level show up here - a device with plenty of stock, or one nobody has ever loaded stock into, is simply absent from this list. Branch-scoped - tenant_super_admin sees every branch, location_admin only their own. Same data eod.service.ts's deviceStockAlerts section reuses, so this endpoint and the EOD report can never disagree.
 *     tags: [Devices]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Array of low/out-of-stock device+item rows, sorted lowest quantity first
 */
// Same reasoning as "/unlisted" just above - registered here, before
// any "/:id"-style route, so Express never tries to match "low-stock"
// as a device id.
// FIXED - the frontend's own CashierPOS.jsx dashboard renders a
// "device stock running low" banner driven directly by this endpoint
// (useLowStockDevices(), see the "NEW - device ticket/gift stock
// running low" block there), built specifically so a cashier sees it
// without leaving the till. But this route only authorized
// tenant_super_admin/location_admin, so every cashier's dashboard was
// 403'ing on this GET the moment it loaded - the restriction and the
// UI that depends on it had drifted out of sync. Added "cashier" here
// (read-only GET, nothing is ever written through this route) so the
// dashboard call succeeds the way it was always meant to.
deviceRouter.get(
  "/low-stock",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  getLowStockDevicesHandler,
);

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
 *               price:
 *                 type: number
 *                 example: 2.5
 *               deviceId:
 *                 type: string
 *                 example: ABCDEF
 *               machineNo:
 *                 type: string
 *                 example: "50"
 *               secretKey:
 *                 type: string
 *                 example: "9f8e7d6c5b4a3210"
 *               balanceCheckDevice:
 *                 type: integer
 *                 enum: [0, 1, 2, 3]
 *                 description: "0=normal pay-to-play, 1=balance-check-only kiosk, 2=ticket-deposit machine (Only Save Ticket), 3=choose-option"
 *                 example: 0
 *               ticketType:
 *                 type: integer
 *                 enum: [0, 1, 2]
 *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
 *                 example: 1
 *               dbpInterval:
 *                 type: integer
 *                 description: Seconds between the reader's own GET_BPARAM polls
 *                 example: 60
 *               numberOfPulses:
 *                 type: integer
 *                 example: 1
 *     responses:
 *       201:
 *         description: Device registered
 *       400:
 *         description: You can only add devices to your own branch, or this deviceId is already registered
 *       403:
 *         description: Not authorized (cashiers cannot add devices)
 */
deviceRouter.post(
  "/",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("devices.manage"),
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
 *               ticketType:
 *                 type: integer
 *                 enum: [0, 1, 2]
 *                 description: "0=E-ticket, 1=Physical ticket, 2=Gift"
 *               dbpInterval:
 *                 type: integer
 *               numberOfPulses:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Device updated - takes effect on the reader's next GET_BPARAM/DEV_INFO poll
 *       403:
 *         description: Not authorized (cashiers cannot update devices)
 *       404:
 *         description: Device not found
 */
deviceRouter.patch(
  "/:id",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("devices.manage"),
  updateDeviceHandler,
);

/**
 * @openapi
 * /devices/{id}:
 *   delete:
 *     summary: Permanently remove a device - tenant_super_admin or location_admin only
 *     description: Only succeeds for a device with NO play/ticket history (device_ticket_events, card_game_entitlements, soft_play_sessions all block it, to protect existing reports). For a device that's ever been used, disable it instead - PATCH /devices/{id} with status "inactive" - which stops it accepting plays/ticket-outs without losing its history. Once deleted, the deviceId is free again - that physical reader's next poll (e.g. DEV_INFO) is treated exactly like a brand-new, never-registered reader and it reappears under GET /devices/unlisted on its own.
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
 *         description: Device deleted - its deviceId is free again and the reader will reappear as unlisted on its next poll
 *       400:
 *         description: This device has play/ticket history and can't be deleted - disable it instead
 *       403:
 *         description: Not authorized (cashiers cannot delete devices)
 *       404:
 *         description: Device not found
 */
deviceRouter.delete(
  "/:id",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("devices.manage"),
  deleteDeviceHandler,
);

/**
 * @openapi
 * /devices/{id}/theme:
 *   patch:
 *     summary: Upload/update a device's logo, background, idle-ad images and sound/ad settings
 *     description: Feeds directly into getDeviceTheme (§3.7) and DownloadImg (§3.8) - the reader picks up whatever's set here on its next getDeviceTheme poll. All fields optional; send only what you're changing.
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
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               logo:
 *                 type: string
 *                 format: binary
 *                 description: Recommended 200x200px, under 65KB
 *               background:
 *                 type: string
 *                 format: binary
 *                 description: Must be 480x800px, under 100KB
 *               ads:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *                 description: Up to 3 idle-ad images, each 480x800px, under 100KB
 *               frontColor:
 *                 type: string
 *                 example: "#FFFFFF"
 *               idleAdState:
 *                 type: integer
 *                 enum: [0, 1]
 *               idleAdInterval:
 *                 type: integer
 *                 example: 3
 *               soundCoin:
 *                 type: integer
 *                 enum: [0, 1]
 *               soundTicket:
 *                 type: integer
 *                 enum: [0, 1]
 *     responses:
 *       200:
 *         description: Theme updated
 *       404:
 *         description: Device not found
 */
deviceRouter.patch(
  "/:id/theme",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("devices.manage"),
  upload.fields([
    { name: "logo", maxCount: 1 },
    { name: "background", maxCount: 1 },
    { name: "ads", maxCount: 3 },
  ]),
  updateDeviceThemeHandler,
);

/**
 * @openapi
 * /devices/{id}/stock:
 *   get:
 *     summary: Current ticket/gift stock loaded into this device
 *     description: Only items that have EVER been loaded into this device show up here - a device nobody has loaded stock into simply has an empty list, which is the normal/expected state for most game machines (this feature is opt-in per device).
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
 *         description: Array of this device's own stock rows, each with low_stock/out_of_stock flags
 *       404:
 *         description: Device not found
 */
deviceRouter.get(
  "/:id/stock",
  // FIXED - this was tenant_super_admin/location_admin only, so a
  // cashier's GET request here always 403'd. The frontend's per-card
  // DeviceStockBadges on the Devices page treated that error exactly
  // like genuinely-empty stock, so every device showed "No
  // ticket/gift stock loaded" to a cashier regardless of the truth.
  // Cashiers only ever READ this (loading stock and the low-stock
  // alert list below both stay admin-only, unchanged), so giving them
  // real-count visibility here carries no extra risk.
  authorize("tenant_super_admin", "location_admin", "cashier"),
  getDeviceStockHandler,
);

/**
 * @openapi
 * /devices/{id}/stock:
 *   post:
 *     summary: Load tickets/gifts into this device from the branch's central inventory
 *     description: Atomically deducts `quantity` from the central InventoryItem's stock_qty and adds it to this device's own running balance. Fails with 400 if the central item doesn't have enough stock, or if the item belongs to a different branch than this device.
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
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [itemId, quantity]
 *             properties:
 *               itemId:
 *                 type: string
 *                 format: uuid
 *                 description: The central inventory item being loaded (tickets, a specific gift SKU, ...)
 *               quantity:
 *                 type: integer
 *                 example: 5000
 *               reorderLevel:
 *                 type: integer
 *                 description: Optional - this device's own low-stock threshold for this item (default 20)
 *     responses:
 *       201:
 *         description: Stock loaded - returns the updated device stock row, the central item's new stock_qty, and the movement recorded
 *       400:
 *         description: Not enough central stock, or item belongs to a different branch
 *       404:
 *         description: Device or inventory item not found
 */
deviceRouter.post(
  "/:id/stock",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("devices.manage"),
  validateRequestBody(loadDeviceStockSchema),
  loadDeviceStockHandler,
);

/**
 * @openapi
 * /devices/{id}/reboot:
 *   post:
 *     summary: Ask a card reader to restart itself (vendor Ver24 GET_BPARAM "reboot")
 *     description: Pull-based - this sets a flag and the reader gets reboot=1 on its next GET_BPARAM poll (within its DBPInterval, default 60s). The flag clears itself when the reader's start-up DEV_INFO arrives, and expires after 15 minutes if the reader never restarts.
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
 *         description: Reboot requested
 *       404:
 *         description: Device not found
 */
deviceRouter.post(
  "/:id/reboot",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("devices.manage"),
  rebootDeviceHandler,
);

/**
 * @openapi
 * /devices/{id}/reboot:
 *   delete:
 *     summary: Cancel a pending reader reboot request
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
 *         description: Reboot request cancelled
 *       404:
 *         description: Device not found
 */
deviceRouter.delete(
  "/:id/reboot",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("devices.manage"),
  cancelDeviceRebootHandler,
);

export default deviceRouter;
