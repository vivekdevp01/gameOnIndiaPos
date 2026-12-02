// import express from "express";
// import {
//   listGstProfilesHandler,
//   listActiveGstProfilesHandler,
//   createGstProfileHandler,
//   updateGstProfileHandler,
//   deleteGstProfileHandler,
//   activateGstProfileHandler,
//   deactivateGstProfileHandler,
// } from "../../controllers/tenantGstProfile.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   createGstProfileSchema,
//   updateGstProfileSchema,
// } from "../../dto/tenantGstProfile.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { requireFeature } from "../../middlewares/requireFeature.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const gstProfileRouter = express.Router();
// gstProfileRouter.use(authenticate);
// // NEW - gated behind "multi_gstin"
// gstProfileRouter.use(requireFeature("multi_gstin"));

// gstProfileRouter.get(
//   "/",
//   authorize("tenant_super_admin"),
//   listGstProfilesHandler,
// );
// gstProfileRouter.get(
//   "/active",
//   authorize("tenant_super_admin"),
//   listActiveGstProfilesHandler,
// );
// gstProfileRouter.post(
//   "/",
//   authorize("tenant_super_admin"),
//   validateRequestBody(createGstProfileSchema),
//   createGstProfileHandler,
// );
// gstProfileRouter.patch(
//   "/:id",
//   authorize("tenant_super_admin"),
//   validateRequestBody(updateGstProfileSchema),
//   updateGstProfileHandler,
// );
// gstProfileRouter.delete(
//   "/:id",
//   authorize("tenant_super_admin"),
//   deleteGstProfileHandler,
// );
// gstProfileRouter.post(
//   "/:id/activate",
//   authorize("tenant_super_admin"),
//   activateGstProfileHandler,
// );
// gstProfileRouter.post(
//   "/:id/deactivate",
//   authorize("tenant_super_admin"),
//   deactivateGstProfileHandler,
// );

// export default gstProfileRouter;

import express from "express";
import {
  listGstProfilesHandler,
  listActiveGstProfilesHandler,
  createGstProfileHandler,
  updateGstProfileHandler,
  deleteGstProfileHandler,
  activateGstProfileHandler,
  deactivateGstProfileHandler,
} from "../../controllers/tenantGstProfile.controller";
import { validateRequestBody } from "../../validators";
import {
  createGstProfileSchema,
  updateGstProfileSchema,
} from "../../dto/tenantGstProfile.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { requireFeature } from "../../middlewares/requireFeature.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { requirePermission } from "../../middlewares/requirePermission.middleware";

const gstProfileRouter = express.Router();
gstProfileRouter.use(authenticate);
// NEW - gated behind "multi_gstin"
gstProfileRouter.use(requireFeature("multi_gstin"));

gstProfileRouter.get(
  "/",
  authorize("tenant_super_admin"),
  listGstProfilesHandler,
);
gstProfileRouter.get(
  "/active",
  // read-only list used by the invoice form - anyone who may view invoices
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("invoices.view"),
  listActiveGstProfilesHandler,
);
gstProfileRouter.post(
  "/",
  authorize("tenant_super_admin"),
  validateRequestBody(createGstProfileSchema),
  createGstProfileHandler,
);
gstProfileRouter.patch(
  "/:id",
  authorize("tenant_super_admin"),
  validateRequestBody(updateGstProfileSchema),
  updateGstProfileHandler,
);
gstProfileRouter.delete(
  "/:id",
  authorize("tenant_super_admin"),
  deleteGstProfileHandler,
);
gstProfileRouter.post(
  "/:id/activate",
  authorize("tenant_super_admin"),
  activateGstProfileHandler,
);
gstProfileRouter.post(
  "/:id/deactivate",
  authorize("tenant_super_admin"),
  deactivateGstProfileHandler,
);

export default gstProfileRouter;
