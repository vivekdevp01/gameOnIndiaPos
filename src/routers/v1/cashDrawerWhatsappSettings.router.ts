// import express from "express";
// import {
//   getCashDrawerWhatsappSettingsHandler,
//   updateCashDrawerWhatsappSettingsHandler,
//   sendTestCashDrawerWhatsappHandler,
// } from "../../controllers/cashDrawerWhatsappSettings.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const cashDrawerWhatsappSettingsRouter = express.Router();
// cashDrawerWhatsappSettingsRouter.use(authenticate);
// cashDrawerWhatsappSettingsRouter.use(
//   authorize("tenant_super_admin", "location_admin"),
// );

// cashDrawerWhatsappSettingsRouter.get(
//   "/:locationId",
//   getCashDrawerWhatsappSettingsHandler,
// );
// cashDrawerWhatsappSettingsRouter.patch(
//   "/:locationId",
//   updateCashDrawerWhatsappSettingsHandler,
// );
// cashDrawerWhatsappSettingsRouter.post(
//   "/:locationId/test",
//   sendTestCashDrawerWhatsappHandler,
// );

// export default cashDrawerWhatsappSettingsRouter;

import express from "express";
import {
  getCashDrawerWhatsappSettingsHandler,
  updateCashDrawerWhatsappSettingsHandler,
  sendTestCashDrawerWhatsappHandler,
} from "../../controllers/cashDrawerWhatsappSettings.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { requirePermission } from "../../middlewares/requirePermission.middleware";

const cashDrawerWhatsappSettingsRouter = express.Router();
cashDrawerWhatsappSettingsRouter.use(authenticate);
cashDrawerWhatsappSettingsRouter.use(
  authorize("tenant_super_admin", "location_admin"),
);

cashDrawerWhatsappSettingsRouter.get(
  "/:locationId",
  requirePermission("cash_drawer.view"),
  getCashDrawerWhatsappSettingsHandler,
);
cashDrawerWhatsappSettingsRouter.patch(
  "/:locationId",
  requirePermission("cash_drawer.manage"),
  updateCashDrawerWhatsappSettingsHandler,
);
cashDrawerWhatsappSettingsRouter.post(
  "/:locationId/test",
  requirePermission("cash_drawer.manage"),
  sendTestCashDrawerWhatsappHandler,
);

export default cashDrawerWhatsappSettingsRouter;
