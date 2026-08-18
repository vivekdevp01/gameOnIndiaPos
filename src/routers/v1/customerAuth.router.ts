// import express from "express";
// import {
//   requestOtpHandler,
//   verifyOtpHandler,
//   setInitialPasswordHandler,
//   customerLoginHandler,
// } from "../../controllers/customerAuth.controller";

// const customerAuthRouter = express.Router();

// // No `authenticate` middleware on this whole router on purpose - a
// // customer isn't logged in yet for any of these four calls. Tenant
// // resolution happens via whatever middleware sets req.tenantId based
// // on the incoming subdomain/host BEFORE this router.
// customerAuthRouter.post("/request-otp", requestOtpHandler);
// customerAuthRouter.post("/verify-otp", verifyOtpHandler);
// customerAuthRouter.post("/set-password", setInitialPasswordHandler);
// customerAuthRouter.post("/login", customerLoginHandler);

// export default customerAuthRouter;

import express from "express";
import {
  requestOtpHandler,
  verifyOtpHandler,
  setInitialPasswordHandler,
  customerLoginHandler,
} from "../../controllers/customerAuth.controller";
import { resolveCustomerTenant } from "../../middlewares/resolveCustomerTenant.middleware";

const customerAuthRouter = express.Router();

// No `authenticate` middleware on this whole router on purpose - a
// customer isn't logged in yet for any of these four calls.
// resolveCustomerTenant sets req.tenantId to the "gameon" tenant - see
// that file for why - and runs before every route below.
customerAuthRouter.use(resolveCustomerTenant);

customerAuthRouter.post("/request-otp", requestOtpHandler);
customerAuthRouter.post("/verify-otp", verifyOtpHandler);
customerAuthRouter.post("/set-password", setInitialPasswordHandler);
customerAuthRouter.post("/login", customerLoginHandler);

export default customerAuthRouter;