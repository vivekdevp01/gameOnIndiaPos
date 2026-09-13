// import express from "express";
// import {
//   getReissueFeeHandler,
//   updateReissueFeeHandler,
//   getProfileHandler,
//   updateProfileHandler,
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
// tenantSettingsRouter.patch(
//   "/profile",
//   authorize("tenant_super_admin"),
//   validateRequestBody(updateTenantProfileSchema),
//   updateProfileHandler,
// );

// export default tenantSettingsRouter;
import express from "express";
import {
  getReissueFeeHandler,
  updateReissueFeeHandler,
  getProfileHandler,
  updateProfileHandler,
  getSubscriptionStatusHandler,
} from "../../controllers/tenantSettings.controller";
import { validateRequestBody } from "../../validators";
import {
  updateReissueFeeSchema,
  updateTenantProfileSchema,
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

export default tenantSettingsRouter;
