// // src/routers/v1/directSale.router.ts
// import express from "express";
// import {
//   createDirectSaleHandler,
//   listDirectSalesHandler,
// } from "../../controllers/directSale.controller";
// import { validateRequestBody } from "../../validators";
// import { createDirectSaleSchema } from "../../dto/directSale.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const directSaleRouter = express.Router();

// directSaleRouter.use(authenticate);

// // Cashier included - both a prize sold for cash and a plain
// // inventory item sold outright happen right at the counter, same as
// // recharge or redemption.
// directSaleRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   validateRequestBody(createDirectSaleSchema),
//   createDirectSaleHandler,
// );

// directSaleRouter.get(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   listDirectSalesHandler,
// );

// export default directSaleRouter;

// src/routers/v1/directSale.router.ts
import express from "express";
import { requirePermission } from "../../middlewares/requirePermission.middleware";
import {
  createDirectSaleHandler,
  listDirectSalesHandler,
} from "../../controllers/directSale.controller";
import { validateRequestBody } from "../../validators";
import { createDirectSaleSchema } from "../../dto/directSale.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const directSaleRouter = express.Router();

directSaleRouter.use(authenticate);

// Cashier included - both a prize sold for cash and a plain
// inventory item sold outright happen right at the counter, same as
// recharge or redemption.
directSaleRouter.post(
  "/",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  validateRequestBody(createDirectSaleSchema),
  createDirectSaleHandler,
);

directSaleRouter.get(
  "/",
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("reports.view"),
  listDirectSalesHandler,
);

export default directSaleRouter;
