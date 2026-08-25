// src/routers/v1/offlineSync.router.ts
import express from "express";
import {
  syncOfflineQueueHandler,
  listOfflineSyncLogsHandler,
} from "../../controllers/offlineSync.controller";
import { validateRequestBody } from "../../validators";
import { syncOfflineQueueSchema } from "../../dto/offlineSync.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const offlineSyncRouter = express.Router();

offlineSyncRouter.use(authenticate);

// cashier included deliberately - this endpoint exists specifically
// for the Cashier POS app to call once it reconnects, not just admins.
offlineSyncRouter.post(
  "/sync",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  validateRequestBody(syncOfflineQueueSchema),
  syncOfflineQueueHandler,
);

offlineSyncRouter.get(
  "/logs",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  listOfflineSyncLogsHandler,
);

export default offlineSyncRouter;
