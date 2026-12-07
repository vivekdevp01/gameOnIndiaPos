// import express from "express";
// import {
//   getEodWhatsappSettingsHandler,
//   updateEodWhatsappSettingsHandler,
//   sendTestEodWhatsappHandler,
// } from "../../controllers/eodWhatsappSettings.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const eodWhatsappSettingsRouter = express.Router();
// eodWhatsappSettingsRouter.use(authenticate);
// eodWhatsappSettingsRouter.use(
//   authorize("tenant_super_admin", "location_admin"),
// );

// eodWhatsappSettingsRouter.get("/:locationId", getEodWhatsappSettingsHandler);
// eodWhatsappSettingsRouter.patch(
//   "/:locationId",
//   updateEodWhatsappSettingsHandler,
// );
// eodWhatsappSettingsRouter.post("/:locationId/test", sendTestEodWhatsappHandler);

// export default eodWhatsappSettingsRouter;

import express from "express";
import {
  getEodWhatsappSettingsHandler,
  updateEodWhatsappSettingsHandler,
  sendTestEodWhatsappHandler,
} from "../../controllers/eodWhatsappSettings.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { requirePermission } from "../../middlewares/requirePermission.middleware";

const eodWhatsappSettingsRouter = express.Router();
eodWhatsappSettingsRouter.use(authenticate);
eodWhatsappSettingsRouter.use(
  authorize("tenant_super_admin", "location_admin"),
);

eodWhatsappSettingsRouter.get(
  "/:locationId",
  requirePermission("eod.view"),
  getEodWhatsappSettingsHandler,
);
eodWhatsappSettingsRouter.patch(
  "/:locationId",
  requirePermission("eod.run"),
  updateEodWhatsappSettingsHandler,
);
eodWhatsappSettingsRouter.post(
  "/:locationId/test",
  requirePermission("eod.run"),
  sendTestEodWhatsappHandler,
);

export default eodWhatsappSettingsRouter;
