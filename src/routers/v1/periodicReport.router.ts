import express from "express";
import {
  getPeriodicSettingsHandler,
  updatePeriodicSettingsHandler,
  sendTestPeriodicHandler,
  getPeriodicLogHandler,
} from "../../controllers/periodicReport.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { requirePermission } from "../../middlewares/requirePermission.middleware";

const periodicReportRouter = express.Router();
periodicReportRouter.use(authenticate);

periodicReportRouter.get(
  "/settings",
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("eod.view"),
  getPeriodicSettingsHandler,
);
periodicReportRouter.get(
  "/log",
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("eod.view"),
  getPeriodicLogHandler,
);
periodicReportRouter.put(
  "/settings/:scope",
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("eod.run"),
  updatePeriodicSettingsHandler,
);
periodicReportRouter.post(
  "/settings/:scope/send-test",
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("eod.run"),
  sendTestPeriodicHandler,
);

export default periodicReportRouter;
