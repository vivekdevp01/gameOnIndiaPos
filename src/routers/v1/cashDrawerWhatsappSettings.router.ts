import express from "express";
import {
  getCashDrawerWhatsappSettingsHandler,
  updateCashDrawerWhatsappSettingsHandler,
  sendTestCashDrawerWhatsappHandler,
} from "../../controllers/cashDrawerWhatsappSettings.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const cashDrawerWhatsappSettingsRouter = express.Router();
cashDrawerWhatsappSettingsRouter.use(authenticate);
cashDrawerWhatsappSettingsRouter.use(
  authorize("tenant_super_admin", "location_admin"),
);

cashDrawerWhatsappSettingsRouter.get(
  "/:locationId",
  getCashDrawerWhatsappSettingsHandler,
);
cashDrawerWhatsappSettingsRouter.patch(
  "/:locationId",
  updateCashDrawerWhatsappSettingsHandler,
);
cashDrawerWhatsappSettingsRouter.post(
  "/:locationId/test",
  sendTestCashDrawerWhatsappHandler,
);

export default cashDrawerWhatsappSettingsRouter;
