// // // // import express from "express";
// // // // import {
// // // //   getPaymentReportHandler,
// // // //   getLostCardReportHandler,
// // // //   getCustomerActivityReportHandler,
// // // //   getCustomerPackageReportHandler,
// // // //   getDirectSaleReportHandler,
// // // //   getTokenRedeemReportHandler,
// // // // } from "../../controllers/report.controller";
// // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // import { authorize } from "../../middlewares/authorize.middleware";

// // // // const reportRouter = express.Router();
// // // // reportRouter.use(authenticate);

// // // // reportRouter.get(
// // // //   "/payments",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   getPaymentReportHandler,
// // // // );

// // // // reportRouter.get(
// // // //   "/lost-cards",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   getLostCardReportHandler,
// // // // );

// // // // reportRouter.get(
// // // //   "/customer-activity",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   getCustomerActivityReportHandler,
// // // // );

// // // // reportRouter.get(
// // // //   "/customer-packages",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   getCustomerPackageReportHandler,
// // // // );

// // // // reportRouter.get(
// // // //   "/token-redeem",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   getTokenRedeemReportHandler,
// // // // );

// // // // reportRouter.get(
// // // //   "/direct-sale",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   getDirectSaleReportHandler,
// // // // );

// // // // export default reportRouter;

// // // import express from "express";
// // // import {
// // //   getPaymentReportHandler,
// // //   getLostCardReportHandler,
// // //   getCustomerActivityReportHandler,
// // //   getCustomerPackageReportHandler,
// // //   getDirectSaleReportHandler,
// // //   getTokenRedeemReportHandler,
// // //   getCardReversalReportHandler,
// // //   getVipCustomerReportHandler,
// // //   getPeakHoursReportHandler,
// // //   getNewVsReturningReportHandler,
// // //   getBranchComparisonReportHandler,
// // //   getStaffPerformanceReportHandler,
// // // } from "../../controllers/report.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const reportRouter = express.Router();
// // // reportRouter.use(authenticate);

// // // reportRouter.get(
// // //   "/payments",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getPaymentReportHandler,
// // // );

// // // reportRouter.get(
// // //   "/lost-cards",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getLostCardReportHandler,
// // // );

// // // reportRouter.get(
// // //   "/customer-activity",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getCustomerActivityReportHandler,
// // // );

// // // reportRouter.get(
// // //   "/customer-packages",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getCustomerPackageReportHandler,
// // // );

// // // reportRouter.get(
// // //   "/token-redeem",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getTokenRedeemReportHandler,
// // // );

// // // reportRouter.get(
// // //   "/direct-sale",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getDirectSaleReportHandler,
// // // );

// // // // NEW - Card Reversal Report: audit trail of every reversed
// // // // transaction, filterable by reason/staff/branch.
// // // reportRouter.get(
// // //   "/card-reversals",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getCardReversalReportHandler,
// // // );

// // // // NEW - VIP Customer Report: every customer flagged isVip: true, with
// // // // their spending pattern over the selected date range.
// // // reportRouter.get(
// // //   "/vip-customers",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getVipCustomerReportHandler,
// // // );
// // // reportRouter.get(
// // //   "/peak-hours",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getPeakHoursReportHandler,
// // // );
// // // reportRouter.get(
// // //   "/staff-performance",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getStaffPerformanceReportHandler,
// // // );

// // // // Tenant-wide comparison across branches - genuinely most useful for
// // // // super_admin, but location_admin can still call it (their view is
// // // // automatically scoped to just their own assigned branches inside
// // // // getBranchComparisonReport).
// // // reportRouter.get(
// // //   "/branch-comparison",
// // //   authorize("tenant_super_admin"),
// // //   getBranchComparisonReportHandler,
// // // );

// // // reportRouter.get(
// // //   "/new-vs-returning",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getNewVsReturningReportHandler,
// // // );
// // // export default reportRouter;

// // // import express from "express";
// // // import {
// // //   getPaymentReportHandler,
// // //   getLostCardReportHandler,
// // //   getCustomerActivityReportHandler,
// // //   getCustomerPackageReportHandler,
// // //   getDirectSaleReportHandler,
// // //   getTokenRedeemReportHandler,
// // // } from "../../controllers/report.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const reportRouter = express.Router();
// // // reportRouter.use(authenticate);

// // // reportRouter.get(
// // //   "/payments",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getPaymentReportHandler,
// // // );

// // // reportRouter.get(
// // //   "/lost-cards",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getLostCardReportHandler,
// // // );

// // // reportRouter.get(
// // //   "/customer-activity",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getCustomerActivityReportHandler,
// // // );

// // // reportRouter.get(
// // //   "/customer-packages",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getCustomerPackageReportHandler,
// // // );

// // // reportRouter.get(
// // //   "/token-redeem",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getTokenRedeemReportHandler,
// // // );

// // // reportRouter.get(
// // //   "/direct-sale",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getDirectSaleReportHandler,
// // // );

// // // export default reportRouter;

// // import express from "express";
// // import {
// //   getPaymentReportHandler,
// //   getLostCardReportHandler,
// //   getCustomerActivityReportHandler,
// //   getCustomerPackageReportHandler,
// //   getDirectSaleReportHandler,
// //   getTokenRedeemReportHandler,
// //   getCardReversalReportHandler,
// //   getVipCustomerReportHandler,
// //   getPeakHoursReportHandler,
// //   getNewVsReturningReportHandler,
// //   getBranchComparisonReportHandler,
// //   getStaffPerformanceReportHandler,
// // } from "../../controllers/report.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const reportRouter = express.Router();
// // reportRouter.use(authenticate);

// // reportRouter.get(
// //   "/payments",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getPaymentReportHandler,
// // );

// // reportRouter.get(
// //   "/lost-cards",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getLostCardReportHandler,
// // );

// // reportRouter.get(
// //   "/customer-activity",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getCustomerActivityReportHandler,
// // );

// // reportRouter.get(
// //   "/customer-packages",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getCustomerPackageReportHandler,
// // );

// // reportRouter.get(
// //   "/token-redeem",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getTokenRedeemReportHandler,
// // );

// // reportRouter.get(
// //   "/direct-sale",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getDirectSaleReportHandler,
// // );

// // // NEW - Card Reversal Report: audit trail of every reversed
// // // transaction, filterable by reason/staff/branch.
// // reportRouter.get(
// //   "/card-reversals",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getCardReversalReportHandler,
// // );

// // // NEW - VIP Customer Report: every customer flagged isVip: true, with
// // // their spending pattern over the selected date range.
// // reportRouter.get(
// //   "/vip-customers",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getVipCustomerReportHandler,
// // );
// // // NEW - cashier can now see Peak Hours too (one of the three
// // // reports they're meant to have - see Reports.jsx's
// // // CASHIER_ALLOWED_SECTIONS, which narrows the Reports PAGE down to
// // // just these three; this is what actually lets the request through
// // // at the API layer).
// // reportRouter.get(
// //   "/peak-hours",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getPeakHoursReportHandler,
// // );
// // reportRouter.get(
// //   "/staff-performance",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getStaffPerformanceReportHandler,
// // );

// // // Tenant-wide comparison across branches - genuinely most useful for
// // // super_admin, but location_admin can still call it (their view is
// // // automatically scoped to just their own assigned branches inside
// // // getBranchComparisonReport).
// // reportRouter.get(
// //   "/branch-comparison",
// //   authorize("tenant_super_admin"),
// //   getBranchComparisonReportHandler,
// // );

// // reportRouter.get(
// //   "/new-vs-returning",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getNewVsReturningReportHandler,
// // );
// // export default reportRouter;

// // // import express from "express";
// // // import {
// // //   getPaymentReportHandler,
// // //   getLostCardReportHandler,
// // //   getCustomerActivityReportHandler,
// // //   getCustomerPackageReportHandler,
// // //   getDirectSaleReportHandler,
// // //   getTokenRedeemReportHandler,
// // // } from "../../controllers/report.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const reportRouter = express.Router();
// // // reportRouter.use(authenticate);

// // // reportRouter.get(
// // //   "/payments",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getPaymentReportHandler,
// // // );

// // // reportRouter.get(
// // //   "/lost-cards",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getLostCardReportHandler,
// // // );

// // // reportRouter.get(
// // //   "/customer-activity",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getCustomerActivityReportHandler,
// // // );

// // // reportRouter.get(
// // //   "/customer-packages",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getCustomerPackageReportHandler,
// // // );

// // // reportRouter.get(
// // //   "/token-redeem",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getTokenRedeemReportHandler,
// // // );

// // // reportRouter.get(
// // //   "/direct-sale",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getDirectSaleReportHandler,
// // // );

// // // export default reportRouter;

// // import express from "express";
// // import {
// //   getPaymentReportHandler,
// //   getLostCardReportHandler,
// //   getCustomerActivityReportHandler,
// //   getCustomerPackageReportHandler,
// //   getDirectSaleReportHandler,
// //   getTokenRedeemReportHandler,
// //   getCardReversalReportHandler,
// //   getVipCustomerReportHandler,
// //   getPeakHoursReportHandler,
// //   getNewVsReturningReportHandler,
// //   getBranchComparisonReportHandler,
// //   getStaffPerformanceReportHandler,
// // } from "../../controllers/report.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const reportRouter = express.Router();
// // reportRouter.use(authenticate);

// // reportRouter.get(
// //   "/payments",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getPaymentReportHandler,
// // );

// // reportRouter.get(
// //   "/lost-cards",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getLostCardReportHandler,
// // );

// // reportRouter.get(
// //   "/customer-activity",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getCustomerActivityReportHandler,
// // );

// // reportRouter.get(
// //   "/customer-packages",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getCustomerPackageReportHandler,
// // );

// // reportRouter.get(
// //   "/token-redeem",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getTokenRedeemReportHandler,
// // );

// // reportRouter.get(
// //   "/direct-sale",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getDirectSaleReportHandler,
// // );

// // // NEW - Card Reversal Report: audit trail of every reversed
// // // transaction, filterable by reason/staff/branch.
// // reportRouter.get(
// //   "/card-reversals",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getCardReversalReportHandler,
// // );

// // // NEW - VIP Customer Report: every customer flagged isVip: true, with
// // // their spending pattern over the selected date range.
// // reportRouter.get(
// //   "/vip-customers",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getVipCustomerReportHandler,
// // );
// // reportRouter.get(
// //   "/peak-hours",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getPeakHoursReportHandler,
// // );
// // reportRouter.get(
// //   "/staff-performance",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getStaffPerformanceReportHandler,
// // );

// // // Tenant-wide comparison across branches - genuinely most useful for
// // // super_admin, but location_admin can still call it (their view is
// // // automatically scoped to just their own assigned branches inside
// // // getBranchComparisonReport).
// // reportRouter.get(
// //   "/branch-comparison",
// //   authorize("tenant_super_admin"),
// //   getBranchComparisonReportHandler,
// // );

// // reportRouter.get(
// //   "/new-vs-returning",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getNewVsReturningReportHandler,
// // );
// // export default reportRouter;

// // import express from "express";
// // import {
// //   getPaymentReportHandler,
// //   getLostCardReportHandler,
// //   getCustomerActivityReportHandler,
// //   getCustomerPackageReportHandler,
// //   getDirectSaleReportHandler,
// //   getTokenRedeemReportHandler,
// // } from "../../controllers/report.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const reportRouter = express.Router();
// // reportRouter.use(authenticate);

// // reportRouter.get(
// //   "/payments",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getPaymentReportHandler,
// // );

// // reportRouter.get(
// //   "/lost-cards",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getLostCardReportHandler,
// // );

// // reportRouter.get(
// //   "/customer-activity",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getCustomerActivityReportHandler,
// // );

// // reportRouter.get(
// //   "/customer-packages",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getCustomerPackageReportHandler,
// // );

// // reportRouter.get(
// //   "/token-redeem",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getTokenRedeemReportHandler,
// // );

// // reportRouter.get(
// //   "/direct-sale",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getDirectSaleReportHandler,
// // );

// // export default reportRouter;

// import express from "express";
// import { requirePermission } from "../../middlewares/requirePermission.middleware";
// import {
//   getPaymentReportHandler,
//   getLostCardReportHandler,
//   getCustomerActivityReportHandler,
//   getCustomerPackageReportHandler,
//   getDirectSaleReportHandler,
//   getTokenRedeemReportHandler,
//   getCardReversalReportHandler,
//   getVipCustomerReportHandler,
//   getPeakHoursReportHandler,
//   getNewVsReturningReportHandler,
//   getBranchComparisonReportHandler,
//   getStaffPerformanceReportHandler,
// } from "../../controllers/report.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const reportRouter = express.Router();
// reportRouter.use(authenticate);

// reportRouter.get(
//   "/payments",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("reports.view"),
//   getPaymentReportHandler,
// );

// reportRouter.get(
//   "/lost-cards",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("reports.view"),
//   getLostCardReportHandler,
// );

// reportRouter.get(
//   "/customer-activity",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("reports.view"),
//   getCustomerActivityReportHandler,
// );

// reportRouter.get(
//   "/customer-packages",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("reports.view"),
//   getCustomerPackageReportHandler,
// );

// reportRouter.get(
//   "/token-redeem",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("reports.view"),
//   getTokenRedeemReportHandler,
// );

// reportRouter.get(
//   "/direct-sale",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("reports.view"),
//   getDirectSaleReportHandler,
// );

// // NEW - Card Reversal Report: audit trail of every reversed
// // transaction, filterable by reason/staff/branch.
// reportRouter.get(
//   "/card-reversals",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("reports.view"),
//   getCardReversalReportHandler,
// );

// // NEW - VIP Customer Report: every customer flagged isVip: true, with
// // their spending pattern over the selected date range.
// reportRouter.get(
//   "/vip-customers",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("reports.view"),
//   getVipCustomerReportHandler,
// );
// // NEW - cashier can now see Peak Hours too (one of the three
// // reports they're meant to have - see Reports.jsx's
// // CASHIER_ALLOWED_SECTIONS, which narrows the Reports PAGE down to
// // just these three; this is what actually lets the request through
// // at the API layer).
// reportRouter.get(
//   "/peak-hours",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   requirePermission("reports.view"),
//   getPeakHoursReportHandler,
// );
// reportRouter.get(
//   "/staff-performance",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("reports.view"),
//   getStaffPerformanceReportHandler,
// );

// // Tenant-wide comparison across branches - genuinely most useful for
// // super_admin, but location_admin can still call it (their view is
// // automatically scoped to just their own assigned branches inside
// // getBranchComparisonReport).
// reportRouter.get(
//   "/branch-comparison",
//   authorize("tenant_super_admin"),
//   getBranchComparisonReportHandler,
// );

// reportRouter.get(
//   "/new-vs-returning",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("reports.view"),
//   getNewVsReturningReportHandler,
// );
// export default reportRouter;

// // // import express from "express";
// // // import {
// // //   getPaymentReportHandler,
// // //   getLostCardReportHandler,
// // //   getCustomerActivityReportHandler,
// // //   getCustomerPackageReportHandler,
// // //   getDirectSaleReportHandler,
// // //   getTokenRedeemReportHandler,
// // // } from "../../controllers/report.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const reportRouter = express.Router();
// // // reportRouter.use(authenticate);

// // // reportRouter.get(
// // //   "/payments",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getPaymentReportHandler,
// // // );

// // // reportRouter.get(
// // //   "/lost-cards",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getLostCardReportHandler,
// // // );

// // // reportRouter.get(
// // //   "/customer-activity",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getCustomerActivityReportHandler,
// // // );

// // // reportRouter.get(
// // //   "/customer-packages",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getCustomerPackageReportHandler,
// // // );

// // // reportRouter.get(
// // //   "/token-redeem",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getTokenRedeemReportHandler,
// // // );

// // // reportRouter.get(
// // //   "/direct-sale",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getDirectSaleReportHandler,
// // // );

// // // export default reportRouter;

// // import express from "express";
// // import {
// //   getPaymentReportHandler,
// //   getLostCardReportHandler,
// //   getCustomerActivityReportHandler,
// //   getCustomerPackageReportHandler,
// //   getDirectSaleReportHandler,
// //   getTokenRedeemReportHandler,
// //   getCardReversalReportHandler,
// //   getVipCustomerReportHandler,
// //   getPeakHoursReportHandler,
// //   getNewVsReturningReportHandler,
// //   getBranchComparisonReportHandler,
// //   getStaffPerformanceReportHandler,
// // } from "../../controllers/report.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const reportRouter = express.Router();
// // reportRouter.use(authenticate);

// // reportRouter.get(
// //   "/payments",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getPaymentReportHandler,
// // );

// // reportRouter.get(
// //   "/lost-cards",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getLostCardReportHandler,
// // );

// // reportRouter.get(
// //   "/customer-activity",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getCustomerActivityReportHandler,
// // );

// // reportRouter.get(
// //   "/customer-packages",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getCustomerPackageReportHandler,
// // );

// // reportRouter.get(
// //   "/token-redeem",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getTokenRedeemReportHandler,
// // );

// // reportRouter.get(
// //   "/direct-sale",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getDirectSaleReportHandler,
// // );

// // // NEW - Card Reversal Report: audit trail of every reversed
// // // transaction, filterable by reason/staff/branch.
// // reportRouter.get(
// //   "/card-reversals",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getCardReversalReportHandler,
// // );

// // // NEW - VIP Customer Report: every customer flagged isVip: true, with
// // // their spending pattern over the selected date range.
// // reportRouter.get(
// //   "/vip-customers",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getVipCustomerReportHandler,
// // );
// // reportRouter.get(
// //   "/peak-hours",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getPeakHoursReportHandler,
// // );
// // reportRouter.get(
// //   "/staff-performance",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getStaffPerformanceReportHandler,
// // );

// // // Tenant-wide comparison across branches - genuinely most useful for
// // // super_admin, but location_admin can still call it (their view is
// // // automatically scoped to just their own assigned branches inside
// // // getBranchComparisonReport).
// // reportRouter.get(
// //   "/branch-comparison",
// //   authorize("tenant_super_admin"),
// //   getBranchComparisonReportHandler,
// // );

// // reportRouter.get(
// //   "/new-vs-returning",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getNewVsReturningReportHandler,
// // );
// // export default reportRouter;

// // import express from "express";
// // import {
// //   getPaymentReportHandler,
// //   getLostCardReportHandler,
// //   getCustomerActivityReportHandler,
// //   getCustomerPackageReportHandler,
// //   getDirectSaleReportHandler,
// //   getTokenRedeemReportHandler,
// // } from "../../controllers/report.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const reportRouter = express.Router();
// // reportRouter.use(authenticate);

// // reportRouter.get(
// //   "/payments",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getPaymentReportHandler,
// // );

// // reportRouter.get(
// //   "/lost-cards",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getLostCardReportHandler,
// // );

// // reportRouter.get(
// //   "/customer-activity",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getCustomerActivityReportHandler,
// // );

// // reportRouter.get(
// //   "/customer-packages",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getCustomerPackageReportHandler,
// // );

// // reportRouter.get(
// //   "/token-redeem",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getTokenRedeemReportHandler,
// // );

// // reportRouter.get(
// //   "/direct-sale",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getDirectSaleReportHandler,
// // );

// // export default reportRouter;

// import express from "express";
// import {
//   getPaymentReportHandler,
//   getLostCardReportHandler,
//   getCustomerActivityReportHandler,
//   getCustomerPackageReportHandler,
//   getDirectSaleReportHandler,
//   getTokenRedeemReportHandler,
//   getCardReversalReportHandler,
//   getVipCustomerReportHandler,
//   getPeakHoursReportHandler,
//   getNewVsReturningReportHandler,
//   getBranchComparisonReportHandler,
//   getStaffPerformanceReportHandler,
// } from "../../controllers/report.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const reportRouter = express.Router();
// reportRouter.use(authenticate);

// reportRouter.get(
//   "/payments",
//   authorize("tenant_super_admin", "location_admin"),
//   getPaymentReportHandler,
// );

// reportRouter.get(
//   "/lost-cards",
//   authorize("tenant_super_admin", "location_admin"),
//   getLostCardReportHandler,
// );

// reportRouter.get(
//   "/customer-activity",
//   authorize("tenant_super_admin", "location_admin"),
//   getCustomerActivityReportHandler,
// );

// reportRouter.get(
//   "/customer-packages",
//   authorize("tenant_super_admin", "location_admin"),
//   getCustomerPackageReportHandler,
// );

// reportRouter.get(
//   "/token-redeem",
//   authorize("tenant_super_admin", "location_admin"),
//   getTokenRedeemReportHandler,
// );

// reportRouter.get(
//   "/direct-sale",
//   authorize("tenant_super_admin", "location_admin"),
//   getDirectSaleReportHandler,
// );

// // NEW - Card Reversal Report: audit trail of every reversed
// // transaction, filterable by reason/staff/branch.
// reportRouter.get(
//   "/card-reversals",
//   authorize("tenant_super_admin", "location_admin"),
//   getCardReversalReportHandler,
// );

// // NEW - VIP Customer Report: every customer flagged isVip: true, with
// // their spending pattern over the selected date range.
// reportRouter.get(
//   "/vip-customers",
//   authorize("tenant_super_admin", "location_admin"),
//   getVipCustomerReportHandler,
// );
// // NEW - cashier can now see Peak Hours too (one of the three
// // reports they're meant to have - see Reports.jsx's
// // CASHIER_ALLOWED_SECTIONS, which narrows the Reports PAGE down to
// // just these three; this is what actually lets the request through
// // at the API layer).
// reportRouter.get(
//   "/peak-hours",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getPeakHoursReportHandler,
// );
// reportRouter.get(
//   "/staff-performance",
//   authorize("tenant_super_admin", "location_admin"),
//   getStaffPerformanceReportHandler,
// );

// // Tenant-wide comparison across branches - genuinely most useful for
// // super_admin, but location_admin can still call it (their view is
// // automatically scoped to just their own assigned branches inside
// // getBranchComparisonReport).
// reportRouter.get(
//   "/branch-comparison",
//   authorize("tenant_super_admin"),
//   getBranchComparisonReportHandler,
// );

// reportRouter.get(
//   "/new-vs-returning",
//   authorize("tenant_super_admin", "location_admin"),
//   getNewVsReturningReportHandler,
// );
// export default reportRouter;

// // import express from "express";
// // import {
// //   getPaymentReportHandler,
// //   getLostCardReportHandler,
// //   getCustomerActivityReportHandler,
// //   getCustomerPackageReportHandler,
// //   getDirectSaleReportHandler,
// //   getTokenRedeemReportHandler,
// // } from "../../controllers/report.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const reportRouter = express.Router();
// // reportRouter.use(authenticate);

// // reportRouter.get(
// //   "/payments",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getPaymentReportHandler,
// // );

// // reportRouter.get(
// //   "/lost-cards",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getLostCardReportHandler,
// // );

// // reportRouter.get(
// //   "/customer-activity",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getCustomerActivityReportHandler,
// // );

// // reportRouter.get(
// //   "/customer-packages",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getCustomerPackageReportHandler,
// // );

// // reportRouter.get(
// //   "/token-redeem",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getTokenRedeemReportHandler,
// // );

// // reportRouter.get(
// //   "/direct-sale",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getDirectSaleReportHandler,
// // );

// // export default reportRouter;

// import express from "express";
// import {
//   getPaymentReportHandler,
//   getLostCardReportHandler,
//   getCustomerActivityReportHandler,
//   getCustomerPackageReportHandler,
//   getDirectSaleReportHandler,
//   getTokenRedeemReportHandler,
//   getCardReversalReportHandler,
//   getVipCustomerReportHandler,
//   getPeakHoursReportHandler,
//   getNewVsReturningReportHandler,
//   getBranchComparisonReportHandler,
//   getStaffPerformanceReportHandler,
// } from "../../controllers/report.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const reportRouter = express.Router();
// reportRouter.use(authenticate);

// reportRouter.get(
//   "/payments",
//   authorize("tenant_super_admin", "location_admin"),
//   getPaymentReportHandler,
// );

// reportRouter.get(
//   "/lost-cards",
//   authorize("tenant_super_admin", "location_admin"),
//   getLostCardReportHandler,
// );

// reportRouter.get(
//   "/customer-activity",
//   authorize("tenant_super_admin", "location_admin"),
//   getCustomerActivityReportHandler,
// );

// reportRouter.get(
//   "/customer-packages",
//   authorize("tenant_super_admin", "location_admin"),
//   getCustomerPackageReportHandler,
// );

// reportRouter.get(
//   "/token-redeem",
//   authorize("tenant_super_admin", "location_admin"),
//   getTokenRedeemReportHandler,
// );

// reportRouter.get(
//   "/direct-sale",
//   authorize("tenant_super_admin", "location_admin"),
//   getDirectSaleReportHandler,
// );

// // NEW - Card Reversal Report: audit trail of every reversed
// // transaction, filterable by reason/staff/branch.
// reportRouter.get(
//   "/card-reversals",
//   authorize("tenant_super_admin", "location_admin"),
//   getCardReversalReportHandler,
// );

// // NEW - VIP Customer Report: every customer flagged isVip: true, with
// // their spending pattern over the selected date range.
// reportRouter.get(
//   "/vip-customers",
//   authorize("tenant_super_admin", "location_admin"),
//   getVipCustomerReportHandler,
// );
// reportRouter.get(
//   "/peak-hours",
//   authorize("tenant_super_admin", "location_admin"),
//   getPeakHoursReportHandler,
// );
// reportRouter.get(
//   "/staff-performance",
//   authorize("tenant_super_admin", "location_admin"),
//   getStaffPerformanceReportHandler,
// );

// // Tenant-wide comparison across branches - genuinely most useful for
// // super_admin, but location_admin can still call it (their view is
// // automatically scoped to just their own assigned branches inside
// // getBranchComparisonReport).
// reportRouter.get(
//   "/branch-comparison",
//   authorize("tenant_super_admin"),
//   getBranchComparisonReportHandler,
// );

// reportRouter.get(
//   "/new-vs-returning",
//   authorize("tenant_super_admin", "location_admin"),
//   getNewVsReturningReportHandler,
// );
// export default reportRouter;

// import express from "express";
// import {
//   getPaymentReportHandler,
//   getLostCardReportHandler,
//   getCustomerActivityReportHandler,
//   getCustomerPackageReportHandler,
//   getDirectSaleReportHandler,
//   getTokenRedeemReportHandler,
// } from "../../controllers/report.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const reportRouter = express.Router();
// reportRouter.use(authenticate);

// reportRouter.get(
//   "/payments",
//   authorize("tenant_super_admin", "location_admin"),
//   getPaymentReportHandler,
// );

// reportRouter.get(
//   "/lost-cards",
//   authorize("tenant_super_admin", "location_admin"),
//   getLostCardReportHandler,
// );

// reportRouter.get(
//   "/customer-activity",
//   authorize("tenant_super_admin", "location_admin"),
//   getCustomerActivityReportHandler,
// );

// reportRouter.get(
//   "/customer-packages",
//   authorize("tenant_super_admin", "location_admin"),
//   getCustomerPackageReportHandler,
// );

// reportRouter.get(
//   "/token-redeem",
//   authorize("tenant_super_admin", "location_admin"),
//   getTokenRedeemReportHandler,
// );

// reportRouter.get(
//   "/direct-sale",
//   authorize("tenant_super_admin", "location_admin"),
//   getDirectSaleReportHandler,
// );

// export default reportRouter;

import express from "express";
import { requirePermission } from "../../middlewares/requirePermission.middleware";
import {
  getPaymentReportHandler,
  getLostCardReportHandler,
  getCustomerActivityReportHandler,
  getCustomerPackageReportHandler,
  getDirectSaleReportHandler,
  getTokenRedeemReportHandler,
  getCardReversalReportHandler,
  getVipCustomerReportHandler,
  getPeakHoursReportHandler,
  getNewVsReturningReportHandler,
  getBranchComparisonReportHandler,
  getStaffPerformanceReportHandler,
} from "../../controllers/report.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const reportRouter = express.Router();
reportRouter.use(authenticate);

// Cashiers may open ONLY this report, and only for today (the controller
// pins the date and the branch). They do not hold "reports.view", so that
// permission check is skipped for them; every other role still needs it.
reportRouter.get(
  "/payments",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  (req, res, next) =>
    req.user?.role === "cashier"
      ? next()
      : requirePermission("reports.view")(req, res, next),
  getPaymentReportHandler,
);

reportRouter.get(
  "/lost-cards",
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("reports.view"),
  getLostCardReportHandler,
);

reportRouter.get(
  "/customer-activity",
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("reports.view"),
  getCustomerActivityReportHandler,
);

reportRouter.get(
  "/customer-packages",
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("reports.view"),
  getCustomerPackageReportHandler,
);

reportRouter.get(
  "/token-redeem",
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("reports.view"),
  getTokenRedeemReportHandler,
);

reportRouter.get(
  "/direct-sale",
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("reports.view"),
  getDirectSaleReportHandler,
);

// NEW - Card Reversal Report: audit trail of every reversed
// transaction, filterable by reason/staff/branch.
reportRouter.get(
  "/card-reversals",
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("reports.view"),
  getCardReversalReportHandler,
);

// NEW - VIP Customer Report: every customer flagged isVip: true, with
// their spending pattern over the selected date range.
reportRouter.get(
  "/vip-customers",
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("reports.view"),
  getVipCustomerReportHandler,
);
// NEW - cashier can now see Peak Hours too (one of the three
// reports they're meant to have - see Reports.jsx's
// CASHIER_ALLOWED_SECTIONS, which narrows the Reports PAGE down to
// just these three; this is what actually lets the request through
// at the API layer).
reportRouter.get(
  "/peak-hours",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("reports.view"),
  getPeakHoursReportHandler,
);
reportRouter.get(
  "/staff-performance",
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("reports.view"),
  getStaffPerformanceReportHandler,
);

// Tenant-wide comparison across branches - genuinely most useful for
// super_admin, but location_admin can still call it (their view is
// automatically scoped to just their own assigned branches inside
// getBranchComparisonReport).
reportRouter.get(
  "/branch-comparison",
  authorize("tenant_super_admin"),
  getBranchComparisonReportHandler,
);

reportRouter.get(
  "/new-vs-returning",
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("reports.view"),
  getNewVsReturningReportHandler,
);
export default reportRouter;
