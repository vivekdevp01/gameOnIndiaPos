import express from "express";
import {
  createLocationHandler,
  getLocationByIdHandler,
  listLocationsHandler,
  updateLocationHandler,
  deactivateLocationHandler,
  activateLocationHandler,
  deleteLocationHandler,
} from "../../controllers/location.controller";
import { validateRequestBody } from "../../validators";
import {
  createLocationSchema,
  updateLocationSchema,
} from "../../dto/location.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const locationRouter = express.Router();

// Applies to every route below - anyone hitting /locations must be logged in.
locationRouter.use(authenticate);

// Reading the location list/detail is fine for any authenticated role
// (a cashier's POS screen needs to know its own branch's details too).
locationRouter.get("/", listLocationsHandler);
locationRouter.get("/:id", getLocationByIdHandler);

// Managing branches - creating, editing, opening/closing - is a
// tenant-level decision only, never a branch admin or cashier's call.
locationRouter.post(
  "/",
  authorize("tenant_super_admin"),
  validateRequestBody(createLocationSchema),
  createLocationHandler,
);
locationRouter.patch(
  "/:id",
  authorize("tenant_super_admin"),
  validateRequestBody(updateLocationSchema),
  updateLocationHandler,
);
locationRouter.post(
  "/:id/deactivate",
  authorize("tenant_super_admin"),
  deactivateLocationHandler,
);
locationRouter.post(
  "/:id/activate",
  authorize("tenant_super_admin"),
  activateLocationHandler,
);
locationRouter.delete(
  "/:id",
  authorize("tenant_super_admin"),
  deleteLocationHandler,
);

export default locationRouter;
