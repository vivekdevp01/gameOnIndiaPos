// // import express from "express";
// // import {
// //   createPriceScheduleHandler,
// //   listPriceSchedulesHandler,
// //   cancelPriceScheduleHandler,
// // } from "../../controllers/priceSchedule.controller";
// // import { validateRequestBody } from "../../validators";
// // import { createPriceScheduleSchema } from "../../dto/priceschedule.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { requireFeature } from "../../middlewares/requireFeature.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const priceScheduleRouter = express.Router();

// // priceScheduleRouter.use(authenticate);
// // // NEW - price scheduling is part of the same "automation" feature
// // // bucket as automation rules.
// // priceScheduleRouter.use(requireFeature("automation"));

// // priceScheduleRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(createPriceScheduleSchema),
// //   createPriceScheduleHandler,
// // );

// // priceScheduleRouter.get(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   listPriceSchedulesHandler,
// // );

// // priceScheduleRouter.post(
// //   "/:id/cancel",
// //   authorize("tenant_super_admin", "location_admin"),
// //   cancelPriceScheduleHandler,
// // );

// // export default priceScheduleRouter;

// import express from "express";
// import { requirePermission } from "../../middlewares/requirePermission.middleware";
// import {
//   createPriceScheduleHandler,
//   listPriceSchedulesHandler,
//   cancelPriceScheduleHandler,
// } from "../../controllers/priceSchedule.controller";
// import { validateRequestBody } from "../../validators";
// import { createPriceScheduleSchema } from "../../dto/priceschedule.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { requireFeature } from "../../middlewares/requireFeature.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const priceScheduleRouter = express.Router();

// priceScheduleRouter.use(authenticate);
// // NEW - price scheduling is part of the same "automation" feature
// // bucket as automation rules.
// priceScheduleRouter.use(requireFeature("automation"));

// priceScheduleRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("settings.edit"),
//   validateRequestBody(createPriceScheduleSchema),
//   createPriceScheduleHandler,
// );

// priceScheduleRouter.get(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   listPriceSchedulesHandler,
// );

// priceScheduleRouter.post(
//   "/:id/cancel",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("settings.edit"),
//   cancelPriceScheduleHandler,
// );

// export default priceScheduleRouter;

// import express from "express";
// import {
//   createPriceScheduleHandler,
//   listPriceSchedulesHandler,
//   cancelPriceScheduleHandler,
// } from "../../controllers/priceSchedule.controller";
// import { validateRequestBody } from "../../validators";
// import { createPriceScheduleSchema } from "../../dto/priceschedule.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { requireFeature } from "../../middlewares/requireFeature.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const priceScheduleRouter = express.Router();

// priceScheduleRouter.use(authenticate);
// // NEW - price scheduling is part of the same "automation" feature
// // bucket as automation rules.
// priceScheduleRouter.use(requireFeature("automation"));

// priceScheduleRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(createPriceScheduleSchema),
//   createPriceScheduleHandler,
// );

// priceScheduleRouter.get(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   listPriceSchedulesHandler,
// );

// priceScheduleRouter.post(
//   "/:id/cancel",
//   authorize("tenant_super_admin", "location_admin"),
//   cancelPriceScheduleHandler,
// );

// export default priceScheduleRouter;

import express from "express";
import { requirePermission } from "../../middlewares/requirePermission.middleware";
import {
  createPriceScheduleHandler,
  previewPriceScheduleHandler,
  listPriceSchedulesHandler,
  cancelPriceScheduleHandler,
} from "../../controllers/priceSchedule.controller";
import { validateRequestBody } from "../../validators";
import { createPriceScheduleSchema } from "../../dto/priceschedule.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { requireFeature } from "../../middlewares/requireFeature.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const priceScheduleRouter = express.Router();

priceScheduleRouter.use(authenticate);
// NEW - price scheduling is part of the same "automation" feature
// bucket as automation rules.
priceScheduleRouter.use(requireFeature("automation"));

priceScheduleRouter.post(
  "/",
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("settings.edit"),
  validateRequestBody(createPriceScheduleSchema),
  createPriceScheduleHandler,
);

// NEW - dry run: same body as create, nothing is saved.
priceScheduleRouter.post(
  "/preview",
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("settings.edit"),
  validateRequestBody(createPriceScheduleSchema),
  previewPriceScheduleHandler,
);

priceScheduleRouter.get(
  "/",
  authorize("tenant_super_admin", "location_admin"),
  listPriceSchedulesHandler,
);

priceScheduleRouter.post(
  "/:id/cancel",
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("settings.edit"),
  cancelPriceScheduleHandler,
);

export default priceScheduleRouter;
