// // // src/routers/v1/directSale.router.ts
// // import express from "express";
// // import {
// //   createDirectSaleHandler,
// //   listDirectSalesHandler,
// // } from "../../controllers/directSale.controller";
// // import { validateRequestBody } from "../../validators";
// // import { createDirectSaleSchema } from "../../dto/directSale.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const directSaleRouter = express.Router();

// // directSaleRouter.use(authenticate);

// // // Cashier included - both a prize sold for cash and a plain
// // // inventory item sold outright happen right at the counter, same as
// // // recharge or redemption.
// // directSaleRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   validateRequestBody(createDirectSaleSchema),
// //   createDirectSaleHandler,
// // );

// // directSaleRouter.get(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   listDirectSalesHandler,
// // );

// // export default directSaleRouter;

// // src/routers/v1/directSale.router.ts
// import express from "express";
// import { requirePermission } from "../../middlewares/requirePermission.middleware";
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
//   requirePermission("reports.view"),
//   listDirectSalesHandler,
// );

// export default directSaleRouter;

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
  editDirectSalePaymentModeHandler,
  listDirectSalesHandler,
} from "../../controllers/directSale.controller";
import { validateRequestBody } from "../../validators";
import {
  createDirectSaleSchema,
  editDirectSalePaymentModeSchema,
} from "../../dto/directSale.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";
import DirectSale from "../../db/models/directSale";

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

// Correct a mistaken payment mode. Super Admin and Store Manager only -
// cashiers cannot see the direct-sale list, so they cannot reach this.
directSaleRouter.patch(
  "/:id/payment-mode",
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("reports.view"),
  validateRequestBody(editDirectSalePaymentModeSchema),
  auditMoney({
    entityType: "money.direct_sale_payment_mode",
    action: "update",
    snapshot: async (req) => {
      const s = await DirectSale.findOne({
        where: { id: String(req.params.id), tenantId: req.user!.tenantId! },
        attributes: ["paymentMode", "totalAmount", "locationId"],
      });
      return s
        ? {
            paymentMode: s.paymentMode,
            totalAmount: s.totalAmount,
            locationId: s.locationId,
          }
        : null;
    },
    describe: ({ req, before, body }) => ({
      summary: `Direct sale payment mode changed ${before?.paymentMode ?? "?"} -> ${body.newPaymentMode}`,
      amount: before?.totalAmount ? Number(before.totalAmount) : null,
      reason: body.reason ?? null,
      locationId: (before?.locationId as string) ?? null,
      entityId: String(req.params.id),
      extra: { from: before?.paymentMode ?? null, to: body.newPaymentMode },
    }),
  }),
  editDirectSalePaymentModeHandler,
);

directSaleRouter.get(
  "/",
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("reports.view"),
  listDirectSalesHandler,
);

export default directSaleRouter;
