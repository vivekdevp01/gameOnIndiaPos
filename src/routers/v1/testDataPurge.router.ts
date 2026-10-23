// routers/v1/testDataPurge.router.ts
//
// Mounted at /data-purge. Super admin only (re-checked inside the service).
import express from "express";
import { validateRequestBody } from "../../validators";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { purgeCustomerSchema } from "../../dto/testDataPurge.dto";
import {
  previewPurgeCustomerHandler,
  purgeCustomerHandler,
} from "../../controllers/testDataPurge.controller";

const testDataPurgeRouter = express.Router();
testDataPurgeRouter.use(authenticate);

const superAdmin = authorize("tenant_super_admin");

testDataPurgeRouter.get(
  "/customers/:customerId/preview",
  superAdmin,
  previewPurgeCustomerHandler,
);
testDataPurgeRouter.post(
  "/customers/:customerId/purge",
  superAdmin,
  validateRequestBody(purgeCustomerSchema),
  purgeCustomerHandler,
);

export default testDataPurgeRouter;
