// // src/routers/v1/twoFactor.router.ts - two-step verification (see controller).
// import express from "express";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";
// import { twoFactorIpLimiter } from "../../middlewares/twoFactorRateLimit.middleware";
// import {
//   verifyHandler,
//   setupBeginHandler,
//   setupConfirmHandler,
//   statusHandler,
//   enrollBeginHandler,
//   enrollConfirmHandler,
//   enableHandler,
//   replaceBeginHandler,
//   replaceConfirmHandler,
//   disableHandler,
//   newRecoveryCodesHandler,
//   listTrustedHandler,
//   revokeTrustedHandler,
//   revokeAllTrustedHandler,
//   usersStatusHandler,
//   setRequiredHandler,
//   resetHandler,
//   setManagersRequiredHandler,
// } from "../../controllers/twoFactor.controller";

// const twoFactorRouter = express.Router();

// // Sign-in steps: no token yet, the short-lived 2-step token in the body is
// // the proof of a correct password.
// twoFactorRouter.post("/verify", twoFactorIpLimiter, verifyHandler);
// twoFactorRouter.post("/setup/begin", twoFactorIpLimiter, setupBeginHandler);
// twoFactorRouter.post("/setup/confirm", twoFactorIpLimiter, setupConfirmHandler);

// // Everything below needs a signed-in user.
// twoFactorRouter.use(authenticate);

// twoFactorRouter.get("/status", statusHandler);
// twoFactorRouter.post("/enroll/begin", enrollBeginHandler);
// twoFactorRouter.post(
//   "/enroll/confirm",
//   twoFactorIpLimiter,
//   enrollConfirmHandler,
// );
// twoFactorRouter.post("/enable", twoFactorIpLimiter, enableHandler);
// twoFactorRouter.post("/replace/begin", twoFactorIpLimiter, replaceBeginHandler);
// twoFactorRouter.post(
//   "/replace/confirm",
//   twoFactorIpLimiter,
//   replaceConfirmHandler,
// );
// twoFactorRouter.post("/disable", twoFactorIpLimiter, disableHandler);
// twoFactorRouter.post(
//   "/recovery-codes",
//   twoFactorIpLimiter,
//   newRecoveryCodesHandler,
// );
// twoFactorRouter.get("/trusted", listTrustedHandler);
// twoFactorRouter.post("/trusted/revoke-all", revokeAllTrustedHandler);
// twoFactorRouter.delete("/trusted/:id", revokeTrustedHandler);

// // Company owner (own company) or platform admin
// const adminOnly = authorize("platform_admin", "tenant_super_admin");
// twoFactorRouter.get("/users", adminOnly, usersStatusHandler);
// twoFactorRouter.put(
//   "/managers/required",
//   adminOnly,
//   setManagersRequiredHandler,
// );
// twoFactorRouter.put("/user/:userId/required", adminOnly, setRequiredHandler);
// twoFactorRouter.post("/user/:userId/reset", adminOnly, resetHandler);

// export default twoFactorRouter;

// src/routers/v1/twoFactor.router.ts - two-step verification (see controller).
import express from "express";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { twoFactorIpLimiter } from "../../middlewares/twoFactorRateLimit.middleware";
import {
  verifyHandler,
  setupBeginHandler,
  setupConfirmHandler,
  statusHandler,
  enrollBeginHandler,
  enrollConfirmHandler,
  enableHandler,
  replaceBeginHandler,
  replaceConfirmHandler,
  disableHandler,
  newRecoveryCodesHandler,
  listTrustedHandler,
  revokeTrustedHandler,
  revokeAllTrustedHandler,
  usersStatusHandler,
  setRequiredHandler,
  resetHandler,
  listUserTrustedHandler,
  revokeUserTrustedHandler,
  setManagersRequiredHandler,
} from "../../controllers/twoFactor.controller";

const twoFactorRouter = express.Router();

// Sign-in steps: no token yet, the short-lived 2-step token in the body is
// the proof of a correct password.
twoFactorRouter.post("/verify", twoFactorIpLimiter, verifyHandler);
twoFactorRouter.post("/setup/begin", twoFactorIpLimiter, setupBeginHandler);
twoFactorRouter.post("/setup/confirm", twoFactorIpLimiter, setupConfirmHandler);

// Everything below needs a signed-in user.
twoFactorRouter.use(authenticate);

twoFactorRouter.get("/status", statusHandler);
twoFactorRouter.post("/enroll/begin", enrollBeginHandler);
twoFactorRouter.post(
  "/enroll/confirm",
  twoFactorIpLimiter,
  enrollConfirmHandler,
);
twoFactorRouter.post("/enable", twoFactorIpLimiter, enableHandler);
twoFactorRouter.post("/replace/begin", twoFactorIpLimiter, replaceBeginHandler);
twoFactorRouter.post(
  "/replace/confirm",
  twoFactorIpLimiter,
  replaceConfirmHandler,
);
twoFactorRouter.post("/disable", twoFactorIpLimiter, disableHandler);
twoFactorRouter.post(
  "/recovery-codes",
  twoFactorIpLimiter,
  newRecoveryCodesHandler,
);
twoFactorRouter.get("/trusted", listTrustedHandler);
twoFactorRouter.post("/trusted/revoke-all", revokeAllTrustedHandler);
twoFactorRouter.delete("/trusted/:id", revokeTrustedHandler);

// Company owner (own company) or platform admin
const adminOnly = authorize("platform_admin", "tenant_super_admin");
twoFactorRouter.get("/users", adminOnly, usersStatusHandler);
twoFactorRouter.put(
  "/managers/required",
  adminOnly,
  setManagersRequiredHandler,
);
twoFactorRouter.put("/user/:userId/required", adminOnly, setRequiredHandler);
twoFactorRouter.post("/user/:userId/reset", adminOnly, resetHandler);
twoFactorRouter.get("/user/:userId/trusted", adminOnly, listUserTrustedHandler);
twoFactorRouter.delete(
  "/user/:userId/trusted/:id",
  adminOnly,
  revokeUserTrustedHandler,
);

export default twoFactorRouter;
