// import express from "express";
// import {
//   getActiveSessionsHandler,
//   checkOutSessionHandler,
// } from "../../controllers/softPlay.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const softPlayRouter = express.Router();

// softPlayRouter.use(authenticate);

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

export default softPlayRouter;
