// // import express from "express";
// // import { getPaymentReportHandler } from "../../controllers/report.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const reportRouter = express.Router();
// // reportRouter.use(authenticate);

// // /**
// //  * @openapi
// //  * /reports/payments:
// //  *   get:
// //  *     summary: Payment collection report - tenant_super_admin (all/one branch) or location_admin (own branch only). Recharges only, excludes reversed by default.
// //  *     tags: [Reports]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: query
// //  *         name: startDate
// //  *         required: true
// //  *         schema: { type: string, format: date }
// //  *       - in: query
// //  *         name: endDate
// //  *         required: true
// //  *         schema: { type: string, format: date }
// //  *       - in: query
// //  *         name: locationId
// //  *         schema: { type: string, format: uuid }
// //  *       - in: query
// //  *         name: paymentMode
// //  *         schema: { type: string, enum: [CASH, CARD, UPI, MIXED] }
// //  *       - in: query
// //  *         name: cashierId
// //  *         schema: { type: string, format: uuid }
// //  *       - in: query
// //  *         name: includeReversed
// //  *         schema: { type: boolean }
// //  *       - in: query
// //  *         name: page
// //  *         schema: { type: integer }
// //  *       - in: query
// //  *         name: pageSize
// //  *         schema: { type: integer }
// //  *     responses:
// //  *       200:
// //  *         description: Summary totals by tender, plus paginated transaction detail
// //  */
// // reportRouter.get(
// //   "/payments",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getPaymentReportHandler,
// // );

// // export default reportRouter;

// import express from "express";
// import {
//   getPaymentReportHandler,
//   getLostCardReportHandler,
// } from "../../controllers/report.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const reportRouter = express.Router();
// reportRouter.use(authenticate);

// /**
//  * @openapi
//  * /reports/payments:
//  *   get:
//  *     summary: Payment collection report - tenant_super_admin (all/one branch) or location_admin (own branch only). Recharges only, excludes reversed by default.
//  *     tags: [Reports]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: query
//  *         name: startDate
//  *         required: true
//  *         schema: { type: string, format: date }
//  *       - in: query
//  *         name: endDate
//  *         required: true
//  *         schema: { type: string, format: date }
//  *       - in: query
//  *         name: locationId
//  *         schema: { type: string, format: uuid }
//  *       - in: query
//  *         name: paymentMode
//  *         schema: { type: string, enum: [CASH, CARD, UPI, MIXED] }
//  *       - in: query
//  *         name: cashierId
//  *         schema: { type: string, format: uuid }
//  *       - in: query
//  *         name: includeReversed
//  *         schema: { type: boolean }
//  *       - in: query
//  *         name: page
//  *         schema: { type: integer }
//  *       - in: query
//  *         name: pageSize
//  *         schema: { type: integer }
//  *     responses:
//  *       200:
//  *         description: Summary totals by tender, plus paginated transaction detail
//  */
// reportRouter.get(
//   "/payments",
//   authorize("tenant_super_admin", "location_admin"),
//   getPaymentReportHandler,
// );

// /**
//  * @openapi
//  * /reports/lost-cards:
//  *   get:
//  *     summary: Lost card / reissue report - tenant_super_admin (all/one branch) or location_admin (own branch only). Every card reissue with reason, fee, and old/new card numbers.
//  *     tags: [Reports]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: query
//  *         name: startDate
//  *         required: true
//  *         schema: { type: string, format: date }
//  *       - in: query
//  *         name: endDate
//  *         required: true
//  *         schema: { type: string, format: date }
//  *       - in: query
//  *         name: locationId
//  *         schema: { type: string, format: uuid }
//  *       - in: query
//  *         name: reason
//  *         schema: { type: string, enum: [lost, damaged, stolen, other] }
//  *       - in: query
//  *         name: page
//  *         schema: { type: integer }
//  *       - in: query
//  *         name: pageSize
//  *         schema: { type: integer }
//  *     responses:
//  *       200:
//  *         description: Summary totals plus paginated reissue detail
//  */
// reportRouter.get(
//   "/lost-cards",
//   authorize("tenant_super_admin", "location_admin"),
//   getLostCardReportHandler,
// );

// export default reportRouter;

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
