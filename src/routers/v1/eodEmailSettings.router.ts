// // import express from "express";
// // import {
// //   getEodEmailSettingsHandler,
// //   updateEodEmailSettingsHandler,
// // } from "../../controllers/eodEmailSettings.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const eodEmailSettingsRouter = express.Router();
// // eodEmailSettingsRouter.use(authenticate);

// // eodEmailSettingsRouter.get(
// //   "/:locationId",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getEodEmailSettingsHandler,
// // );
// // eodEmailSettingsRouter.patch(
// //   "/:locationId",
// //   authorize("tenant_super_admin", "location_admin"),
// //   updateEodEmailSettingsHandler,
// // );

// // export default eodEmailSettingsRouter;

// import express from "express";
// import {
//   getEodEmailSettingsHandler,
//   updateEodEmailSettingsHandler,
//   sendTestEodEmailHandler,
// } from "../../controllers/eodEmailSettings.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const eodEmailSettingsRouter = express.Router();
// eodEmailSettingsRouter.use(authenticate);

// eodEmailSettingsRouter.get(
//   "/:locationId",
//   authorize("tenant_super_admin", "location_admin"),
//   getEodEmailSettingsHandler,
// );
// eodEmailSettingsRouter.patch(
//   "/:locationId",
//   authorize("tenant_super_admin", "location_admin"),
//   updateEodEmailSettingsHandler,
// );
// eodEmailSettingsRouter.post(
//   "/:locationId/send-test",
//   authorize("tenant_super_admin", "location_admin"),
//   sendTestEodEmailHandler,
// );

// export default eodEmailSettingsRouter;

// import express from "express";
// import {
//   getEodEmailSettingsHandler,
//   updateEodEmailSettingsHandler,
// } from "../../controllers/eodEmailSettings.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const eodEmailSettingsRouter = express.Router();
// eodEmailSettingsRouter.use(authenticate);

// eodEmailSettingsRouter.get(
//   "/:locationId",
//   authorize("tenant_super_admin", "location_admin"),
//   getEodEmailSettingsHandler,
// );
// eodEmailSettingsRouter.patch(
//   "/:locationId",
//   authorize("tenant_super_admin", "location_admin"),
//   updateEodEmailSettingsHandler,
// );

// export default eodEmailSettingsRouter;

import express from "express";
import {
  getEodEmailSettingsHandler,
  updateEodEmailSettingsHandler,
  sendTestEodEmailHandler,
} from "../../controllers/eodEmailSettings.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { requirePermission } from "../../middlewares/requirePermission.middleware";

const eodEmailSettingsRouter = express.Router();
eodEmailSettingsRouter.use(authenticate);

eodEmailSettingsRouter.get(
  "/:locationId",
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("eod.view"),
  getEodEmailSettingsHandler,
);
eodEmailSettingsRouter.patch(
  "/:locationId",
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("eod.run"),
  updateEodEmailSettingsHandler,
);
eodEmailSettingsRouter.post(
  "/:locationId/send-test",
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("eod.run"),
  sendTestEodEmailHandler,
);

export default eodEmailSettingsRouter;
