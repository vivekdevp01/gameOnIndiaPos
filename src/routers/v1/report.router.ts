

import express from "express";
import {
  getPaymentReportHandler,
  getLostCardReportHandler,
  getCustomerActivityReportHandler,
  getCustomerPackageReportHandler,
  getDirectSaleReportHandler,
  getTokenRedeemReportHandler,
} from "../../controllers/report.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const reportRouter = express.Router();
reportRouter.use(authenticate);

reportRouter.get(
  "/payments",
  authorize("tenant_super_admin", "location_admin"),
  getPaymentReportHandler,
);

reportRouter.get(
  "/lost-cards",
  authorize("tenant_super_admin", "location_admin"),
  getLostCardReportHandler,
);

reportRouter.get(
  "/customer-activity",
  authorize("tenant_super_admin", "location_admin"),
  getCustomerActivityReportHandler,
);

reportRouter.get(
  "/customer-packages",
  authorize("tenant_super_admin", "location_admin"),
  getCustomerPackageReportHandler,
);

reportRouter.get(
  "/token-redeem",
  authorize("tenant_super_admin", "location_admin"),
  getTokenRedeemReportHandler,
);

reportRouter.get(
  "/direct-sale",
  authorize("tenant_super_admin", "location_admin"),
  getDirectSaleReportHandler,
);

export default reportRouter;
