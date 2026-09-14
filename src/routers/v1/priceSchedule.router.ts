// // src/routers/v1/priceSchedule.router.ts
// import express from "express";
// import {
//   createPriceScheduleHandler,
//   listPriceSchedulesHandler,
//   cancelPriceScheduleHandler,
// } from "../../controllers/priceSchedule.controller";
// import { validateRequestBody } from "../../validators";
// import { createPriceScheduleSchema } from "../../dto/priceschedule.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const priceScheduleRouter = express.Router();

// priceScheduleRouter.use(authenticate);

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

// src/routers/v1/priceSchedule.router.ts
import express from "express";
import {
  createPriceScheduleHandler,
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
  validateRequestBody(createPriceScheduleSchema),
  createPriceScheduleHandler,
);

priceScheduleRouter.get(
  "/",
  authorize("tenant_super_admin", "location_admin"),
  listPriceSchedulesHandler,
);

priceScheduleRouter.post(
  "/:id/cancel",
  authorize("tenant_super_admin", "location_admin"),
  cancelPriceScheduleHandler,
);

export default priceScheduleRouter;
