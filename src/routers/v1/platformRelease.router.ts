// src/routers/v1/platformRelease.router.ts   mounted at /api/v1/platform/app-releases
//
// Platform owner only. A tenant's own super admin never reaches any of this.
import express from "express";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import {
  auditHandler,
  clearBranchPolicyHandler,
  deleteHandler,
  devicesHandler,
  downloadLinkHandler,
  eventsHandler,
  getSettingsHandler,
  importHandler,
  listHandler,
  overviewHandler,
  publishHandler,
  scanHandler,
  setBranchPolicyHandler,
  setPausedHandler,
  setTenantPolicyHandler,
  storageHandler,
  unpublishHandler,
  updateMetaHandler,
} from "../../controllers/platformRelease.controller";

const platformReleaseRouter = express.Router();

platformReleaseRouter.use(authenticate);
platformReleaseRouter.use(authorize("platform_admin"));

// fixed paths first, then the /:id ones
platformReleaseRouter.get("/storage", storageHandler);
platformReleaseRouter.get("/scan", scanHandler);
platformReleaseRouter.get("/overview", overviewHandler);
platformReleaseRouter.get("/devices", devicesHandler);
platformReleaseRouter.get("/events", eventsHandler);
platformReleaseRouter.get("/audit", auditHandler);
platformReleaseRouter.get("/settings", getSettingsHandler);
platformReleaseRouter.put("/settings", setPausedHandler);
platformReleaseRouter.post("/import", importHandler);
platformReleaseRouter.get("/", listHandler);

platformReleaseRouter.put("/tenants/:tenantId/policy", setTenantPolicyHandler);
platformReleaseRouter.put(
  "/tenants/:tenantId/locations/:locationId/policy",
  setBranchPolicyHandler,
);
platformReleaseRouter.delete(
  "/tenants/:tenantId/locations/:locationId/policy",
  clearBranchPolicyHandler,
);

platformReleaseRouter.patch("/:id", updateMetaHandler);
platformReleaseRouter.post("/:id/publish", publishHandler);
platformReleaseRouter.post("/:id/unpublish", unpublishHandler);
platformReleaseRouter.get("/:id/download-link", downloadLinkHandler);
platformReleaseRouter.delete("/:id", deleteHandler);

export default platformReleaseRouter;
