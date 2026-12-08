// import express from "express";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";
// import { supportUpload } from "../../middlewares/supportUpload.middleware";
// import {
//   countersHandler,
//   listHandler,
//   getHandler,
//   replyHandler,
//   assignHandler,
//   updateHandler,
//   teamHandler,
//   cannedHandler,
//   revokeFileHandler,
//   downloadFileHandler,
//   liveRequestHandler,
//   liveForTicketHandler,
//   liveEndHandler,
//   liveEventsHandler,
//   liveAllHandler,
//   liveStartHandler,
// } from "../../controllers/supportStaff.controller";
// import { SUPPORT_STAFF_ROLES } from "../../constants/support.constants";

// /**
//  * Support Inbox - the platform team's side. Mounted for the INTERNAL server
//  * only (404 on the client server). Separate from /platform on purpose: that
//  * router is Platform-Admin-only, while Support L1/L2 must reach this one.
//  */
// const platformSupportRouter = express.Router();
// platformSupportRouter.use(authenticate);
// platformSupportRouter.use(authorize(...SUPPORT_STAFF_ROLES));

// platformSupportRouter.get("/counters", countersHandler);
// platformSupportRouter.get("/team", teamHandler);
// platformSupportRouter.get("/canned-replies", cannedHandler);
// platformSupportRouter.get("/tickets", listHandler);
// platformSupportRouter.get("/tickets/:id", getHandler);
// platformSupportRouter.post(
//   "/tickets/:id/messages",
//   supportUpload,
//   replyHandler,
// );
// platformSupportRouter.post("/tickets/:id/assign", assignHandler);
// platformSupportRouter.patch("/tickets/:id", updateHandler);
// platformSupportRouter.get("/files/:fileId", downloadFileHandler);
// platformSupportRouter.post(
//   "/files/:fileId/revoke",
//   authorize("platform_admin", "support_l2"),
//   revokeFileHandler,
// );

// platformSupportRouter.get("/live-access", liveAllHandler);
// platformSupportRouter.get("/tickets/:id/live-access", liveForTicketHandler);
// platformSupportRouter.post("/tickets/:id/live-access", liveRequestHandler);
// platformSupportRouter.get("/live-access/:sid/events", liveEventsHandler);
// platformSupportRouter.post("/live-access/:sid/end", liveEndHandler);
// platformSupportRouter.post("/live-access/:sid/start", liveStartHandler);

// export default platformSupportRouter;

import express from "express";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { supportUpload } from "../../middlewares/supportUpload.middleware";
import {
  countersHandler,
  listHandler,
  getHandler,
  replyHandler,
  assignHandler,
  updateHandler,
  teamHandler,
  cannedHandler,
  revokeFileHandler,
  downloadFileHandler,
  liveRequestHandler,
  liveForTicketHandler,
  liveEndHandler,
  liveEventsHandler,
  liveAllHandler,
  liveStartHandler,
  seenHandler,
  secretsListHandler,
  secretsCreateHandler,
  secretRevealHandler,
  secretRevokeHandler,
  auditHandler,
  liveIceHandler,
} from "../../controllers/supportStaff.controller";
import { SUPPORT_STAFF_ROLES } from "../../constants/support.constants";

/**
 * Support Inbox - the platform team's side. Mounted for the INTERNAL server
 * only (404 on the client server). Separate from /platform on purpose: that
 * router is Platform-Admin-only, while Support L1/L2 must reach this one.
 */
const platformSupportRouter = express.Router();
platformSupportRouter.use(authenticate);
platformSupportRouter.use(authorize(...SUPPORT_STAFF_ROLES));

platformSupportRouter.get("/counters", countersHandler);
platformSupportRouter.get("/team", teamHandler);
platformSupportRouter.get("/canned-replies", cannedHandler);
platformSupportRouter.get("/tickets", listHandler);
platformSupportRouter.get("/tickets/:id", getHandler);
platformSupportRouter.post(
  "/tickets/:id/messages",
  supportUpload,
  replyHandler,
);
platformSupportRouter.post("/tickets/:id/assign", assignHandler);
platformSupportRouter.patch("/tickets/:id", updateHandler);
platformSupportRouter.get("/files/:fileId", downloadFileHandler);
platformSupportRouter.post(
  "/files/:fileId/revoke",
  authorize("platform_admin", "support_l2"),
  revokeFileHandler,
);

platformSupportRouter.post("/tickets/:id/seen", seenHandler);
platformSupportRouter.get("/tickets/:id/secrets", secretsListHandler);
platformSupportRouter.post("/tickets/:id/secrets", secretsCreateHandler);
platformSupportRouter.post(
  "/tickets/:id/secrets/:sid/reveal",
  secretRevealHandler,
);
platformSupportRouter.delete("/tickets/:id/secrets/:sid", secretRevokeHandler);
platformSupportRouter.get("/tickets/:id/audit", auditHandler);

platformSupportRouter.get("/live-access/ice", liveIceHandler);
platformSupportRouter.get("/live-access", liveAllHandler);
platformSupportRouter.get("/tickets/:id/live-access", liveForTicketHandler);
platformSupportRouter.post("/tickets/:id/live-access", liveRequestHandler);
platformSupportRouter.get("/live-access/:sid/events", liveEventsHandler);
platformSupportRouter.post("/live-access/:sid/end", liveEndHandler);
platformSupportRouter.post("/live-access/:sid/start", liveStartHandler);

export default platformSupportRouter;
