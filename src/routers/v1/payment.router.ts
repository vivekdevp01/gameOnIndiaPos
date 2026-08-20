import express from "express";
import {
  paymentRedirectHandler,
  paymentWebhookHandler,
  initiateRechargeHandler,
} from "../../controllers/payment.controller";
import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";
import { validateRequestBody } from "../../validators";
import { initiateRechargeSchema } from "../../dto/payment.dto";

const paymentRouter = express.Router();

// No authenticateCustomer here on purpose - PhonePe's server calls
// this directly with no user session at all. The webhook's own
// signature check (once filled in) IS the authentication for this
// route, not a JWT.
paymentRouter.post("/phonepe/webhook", paymentWebhookHandler);

// Public - this is what the customer's WebView is redirected to
// after checkout, before they're necessarily back in an
// authenticated app context.
paymentRouter.get("/phonepe/redirect", paymentRedirectHandler);

// The actual customer-facing entry point. Requires a real session,
// same as every other customer-auth route - and now also validates
// the request body shape BEFORE the handler ever runs, same pattern
// as locationRouter's POST /locations.
paymentRouter.post(
  "/recharge",
  authenticateCustomer,
  validateRequestBody(initiateRechargeSchema),
  initiateRechargeHandler,
);

export default paymentRouter;
