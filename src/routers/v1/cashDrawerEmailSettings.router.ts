// import express from "express";
// import {
//   getCashDrawerEmailSettingsHandler,
//   updateCashDrawerEmailSettingsHandler,
//   sendCashDrawerTestEmailHandler,
// } from "../../controllers/cashDrawerEmailSettings.controller";
// import { validateRequestBody } from "../../validators";
// import { updateCashDrawerEmailSettingsSchema } from "../../dto/cashDrawerEmailSettings.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const cashDrawerEmailSettingsRouter = express.Router();
// cashDrawerEmailSettingsRouter.use(authenticate);
// cashDrawerEmailSettingsRouter.use(
//   authorize("tenant_super_admin", "location_admin"),
// );

// cashDrawerEmailSettingsRouter.get(
//   "/:locationId",
//   getCashDrawerEmailSettingsHandler,
// );
// cashDrawerEmailSettingsRouter.patch(
//   "/:locationId",
//   validateRequestBody(updateCashDrawerEmailSettingsSchema),
//   updateCashDrawerEmailSettingsHandler,
// );
// cashDrawerEmailSettingsRouter.post(
//   "/:locationId/test",
//   sendCashDrawerTestEmailHandler,
// );

// export default cashDrawerEmailSettingsRouter;

import express from "express";
import {
  getCashDrawerEmailSettingsHandler,
  updateCashDrawerEmailSettingsHandler,
  sendCashDrawerTestEmailHandler,
} from "../../controllers/cashDrawerEmailSettings.controller";
import { validateRequestBody } from "../../validators";
import { updateCashDrawerEmailSettingsSchema } from "../../dto/cashDrawerEmailSettings.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { requirePermission } from "../../middlewares/requirePermission.middleware";

const cashDrawerEmailSettingsRouter = express.Router();
cashDrawerEmailSettingsRouter.use(authenticate);
cashDrawerEmailSettingsRouter.use(
  authorize("tenant_super_admin", "location_admin"),
);

cashDrawerEmailSettingsRouter.get(
  "/:locationId",
  requirePermission("cash_drawer.view"),
  getCashDrawerEmailSettingsHandler,
);
cashDrawerEmailSettingsRouter.patch(
  "/:locationId",
  requirePermission("cash_drawer.manage"),
  validateRequestBody(updateCashDrawerEmailSettingsSchema),
  updateCashDrawerEmailSettingsHandler,
);
cashDrawerEmailSettingsRouter.post(
  "/:locationId/test",
  requirePermission("cash_drawer.manage"),
  sendCashDrawerTestEmailHandler,
);

export default cashDrawerEmailSettingsRouter;
