// // src/routers/v1/counter.router.ts
// //
// // /api/v1/counters/...  - registered cashier computers.
// //
// //   public       the computer asking to be activated (rate-limited in the service)
// //   device       a registered computer's own login screen (needs its signature)
// //   signed in    managers on the website
// //   platform     platform admin only (limits, modes, fleet)
// import express from "express";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";
// import * as c from "../../controllers/counter.controller";

// // Express 5 forwards a rejected async handler to the error middleware by itself.

// const counterRouter = express.Router();

// // ---- public -------------------------------------------------------------------
// counterRouter.post("/pair/start", c.pairStartHandler);
// counterRouter.post("/pair/poll", c.pairPollHandler);
// counterRouter.post("/pair/signin", c.pairSigninHandler);
// counterRouter.post("/pair/signin/verify", c.pairSigninVerifyHandler);
// counterRouter.post("/pair/complete", c.pairCompleteHandler);

// // ---- device-signed (no user token; the counter's signature is the proof) ------------
// counterRouter.get("/pin/users", c.pinUsersHandler);
// counterRouter.post("/pin/login", c.pinLoginHandler);

// // ---- signed in ---------------------------------------------------------------------------
// counterRouter.use(authenticate);

// const read = authorize(
//   "platform_admin",
//   "tenant_super_admin",
//   "location_admin",
//   "auditor",
// );
// const write = authorize(
//   "platform_admin",
//   "tenant_super_admin",
//   "location_admin",
// );
// const owner = authorize("platform_admin", "tenant_super_admin");
// const platform = authorize("platform_admin");

// counterRouter.get("/pair/lookup", write, c.pairLookupHandler);
// counterRouter.post("/pair/approve", write, c.pairApproveHandler);
// counterRouter.post("/pair/deny", write, c.pairDenyHandler);

// counterRouter.get("/", read, c.listHandler);
// counterRouter.get("/summary", read, c.summaryHandler);
// counterRouter.get("/monitor-report", read, c.monitorReportHandler);
// counterRouter.get("/cashiers", read, c.cashiersHandler);

// counterRouter.put("/pin/:userId", write, c.setPinHandler);
// counterRouter.delete("/pin/:userId", write, c.clearPinHandler);
// counterRouter.post("/pin/:userId/unlock", write, c.unlockPinHandler);

// // platform-only (declared before "/:id" so "fleet" is not read as an id)
// counterRouter.get("/fleet", platform, c.fleetHandler);
// counterRouter.get("/plan-limits", platform, c.planLimitsGetHandler);
// counterRouter.put("/plan-limits/:planId", platform, c.planLimitsPutHandler);
// counterRouter.get(
//   "/tenant/:tenantId/settings",
//   platform,
//   c.tenantSettingsGetHandler,
// );
// counterRouter.put(
//   "/tenant/:tenantId/settings",
//   platform,
//   c.tenantSettingsPutHandler,
// );

// counterRouter.patch("/:id", write, c.renameHandler);
// counterRouter.post("/:id/revoke", write, c.revokeHandler);
// counterRouter.post("/:id/move", owner, c.moveHandler);

// export default counterRouter;

// src/routers/v1/counter.router.ts
//
// /api/v1/counters/...  - registered cashier computers.
//
//   public       the computer asking to be activated (rate-limited in the service)
//   device       a registered computer's own login screen (needs its signature)
//   signed in    managers on the website
//   platform     platform admin only (limits, modes, fleet)
import express from "express";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import * as c from "../../controllers/counter.controller";

// Express 5 forwards a rejected async handler to the error middleware by itself.

const counterRouter = express.Router();

// ---- public -------------------------------------------------------------------
counterRouter.post("/pair/start", c.pairStartHandler);
counterRouter.post("/pair/poll", c.pairPollHandler);
counterRouter.post("/pair/signin", c.pairSigninHandler);
counterRouter.post("/pair/signin/verify", c.pairSigninVerifyHandler);
counterRouter.post("/pair/complete", c.pairCompleteHandler);

// ---- device-signed (no user token; the counter's signature is the proof) ------------
counterRouter.get("/self", c.selfHandler);
counterRouter.get("/pin/users", c.pinUsersHandler);
counterRouter.post("/pin/login", c.pinLoginHandler);

// ---- signed in ---------------------------------------------------------------------------
counterRouter.use(authenticate);

const read = authorize(
  "platform_admin",
  "tenant_super_admin",
  "location_admin",
  "auditor",
);
const write = authorize(
  "platform_admin",
  "tenant_super_admin",
  "location_admin",
);
const owner = authorize("platform_admin", "tenant_super_admin");
const platform = authorize("platform_admin");

counterRouter.get("/pair/lookup", write, c.pairLookupHandler);
counterRouter.post("/pair/approve", write, c.pairApproveHandler);
counterRouter.post("/pair/deny", write, c.pairDenyHandler);

counterRouter.get("/", read, c.listHandler);
counterRouter.get("/summary", read, c.summaryHandler);
counterRouter.get("/monitor-report", read, c.monitorReportHandler);
counterRouter.get("/cashiers", read, c.cashiersHandler);

counterRouter.put("/pin/:userId", write, c.setPinHandler);
counterRouter.delete("/pin/:userId", write, c.clearPinHandler);
counterRouter.post("/pin/:userId/unlock", write, c.unlockPinHandler);

// platform-only (declared before "/:id" so "fleet" is not read as an id)
counterRouter.get("/fleet", platform, c.fleetHandler);
counterRouter.get("/plan-limits", platform, c.planLimitsGetHandler);
counterRouter.put("/plan-limits/:planId", platform, c.planLimitsPutHandler);
counterRouter.get(
  "/tenant/:tenantId/settings",
  platform,
  c.tenantSettingsGetHandler,
);
counterRouter.put(
  "/tenant/:tenantId/settings",
  platform,
  c.tenantSettingsPutHandler,
);

counterRouter.patch("/:id", write, c.renameHandler);
counterRouter.post("/:id/revoke", write, c.revokeHandler);
counterRouter.post("/:id/move", owner, c.moveHandler);

export default counterRouter;
