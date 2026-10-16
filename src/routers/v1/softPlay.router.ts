// import express from "express";
// import {
//   getActiveSessionsHandler,
//   checkOutSessionHandler,
// } from "../../controllers/softPlay.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { requireFeature } from "../../middlewares/requireFeature.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const softPlayRouter = express.Router();

// softPlayRouter.use(authenticate);
// // NEW - gated behind "soft_play"
// softPlayRouter.use(requireFeature("soft_play"));

// // Polled by the display screen every 10-15s - cashier/location_admin
// // and tenant_super_admin both allowed, same roles that manage
// // bookings/cards throughout this codebase.
// softPlayRouter.get(
//   "/active",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getActiveSessionsHandler,
// );

// softPlayRouter.patch(
//   "/sessions/:id/check-out",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   checkOutSessionHandler,
// );

// export default softPlayRouter;

import express from "express";
import {
  getActiveSessionsHandler,
  checkOutSessionHandler,
  pauseSessionHandler,
  resumeSessionHandler,
} from "../../controllers/softPlay.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { requireFeature } from "../../middlewares/requireFeature.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const softPlayRouter = express.Router();

softPlayRouter.use(authenticate);
// NEW - gated behind "soft_play"
softPlayRouter.use(requireFeature("soft_play"));

// Polled by the display screen every 10-15s - cashier/location_admin
// and tenant_super_admin both allowed, same roles that manage
// bookings/cards throughout this codebase.
softPlayRouter.get(
  "/active",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  getActiveSessionsHandler,
);

softPlayRouter.patch(
  "/sessions/:id/check-out",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  checkOutSessionHandler,
);

// NEW (pause/resume) - same roles as check-out, since this is the
// same staff-on-the-floor action (a child steps away, someone taps a
// button on the counter device) rather than an admin-only setting.
softPlayRouter.patch(
  "/sessions/:id/pause",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  pauseSessionHandler,
);
softPlayRouter.patch(
  "/sessions/:id/resume",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  resumeSessionHandler,
);

export default softPlayRouter;
