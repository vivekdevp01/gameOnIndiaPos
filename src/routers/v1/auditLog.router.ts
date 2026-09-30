import express from "express";
import {
  listAuditLogsHandler,
  createExportLogHandler,
} from "../../controllers/auditLog.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const auditLogRouter = express.Router();
auditLogRouter.use(authenticate);

// NEW - export-logging is open to any authenticated staff role (not
// gated to super_admin/location_admin), since anyone who can
// generate a PDF/Excel export can also have it logged.
auditLogRouter.post("/", createExportLogHandler);

// Viewing the audit log itself stays restricted, same as before.
auditLogRouter.use(authorize("tenant_super_admin", "location_admin"));
auditLogRouter.get("/", listAuditLogsHandler);

export default auditLogRouter;
