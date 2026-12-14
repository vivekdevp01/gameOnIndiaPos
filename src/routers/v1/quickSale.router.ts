import express from "express";
import {
  quickSaleStatusHandler,
  ensureSalesAccountHandler,
  createQuickSaleHandler,
  listQuickSalesHandler,
} from "../../controllers/quickSale.controller";
import { validateRequestBody } from "../../validators";
import {
  ensureSalesAccountSchema,
  createQuickSaleSchema,
} from "../../dto/quickSale.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

/** mounted at /api/v1/quick-sale */
const quickSaleRouter = express.Router();
quickSaleRouter.use(authenticate);

const staff = authorize("tenant_super_admin", "location_admin", "cashier");

quickSaleRouter.get("/status", staff, quickSaleStatusHandler);
quickSaleRouter.get("/sales", staff, listQuickSalesHandler);
quickSaleRouter.post(
  "/sales",
  staff,
  validateRequestBody(createQuickSaleSchema),
  createQuickSaleHandler,
);
quickSaleRouter.post(
  "/account",
  authorize("tenant_super_admin"),
  validateRequestBody(ensureSalesAccountSchema),
  ensureSalesAccountHandler,
);

export default quickSaleRouter;
