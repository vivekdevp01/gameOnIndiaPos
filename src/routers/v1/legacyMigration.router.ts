// routers/v1/legacyMigration.router.ts
//
// Mounted at /legacy-migration. Every route needs a logged-in user.
// Settings are super-admin only; the migration helpers (preview / OTP /
// approval) are for whoever is allowed to migrate; manual override is for
// Store Manager / super admin only (re-checked inside the service).
import express from "express";
import { validateRequestBody } from "../../validators";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import {
  legacyAdditionalSchema,
  legacyApprovalSchema,
  legacyManualSchema,
  legacyPreviewSchema,
  legacySendOtpSchema,
  legacySettingsSchema,
  legacyVerifyOtpSchema,
} from "../../dto/legacyMigration.dto";
import {
  createLegacyApprovalHandler,
  getLegacySettingsHandler,
  legacyClaimsReportHandler,
  getLegacyStatusHandler,
  migrateAdditionalHandler,
  migrateManualHandler,
  previewLegacyHandler,
  sendLegacyOtpHandler,
  updateLegacySettingsHandler,
  verifyLegacyOtpHandler,
} from "../../controllers/legacyMigration.controller";

const legacyMigrationRouter = express.Router();
legacyMigrationRouter.use(authenticate);

const migrators = authorize("tenant_super_admin", "location_admin", "cashier");
const admins = authorize("tenant_super_admin", "location_admin");

legacyMigrationRouter.get("/status", migrators, getLegacyStatusHandler);

legacyMigrationRouter.get(
  "/settings",
  authorize("tenant_super_admin"),
  getLegacySettingsHandler,
);
legacyMigrationRouter.put(
  "/settings",
  authorize("tenant_super_admin"),
  validateRequestBody(legacySettingsSchema),
  updateLegacySettingsHandler,
);

legacyMigrationRouter.post(
  "/preview",
  migrators,
  validateRequestBody(legacyPreviewSchema),
  previewLegacyHandler,
);
legacyMigrationRouter.post(
  "/otp/send",
  migrators,
  validateRequestBody(legacySendOtpSchema),
  sendLegacyOtpHandler,
);
legacyMigrationRouter.post(
  "/otp/verify",
  migrators,
  validateRequestBody(legacyVerifyOtpSchema),
  verifyLegacyOtpHandler,
);
legacyMigrationRouter.post(
  "/approval",
  migrators,
  validateRequestBody(legacyApprovalSchema),
  createLegacyApprovalHandler,
);

legacyMigrationRouter.get("/report", admins, legacyClaimsReportHandler);

legacyMigrationRouter.post(
  "/manual",
  admins,
  validateRequestBody(legacyManualSchema),
  migrateManualHandler,
);
legacyMigrationRouter.post(
  "/cards/:cardId/additional",
  migrators,
  validateRequestBody(legacyAdditionalSchema),
  migrateAdditionalHandler,
);

export default legacyMigrationRouter;
