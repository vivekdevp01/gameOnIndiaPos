// // // // // // // import express from "express";
// // // // // // // import {
// // // // // // //   requestOtpHandler,
// // // // // // //   verifyOtpHandler,
// // // // // // //   setInitialPasswordHandler,
// // // // // // //   customerLoginHandler,
// // // // // // // } from "../../controllers/customerAuth.controller";

// // // // // // // const customerAuthRouter = express.Router();

// // // // // // // // No `authenticate` middleware on this whole router on purpose - a
// // // // // // // // customer isn't logged in yet for any of these four calls. Tenant
// // // // // // // // resolution happens via whatever middleware sets req.tenantId based
// // // // // // // // on the incoming subdomain/host BEFORE this router.
// // // // // // // customerAuthRouter.post("/request-otp", requestOtpHandler);
// // // // // // // customerAuthRouter.post("/verify-otp", verifyOtpHandler);
// // // // // // // customerAuthRouter.post("/set-password", setInitialPasswordHandler);
// // // // // // // customerAuthRouter.post("/login", customerLoginHandler);

// // // // // // // export default customerAuthRouter;

// // // // // // import express from "express";
// // // // // // import {
// // // // // //   requestOtpHandler,
// // // // // //   verifyOtpHandler,
// // // // // //   setInitialPasswordHandler,
// // // // // //   customerLoginHandler,
// // // // // // } from "../../controllers/customerAuth.controller";
// // // // // // import { resolveCustomerTenant } from "../../middlewares/resolveCustomerTenant.middleware";

// // // // // // const customerAuthRouter = express.Router();

// // // // // // // No `authenticate` middleware on this whole router on purpose - a
// // // // // // // customer isn't logged in yet for any of these four calls.
// // // // // // // resolveCustomerTenant sets req.tenantId to the "gameon" tenant - see
// // // // // // // that file for why - and runs before every route below.
// // // // // // customerAuthRouter.use(resolveCustomerTenant);

// // // // // // customerAuthRouter.post("/request-otp", requestOtpHandler);
// // // // // // customerAuthRouter.post("/verify-otp", verifyOtpHandler);
// // // // // // customerAuthRouter.post("/set-password", setInitialPasswordHandler);
// // // // // // customerAuthRouter.post("/login", customerLoginHandler);

// // // // // // export default customerAuthRouter;
// // // // // import express from "express";
// // // // // import {
// // // // //   requestOtpHandler,
// // // // //   verifyOtpHandler,
// // // // //   loginWithOtpHandler,
// // // // //   setInitialPasswordHandler,
// // // // //   customerLoginHandler,
// // // // //   getMyProfilesHandler,
// // // // //   getCustomerBranchesHandler,
// // // // // } from "../../controllers/customerAuth.controller";
// // // // // import { resolveCustomerTenant } from "../../middlewares/resolveCustomerTenant.middleware";
// // // // // import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";

// // // // // const customerAuthRouter = express.Router();

// // // // // // Pre-login routes - no session exists yet, so tenant comes from
// // // // // // resolveCustomerTenant (fixed "gameon" tenant) rather than a token.
// // // // // customerAuthRouter.post(
// // // // //   "/request-otp",
// // // // //   resolveCustomerTenant,
// // // // //   requestOtpHandler,
// // // // // );
// // // // // customerAuthRouter.post("/verify-otp", resolveCustomerTenant, verifyOtpHandler);
// // // // // // FIXED - this route existed in the service (loginWithOtp) but was
// // // // // // never actually wired to an endpoint here, so it was unreachable.
// // // // // customerAuthRouter.post(
// // // // //   "/login-with-otp",
// // // // //   resolveCustomerTenant,
// // // // //   loginWithOtpHandler,
// // // // // );
// // // // // customerAuthRouter.post(
// // // // //   "/set-password",
// // // // //   resolveCustomerTenant,
// // // // //   setInitialPasswordHandler,
// // // // // );
// // // // // customerAuthRouter.post("/login", resolveCustomerTenant, customerLoginHandler);

// // // // // // NEW - post-login routes. A real session already exists, so these
// // // // // // use authenticateCustomer (reads tenantId + phone from the verified
// // // // // // token) instead of resolveCustomerTenant.
// // // // // customerAuthRouter.get("/profiles", authenticateCustomer, getMyProfilesHandler);
// // // // // customerAuthRouter.get(
// // // // //   "/branches",
// // // // //   authenticateCustomer,
// // // // //   getCustomerBranchesHandler,
// // // // // );

// // // // // export default customerAuthRouter;

// // // // import express from "express";
// // // // import {
// // // //   checkPhoneHandler,
// // // //   requestOtpHandler,
// // // //   verifyOtpHandler,
// // // //   loginWithOtpHandler,
// // // //   setInitialPasswordHandler,
// // // //   customerLoginHandler,
// // // //   getMyProfilesHandler,
// // // //   getCustomerBranchesHandler,
// // // // } from "../../controllers/customerAuth.controller";
// // // // import { resolveCustomerTenant } from "../../middlewares/resolveCustomerTenant.middleware";
// // // // import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";

// // // // const customerAuthRouter = express.Router();

// // // // // Pre-login routes - no session exists yet, so tenant comes from
// // // // // resolveCustomerTenant (fixed "gameon" tenant) rather than a token.
// // // // customerAuthRouter.get(
// // // //   "/check-phone",
// // // //   resolveCustomerTenant,
// // // //   checkPhoneHandler,
// // // // );
// // // // customerAuthRouter.post(
// // // //   "/request-otp",
// // // //   resolveCustomerTenant,
// // // //   requestOtpHandler,
// // // // );
// // // // customerAuthRouter.post("/verify-otp", resolveCustomerTenant, verifyOtpHandler);
// // // // // FIXED - this route existed in the service (loginWithOtp) but was
// // // // // never actually wired to an endpoint here, so it was unreachable.
// // // // customerAuthRouter.post(
// // // //   "/login-with-otp",
// // // //   resolveCustomerTenant,
// // // //   loginWithOtpHandler,
// // // // );
// // // // customerAuthRouter.post(
// // // //   "/set-password",
// // // //   resolveCustomerTenant,
// // // //   setInitialPasswordHandler,
// // // // );
// // // // customerAuthRouter.post("/login", resolveCustomerTenant, customerLoginHandler);

// // // // // NEW - post-login routes. A real session already exists, so these
// // // // // use authenticateCustomer (reads tenantId + phone from the verified
// // // // // token) instead of resolveCustomerTenant.
// // // // customerAuthRouter.get("/profiles", authenticateCustomer, getMyProfilesHandler);
// // // // customerAuthRouter.get(
// // // //   "/branches",
// // // //   authenticateCustomer,
// // // //   getCustomerBranchesHandler,
// // // // );

// // // // export default customerAuthRouter;

// // // import express from "express";
// // // import {
// // //   checkPhoneHandler,
// // //   requestOtpHandler,
// // //   verifyOtpHandler,
// // //   loginWithOtpHandler,
// // //   setInitialPasswordHandler,
// // //   customerLoginHandler,
// // //   getMyProfilesHandler,
// // //   getCustomerBranchesHandler,
// // //   getBranchPackagesHandler,
// // // } from "../../controllers/customerAuth.controller";
// // // import { resolveCustomerTenant } from "../../middlewares/resolveCustomerTenant.middleware";
// // // import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";

// // // const customerAuthRouter = express.Router();

// // // // Pre-login routes - no session exists yet, so tenant comes from
// // // // resolveCustomerTenant (fixed "gameon" tenant) rather than a token.
// // // customerAuthRouter.get(
// // //   "/check-phone",
// // //   resolveCustomerTenant,
// // //   checkPhoneHandler,
// // // );
// // // customerAuthRouter.post(
// // //   "/request-otp",
// // //   resolveCustomerTenant,
// // //   requestOtpHandler,
// // // );
// // // customerAuthRouter.post("/verify-otp", resolveCustomerTenant, verifyOtpHandler);
// // // // FIXED - this route existed in the service (loginWithOtp) but was
// // // // never actually wired to an endpoint here, so it was unreachable.
// // // customerAuthRouter.post(
// // //   "/login-with-otp",
// // //   resolveCustomerTenant,
// // //   loginWithOtpHandler,
// // // );
// // // customerAuthRouter.post(
// // //   "/set-password",
// // //   resolveCustomerTenant,
// // //   setInitialPasswordHandler,
// // // );
// // // customerAuthRouter.post("/login", resolveCustomerTenant, customerLoginHandler);

// // // // NEW - post-login routes. A real session already exists, so these
// // // // use authenticateCustomer (reads tenantId + phone from the verified
// // // // token) instead of resolveCustomerTenant.
// // // customerAuthRouter.get("/profiles", authenticateCustomer, getMyProfilesHandler);
// // // customerAuthRouter.get(
// // //   "/branches",
// // //   authenticateCustomer,
// // //   getCustomerBranchesHandler,
// // // );
// // // customerAuthRouter.get(
// // //   "/branches/:locationId/packages",
// // //   authenticateCustomer,
// // //   getBranchPackagesHandler,
// // // );

// // // export default customerAuthRouter;

// // import express from "express";
// // import {
// //   checkPhoneHandler,
// //   requestOtpHandler,
// //   verifyOtpHandler,
// //   loginWithOtpHandler,
// //   setInitialPasswordHandler,
// //   customerLoginHandler,
// //   getMyProfilesHandler,
// //   getCustomerBranchesHandler,
// //   getBranchPackagesHandler,
// //   getMyTransactionsHandler,
// // } from "../../controllers/customerAuth.controller";
// // import { resolveCustomerTenant } from "../../middlewares/resolveCustomerTenant.middleware";
// // import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";

// // const customerAuthRouter = express.Router();

// // // Pre-login routes - no session exists yet, so tenant comes from
// // // resolveCustomerTenant (fixed "gameon" tenant) rather than a token.
// // customerAuthRouter.get(
// //   "/check-phone",
// //   resolveCustomerTenant,
// //   checkPhoneHandler,
// // );
// // customerAuthRouter.post(
// //   "/request-otp",
// //   resolveCustomerTenant,
// //   requestOtpHandler,
// // );
// // customerAuthRouter.post("/verify-otp", resolveCustomerTenant, verifyOtpHandler);
// // // FIXED - this route existed in the service (loginWithOtp) but was
// // // never actually wired to an endpoint here, so it was unreachable.
// // customerAuthRouter.post(
// //   "/login-with-otp",
// //   resolveCustomerTenant,
// //   loginWithOtpHandler,
// // );
// // customerAuthRouter.post(
// //   "/set-password",
// //   resolveCustomerTenant,
// //   setInitialPasswordHandler,
// // );
// // customerAuthRouter.post("/login", resolveCustomerTenant, customerLoginHandler);

// // // NEW - post-login routes. A real session already exists, so these
// // // use authenticateCustomer (reads tenantId + phone from the verified
// // // token) instead of resolveCustomerTenant.
// // customerAuthRouter.get("/profiles", authenticateCustomer, getMyProfilesHandler);
// // customerAuthRouter.get(
// //   "/branches",
// //   authenticateCustomer,
// //   getCustomerBranchesHandler,
// // );
// // customerAuthRouter.get(
// //   "/branches/:locationId/packages",
// //   authenticateCustomer,
// //   getBranchPackagesHandler,
// // );
// // customerAuthRouter.get(
// //   "/profiles/:customerId/transactions",
// //   authenticateCustomer,
// //   getMyTransactionsHandler,
// // );

// // export default customerAuthRouter;

// import express from "express";
// import {
//   checkPhoneHandler,
//   requestOtpHandler,
//   verifyOtpHandler,
//   loginWithOtpHandler,
//   setInitialPasswordHandler,
//   customerLoginHandler,
//   getMyProfilesHandler,
//   getCustomerBranchesHandler,
//   getBranchPackagesHandler,
//   getMyTransactionsHandler,
//   getMyTransactionByIdHandler,
//   requestBranchBookingHandler, // NEW
// } from "../../controllers/customerAuth.controller";
// import { resolveCustomerTenant } from "../../middlewares/resolveCustomerTenant.middleware";
// import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";
// import { requestBookingSchema } from "../../dto/booking.dto";
// import { validateRequestBody } from "../../validators";

// const customerAuthRouter = express.Router();

// // Pre-login routes - no session exists yet, so tenant comes from
// // resolveCustomerTenant (fixed "gameon" tenant) rather than a token.
// customerAuthRouter.get(
//   "/check-phone",
//   resolveCustomerTenant,
//   checkPhoneHandler,
// );
// customerAuthRouter.post(
//   "/request-otp",
//   resolveCustomerTenant,
//   requestOtpHandler,
// );
// customerAuthRouter.post("/verify-otp", resolveCustomerTenant, verifyOtpHandler);
// // FIXED - this route existed in the service (loginWithOtp) but was
// // never actually wired to an endpoint here, so it was unreachable.
// customerAuthRouter.post(
//   "/login-with-otp",
//   resolveCustomerTenant,
//   loginWithOtpHandler,
// );
// customerAuthRouter.post(
//   "/set-password",
//   resolveCustomerTenant,
//   setInitialPasswordHandler,
// );
// customerAuthRouter.post("/login", resolveCustomerTenant, customerLoginHandler);

// // NEW - post-login routes. A real session already exists, so these
// // use authenticateCustomer (reads tenantId + phone from the verified
// // token) instead of resolveCustomerTenant.
// customerAuthRouter.get("/profiles", authenticateCustomer, getMyProfilesHandler);
// customerAuthRouter.get(
//   "/branches",
//   authenticateCustomer,
//   getCustomerBranchesHandler,
// );
// customerAuthRouter.get(
//   "/branches/:locationId/packages",
//   authenticateCustomer,
//   getBranchPackagesHandler,
// );
// customerAuthRouter.get(
//   "/profiles/:customerId/transactions",
//   authenticateCustomer,
//   getMyTransactionsHandler,
// );
// customerAuthRouter.get(
//   "/transactions/:transactionId",
//   authenticateCustomer,
//   getMyTransactionByIdHandler,
// );
// // NEW - a customer submitting a party/booking request for a package
// // they've picked on the app. Body = { locationId, category,
// // customCategory?, eventDate, startTime, durationHours, guestsAdults,
// // guestsChildren, packageId?, notes? } per requestBookingSchema.
// customerAuthRouter.post(
//   "/profiles/:customerId/bookings",
//   authenticateCustomer,
//   validateRequestBody(requestBookingSchema),
//   requestBranchBookingHandler,
// );

// export default customerAuthRouter;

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
