// import express from "express";
// import {
//   createTenantHandler,
//   getTenantByIdHandler,
//   getTenantBySlugHandler,
//   listActiveTenantsHandler,
//   updateTenantHandler,
//   suspendTenantHandler,
//   reactivateTenantHandler,
//   deleteTenantHandler,
// } from "../../controllers/tenant.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   createTenantSchema,
//   updateTenantSchema,
// } from "../../validators/tenant.validator";

// // NOTE: every route below must also sit behind an isPlatformAdmin auth
// // middleware once auth is wired in - tenant management is your own SaaS
// // admin surface, never something GameOn's own super admin or branch
// // admins should be able to reach.

// const tenantRouter = express.Router();

// tenantRouter.post(
//   "/",
//   validateRequestBody(createTenantSchema),
//   createTenantHandler,
// );

// tenantRouter.get("/", listActiveTenantsHandler);

// tenantRouter.get("/slug/:slug", getTenantBySlugHandler);

// tenantRouter.get("/:id", getTenantByIdHandler);

// tenantRouter.patch(
//   "/:id",
//   validateRequestBody(updateTenantSchema),
//   updateTenantHandler,
// );

// tenantRouter.post("/:id/suspend", suspendTenantHandler);

// tenantRouter.post("/:id/reactivate", reactivateTenantHandler);

// tenantRouter.delete("/:id", deleteTenantHandler);

// export default tenantRouter;

import express from "express";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { requireDeploymentMode } from "../../middlewares/requireDeploymentMode.middleware";
import {
  createTenantHandler,
  getTenantByIdHandler,
  getTenantBySlugHandler,
  listActiveTenantsHandler,
  updateTenantHandler,
  suspendTenantHandler,
  reactivateTenantHandler,
  deleteTenantHandler,
} from "../../controllers/tenant.controller";
import { validateRequestBody } from "../../validators";
import {
  createTenantSchema,
  updateTenantSchema,
} from "../../validators/tenant.validator";

// NOTE: every route below must also sit behind an isPlatformAdmin auth
// middleware once auth is wired in - tenant management is your own SaaS
// admin surface, never something GameOn's own super admin or branch
// admins should be able to reach.

const tenantRouter = express.Router();

// Tenant management is a platform-admin job only (the same job /platform/tenants
// does). This router used to have NO login check at all - anyone on the internet
// could list every tenant (bank details included), suspend or delete one.
tenantRouter.use(requireDeploymentMode("internal"));
tenantRouter.use(authenticate);
tenantRouter.use(authorize("platform_admin"));

tenantRouter.post(
  "/",
  validateRequestBody(createTenantSchema),
  createTenantHandler,
);

tenantRouter.get("/", listActiveTenantsHandler);

tenantRouter.get("/slug/:slug", getTenantBySlugHandler);

tenantRouter.get("/:id", getTenantByIdHandler);

tenantRouter.patch(
  "/:id",
  validateRequestBody(updateTenantSchema),
  updateTenantHandler,
);

tenantRouter.post("/:id/suspend", suspendTenantHandler);

tenantRouter.post("/:id/reactivate", reactivateTenantHandler);

tenantRouter.delete("/:id", deleteTenantHandler);

export default tenantRouter;
