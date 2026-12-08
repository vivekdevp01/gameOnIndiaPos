// import express from "express";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";
// import { supportUpload } from "../../middlewares/supportUpload.middleware";
// import {
//   metaHandler,
//   listTicketsHandler,
//   createTicketHandler,
//   getTicketHandler,
//   replyHandler,
//   closeHandler,
//   reopenHandler,
//   downloadFileHandler,
//   liveListHandler,
//   liveDecideHandler,
//   liveStopHandler,
//   seenHandler,
//   secretsListHandler,
//   secretsCreateHandler,
//   secretRevealHandler,
//   secretRevokeHandler,
//   liveBeginHandler,
//   liveIceHandler,
// } from "../../controllers/supportClient.controller";

// /**
//  * Help & Support - the client's side (owners, managers, cashiers).
//  * What each person may do is decided inside the service from the
//  * "support.*" / "liveaccess.*" permissions (role defaults + per-person
//  * overrides), so the Permissions page controls it.
//  */
// const supportRouter = express.Router();
// supportRouter.use(authenticate);
// supportRouter.use(authorize("tenant_super_admin", "location_admin", "cashier"));

// supportRouter.get("/meta", metaHandler);
// supportRouter.get("/tickets", listTicketsHandler);
// supportRouter.post("/tickets", supportUpload, createTicketHandler);
// supportRouter.get("/tickets/:id", getTicketHandler);
// supportRouter.post("/tickets/:id/messages", supportUpload, replyHandler);
// supportRouter.post("/tickets/:id/close", closeHandler);
// supportRouter.post("/tickets/:id/reopen", reopenHandler);
// supportRouter.get("/files/:fileId", downloadFileHandler);

// supportRouter.post("/tickets/:id/seen", seenHandler);
// supportRouter.get("/tickets/:id/secrets", secretsListHandler);
// supportRouter.post("/tickets/:id/secrets", secretsCreateHandler);
// supportRouter.post("/tickets/:id/secrets/:sid/reveal", secretRevealHandler);
// supportRouter.delete("/tickets/:id/secrets/:sid", secretRevokeHandler);

// supportRouter.get("/live-access/ice", liveIceHandler);
// supportRouter.post("/live-access/:id/begin", liveBeginHandler);
// supportRouter.get("/live-access", liveListHandler);
// supportRouter.post("/live-access/:id/stop", liveStopHandler);
// supportRouter.post("/live-access/:id/:action", liveDecideHandler);

// export default supportRouter;

import express from "express";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { supportUpload } from "../../middlewares/supportUpload.middleware";
import {
  metaHandler,
  listTicketsHandler,
  createTicketHandler,
  getTicketHandler,
  replyHandler,
  closeHandler,
  reopenHandler,
  downloadFileHandler,
  liveListHandler,
  liveDecideHandler,
  liveStopHandler,
  liveExtendHandler,
  seenHandler,
  secretsListHandler,
  secretsCreateHandler,
  secretRevealHandler,
  secretRevokeHandler,
  liveBeginHandler,
  liveIceHandler,
} from "../../controllers/supportClient.controller";

/**
 * Help & Support - the client's side (owners, managers, cashiers).
 * What each person may do is decided inside the service from the
 * "support.*" / "liveaccess.*" permissions (role defaults + per-person
 * overrides), so the Permissions page controls it.
 */
const supportRouter = express.Router();
supportRouter.use(authenticate);
supportRouter.use(authorize("tenant_super_admin", "location_admin", "cashier"));

supportRouter.get("/meta", metaHandler);
supportRouter.get("/tickets", listTicketsHandler);
supportRouter.post("/tickets", supportUpload, createTicketHandler);
supportRouter.get("/tickets/:id", getTicketHandler);
supportRouter.post("/tickets/:id/messages", supportUpload, replyHandler);
supportRouter.post("/tickets/:id/close", closeHandler);
supportRouter.post("/tickets/:id/reopen", reopenHandler);
supportRouter.get("/files/:fileId", downloadFileHandler);

supportRouter.post("/tickets/:id/seen", seenHandler);
supportRouter.get("/tickets/:id/secrets", secretsListHandler);
supportRouter.post("/tickets/:id/secrets", secretsCreateHandler);
supportRouter.post("/tickets/:id/secrets/:sid/reveal", secretRevealHandler);
supportRouter.delete("/tickets/:id/secrets/:sid", secretRevokeHandler);

supportRouter.get("/live-access/ice", liveIceHandler);
supportRouter.post("/live-access/:id/begin", liveBeginHandler);
supportRouter.get("/live-access", liveListHandler);
supportRouter.post("/live-access/:id/stop", liveStopHandler);
supportRouter.post("/live-access/:id/extend", liveExtendHandler);
supportRouter.post("/live-access/:id/:action", liveDecideHandler);

export default supportRouter;
