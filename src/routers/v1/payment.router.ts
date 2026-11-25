// // // import express from "express";
// // // import {
// // //   paymentRedirectHandler,
// // //   razorpayWebhookHandler,
// // //   initiateRechargeHandler,
// // //   getRechargeStatusHandler,
// // //   getRefundPreviewHandler,
// // //   initiateRefundHandler,
// // //   getOnlinePaymentsReportHandler,
// // //   mockCheckoutPageHandler,
// // //   mockCheckoutConfirmHandler,
// // // } from "../../controllers/payment.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";
// // // import { validateRequestBody, validateQueryParams } from "../../validators";
// // // import {
// // //   initiateRechargeSchema,
// // //   initiateRefundSchema,
// // //   paymentsReportQuerySchema,
// // // } from "../../dto/payment.dto";

// // // const paymentRouter = express.Router();

// // // // ════════════════════════════════════════════════════════════════
// // // // GATEWAY WEBHOOK - server-to-server, NO auth middleware on purpose.
// // // // The HMAC signature check inside razorpayWebhookHandler IS the
// // // // authentication for this route - a JWT makes no sense here,
// // // // Razorpay's servers don't have one. Must stay mounted exactly as
// // // // "/razorpay/webhook" so it matches the raw-body path configured in
// // // // server.ts (express.raw() is applied to this exact URL, before the
// // // // app-wide express.json()).
// // // // ════════════════════════════════════════════════════════════════
// // // paymentRouter.post("/razorpay/webhook", razorpayWebhookHandler);

// // // // Public - this is what the customer's WebView is redirected to after
// // // // checkout, before they're necessarily back in an authenticated app
// // // // context.
// // // paymentRouter.get("/razorpay/redirect", paymentRedirectHandler);

// // // // ════════════════════════════════════════════════════════════════
// // // // CUSTOMER-FACING - requires a real signed-in customer session
// // // // ════════════════════════════════════════════════════════════════
// // // paymentRouter.post(
// // //   "/recharge",
// // //   authenticateCustomer,
// // //   validateRequestBody(initiateRechargeSchema),
// // //   initiateRechargeHandler,
// // // );

// // // paymentRouter.get(
// // //   "/orders/:merchantOrderId/status",
// // //   authenticateCustomer,
// // //   getRechargeStatusHandler,
// // // );

// // // // ════════════════════════════════════════════════════════════════
// // // // STAFF-FACING - refunds and the per-branch report
// // // // ════════════════════════════════════════════════════════════════
// // // // NEW - the "before you type an amount" preview. Same role gate as
// // // // the refund itself - read-only, but still shows this order's
// // // // customer name + current wallet balance, which no lesser role needs
// // // // visibility into.
// // // paymentRouter.get(
// // //   "/orders/:paymentOrderId/refund-preview",
// // //   authenticate,
// // //   authorize("tenant_super_admin"),
// // //   getRefundPreviewHandler,
// // // );

// // // paymentRouter.post(
// // //   "/refund",
// // //   authenticate,
// // //   authorize("tenant_super_admin"),
// // //   validateRequestBody(initiateRefundSchema),
// // //   initiateRefundHandler,
// // // );

// // // paymentRouter.get(
// // //   "/report",
// // //   authenticate,
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateQueryParams(paymentsReportQuerySchema),
// // //   getOnlinePaymentsReportHandler,
// // // );

// // // // ════════════════════════════════════════════════════════════════
// // // // Mock payment mode - public, same reasoning as the real redirect
// // // // page above. Both handlers refuse to do anything at all unless
// // // // PAYMENT_MOCK_MODE=true, so these are inert dead routes on any
// // // // deployment (including production) where that env var isn't
// // // // explicitly set.
// // // // ════════════════════════════════════════════════════════════════
// // // paymentRouter.get("/mock-checkout", mockCheckoutPageHandler);
// // // paymentRouter.get("/mock-checkout/confirm", mockCheckoutConfirmHandler);

// // // export default paymentRouter;

// // // // import express from "express";
// // // // import {
// // // //   paymentRedirectHandler,
// // // //   paymentWebhookHandler,
// // // //   initiateRechargeHandler,
// // // //   getRechargeStatusHandler,
// // // //   mockCheckoutPageHandler,
// // // //   mockCheckoutConfirmHandler,
// // // // } from "../../controllers/payment.controller";
// // // // import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";
// // // // import { validateRequestBody } from "../../validators";
// // // // import { initiateRechargeSchema } from "../../dto/payment.dto";

// // // // const paymentRouter = express.Router();

// // // // // No authenticateCustomer here on purpose - PhonePe's server calls
// // // // // this directly with no user session at all. The webhook's own
// // // // // signature check (once filled in - see the STILL A STUB comment on
// // // // // paymentWebhookHandler) IS the authentication for this route, not a
// // // // // JWT.
// // // // paymentRouter.post("/phonepe/webhook", paymentWebhookHandler);

// // // // // Public - this is what the customer's WebView is redirected to after
// // // // // checkout, before they're necessarily back in an authenticated app
// // // // // context.
// // // // paymentRouter.get("/phonepe/redirect", paymentRedirectHandler);

// // // // // The actual customer-facing entry point. Requires a real session,
// // // // // same as every other customer-auth route - and validates the
// // // // // request body shape before the handler ever runs.
// // // // paymentRouter.post(
// // // //   "/recharge",
// // // //   authenticateCustomer,
// // // //   validateRequestBody(initiateRechargeSchema),
// // // //   initiateRechargeHandler,
// // // // );

// // // // // NEW - the customer-facing status check, used right after the
// // // // // WebView closes to find out what really happened instead of
// // // // // assuming success.
// // // // paymentRouter.get(
// // // //   "/orders/:merchantOrderId/status",
// // // //   authenticateCustomer,
// // // //   getRechargeStatusHandler,
// // // // );

// // // // // Mock payment mode. Public, same reasoning as the real redirect page
// // // // // above - both handlers refuse to do anything at all unless
// // // // // PAYMENT_MOCK_MODE=true, so these are inert dead routes on any
// // // // // deployment where that env var isn't explicitly set.
// // // // paymentRouter.get("/mock-checkout", mockCheckoutPageHandler);
// // // // paymentRouter.get("/mock-checkout/confirm", mockCheckoutConfirmHandler);

// // // // export default paymentRouter;

// // // import express from "express";
// // // import {
// // //   paymentRedirectHandler,
// // //   razorpayWebhookHandler,
// // //   initiateRechargeHandler,
// // //   getRechargeStatusHandler,
// // //   initiateRefundHandler,
// // //   getOnlinePaymentsReportHandler,
// // //   mockCheckoutPageHandler,
// // //   mockCheckoutConfirmHandler,
// // // } from "../../controllers/payment.controller";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";
// // // import { validateRequestBody, validateQueryParams } from "../../validators";
// // // import {
// // //   initiateRechargeSchema,
// // //   initiateRefundSchema,
// // //   paymentsReportQuerySchema,
// // // } from "../../dto/payment.dto";

// // // const paymentRouter = express.Router();

// // // // ════════════════════════════════════════════════════════════════
// // // // GATEWAY WEBHOOK - server-to-server, NO auth middleware on purpose.
// // // // The HMAC signature check inside razorpayWebhookHandler IS the
// // // // authentication for this route - a JWT makes no sense here,
// // // // Razorpay's servers don't have one. Must stay mounted exactly as
// // // // "/razorpay/webhook" so it matches the raw-body path configured in
// // // // server.ts (express.raw() is applied to this exact URL, before the
// // // // app-wide express.json()).
// // // // ════════════════════════════════════════════════════════════════
// // // paymentRouter.post("/razorpay/webhook", razorpayWebhookHandler);

// // // // Public - this is what the customer's WebView is redirected to after
// // // // checkout, before they're necessarily back in an authenticated app
// // // // context.
// // // paymentRouter.get("/razorpay/redirect", paymentRedirectHandler);

// // // // ════════════════════════════════════════════════════════════════
// // // // CUSTOMER-FACING - requires a real signed-in customer session
// // // // ════════════════════════════════════════════════════════════════
// // // paymentRouter.post(
// // //   "/recharge",
// // //   authenticateCustomer,
// // //   validateRequestBody(initiateRechargeSchema),
// // //   initiateRechargeHandler,
// // // );

// // // paymentRouter.get(
// // //   "/orders/:merchantOrderId/status",
// // //   authenticateCustomer,
// // //   getRechargeStatusHandler,
// // // );

// // // // ════════════════════════════════════════════════════════════════
// // // // STAFF-FACING - refunds and the per-branch report
// // // // ════════════════════════════════════════════════════════════════
// // // paymentRouter.post(
// // //   "/refund",
// // //   authenticate,
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(initiateRefundSchema),
// // //   initiateRefundHandler,
// // // );

// // // paymentRouter.get(
// // //   "/report",
// // //   authenticate,
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateQueryParams(paymentsReportQuerySchema),
// // //   getOnlinePaymentsReportHandler,
// // // );

// // // // ════════════════════════════════════════════════════════════════
// // // // Mock payment mode - public, same reasoning as the real redirect
// // // // page above. Both handlers refuse to do anything at all unless
// // // // PAYMENT_MOCK_MODE=true, so these are inert dead routes on any
// // // // deployment (including production) where that env var isn't
// // // // explicitly set.
// // // // ════════════════════════════════════════════════════════════════
// // // paymentRouter.get("/mock-checkout", mockCheckoutPageHandler);
// // // paymentRouter.get("/mock-checkout/confirm", mockCheckoutConfirmHandler);

// // // export default paymentRouter;

// // import express from "express";
// // import {
// //   paymentRedirectHandler,
// //   razorpayWebhookHandler,
// //   initiateRechargeHandler,
// //   getRechargeStatusHandler,
// //   getRefundPreviewHandler,
// //   initiateRefundHandler,
// //   getOnlinePaymentsReportHandler,
// //   mockCheckoutPageHandler,
// //   mockCheckoutConfirmHandler,
// // } from "../../controllers/payment.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";
// // import { validateRequestBody, validateQueryParams } from "../../validators";
// // import {
// //   initiateRechargeSchema,
// //   initiateRefundSchema,
// //   paymentsReportQuerySchema,
// // } from "../../dto/payment.dto";

// // const paymentRouter = express.Router();

// // // ════════════════════════════════════════════════════════════════
// // // GATEWAY WEBHOOK - server-to-server, NO auth middleware on purpose.
// // // The HMAC signature check inside razorpayWebhookHandler IS the
// // // authentication for this route - a JWT makes no sense here,
// // // Razorpay's servers don't have one. Must stay mounted exactly as
// // // "/razorpay/webhook" so it matches the raw-body path configured in
// // // server.ts (express.raw() is applied to this exact URL, before the
// // // app-wide express.json()).
// // // ════════════════════════════════════════════════════════════════
// // paymentRouter.post("/razorpay/webhook", razorpayWebhookHandler);

// // // Public - this is what the customer's WebView is redirected to after
// // // checkout, before they're necessarily back in an authenticated app
// // // context.
// // paymentRouter.get("/razorpay/redirect", paymentRedirectHandler);

// // // ════════════════════════════════════════════════════════════════
// // // CUSTOMER-FACING - requires a real signed-in customer session
// // // ════════════════════════════════════════════════════════════════
// // paymentRouter.post(
// //   "/recharge",
// //   authenticateCustomer,
// //   validateRequestBody(initiateRechargeSchema),
// //   initiateRechargeHandler,
// // );

// // paymentRouter.get(
// //   "/orders/:merchantOrderId/status",
// //   authenticateCustomer,
// //   getRechargeStatusHandler,
// // );

// // // ════════════════════════════════════════════════════════════════
// // // STAFF-FACING - refunds and the per-branch report
// // // ════════════════════════════════════════════════════════════════
// // // FIXED - refunds (and the preview right before one) are now
// // // tenant_super_admin-only. These two used to also allow
// // // location_admin ("store manager" in the UI), which meant hiding
// // // the Refund button on the frontend alone did nothing - a store
// // // manager could still fire POST /refund directly (devtools, curl,
// // // a saved request) and it would have gone through. The report
// // // itself (GET /report below) still allows location_admin, since
// // // seeing the report was never the problem - only being able to
// // // actually issue a refund was.
// // paymentRouter.get(
// //   "/orders/:paymentOrderId/refund-preview",
// //   authenticate,
// //   authorize("tenant_super_admin"),
// //   getRefundPreviewHandler,
// // );

// // paymentRouter.post(
// //   "/refund",
// //   authenticate,
// //   authorize("tenant_super_admin"),
// //   validateRequestBody(initiateRefundSchema),
// //   initiateRefundHandler,
// // );

// // paymentRouter.get(
// //   "/report",
// //   authenticate,
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateQueryParams(paymentsReportQuerySchema),
// //   getOnlinePaymentsReportHandler,
// // );

// // // ════════════════════════════════════════════════════════════════
// // // Mock payment mode - public, same reasoning as the real redirect
// // // page above. Both handlers refuse to do anything at all unless
// // // PAYMENT_MOCK_MODE=true, so these are inert dead routes on any
// // // deployment (including production) where that env var isn't
// // // explicitly set.
// // // ════════════════════════════════════════════════════════════════
// // paymentRouter.get("/mock-checkout", mockCheckoutPageHandler);
// // paymentRouter.get("/mock-checkout/confirm", mockCheckoutConfirmHandler);

// // export default paymentRouter;

// // import express from "express";
// // import {
// //   paymentRedirectHandler,
// //   razorpayWebhookHandler,
// //   initiateRechargeHandler,
// //   getRechargeStatusHandler,
// //   getRefundPreviewHandler,
// //   initiateRefundHandler,
// //   getOnlinePaymentsReportHandler,
// //   mockCheckoutPageHandler,
// //   mockCheckoutConfirmHandler,
// // } from "../../controllers/payment.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";
// // import { validateRequestBody, validateQueryParams } from "../../validators";
// // import {
// //   initiateRechargeSchema,
// //   initiateRefundSchema,
// //   paymentsReportQuerySchema,
// // } from "../../dto/payment.dto";

// // const paymentRouter = express.Router();

// // // ════════════════════════════════════════════════════════════════
// // // GATEWAY WEBHOOK - server-to-server, NO auth middleware on purpose.
// // // The HMAC signature check inside razorpayWebhookHandler IS the
// // // authentication for this route - a JWT makes no sense here,
// // // Razorpay's servers don't have one. Must stay mounted exactly as
// // // "/razorpay/webhook" so it matches the raw-body path configured in
// // // server.ts (express.raw() is applied to this exact URL, before the
// // // app-wide express.json()).
// // // ════════════════════════════════════════════════════════════════
// // paymentRouter.post("/razorpay/webhook", razorpayWebhookHandler);

// // // Public - this is what the customer's WebView is redirected to after
// // // checkout, before they're necessarily back in an authenticated app
// // // context.
// // paymentRouter.get("/razorpay/redirect", paymentRedirectHandler);

// // // ════════════════════════════════════════════════════════════════
// // // CUSTOMER-FACING - requires a real signed-in customer session
// // // ════════════════════════════════════════════════════════════════
// // paymentRouter.post(
// //   "/recharge",
// //   authenticateCustomer,
// //   validateRequestBody(initiateRechargeSchema),
// //   initiateRechargeHandler,
// // );

// // paymentRouter.get(
// //   "/orders/:merchantOrderId/status",
// //   authenticateCustomer,
// //   getRechargeStatusHandler,
// // );

// // // ════════════════════════════════════════════════════════════════
// // // STAFF-FACING - refunds and the per-branch report
// // // ════════════════════════════════════════════════════════════════
// // // NEW - the "before you type an amount" preview. Same role gate as
// // // the refund itself - read-only, but still shows this order's
// // // customer name + current wallet balance, which no lesser role needs
// // // visibility into.
// // paymentRouter.get(
// //   "/orders/:paymentOrderId/refund-preview",
// //   authenticate,
// //   authorize("tenant_super_admin"),
// //   getRefundPreviewHandler,
// // );

// // paymentRouter.post(
// //   "/refund",
// //   authenticate,
// //   authorize("tenant_super_admin"),
// //   validateRequestBody(initiateRefundSchema),
// //   initiateRefundHandler,
// // );

// // paymentRouter.get(
// //   "/report",
// //   authenticate,
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateQueryParams(paymentsReportQuerySchema),
// //   getOnlinePaymentsReportHandler,
// // );

// // // ════════════════════════════════════════════════════════════════
// // // Mock payment mode - public, same reasoning as the real redirect
// // // page above. Both handlers refuse to do anything at all unless
// // // PAYMENT_MOCK_MODE=true, so these are inert dead routes on any
// // // deployment (including production) where that env var isn't
// // // explicitly set.
// // // ════════════════════════════════════════════════════════════════
// // paymentRouter.get("/mock-checkout", mockCheckoutPageHandler);
// // paymentRouter.get("/mock-checkout/confirm", mockCheckoutConfirmHandler);

// // export default paymentRouter;

// // // import express from "express";
// // // import {
// // //   paymentRedirectHandler,
// // //   paymentWebhookHandler,
// // //   initiateRechargeHandler,
// // //   getRechargeStatusHandler,
// // //   mockCheckoutPageHandler,
// // //   mockCheckoutConfirmHandler,
// // // } from "../../controllers/payment.controller";
// // // import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";
// // // import { validateRequestBody } from "../../validators";
// // // import { initiateRechargeSchema } from "../../dto/payment.dto";

// // // const paymentRouter = express.Router();

// // // // No authenticateCustomer here on purpose - PhonePe's server calls
// // // // this directly with no user session at all. The webhook's own
// // // // signature check (once filled in - see the STILL A STUB comment on
// // // // paymentWebhookHandler) IS the authentication for this route, not a
// // // // JWT.
// // // paymentRouter.post("/phonepe/webhook", paymentWebhookHandler);

// // // // Public - this is what the customer's WebView is redirected to after
// // // // checkout, before they're necessarily back in an authenticated app
// // // // context.
// // // paymentRouter.get("/phonepe/redirect", paymentRedirectHandler);

// // // // The actual customer-facing entry point. Requires a real session,
// // // // same as every other customer-auth route - and validates the
// // // // request body shape before the handler ever runs.
// // // paymentRouter.post(
// // //   "/recharge",
// // //   authenticateCustomer,
// // //   validateRequestBody(initiateRechargeSchema),
// // //   initiateRechargeHandler,
// // // );

// // // // NEW - the customer-facing status check, used right after the
// // // // WebView closes to find out what really happened instead of
// // // // assuming success.
// // // paymentRouter.get(
// // //   "/orders/:merchantOrderId/status",
// // //   authenticateCustomer,
// // //   getRechargeStatusHandler,
// // // );

// // // // Mock payment mode. Public, same reasoning as the real redirect page
// // // // above - both handlers refuse to do anything at all unless
// // // // PAYMENT_MOCK_MODE=true, so these are inert dead routes on any
// // // // deployment where that env var isn't explicitly set.
// // // paymentRouter.get("/mock-checkout", mockCheckoutPageHandler);
// // // paymentRouter.get("/mock-checkout/confirm", mockCheckoutConfirmHandler);

// // // export default paymentRouter;

// // import express from "express";
// // import {
// //   paymentRedirectHandler,
// //   razorpayWebhookHandler,
// //   initiateRechargeHandler,
// //   getRechargeStatusHandler,
// //   initiateRefundHandler,
// //   getOnlinePaymentsReportHandler,
// //   mockCheckoutPageHandler,
// //   mockCheckoutConfirmHandler,
// // } from "../../controllers/payment.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";
// // import { validateRequestBody, validateQueryParams } from "../../validators";
// // import {
// //   initiateRechargeSchema,
// //   initiateRefundSchema,
// //   paymentsReportQuerySchema,
// // } from "../../dto/payment.dto";

// // const paymentRouter = express.Router();

// // // ════════════════════════════════════════════════════════════════
// // // GATEWAY WEBHOOK - server-to-server, NO auth middleware on purpose.
// // // The HMAC signature check inside razorpayWebhookHandler IS the
// // // authentication for this route - a JWT makes no sense here,
// // // Razorpay's servers don't have one. Must stay mounted exactly as
// // // "/razorpay/webhook" so it matches the raw-body path configured in
// // // server.ts (express.raw() is applied to this exact URL, before the
// // // app-wide express.json()).
// // // ════════════════════════════════════════════════════════════════
// // paymentRouter.post("/razorpay/webhook", razorpayWebhookHandler);

// // // Public - this is what the customer's WebView is redirected to after
// // // checkout, before they're necessarily back in an authenticated app
// // // context.
// // paymentRouter.get("/razorpay/redirect", paymentRedirectHandler);

// // // ════════════════════════════════════════════════════════════════
// // // CUSTOMER-FACING - requires a real signed-in customer session
// // // ════════════════════════════════════════════════════════════════
// // paymentRouter.post(
// //   "/recharge",
// //   authenticateCustomer,
// //   validateRequestBody(initiateRechargeSchema),
// //   initiateRechargeHandler,
// // );

// // paymentRouter.get(
// //   "/orders/:merchantOrderId/status",
// //   authenticateCustomer,
// //   getRechargeStatusHandler,
// // );

// // // ════════════════════════════════════════════════════════════════
// // // STAFF-FACING - refunds and the per-branch report
// // // ════════════════════════════════════════════════════════════════
// // paymentRouter.post(
// //   "/refund",
// //   authenticate,
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(initiateRefundSchema),
// //   initiateRefundHandler,
// // );

// // paymentRouter.get(
// //   "/report",
// //   authenticate,
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateQueryParams(paymentsReportQuerySchema),
// //   getOnlinePaymentsReportHandler,
// // );

// // // ════════════════════════════════════════════════════════════════
// // // Mock payment mode - public, same reasoning as the real redirect
// // // page above. Both handlers refuse to do anything at all unless
// // // PAYMENT_MOCK_MODE=true, so these are inert dead routes on any
// // // deployment (including production) where that env var isn't
// // // explicitly set.
// // // ════════════════════════════════════════════════════════════════
// // paymentRouter.get("/mock-checkout", mockCheckoutPageHandler);
// // paymentRouter.get("/mock-checkout/confirm", mockCheckoutConfirmHandler);

// // export default paymentRouter;

// import express from "express";
// import {
//   paymentRedirectHandler,
//   razorpayWebhookHandler,
//   initiateRechargeHandler,
//   getRechargeStatusHandler,
//   getRefundPreviewHandler,
//   initiateRefundHandler,
//   getOnlinePaymentsReportHandler,
//   mockCheckoutPageHandler,
//   mockCheckoutConfirmHandler,
// } from "../../controllers/payment.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";
// import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";
// import { validateRequestBody, validateQueryParams } from "../../validators";
// import {
//   initiateRechargeSchema,
//   initiateRefundSchema,
//   paymentsReportQuerySchema,
// } from "../../dto/payment.dto";

// const paymentRouter = express.Router();

// // ════════════════════════════════════════════════════════════════
// // GATEWAY WEBHOOK - server-to-server, NO auth middleware on purpose.
// // The HMAC signature check inside razorpayWebhookHandler IS the
// // authentication for this route - a JWT makes no sense here,
// // Razorpay's servers don't have one. Must stay mounted exactly as
// // "/razorpay/webhook" so it matches the raw-body path configured in
// // server.ts (express.raw() is applied to this exact URL, before the
// // app-wide express.json()).
// // ════════════════════════════════════════════════════════════════
// paymentRouter.post("/razorpay/webhook", razorpayWebhookHandler);

// // Public - this is what the customer's WebView is redirected to after
// // checkout, before they're necessarily back in an authenticated app
// // context.
// paymentRouter.get("/razorpay/redirect", paymentRedirectHandler);

// // ════════════════════════════════════════════════════════════════
// // CUSTOMER-FACING - requires a real signed-in customer session
// // ════════════════════════════════════════════════════════════════
// paymentRouter.post(
//   "/recharge",
//   authenticateCustomer,
//   validateRequestBody(initiateRechargeSchema),
//   initiateRechargeHandler,
// );

// paymentRouter.get(
//   "/orders/:merchantOrderId/status",
//   authenticateCustomer,
//   getRechargeStatusHandler,
// );

// // ════════════════════════════════════════════════════════════════
// // STAFF-FACING - refunds and the per-branch report
// // ════════════════════════════════════════════════════════════════
// // FIXED - refunds (and the preview right before one) are now
// // tenant_super_admin-only. These two used to also allow
// // location_admin ("store manager" in the UI), which meant hiding
// // the Refund button on the frontend alone did nothing - a store
// // manager could still fire POST /refund directly (devtools, curl,
// // a saved request) and it would have gone through. The report
// // itself (GET /report below) still allows location_admin, since
// // seeing the report was never the problem - only being able to
// // actually issue a refund was.
// paymentRouter.get(
//   "/orders/:paymentOrderId/refund-preview",
//   authenticate,
//   authorize("tenant_super_admin"),
//   getRefundPreviewHandler,
// );

// paymentRouter.post(
//   "/refund",
//   authenticate,
//   authorize("tenant_super_admin"),
//   validateRequestBody(initiateRefundSchema),
//   auditMoney({
//     entityType: "money.refund",
//     action: "update",
//     describe: ({ body }) => ({
//       summary: `Online payment refund of Rs ${body.amount}`,
//       amount: Number(body.amount),
//       reason: body.reason || null,
//       entityId: body.paymentOrderId,
//     }),
//   }),
//   initiateRefundHandler,
// );

// paymentRouter.get(
//   "/report",
//   authenticate,
//   authorize("tenant_super_admin", "location_admin"),
//   validateQueryParams(paymentsReportQuerySchema),
//   getOnlinePaymentsReportHandler,
// );

// // ════════════════════════════════════════════════════════════════
// // Mock payment mode - public, same reasoning as the real redirect
// // page above. Both handlers refuse to do anything at all unless
// // PAYMENT_MOCK_MODE=true, so these are inert dead routes on any
// // deployment (including production) where that env var isn't
// // explicitly set.
// // ════════════════════════════════════════════════════════════════
// paymentRouter.get("/mock-checkout", mockCheckoutPageHandler);
// paymentRouter.get("/mock-checkout/confirm", mockCheckoutConfirmHandler);

// export default paymentRouter;

// // import express from "express";
// // import {
// //   paymentRedirectHandler,
// //   razorpayWebhookHandler,
// //   initiateRechargeHandler,
// //   getRechargeStatusHandler,
// //   getRefundPreviewHandler,
// //   initiateRefundHandler,
// //   getOnlinePaymentsReportHandler,
// //   mockCheckoutPageHandler,
// //   mockCheckoutConfirmHandler,
// // } from "../../controllers/payment.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";
// // import { validateRequestBody, validateQueryParams } from "../../validators";
// // import {
// //   initiateRechargeSchema,
// //   initiateRefundSchema,
// //   paymentsReportQuerySchema,
// // } from "../../dto/payment.dto";

// // const paymentRouter = express.Router();

// // // ════════════════════════════════════════════════════════════════
// // // GATEWAY WEBHOOK - server-to-server, NO auth middleware on purpose.
// // // The HMAC signature check inside razorpayWebhookHandler IS the
// // // authentication for this route - a JWT makes no sense here,
// // // Razorpay's servers don't have one. Must stay mounted exactly as
// // // "/razorpay/webhook" so it matches the raw-body path configured in
// // // server.ts (express.raw() is applied to this exact URL, before the
// // // app-wide express.json()).
// // // ════════════════════════════════════════════════════════════════
// // paymentRouter.post("/razorpay/webhook", razorpayWebhookHandler);

// // // Public - this is what the customer's WebView is redirected to after
// // // checkout, before they're necessarily back in an authenticated app
// // // context.
// // paymentRouter.get("/razorpay/redirect", paymentRedirectHandler);

// // // ════════════════════════════════════════════════════════════════
// // // CUSTOMER-FACING - requires a real signed-in customer session
// // // ════════════════════════════════════════════════════════════════
// // paymentRouter.post(
// //   "/recharge",
// //   authenticateCustomer,
// //   validateRequestBody(initiateRechargeSchema),
// //   initiateRechargeHandler,
// // );

// // paymentRouter.get(
// //   "/orders/:merchantOrderId/status",
// //   authenticateCustomer,
// //   getRechargeStatusHandler,
// // );

// // // ════════════════════════════════════════════════════════════════
// // // STAFF-FACING - refunds and the per-branch report
// // // ════════════════════════════════════════════════════════════════
// // // NEW - the "before you type an amount" preview. Same role gate as
// // // the refund itself - read-only, but still shows this order's
// // // customer name + current wallet balance, which no lesser role needs
// // // visibility into.
// // paymentRouter.get(
// //   "/orders/:paymentOrderId/refund-preview",
// //   authenticate,
// //   authorize("tenant_super_admin"),
// //   getRefundPreviewHandler,
// // );

// // paymentRouter.post(
// //   "/refund",
// //   authenticate,
// //   authorize("tenant_super_admin"),
// //   validateRequestBody(initiateRefundSchema),
// //   initiateRefundHandler,
// // );

// // paymentRouter.get(
// //   "/report",
// //   authenticate,
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateQueryParams(paymentsReportQuerySchema),
// //   getOnlinePaymentsReportHandler,
// // );

// // // ════════════════════════════════════════════════════════════════
// // // Mock payment mode - public, same reasoning as the real redirect
// // // page above. Both handlers refuse to do anything at all unless
// // // PAYMENT_MOCK_MODE=true, so these are inert dead routes on any
// // // deployment (including production) where that env var isn't
// // // explicitly set.
// // // ════════════════════════════════════════════════════════════════
// // paymentRouter.get("/mock-checkout", mockCheckoutPageHandler);
// // paymentRouter.get("/mock-checkout/confirm", mockCheckoutConfirmHandler);

// // export default paymentRouter;

// // // import express from "express";
// // // import {
// // //   paymentRedirectHandler,
// // //   paymentWebhookHandler,
// // //   initiateRechargeHandler,
// // //   getRechargeStatusHandler,
// // //   mockCheckoutPageHandler,
// // //   mockCheckoutConfirmHandler,
// // // } from "../../controllers/payment.controller";
// // // import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";
// // // import { validateRequestBody } from "../../validators";
// // // import { initiateRechargeSchema } from "../../dto/payment.dto";

// // // const paymentRouter = express.Router();

// // // // No authenticateCustomer here on purpose - PhonePe's server calls
// // // // this directly with no user session at all. The webhook's own
// // // // signature check (once filled in - see the STILL A STUB comment on
// // // // paymentWebhookHandler) IS the authentication for this route, not a
// // // // JWT.
// // // paymentRouter.post("/phonepe/webhook", paymentWebhookHandler);

// // // // Public - this is what the customer's WebView is redirected to after
// // // // checkout, before they're necessarily back in an authenticated app
// // // // context.
// // // paymentRouter.get("/phonepe/redirect", paymentRedirectHandler);

// // // // The actual customer-facing entry point. Requires a real session,
// // // // same as every other customer-auth route - and validates the
// // // // request body shape before the handler ever runs.
// // // paymentRouter.post(
// // //   "/recharge",
// // //   authenticateCustomer,
// // //   validateRequestBody(initiateRechargeSchema),
// // //   initiateRechargeHandler,
// // // );

// // // // NEW - the customer-facing status check, used right after the
// // // // WebView closes to find out what really happened instead of
// // // // assuming success.
// // // paymentRouter.get(
// // //   "/orders/:merchantOrderId/status",
// // //   authenticateCustomer,
// // //   getRechargeStatusHandler,
// // // );

// // // // Mock payment mode. Public, same reasoning as the real redirect page
// // // // above - both handlers refuse to do anything at all unless
// // // // PAYMENT_MOCK_MODE=true, so these are inert dead routes on any
// // // // deployment where that env var isn't explicitly set.
// // // paymentRouter.get("/mock-checkout", mockCheckoutPageHandler);
// // // paymentRouter.get("/mock-checkout/confirm", mockCheckoutConfirmHandler);

// // // export default paymentRouter;

// // import express from "express";
// // import {
// //   paymentRedirectHandler,
// //   razorpayWebhookHandler,
// //   initiateRechargeHandler,
// //   getRechargeStatusHandler,
// //   initiateRefundHandler,
// //   getOnlinePaymentsReportHandler,
// //   mockCheckoutPageHandler,
// //   mockCheckoutConfirmHandler,
// // } from "../../controllers/payment.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";
// // import { validateRequestBody, validateQueryParams } from "../../validators";
// // import {
// //   initiateRechargeSchema,
// //   initiateRefundSchema,
// //   paymentsReportQuerySchema,
// // } from "../../dto/payment.dto";

// // const paymentRouter = express.Router();

// // // ════════════════════════════════════════════════════════════════
// // // GATEWAY WEBHOOK - server-to-server, NO auth middleware on purpose.
// // // The HMAC signature check inside razorpayWebhookHandler IS the
// // // authentication for this route - a JWT makes no sense here,
// // // Razorpay's servers don't have one. Must stay mounted exactly as
// // // "/razorpay/webhook" so it matches the raw-body path configured in
// // // server.ts (express.raw() is applied to this exact URL, before the
// // // app-wide express.json()).
// // // ════════════════════════════════════════════════════════════════
// // paymentRouter.post("/razorpay/webhook", razorpayWebhookHandler);

// // // Public - this is what the customer's WebView is redirected to after
// // // checkout, before they're necessarily back in an authenticated app
// // // context.
// // paymentRouter.get("/razorpay/redirect", paymentRedirectHandler);

// // // ════════════════════════════════════════════════════════════════
// // // CUSTOMER-FACING - requires a real signed-in customer session
// // // ════════════════════════════════════════════════════════════════
// // paymentRouter.post(
// //   "/recharge",
// //   authenticateCustomer,
// //   validateRequestBody(initiateRechargeSchema),
// //   initiateRechargeHandler,
// // );

// // paymentRouter.get(
// //   "/orders/:merchantOrderId/status",
// //   authenticateCustomer,
// //   getRechargeStatusHandler,
// // );

// // // ════════════════════════════════════════════════════════════════
// // // STAFF-FACING - refunds and the per-branch report
// // // ════════════════════════════════════════════════════════════════
// // paymentRouter.post(
// //   "/refund",
// //   authenticate,
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(initiateRefundSchema),
// //   initiateRefundHandler,
// // );

// // paymentRouter.get(
// //   "/report",
// //   authenticate,
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateQueryParams(paymentsReportQuerySchema),
// //   getOnlinePaymentsReportHandler,
// // );

// // // ════════════════════════════════════════════════════════════════
// // // Mock payment mode - public, same reasoning as the real redirect
// // // page above. Both handlers refuse to do anything at all unless
// // // PAYMENT_MOCK_MODE=true, so these are inert dead routes on any
// // // deployment (including production) where that env var isn't
// // // explicitly set.
// // // ════════════════════════════════════════════════════════════════
// // paymentRouter.get("/mock-checkout", mockCheckoutPageHandler);
// // paymentRouter.get("/mock-checkout/confirm", mockCheckoutConfirmHandler);

// // export default paymentRouter;

// import express from "express";
// import {
//   paymentRedirectHandler,
//   razorpayWebhookHandler,
//   initiateRechargeHandler,
//   getRechargeStatusHandler,
//   getRefundPreviewHandler,
//   initiateRefundHandler,
//   getOnlinePaymentsReportHandler,
//   mockCheckoutPageHandler,
//   mockCheckoutConfirmHandler,
// } from "../../controllers/payment.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";
// import { validateRequestBody, validateQueryParams } from "../../validators";
// import {
//   initiateRechargeSchema,
//   initiateRefundSchema,
//   paymentsReportQuerySchema,
// } from "../../dto/payment.dto";

// const paymentRouter = express.Router();

// // ════════════════════════════════════════════════════════════════
// // GATEWAY WEBHOOK - server-to-server, NO auth middleware on purpose.
// // The HMAC signature check inside razorpayWebhookHandler IS the
// // authentication for this route - a JWT makes no sense here,
// // Razorpay's servers don't have one. Must stay mounted exactly as
// // "/razorpay/webhook" so it matches the raw-body path configured in
// // server.ts (express.raw() is applied to this exact URL, before the
// // app-wide express.json()).
// // ════════════════════════════════════════════════════════════════
// paymentRouter.post("/razorpay/webhook", razorpayWebhookHandler);

// // Public - this is what the customer's WebView is redirected to after
// // checkout, before they're necessarily back in an authenticated app
// // context.
// paymentRouter.get("/razorpay/redirect", paymentRedirectHandler);

// // ════════════════════════════════════════════════════════════════
// // CUSTOMER-FACING - requires a real signed-in customer session
// // ════════════════════════════════════════════════════════════════
// paymentRouter.post(
//   "/recharge",
//   authenticateCustomer,
//   validateRequestBody(initiateRechargeSchema),
//   initiateRechargeHandler,
// );

// paymentRouter.get(
//   "/orders/:merchantOrderId/status",
//   authenticateCustomer,
//   getRechargeStatusHandler,
// );

// // ════════════════════════════════════════════════════════════════
// // STAFF-FACING - refunds and the per-branch report
// // ════════════════════════════════════════════════════════════════
// // FIXED - refunds (and the preview right before one) are now
// // tenant_super_admin-only. These two used to also allow
// // location_admin ("store manager" in the UI), which meant hiding
// // the Refund button on the frontend alone did nothing - a store
// // manager could still fire POST /refund directly (devtools, curl,
// // a saved request) and it would have gone through. The report
// // itself (GET /report below) still allows location_admin, since
// // seeing the report was never the problem - only being able to
// // actually issue a refund was.
// paymentRouter.get(
//   "/orders/:paymentOrderId/refund-preview",
//   authenticate,
//   authorize("tenant_super_admin"),
//   getRefundPreviewHandler,
// );

// paymentRouter.post(
//   "/refund",
//   authenticate,
//   authorize("tenant_super_admin"),
//   validateRequestBody(initiateRefundSchema),
//   initiateRefundHandler,
// );

// paymentRouter.get(
//   "/report",
//   authenticate,
//   authorize("tenant_super_admin", "location_admin"),
//   validateQueryParams(paymentsReportQuerySchema),
//   getOnlinePaymentsReportHandler,
// );

// // ════════════════════════════════════════════════════════════════
// // Mock payment mode - public, same reasoning as the real redirect
// // page above. Both handlers refuse to do anything at all unless
// // PAYMENT_MOCK_MODE=true, so these are inert dead routes on any
// // deployment (including production) where that env var isn't
// // explicitly set.
// // ════════════════════════════════════════════════════════════════
// paymentRouter.get("/mock-checkout", mockCheckoutPageHandler);
// paymentRouter.get("/mock-checkout/confirm", mockCheckoutConfirmHandler);

// export default paymentRouter;

// import express from "express";
// import {
//   paymentRedirectHandler,
//   razorpayWebhookHandler,
//   initiateRechargeHandler,
//   getRechargeStatusHandler,
//   getRefundPreviewHandler,
//   initiateRefundHandler,
//   getOnlinePaymentsReportHandler,
//   mockCheckoutPageHandler,
//   mockCheckoutConfirmHandler,
// } from "../../controllers/payment.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";
// import { validateRequestBody, validateQueryParams } from "../../validators";
// import {
//   initiateRechargeSchema,
//   initiateRefundSchema,
//   paymentsReportQuerySchema,
// } from "../../dto/payment.dto";

// const paymentRouter = express.Router();

// // ════════════════════════════════════════════════════════════════
// // GATEWAY WEBHOOK - server-to-server, NO auth middleware on purpose.
// // The HMAC signature check inside razorpayWebhookHandler IS the
// // authentication for this route - a JWT makes no sense here,
// // Razorpay's servers don't have one. Must stay mounted exactly as
// // "/razorpay/webhook" so it matches the raw-body path configured in
// // server.ts (express.raw() is applied to this exact URL, before the
// // app-wide express.json()).
// // ════════════════════════════════════════════════════════════════
// paymentRouter.post("/razorpay/webhook", razorpayWebhookHandler);

// // Public - this is what the customer's WebView is redirected to after
// // checkout, before they're necessarily back in an authenticated app
// // context.
// paymentRouter.get("/razorpay/redirect", paymentRedirectHandler);

// // ════════════════════════════════════════════════════════════════
// // CUSTOMER-FACING - requires a real signed-in customer session
// // ════════════════════════════════════════════════════════════════
// paymentRouter.post(
//   "/recharge",
//   authenticateCustomer,
//   validateRequestBody(initiateRechargeSchema),
//   initiateRechargeHandler,
// );

// paymentRouter.get(
//   "/orders/:merchantOrderId/status",
//   authenticateCustomer,
//   getRechargeStatusHandler,
// );

// // ════════════════════════════════════════════════════════════════
// // STAFF-FACING - refunds and the per-branch report
// // ════════════════════════════════════════════════════════════════
// // NEW - the "before you type an amount" preview. Same role gate as
// // the refund itself - read-only, but still shows this order's
// // customer name + current wallet balance, which no lesser role needs
// // visibility into.
// paymentRouter.get(
//   "/orders/:paymentOrderId/refund-preview",
//   authenticate,
//   authorize("tenant_super_admin"),
//   getRefundPreviewHandler,
// );

// paymentRouter.post(
//   "/refund",
//   authenticate,
//   authorize("tenant_super_admin"),
//   validateRequestBody(initiateRefundSchema),
//   initiateRefundHandler,
// );

// paymentRouter.get(
//   "/report",
//   authenticate,
//   authorize("tenant_super_admin", "location_admin"),
//   validateQueryParams(paymentsReportQuerySchema),
//   getOnlinePaymentsReportHandler,
// );

// // ════════════════════════════════════════════════════════════════
// // Mock payment mode - public, same reasoning as the real redirect
// // page above. Both handlers refuse to do anything at all unless
// // PAYMENT_MOCK_MODE=true, so these are inert dead routes on any
// // deployment (including production) where that env var isn't
// // explicitly set.
// // ════════════════════════════════════════════════════════════════
// paymentRouter.get("/mock-checkout", mockCheckoutPageHandler);
// paymentRouter.get("/mock-checkout/confirm", mockCheckoutConfirmHandler);

// export default paymentRouter;

// // import express from "express";
// // import {
// //   paymentRedirectHandler,
// //   paymentWebhookHandler,
// //   initiateRechargeHandler,
// //   getRechargeStatusHandler,
// //   mockCheckoutPageHandler,
// //   mockCheckoutConfirmHandler,
// // } from "../../controllers/payment.controller";
// // import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";
// // import { validateRequestBody } from "../../validators";
// // import { initiateRechargeSchema } from "../../dto/payment.dto";

// // const paymentRouter = express.Router();

// // // No authenticateCustomer here on purpose - PhonePe's server calls
// // // this directly with no user session at all. The webhook's own
// // // signature check (once filled in - see the STILL A STUB comment on
// // // paymentWebhookHandler) IS the authentication for this route, not a
// // // JWT.
// // paymentRouter.post("/phonepe/webhook", paymentWebhookHandler);

// // // Public - this is what the customer's WebView is redirected to after
// // // checkout, before they're necessarily back in an authenticated app
// // // context.
// // paymentRouter.get("/phonepe/redirect", paymentRedirectHandler);

// // // The actual customer-facing entry point. Requires a real session,
// // // same as every other customer-auth route - and validates the
// // // request body shape before the handler ever runs.
// // paymentRouter.post(
// //   "/recharge",
// //   authenticateCustomer,
// //   validateRequestBody(initiateRechargeSchema),
// //   initiateRechargeHandler,
// // );

// // // NEW - the customer-facing status check, used right after the
// // // WebView closes to find out what really happened instead of
// // // assuming success.
// // paymentRouter.get(
// //   "/orders/:merchantOrderId/status",
// //   authenticateCustomer,
// //   getRechargeStatusHandler,
// // );

// // // Mock payment mode. Public, same reasoning as the real redirect page
// // // above - both handlers refuse to do anything at all unless
// // // PAYMENT_MOCK_MODE=true, so these are inert dead routes on any
// // // deployment where that env var isn't explicitly set.
// // paymentRouter.get("/mock-checkout", mockCheckoutPageHandler);
// // paymentRouter.get("/mock-checkout/confirm", mockCheckoutConfirmHandler);

// // export default paymentRouter;

// import express from "express";
// import {
//   paymentRedirectHandler,
//   razorpayWebhookHandler,
//   initiateRechargeHandler,
//   getRechargeStatusHandler,
//   initiateRefundHandler,
//   getOnlinePaymentsReportHandler,
//   mockCheckoutPageHandler,
//   mockCheckoutConfirmHandler,
// } from "../../controllers/payment.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";
// import { validateRequestBody, validateQueryParams } from "../../validators";
// import {
//   initiateRechargeSchema,
//   initiateRefundSchema,
//   paymentsReportQuerySchema,
// } from "../../dto/payment.dto";

// const paymentRouter = express.Router();

// // ════════════════════════════════════════════════════════════════
// // GATEWAY WEBHOOK - server-to-server, NO auth middleware on purpose.
// // The HMAC signature check inside razorpayWebhookHandler IS the
// // authentication for this route - a JWT makes no sense here,
// // Razorpay's servers don't have one. Must stay mounted exactly as
// // "/razorpay/webhook" so it matches the raw-body path configured in
// // server.ts (express.raw() is applied to this exact URL, before the
// // app-wide express.json()).
// // ════════════════════════════════════════════════════════════════
// paymentRouter.post("/razorpay/webhook", razorpayWebhookHandler);

// // Public - this is what the customer's WebView is redirected to after
// // checkout, before they're necessarily back in an authenticated app
// // context.
// paymentRouter.get("/razorpay/redirect", paymentRedirectHandler);

// // ════════════════════════════════════════════════════════════════
// // CUSTOMER-FACING - requires a real signed-in customer session
// // ════════════════════════════════════════════════════════════════
// paymentRouter.post(
//   "/recharge",
//   authenticateCustomer,
//   validateRequestBody(initiateRechargeSchema),
//   initiateRechargeHandler,
// );

// paymentRouter.get(
//   "/orders/:merchantOrderId/status",
//   authenticateCustomer,
//   getRechargeStatusHandler,
// );

// // ════════════════════════════════════════════════════════════════
// // STAFF-FACING - refunds and the per-branch report
// // ════════════════════════════════════════════════════════════════
// paymentRouter.post(
//   "/refund",
//   authenticate,
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(initiateRefundSchema),
//   initiateRefundHandler,
// );

// paymentRouter.get(
//   "/report",
//   authenticate,
//   authorize("tenant_super_admin", "location_admin"),
//   validateQueryParams(paymentsReportQuerySchema),
//   getOnlinePaymentsReportHandler,
// );

// // ════════════════════════════════════════════════════════════════
// // Mock payment mode - public, same reasoning as the real redirect
// // page above. Both handlers refuse to do anything at all unless
// // PAYMENT_MOCK_MODE=true, so these are inert dead routes on any
// // deployment (including production) where that env var isn't
// // explicitly set.
// // ════════════════════════════════════════════════════════════════
// paymentRouter.get("/mock-checkout", mockCheckoutPageHandler);
// paymentRouter.get("/mock-checkout/confirm", mockCheckoutConfirmHandler);

// export default paymentRouter;

import express from "express";
import { requirePermission } from "../../middlewares/requirePermission.middleware";
import {
  paymentRedirectHandler,
  razorpayWebhookHandler,
  initiateRechargeHandler,
  getRechargeStatusHandler,
  getRefundPreviewHandler,
  initiateRefundHandler,
  getOnlinePaymentsReportHandler,
  mockCheckoutPageHandler,
  mockCheckoutConfirmHandler,
} from "../../controllers/payment.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";
import { validateRequestBody, validateQueryParams } from "../../validators";
import {
  initiateRechargeSchema,
  initiateRefundSchema,
  paymentsReportQuerySchema,
} from "../../dto/payment.dto";

const paymentRouter = express.Router();

// ════════════════════════════════════════════════════════════════
// GATEWAY WEBHOOK - server-to-server, NO auth middleware on purpose.
// The HMAC signature check inside razorpayWebhookHandler IS the
// authentication for this route - a JWT makes no sense here,
// Razorpay's servers don't have one. Must stay mounted exactly as
// "/razorpay/webhook" so it matches the raw-body path configured in
// server.ts (express.raw() is applied to this exact URL, before the
// app-wide express.json()).
// ════════════════════════════════════════════════════════════════
paymentRouter.post("/razorpay/webhook", razorpayWebhookHandler);

// Public - this is what the customer's WebView is redirected to after
// checkout, before they're necessarily back in an authenticated app
// context.
paymentRouter.get("/razorpay/redirect", paymentRedirectHandler);

// ════════════════════════════════════════════════════════════════
// CUSTOMER-FACING - requires a real signed-in customer session
// ════════════════════════════════════════════════════════════════
paymentRouter.post(
  "/recharge",
  authenticateCustomer,
  validateRequestBody(initiateRechargeSchema),
  initiateRechargeHandler,
);

paymentRouter.get(
  "/orders/:merchantOrderId/status",
  authenticateCustomer,
  getRechargeStatusHandler,
);

// ════════════════════════════════════════════════════════════════
// STAFF-FACING - refunds and the per-branch report
// ════════════════════════════════════════════════════════════════
// FIXED - refunds (and the preview right before one) are now
// tenant_super_admin-only. These two used to also allow
// location_admin ("store manager" in the UI), which meant hiding
// the Refund button on the frontend alone did nothing - a store
// manager could still fire POST /refund directly (devtools, curl,
// a saved request) and it would have gone through. The report
// itself (GET /report below) still allows location_admin, since
// seeing the report was never the problem - only being able to
// actually issue a refund was.
paymentRouter.get(
  "/orders/:paymentOrderId/refund-preview",
  authenticate,
  authorize("tenant_super_admin"),
  getRefundPreviewHandler,
);

paymentRouter.post(
  "/refund",
  authenticate,
  authorize("tenant_super_admin"),
  validateRequestBody(initiateRefundSchema),
  auditMoney({
    entityType: "money.refund",
    action: "update",
    describe: ({ body }) => ({
      summary: `Online payment refund of Rs ${body.amount}`,
      amount: Number(body.amount),
      reason: body.reason || null,
      entityId: body.paymentOrderId,
    }),
  }),
  initiateRefundHandler,
);

paymentRouter.get(
  "/report",
  authenticate,
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("reports.view"),
  validateQueryParams(paymentsReportQuerySchema),
  getOnlinePaymentsReportHandler,
);

// ════════════════════════════════════════════════════════════════
// Mock payment mode - public, same reasoning as the real redirect
// page above. Both handlers refuse to do anything at all unless
// PAYMENT_MOCK_MODE=true, so these are inert dead routes on any
// deployment (including production) where that env var isn't
// explicitly set.
// ════════════════════════════════════════════════════════════════
paymentRouter.get("/mock-checkout", mockCheckoutPageHandler);
paymentRouter.get("/mock-checkout/confirm", mockCheckoutConfirmHandler);

export default paymentRouter;
