// import express from "express";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";
// import {
//   getSettingsHandler,
//   saveSettingsHandler,
//   previewHandler,
//   sendNowHandler,
//   listLogHandler,
//   setOptOutHandler,
//   testSendHandler,
// } from "../../controllers/birthdayWish.controller";

// const birthdayWishRouter = express.Router();
// birthdayWishRouter.use(authenticate);

// // Marketing opt-out of a single customer: branch admins may do this too
// // (the service restricts them to their own branches).
// birthdayWishRouter.put(
//   "/opt-out/:customerId",
//   authorize("tenant_super_admin", "location_admin"),
//   setOptOutHandler,
// );

// // Everything else costs money / changes automation - owner only.
// birthdayWishRouter.use(authorize("tenant_super_admin"));
// birthdayWishRouter.get("/settings", getSettingsHandler);
// birthdayWishRouter.put("/settings", saveSettingsHandler);
// birthdayWishRouter.get("/preview", previewHandler);
// birthdayWishRouter.post("/send-now", sendNowHandler);
// birthdayWishRouter.get("/log", listLogHandler);
// birthdayWishRouter.post("/test-send", testSendHandler);

// export default birthdayWishRouter;

import express from "express";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import {
  getSettingsHandler,
  saveSettingsHandler,
  previewHandler,
  sendNowHandler,
  listLogHandler,
  setOptOutHandler,
  testSendHandler,
  listOptOutsHandler,
} from "../../controllers/birthdayWish.controller";

const birthdayWishRouter = express.Router();
birthdayWishRouter.use(authenticate);

// Marketing opt-out of a single customer: branch admins may do this too
// (the service restricts them to their own branches).
birthdayWishRouter.get(
  "/opt-outs",
  authorize("tenant_super_admin", "location_admin"),
  listOptOutsHandler,
);
birthdayWishRouter.put(
  "/opt-out/:customerId",
  authorize("tenant_super_admin", "location_admin"),
  setOptOutHandler,
);

// The message log: owner sees all branches, a branch admin only the customers
// of their own branch (the controller applies that restriction).
birthdayWishRouter.get(
  "/log",
  authorize("tenant_super_admin", "location_admin"),
  listLogHandler,
);

// Everything else costs money / changes automation - owner only.
birthdayWishRouter.use(authorize("tenant_super_admin"));
birthdayWishRouter.get("/settings", getSettingsHandler);
birthdayWishRouter.put("/settings", saveSettingsHandler);
birthdayWishRouter.get("/preview", previewHandler);
birthdayWishRouter.post("/send-now", sendNowHandler);
birthdayWishRouter.post("/test-send", testSendHandler);

export default birthdayWishRouter;