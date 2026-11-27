// // src/routers/v1/session.router.ts - devices / sessions (see the controller).
// import express from "express";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";
// import {
//   listMySessionsHandler,
//   revokeMySessionHandler,
//   revokeMyOtherSessionsHandler,
//   listUserSessionsHandler,
//   revokeUserSessionHandler,
//   revokeAllUserSessionsHandler,
// } from "../../controllers/session.controller";

// const sessionRouter = express.Router();
// sessionRouter.use(authenticate);

// // My own devices (the handler refuses cashier and kiosk logins)
// sessionRouter.get("/mine", listMySessionsHandler);
// sessionRouter.post("/mine/revoke-others", revokeMyOtherSessionsHandler);
// sessionRouter.delete("/mine/:sid", revokeMySessionHandler);

// // Someone else's devices: company owner (own company) or platform admin
// const adminOnly = authorize("platform_admin", "tenant_super_admin");
// sessionRouter.get("/user/:userId", adminOnly, listUserSessionsHandler);
// sessionRouter.post(
//   "/user/:userId/revoke-all",
//   adminOnly,
//   revokeAllUserSessionsHandler,
// );
// sessionRouter.delete("/user/:userId/:sid", adminOnly, revokeUserSessionHandler);

// export default sessionRouter;

// src/routers/v1/session.router.ts - devices / sessions (see the controller).
import express from "express";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import {
  listMySessionsHandler,
  revokeMySessionHandler,
  revokeMyOtherSessionsHandler,
  listUserSessionsHandler,
  revokeUserSessionHandler,
  revokeAllUserSessionsHandler,
  lostDeviceHandler,
} from "../../controllers/session.controller";

const sessionRouter = express.Router();
sessionRouter.use(authenticate);

// My own devices (the handler refuses cashier and kiosk logins)
sessionRouter.get("/mine", listMySessionsHandler);
sessionRouter.post("/mine/revoke-others", revokeMyOtherSessionsHandler);
sessionRouter.delete("/mine/:sid", revokeMySessionHandler);

// Someone else's devices: company owner (own company) or platform admin
const adminOnly = authorize("platform_admin", "tenant_super_admin");
sessionRouter.get("/user/:userId", adminOnly, listUserSessionsHandler);
sessionRouter.post(
  "/user/:userId/revoke-all",
  adminOnly,
  revokeAllUserSessionsHandler,
);
sessionRouter.post("/user/:userId/lost-device", adminOnly, lostDeviceHandler);
sessionRouter.delete("/user/:userId/:sid", adminOnly, revokeUserSessionHandler);

export default sessionRouter;
