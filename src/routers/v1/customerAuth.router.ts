import express from "express";
import {
  requestOtpHandler,
  verifyOtpHandler,
  setInitialPasswordHandler,
  customerLoginHandler,
} from "../../controllers/customerAuth.controller";

const customerAuthRouter = express.Router();

// No `authenticate` middleware on this whole router on purpose - a
// customer isn't logged in yet for any of these four calls. Tenant
// resolution happens via whatever middleware sets req.tenantId based
// on the incoming subdomain/host BEFORE this router.
customerAuthRouter.post("/request-otp", requestOtpHandler);
customerAuthRouter.post("/verify-otp", verifyOtpHandler);
customerAuthRouter.post("/set-password", setInitialPasswordHandler);
customerAuthRouter.post("/login", customerLoginHandler);

export default customerAuthRouter;
