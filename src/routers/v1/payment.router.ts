// // import express from "express";
// // import {
// //   paymentRedirectHandler,
// //   paymentWebhookHandler,
// //   initiateRechargeHandler,
// // } from "../../controllers/payment.controller";
// // import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";
// // import { validateRequestBody } from "../../validators";
// // import { initiateRechargeSchema } from "../../dto/payment.dto";

// // const paymentRouter = express.Router();

// // // No authenticateCustomer here on purpose - PhonePe's server calls
// // // this directly with no user session at all. The webhook's own
// // // signature check (once filled in) IS the authentication for this
// // // route, not a JWT.
// // paymentRouter.post("/phonepe/webhook", paymentWebhookHandler);

// // // Public - this is what the customer's WebView is redirected to
// // // after checkout, before they're necessarily back in an
// // // authenticated app context.
// // paymentRouter.get("/phonepe/redirect", paymentRedirectHandler);

// // // The actual customer-facing entry point. Requires a real session,
// // // same as every other customer-auth route - and now also validates
// // // the request body shape BEFORE the handler ever runs, same pattern
// // // as locationRouter's POST /locations.
// // paymentRouter.post(
// //   "/recharge",
// //   authenticateCustomer,
// //   validateRequestBody(initiateRechargeSchema),
// //   initiateRechargeHandler,
// // );

// // export default paymentRouter;

// import express from "express";
// import {
//   paymentRedirectHandler,
//   paymentWebhookHandler,
//   initiateRechargeHandler,
//   mockCheckoutPageHandler,
//   mockCheckoutConfirmHandler,
// } from "../../controllers/payment.controller";
// import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";
// import { validateRequestBody } from "../../validators";
// import { initiateRechargeSchema } from "../../dto/payment.dto";

// const paymentRouter = express.Router();

// // No authenticateCustomer here on purpose - PhonePe's server calls
// // this directly with no user session at all. The webhook's own
// // signature check (once filled in - see the STILL A STUB comment on
// // paymentWebhookHandler) IS the authentication for this route, not a
// // JWT.
// paymentRouter.post("/phonepe/webhook", paymentWebhookHandler);

// // Public - this is what the customer's WebView is redirected to after
// // checkout, before they're necessarily back in an authenticated app
// // context.
// paymentRouter.get("/phonepe/redirect", paymentRedirectHandler);

// // The actual customer-facing entry point. Requires a real session,
// // same as every other customer-auth route - and validates the
// // request body shape before the handler ever runs.
// paymentRouter.post(
//   "/recharge",
//   authenticateCustomer,
//   validateRequestBody(initiateRechargeSchema),
//   initiateRechargeHandler,
// );

// // Mock payment mode. Public, same reasoning as the real redirect page
// // above - both handlers refuse to do anything at all unless
// // PAYMENT_MOCK_MODE=true, so these are inert dead routes on any
// // deployment where that env var isn't explicitly set.
// paymentRouter.get("/mock-checkout", mockCheckoutPageHandler);
// paymentRouter.get("/mock-checkout/confirm", mockCheckoutConfirmHandler);

// export default paymentRouter;

import express from "express";
import {
  paymentRedirectHandler,
  paymentWebhookHandler,
  initiateRechargeHandler,
  getRechargeStatusHandler,
  mockCheckoutPageHandler,
  mockCheckoutConfirmHandler,
} from "../../controllers/payment.controller";
import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";
import { validateRequestBody } from "../../validators";
import { initiateRechargeSchema } from "../../dto/payment.dto";

const paymentRouter = express.Router();

// No authenticateCustomer here on purpose - PhonePe's server calls
// this directly with no user session at all. The webhook's own
// signature check (once filled in - see the STILL A STUB comment on
// paymentWebhookHandler) IS the authentication for this route, not a
// JWT.
paymentRouter.post("/phonepe/webhook", paymentWebhookHandler);

// Public - this is what the customer's WebView is redirected to after
// checkout, before they're necessarily back in an authenticated app
// context.
paymentRouter.get("/phonepe/redirect", paymentRedirectHandler);

// The actual customer-facing entry point. Requires a real session,
// same as every other customer-auth route - and validates the
// request body shape before the handler ever runs.
paymentRouter.post(
  "/recharge",
  authenticateCustomer,
  validateRequestBody(initiateRechargeSchema),
  initiateRechargeHandler,
);

// NEW - the customer-facing status check, used right after the
// WebView closes to find out what really happened instead of
// assuming success.
paymentRouter.get(
  "/orders/:merchantOrderId/status",
  authenticateCustomer,
  getRechargeStatusHandler,
);

// Mock payment mode. Public, same reasoning as the real redirect page
// above - both handlers refuse to do anything at all unless
// PAYMENT_MOCK_MODE=true, so these are inert dead routes on any
// deployment where that env var isn't explicitly set.
paymentRouter.get("/mock-checkout", mockCheckoutPageHandler);
paymentRouter.get("/mock-checkout/confirm", mockCheckoutConfirmHandler);

export default paymentRouter;
