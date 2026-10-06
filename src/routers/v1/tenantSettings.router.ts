// import express from "express";
// import {
//   getReissueFeeHandler,
//   updateReissueFeeHandler,
//   getProfileHandler,
//   updateProfileHandler,
//   getSubscriptionStatusHandler,
//   updateLoginLogRetentionHandler,
//   getLoginLogRetentionHandler,
// } from "../../controllers/tenantSettings.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   updateReissueFeeSchema,
//   updateTenantProfileSchema,
// } from "../../dto/tenantSettings.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const tenantSettingsRouter = express.Router();
// tenantSettingsRouter.use(authenticate);

// // FIXED - reads now allowed for all three roles. Company name/logo/GST
// // info is non-sensitive business info a cashier or store manager should
// // legitimately see (it's the same info that appears on a receipt) - and
// // the sidebar/reissue-fee UI both need this to work for every role, not
// // just tenant_super_admin. Writes remain locked to tenant_super_admin.
// tenantSettingsRouter.get(
//   "/reissue-fee",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getReissueFeeHandler,
// );
// tenantSettingsRouter.patch(
//   "/reissue-fee",
//   authorize("tenant_super_admin"),
//   validateRequestBody(updateReissueFeeSchema),
//   updateReissueFeeHandler,
// );

// tenantSettingsRouter.get(
//   "/profile",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getProfileHandler,
// );
// tenantSettingsRouter.get(
//   "/subscription-status",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getSubscriptionStatusHandler,
// );
// tenantSettingsRouter.patch(
//   "/profile",
//   authorize("tenant_super_admin"),
//   validateRequestBody(updateTenantProfileSchema),
//   updateProfileHandler,
// );
// // NEW - login_logs retention. Read allowed for all three roles
// // (harmless info, matches the reissue-fee pattern above); only
// // tenant_super_admin can change it.
// tenantSettingsRouter.get(
//   "/login-log-retention",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getLoginLogRetentionHandler,
// );
// tenantSettingsRouter.patch(
//   "/login-log-retention",
//   authorize("tenant_super_admin"),
//   updateLoginLogRetentionHandler,
// );
// export default tenantSettingsRouter;

import express from "express";
import {
  getReissueFeeHandler,
  updateReissueFeeHandler,
  getProfileHandler,
  updateProfileHandler,
  getSubscriptionStatusHandler,
  updateLoginLogRetentionHandler,
  getLoginLogRetentionHandler,
  getPaymentGatewayConfigHandler,
  setPaymentGatewayConfigHandler,
} from "../../controllers/tenantSettings.controller";
import { validateRequestBody } from "../../validators";
import {
  updateReissueFeeSchema,
  updateTenantProfileSchema,
  setPaymentGatewayConfigSchema,
} from "../../dto/tenantSettings.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const tenantSettingsRouter = express.Router();
tenantSettingsRouter.use(authenticate);

// FIXED - reads now allowed for all three roles. Company name/logo/GST
// info is non-sensitive business info a cashier or store manager should
// legitimately see (it's the same info that appears on a receipt) - and
// the sidebar/reissue-fee UI both need this to work for every role, not
// just tenant_super_admin. Writes remain locked to tenant_super_admin.
tenantSettingsRouter.get(
  "/reissue-fee",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  getReissueFeeHandler,
);
tenantSettingsRouter.patch(
  "/reissue-fee",
  authorize("tenant_super_admin"),
  validateRequestBody(updateReissueFeeSchema),
  updateReissueFeeHandler,
);

tenantSettingsRouter.get(
  "/profile",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  getProfileHandler,
);
tenantSettingsRouter.get(
  "/subscription-status",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  getSubscriptionStatusHandler,
);
tenantSettingsRouter.patch(
  "/profile",
  authorize("tenant_super_admin"),
  validateRequestBody(updateTenantProfileSchema),
  updateProfileHandler,
);
// NEW - login_logs retention. Read allowed for all three roles
// (harmless info, matches the reissue-fee pattern above); only
// tenant_super_admin can change it.
tenantSettingsRouter.get(
  "/login-log-retention",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  getLoginLogRetentionHandler,
);
tenantSettingsRouter.patch(
  "/login-log-retention",
  authorize("tenant_super_admin"),
  updateLoginLogRetentionHandler,
);

// NEW - Razorpay gateway config. tenant_super_admin only in both
// directions, unlike reissue-fee/login-log-retention above - nothing
// about the active key_id needs to be visible to a location_admin or
// cashier.
tenantSettingsRouter.get(
  "/payment-gateway",
  authorize("tenant_super_admin"),
  getPaymentGatewayConfigHandler,
);
tenantSettingsRouter.put(
  "/payment-gateway",
  authorize("tenant_super_admin"),
  validateRequestBody(setPaymentGatewayConfigSchema),
  setPaymentGatewayConfigHandler,
);

export default tenantSettingsRouter;
