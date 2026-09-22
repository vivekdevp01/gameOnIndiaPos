// src/routes/v1/deviceFirmware.router.ts
import express from "express";
import multer from "multer";
import {
  uploadFirmwareHandler,
  listFirmwareHandler,
  getCurrentFirmwareHandler,
  setCurrentFirmwareHandler,
  deleteFirmwareVersionHandler,
} from "../../controllers/deviceFirmware.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const upload = multer({ storage: multer.memoryStorage() });
const deviceFirmwareRouter = express.Router();
deviceFirmwareRouter.use(authenticate);

/**
 * @openapi
 * /device-firmware:
 *   get:
 *     summary: List every uploaded firmware version, newest first
 *     description: Global - not branch-scoped, not even tenant-scoped. Firmware is a hardware-model (T12A/P08A) concern shared across every reader everywhere.
 *     tags: [DeviceFirmware]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Firmware version history, most recent first
 *         content:
 *           application/json:
 *             example:
 *               message: Firmware versions found successfully
 *               success: true
 *               data:
 *                 - id: 9f1e2a30-1111-4444-8888-000000000001
 *                   version: "1007e"
 *                   fileUrl: https://res.cloudinary.com/.../T12A_VT_Ver1007e.upd
 *                   fileSizeBytes: 1274152
 *                   isCurrent: true
 *                   uploadedBy: 3f6b2a10-1111-4444-8888-000000000099
 *                   createdAt: "2026-09-21T09:00:00.000Z"
 */
deviceFirmwareRouter.get("/", listFirmwareHandler);

/**
 * @openapi
 * /device-firmware/current:
 *   get:
 *     summary: Get whichever firmware version is currently marked active
 *     description: This is what getDeviceTheme (§3.7) compares every reader's reported ModuleVer against, to decide whether to set updateFirmware=1.
 *     tags: [DeviceFirmware]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: The currently-active firmware version, or null if none uploaded yet
 */
// IMPORTANT: registered before "/:id"-style routes - Express matches
// in order, and "/:id" would otherwise swallow "/current" as if "id"
// were the literal string "current".
deviceFirmwareRouter.get("/current", getCurrentFirmwareHandler);

/**
 * @openapi
 * /device-firmware:
 *   post:
 *     summary: Upload a new firmware version - tenant_super_admin only
 *     description: Sets the new version as current immediately (the previous current version is kept in history, not deleted). Every reader's getDeviceTheme call from now on compares against this new version.
 *     tags: [DeviceFirmware]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [file, version]
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: The vendor's .upd firmware file
 *               version:
 *                 type: string
 *                 description: Version string reported by the device (e.g. ModuleVer) - must exactly match what a reader will report once flashed
 *                 example: "1007e"
 *     responses:
 *       201:
 *         description: Firmware uploaded and set as current
 *       400:
 *         description: Missing file/version, or this version string was already uploaded
 *       403:
 *         description: Not authorized (only tenant_super_admin can upload firmware)
 */
deviceFirmwareRouter.post(
  "/",
  authorize("tenant_super_admin"),
  upload.single("file"),
  uploadFirmwareHandler,
);

/**
 * @openapi
 * /device-firmware/{id}/set-current:
 *   patch:
 *     summary: Roll back/re-activate an already-uploaded firmware version - tenant_super_admin only
 *     description: No re-upload needed - the file is already stored from its original upload, this just flips which row is marked current.
 *     tags: [DeviceFirmware]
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
 *         description: Current firmware version updated
 *       400:
 *         description: Firmware version not found
 *       403:
 *         description: Not authorized
 */
deviceFirmwareRouter.patch(
  "/:id/set-current",
  authorize("tenant_super_admin"),
  setCurrentFirmwareHandler,
);
deviceFirmwareRouter.delete(
  "/:id",
  authorize("tenant_super_admin"),
  deleteFirmwareVersionHandler,
);

export default deviceFirmwareRouter;
