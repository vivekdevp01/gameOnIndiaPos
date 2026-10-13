// import express from "express";
// import {
//   getLocationReceiptSettingsHandler,
//   updateLocationReceiptSettingsHandler,
//   generateReceiptNumberHandler,
// } from "../../controllers/locationReceiptSettings.controller";
// import { validateRequestBody } from "../../validators";
// import { updateLocationReceiptSettingsSchema } from "../../dto/locationReceiptSettings.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const locationReceiptSettingsRouter = express.Router();
// locationReceiptSettingsRouter.use(authenticate);

// locationReceiptSettingsRouter.get(
//   "/:locationId/receipt-settings",
//   authorize("tenant_super_admin", "location_admin"),
//   getLocationReceiptSettingsHandler,
// );
// locationReceiptSettingsRouter.patch(
//   "/:locationId/receipt-settings",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(updateLocationReceiptSettingsSchema),
//   updateLocationReceiptSettingsHandler,
// );
// // NEW - cashiers can generate too, since they're the ones actually
// // printing recharge receipts day-to-day.
// locationReceiptSettingsRouter.post(
//   "/:locationId/receipt-settings/generate-receipt-number",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   generateReceiptNumberHandler,
// );

// export default locationReceiptSettingsRouter;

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

// FIXED - CashierPOS.jsx's own print flow reads this (branchSettings
// below feeds branchPhone/gstNumber/footerText/termsText/paperWidthMm
// straight onto every printed receipt), so a cashier was always meant
// to be able to GET this - they just weren't authorized to, so every
// cashier dashboard load 403'd on this call and every receipt a
// cashier printed was silently missing the branch's GST number,
// footer and terms text (branchSettings came back undefined, so
// those fields all fell through to their `|| null` defaults). Added
// "cashier" here, GET only - the PATCH just below (actually changing
// these settings) stays admin-only exactly as before.
locationReceiptSettingsRouter.get(
  "/:locationId/receipt-settings",
  authorize("tenant_super_admin", "location_admin", "cashier"),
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
