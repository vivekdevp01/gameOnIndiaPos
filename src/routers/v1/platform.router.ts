// // // // // routers/v1/platform.router.ts
// // // // import express from "express";
// // // // import {
// // // //   listPlansHandler,
// // // //   createPlanHandler,
// // // //   updatePlanHandler,
// // // //   deactivatePlanHandler,
// // // //   reactivatePlanHandler,
// // // //   listTenantsHandler,
// // // //   getPlatformSummaryHandler,
// // // //   createTenantHandler,
// // // //   updateTenantHandler,
// // // //   suspendOrDeleteTenantHandler,
// // // //   reactivateTenantHandler,
// // // // } from "../../controllers/platform.controller";
// // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // import { authorize } from "../../middlewares/authorize.middleware";

// // // // const platformRouter = express.Router();

// // // // platformRouter.use(authenticate);
// // // // // Every route here manages every tenant on the entire SaaS - locked
// // // // // to platform_admin only, no exceptions. A tenant_super_admin (even
// // // // // one managing a large customer) has zero business seeing this.
// // // // platformRouter.use(authorize("platform_admin"));

// // // // platformRouter.get("/plans", listPlansHandler);
// // // // platformRouter.post("/plans", createPlanHandler);
// // // // platformRouter.put("/plans/:id", updatePlanHandler);
// // // // platformRouter.delete("/plans/:id", deactivatePlanHandler);
// // // // platformRouter.post("/plans/:id/reactivate", reactivatePlanHandler);

// // // // platformRouter.get("/tenants", listTenantsHandler);
// // // // platformRouter.get("/summary", getPlatformSummaryHandler);
// // // // platformRouter.post("/tenants", createTenantHandler);
// // // // platformRouter.put("/tenants/:id", updateTenantHandler);
// // // // // Same route, branches on ?hard=true - matches exactly what the
// // // // // frontend's suspendTenant()/hardDeleteTenant() already call.
// // // // platformRouter.delete("/tenants/:id", suspendOrDeleteTenantHandler);
// // // // platformRouter.post("/tenants/:id/reactivate", reactivateTenantHandler);

// // // // export default platformRouter;
// // // // routers/v1/platform.router.ts
// // // import express from "express";
// // // import {
// // //   listPlansHandler,
// // //   createPlanHandler,
// // //   updatePlanHandler,
// // //   deactivatePlanHandler,
// // //   reactivatePlanHandler,
// // //   listTenantsHandler,
// // //   getTenantDetailHandler,
// // //   getPlatformSummaryHandler,
// // //   createTenantHandler,
// // //   updateTenantHandler,
// // //   suspendOrDeleteTenantHandler,
// // //   reactivateTenantHandler,
// // //   bulkTenantActionHandler,
// // //   extendSubscriptionHandler,
// // //   sendTestEmailHandler,
// // // } from "../../controllers/platform.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const platformRouter = express.Router();

// // // platformRouter.use(authenticate);
// // // // Every route here manages every tenant on the entire SaaS - locked
// // // // to platform_admin only, no exceptions. A tenant_super_admin (even
// // // // one managing a large customer) has zero business seeing this.
// // // platformRouter.use(authorize("platform_admin"));

// // // platformRouter.get("/plans", listPlansHandler);
// // // platformRouter.post("/plans", createPlanHandler);
// // // platformRouter.put("/plans/:id", updatePlanHandler);
// // // platformRouter.delete("/plans/:id", deactivatePlanHandler);
// // // platformRouter.post("/plans/:id/reactivate", reactivatePlanHandler);

// // // platformRouter.get("/tenants", listTenantsHandler);
// // // platformRouter.get("/tenants/:id", getTenantDetailHandler);
// // // platformRouter.get("/summary", getPlatformSummaryHandler);
// // // platformRouter.post("/tenants", createTenantHandler);
// // // platformRouter.post("/tenants/bulk-action", bulkTenantActionHandler);
// // // platformRouter.put("/tenants/:id", updateTenantHandler);
// // // platformRouter.post(
// // //   "/tenants/:id/extend-subscription",
// // //   extendSubscriptionHandler,
// // // );
// // // platformRouter.post("/test-email", sendTestEmailHandler);
// // // // Same route, branches on ?hard=true - matches exactly what the
// // // // frontend's suspendTenant()/hardDeleteTenant() already call.
// // // platformRouter.delete("/tenants/:id", suspendOrDeleteTenantHandler);
// // // platformRouter.post("/tenants/:id/reactivate", reactivateTenantHandler);

// // // export default platformRouter;

// // // routers/v1/platform.router.ts
// // import express from "express";
// // import {
// //   listPlansHandler,
// //   createPlanHandler,
// //   updatePlanHandler,
// //   deactivatePlanHandler,
// //   reactivatePlanHandler,
// //   listTenantsHandler,
// //   getTenantDetailHandler,
// //   getPlatformSummaryHandler,
// //   createTenantHandler,
// //   updateTenantHandler,
// //   suspendOrDeleteTenantHandler,
// //   reactivateTenantHandler,
// //   bulkTenantActionHandler,
// //   extendSubscriptionHandler,
// //   sendTestEmailHandler,
// //   recordPaymentHandler,
// //   getPaymentHistoryHandler,
// //   getAuditLogHandler,
// // } from "../../controllers/platform.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const platformRouter = express.Router();

// // platformRouter.use(authenticate);
// // // Every route here manages every tenant on the entire SaaS - locked
// // // to platform_admin only, no exceptions. A tenant_super_admin (even
// // // one managing a large customer) has zero business seeing this.
// // platformRouter.use(authorize("platform_admin"));

// // platformRouter.get("/plans", listPlansHandler);
// // platformRouter.post("/plans", createPlanHandler);
// // platformRouter.put("/plans/:id", updatePlanHandler);
// // platformRouter.delete("/plans/:id", deactivatePlanHandler);
// // platformRouter.post("/plans/:id/reactivate", reactivatePlanHandler);

// // platformRouter.get("/tenants", listTenantsHandler);
// // platformRouter.get("/tenants/:id", getTenantDetailHandler);
// // platformRouter.get("/summary", getPlatformSummaryHandler);
// // platformRouter.post("/tenants", createTenantHandler);
// // platformRouter.post("/tenants/bulk-action", bulkTenantActionHandler);
// // platformRouter.put("/tenants/:id", updateTenantHandler);
// // platformRouter.post(
// //   "/tenants/:id/extend-subscription",
// //   extendSubscriptionHandler,
// // );
// // platformRouter.post("/tenants/:id/payments", recordPaymentHandler);
// // platformRouter.get("/tenants/:id/payments", getPaymentHistoryHandler);
// // platformRouter.get("/tenants/:id/audit-log", getAuditLogHandler);
// // platformRouter.post("/test-email", sendTestEmailHandler);
// // // Same route, branches on ?hard=true - matches exactly what the
// // // frontend's suspendTenant()/hardDeleteTenant() already call.
// // platformRouter.delete("/tenants/:id", suspendOrDeleteTenantHandler);
// // platformRouter.post("/tenants/:id/reactivate", reactivateTenantHandler);

// // export default platformRouter;

// // routers/v1/platform.router.ts
// import express from "express";
// import {
//   listPlansHandler,
//   createPlanHandler,
//   updatePlanHandler,
//   deactivatePlanHandler,
//   reactivatePlanHandler,
//   listTenantsHandler,
//   getTenantDetailHandler,
//   getPlatformSummaryHandler,
//   createTenantHandler,
//   updateTenantHandler,
//   suspendOrDeleteTenantHandler,
//   reactivateTenantHandler,
//   bulkTenantActionHandler,
//   extendSubscriptionHandler,
//   sendTestEmailHandler,
//   recordPaymentHandler,
//   getPaymentHistoryHandler,
//   getAuditLogHandler,
//   getTenantBranchesHandler,
//   getTenantStaffHandler,
// } from "../../controllers/platform.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const platformRouter = express.Router();

// platformRouter.use(authenticate);
// // Every route here manages every tenant on the entire SaaS - locked
// // to platform_admin only, no exceptions. A tenant_super_admin (even
// // one managing a large customer) has zero business seeing this.
// platformRouter.use(authorize("platform_admin"));

// platformRouter.get("/plans", listPlansHandler);
// platformRouter.post("/plans", createPlanHandler);
// platformRouter.put("/plans/:id", updatePlanHandler);
// platformRouter.delete("/plans/:id", deactivatePlanHandler);
// platformRouter.post("/plans/:id/reactivate", reactivatePlanHandler);

// platformRouter.get("/tenants", listTenantsHandler);
// platformRouter.get("/tenants/:id", getTenantDetailHandler);
// platformRouter.get("/summary", getPlatformSummaryHandler);
// platformRouter.post("/tenants", createTenantHandler);
// platformRouter.post("/tenants/bulk-action", bulkTenantActionHandler);
// platformRouter.put("/tenants/:id", updateTenantHandler);
// platformRouter.post(
//   "/tenants/:id/extend-subscription",
//   extendSubscriptionHandler,
// );
// platformRouter.post("/tenants/:id/payments", recordPaymentHandler);
// platformRouter.get("/tenants/:id/payments", getPaymentHistoryHandler);
// platformRouter.get("/tenants/:id/audit-log", getAuditLogHandler);
// platformRouter.get("/tenants/:id/branches", getTenantBranchesHandler);
// platformRouter.get("/tenants/:id/staff", getTenantStaffHandler);
// platformRouter.post("/test-email", sendTestEmailHandler);
// // Same route, branches on ?hard=true - matches exactly what the
// // frontend's suspendTenant()/hardDeleteTenant() already call.
// platformRouter.delete("/tenants/:id", suspendOrDeleteTenantHandler);
// platformRouter.post("/tenants/:id/reactivate", reactivateTenantHandler);

// export default platformRouter;

// routers/v1/platform.router.ts
import express from "express";
import {
  listPlansHandler,
  createPlanHandler,
  updatePlanHandler,
  deactivatePlanHandler,
  reactivatePlanHandler,
  listTenantsHandler,
  getTenantDetailHandler,
  getPlatformSummaryHandler,
  createTenantHandler,
  updateTenantHandler,
  suspendOrDeleteTenantHandler,
  reactivateTenantHandler,
  bulkTenantActionHandler,
  extendSubscriptionHandler,
  sendTestEmailHandler,
  recordPaymentHandler,
  getPaymentHistoryHandler,
  getAuditLogHandler,
  getTenantBranchesHandler,
  getTenantStaffHandler,
  getMaintenanceStatusHandler,
  updateMaintenanceModeHandler,
} from "../../controllers/platform.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const platformRouter = express.Router();

platformRouter.use(authenticate);
// Every route here manages every tenant on the entire SaaS - locked
// to platform_admin only, no exceptions. A tenant_super_admin (even
// one managing a large customer) has zero business seeing this.
platformRouter.use(authorize("platform_admin"));

platformRouter.get("/plans", listPlansHandler);
platformRouter.post("/plans", createPlanHandler);
platformRouter.put("/plans/:id", updatePlanHandler);
platformRouter.delete("/plans/:id", deactivatePlanHandler);
platformRouter.post("/plans/:id/reactivate", reactivatePlanHandler);

platformRouter.get("/tenants", listTenantsHandler);
platformRouter.get("/tenants/:id", getTenantDetailHandler);
platformRouter.get("/summary", getPlatformSummaryHandler);
platformRouter.post("/tenants", createTenantHandler);
platformRouter.post("/tenants/bulk-action", bulkTenantActionHandler);
platformRouter.put("/tenants/:id", updateTenantHandler);
platformRouter.post(
  "/tenants/:id/extend-subscription",
  extendSubscriptionHandler,
);
platformRouter.post("/tenants/:id/payments", recordPaymentHandler);
platformRouter.get("/tenants/:id/payments", getPaymentHistoryHandler);
platformRouter.get("/tenants/:id/audit-log", getAuditLogHandler);
platformRouter.get("/tenants/:id/branches", getTenantBranchesHandler);
platformRouter.get("/tenants/:id/staff", getTenantStaffHandler);
platformRouter.post("/test-email", sendTestEmailHandler);
// Same route, branches on ?hard=true - matches exactly what the
// frontend's suspendTenant()/hardDeleteTenant() already call.
platformRouter.delete("/tenants/:id", suspendOrDeleteTenantHandler);
platformRouter.post("/tenants/:id/reactivate", reactivateTenantHandler);
// NEW - platform-wide customer-app maintenance toggle. Same
// authenticate + authorize("platform_admin") guard above already
// covers these two, nothing extra needed.
platformRouter.get("/maintenance", getMaintenanceStatusHandler);
platformRouter.put("/maintenance", updateMaintenanceModeHandler);

export default platformRouter;
