import express from "express";
import {
  getLocationReceiptSettingsHandler,
  updateLocationReceiptSettingsHandler,
  generateReceiptNumberHandler,
} from "../../controllers/locationReceiptSettings.controller";
import { validateRequestBody } from "../../validators";
import { updateLocationReceiptSettingsSchema } from "../../dto/locationReceiptSettings.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const locationReceiptSettingsRouter = express.Router();
locationReceiptSettingsRouter.use(authenticate);

locationReceiptSettingsRouter.get(
  "/:locationId/receipt-settings",
  authorize("tenant_super_admin", "location_admin"),
  getLocationReceiptSettingsHandler,
);
locationReceiptSettingsRouter.patch(
  "/:locationId/receipt-settings",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(updateLocationReceiptSettingsSchema),
  updateLocationReceiptSettingsHandler,
);
// NEW - cashiers can generate too, since they're the ones actually
// printing recharge receipts day-to-day.
locationReceiptSettingsRouter.post(
  "/:locationId/receipt-settings/generate-receipt-number",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  generateReceiptNumberHandler,
);

export default locationReceiptSettingsRouter;
