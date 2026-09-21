import express from "express";
import {
  getEodEmailSettingsHandler,
  updateEodEmailSettingsHandler,
} from "../../controllers/eodEmailSettings.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const eodEmailSettingsRouter = express.Router();
eodEmailSettingsRouter.use(authenticate);

eodEmailSettingsRouter.get(
  "/:locationId",
  authorize("tenant_super_admin", "location_admin"),
  getEodEmailSettingsHandler,
);
eodEmailSettingsRouter.patch(
  "/:locationId",
  authorize("tenant_super_admin", "location_admin"),
  updateEodEmailSettingsHandler,
);

export default eodEmailSettingsRouter;
