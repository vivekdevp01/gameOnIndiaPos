import express from "express";
import {
  checkPhoneHandler,
  requestOtpHandler,
  verifyOtpHandler,
  loginWithOtpHandler,
  setInitialPasswordHandler,
  customerLoginHandler,
  getMyProfilesHandler,
  getCustomerBranchesHandler,
  getBranchPackagesHandler,
  getMyTransactionsHandler,
  getMyTransactionByIdHandler,
  requestBranchBookingHandler,
  getMyBookingsHandler,
  updatePushTokenHandler,
  clearPushTokenHandler,
  getCustomerAnnouncementsHandler, // NEW
  getCustomerPromoSlidesHandler, // NEW
} from "../../controllers/customerAuth.controller";
import { resolveCustomerTenant } from "../../middlewares/resolveCustomerTenant.middleware";
import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";
import { requestBookingSchema } from "../../dto/booking.dto";
import { validateRequestBody } from "../../validators";

const customerAuthRouter = express.Router();

// Pre-login routes - no session exists yet, so tenant comes from
// resolveCustomerTenant (fixed "gameon" tenant) rather than a token.
customerAuthRouter.get(
  "/check-phone",
  resolveCustomerTenant,
  checkPhoneHandler,
);
customerAuthRouter.post(
  "/request-otp",
  resolveCustomerTenant,
  requestOtpHandler,
);
customerAuthRouter.post("/verify-otp", resolveCustomerTenant, verifyOtpHandler);
// FIXED - this route existed in the service (loginWithOtp) but was
// never actually wired to an endpoint here, so it was unreachable.
customerAuthRouter.post(
  "/login-with-otp",
  resolveCustomerTenant,
  loginWithOtpHandler,
);
customerAuthRouter.post(
  "/set-password",
  resolveCustomerTenant,
  setInitialPasswordHandler,
);
customerAuthRouter.post("/login", resolveCustomerTenant, customerLoginHandler);

// NEW - post-login routes. A real session already exists, so these
// use authenticateCustomer (reads tenantId + phone from the verified
// token) instead of resolveCustomerTenant.
customerAuthRouter.get("/profiles", authenticateCustomer, getMyProfilesHandler);
customerAuthRouter.get(
  "/branches",
  authenticateCustomer,
  getCustomerBranchesHandler,
);
customerAuthRouter.get(
  "/branches/:locationId/packages",
  authenticateCustomer,
  getBranchPackagesHandler,
);
customerAuthRouter.get(
  "/profiles/:customerId/transactions",
  authenticateCustomer,
  getMyTransactionsHandler,
);
customerAuthRouter.get(
  "/transactions/:transactionId",
  authenticateCustomer,
  getMyTransactionByIdHandler,
);
// A customer submitting a party/booking request for a package
// they've picked on the app. Body = { locationId, category,
// customCategory?, eventDate, startTime, durationHours, guestsAdults,
// guestsChildren, packageId?, notes? } per requestBookingSchema.
customerAuthRouter.post(
  "/profiles/:customerId/bookings",
  authenticateCustomer,
  validateRequestBody(requestBookingSchema),
  requestBranchBookingHandler,
);
// NEW - every booking this customer has requested, for the "My
// Bookings" screen. Same URL shape as the POST above, GET instead of
// POST is the only difference - standard REST pattern for a resource
// that's both created and listed at the same path.
customerAuthRouter.get(
  "/profiles/:customerId/bookings",
  authenticateCustomer,
  getMyBookingsHandler,
);
customerAuthRouter.patch(
  "/profiles/:customerId/push-token",
  authenticateCustomer,
  updatePushTokenHandler,
);
customerAuthRouter.delete(
  "/profiles/:customerId/push-token",
  authenticateCustomer,
  clearPushTokenHandler,
);
customerAuthRouter.get(
  "/announcements",
  authenticateCustomer,
  getCustomerAnnouncementsHandler,
);
customerAuthRouter.get(
  "/promo-slides",
  authenticateCustomer,
  getCustomerPromoSlidesHandler,
);
export default customerAuthRouter;
