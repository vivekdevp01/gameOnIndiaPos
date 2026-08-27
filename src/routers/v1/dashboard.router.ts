// // src/routers/v1/dashboard.router.ts
// import express from "express";
// import {
//   getSuperAdminDashboardHandler,
//   getStoreManagerDashboardHandler,
//   getAiInsightsHandler,
// } from "../../controllers/dashboard.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const dashboardRouter = express.Router();

// dashboardRouter.use(authenticate);

// dashboardRouter.get(
//   "/super-admin",
//   authorize("tenant_super_admin"),
//   getSuperAdminDashboardHandler,
// );

// dashboardRouter.get(
//   "/store-manager",
//   authorize("tenant_super_admin", "location_admin"),
//   getStoreManagerDashboardHandler,
// );

// dashboardRouter.get(
//   "/insights",
//   authorize("tenant_super_admin", "location_admin"),
//   getAiInsightsHandler,
// );

// export default dashboardRouter;

// src/routers/v1/dashboard.router.ts
import express from "express";
import {
  getSuperAdminDashboardHandler,
  getStoreManagerDashboardHandler,
  getAiInsightsHandler,
  getCashierDashboardHandler,
} from "../../controllers/dashboard.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const dashboardRouter = express.Router();

dashboardRouter.use(authenticate);

dashboardRouter.get(
  "/super-admin",
  authorize("tenant_super_admin"),
  getSuperAdminDashboardHandler,
);

dashboardRouter.get(
  "/store-manager",
  authorize("tenant_super_admin", "location_admin"),
  getStoreManagerDashboardHandler,
);

dashboardRouter.get(
  "/insights",
  authorize("tenant_super_admin", "location_admin"),
  getAiInsightsHandler,
);
dashboardRouter.get(
  "/cashier",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  getCashierDashboardHandler,
);

export default dashboardRouter;
