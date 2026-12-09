// // // import express from "express";
// // // import {
// // //   getLocationReceiptSettingsHandler,
// // //   updateLocationReceiptSettingsHandler,
// // //   generateReceiptNumberHandler,
// // // } from "../../controllers/locationReceiptSettings.controller";
// // // import { validateRequestBody } from "../../validators";
// // // import { updateLocationReceiptSettingsSchema } from "../../dto/locationReceiptSettings.dto";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";

// // // const locationReceiptSettingsRouter = express.Router();
// // // locationReceiptSettingsRouter.use(authenticate);

// // // locationReceiptSettingsRouter.get(
// // //   "/:locationId/receipt-settings",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getLocationReceiptSettingsHandler,
// // // );
// // // locationReceiptSettingsRouter.patch(
// // //   "/:locationId/receipt-settings",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(updateLocationReceiptSettingsSchema),
// // //   updateLocationReceiptSettingsHandler,
// // // );
// // // // NEW - cashiers can generate too, since they're the ones actually
// // // // printing recharge receipts day-to-day.
// // // locationReceiptSettingsRouter.post(
// // //   "/:locationId/receipt-settings/generate-receipt-number",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   generateReceiptNumberHandler,
// // // );

// // // export default locationReceiptSettingsRouter;

// // import express from "express";
// // import {
// //   getLocationReceiptSettingsHandler,
// //   updateLocationReceiptSettingsHandler,
// //   generateReceiptNumberHandler,
// // } from "../../controllers/locationReceiptSettings.controller";
// // import { validateRequestBody } from "../../validators";
// // import { updateLocationReceiptSettingsSchema } from "../../dto/locationReceiptSettings.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const locationReceiptSettingsRouter = express.Router();
// // locationReceiptSettingsRouter.use(authenticate);

// // // FIXED - CashierPOS.jsx's own print flow reads this (branchSettings
// // // below feeds branchPhone/gstNumber/footerText/termsText/paperWidthMm
// // // straight onto every printed receipt), so a cashier was always meant
// // // to be able to GET this - they just weren't authorized to, so every
// // // cashier dashboard load 403'd on this call and every receipt a
// // // cashier printed was silently missing the branch's GST number,
// // // footer and terms text (branchSettings came back undefined, so
// // // those fields all fell through to their `|| null` defaults). Added
// // // "cashier" here, GET only - the PATCH just below (actually changing
// // // these settings) stays admin-only exactly as before.
// // locationReceiptSettingsRouter.get(
// //   "/:locationId/receipt-settings",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getLocationReceiptSettingsHandler,
// // );
// // locationReceiptSettingsRouter.patch(
// //   "/:locationId/receipt-settings",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(updateLocationReceiptSettingsSchema),
// //   updateLocationReceiptSettingsHandler,
// // );
// // // NEW - cashiers can generate too, since they're the ones actually
// // // printing recharge receipts day-to-day.
// // locationReceiptSettingsRouter.post(
// //   "/:locationId/receipt-settings/generate-receipt-number",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   generateReceiptNumberHandler,
// // );

// // export default locationReceiptSettingsRouter;

// // import express from "express";
// // import {
// //   getLocationReceiptSettingsHandler,
// //   updateLocationReceiptSettingsHandler,
// //   generateReceiptNumberHandler,
// // } from "../../controllers/locationReceiptSettings.controller";
// // import { validateRequestBody } from "../../validators";
// // import { updateLocationReceiptSettingsSchema } from "../../dto/locationReceiptSettings.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const locationReceiptSettingsRouter = express.Router();
// // locationReceiptSettingsRouter.use(authenticate);

// // locationReceiptSettingsRouter.get(
// //   "/:locationId/receipt-settings",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getLocationReceiptSettingsHandler,
// // );
// // locationReceiptSettingsRouter.patch(
// //   "/:locationId/receipt-settings",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(updateLocationReceiptSettingsSchema),
// //   updateLocationReceiptSettingsHandler,
// // );
// // // NEW - cashiers can generate too, since they're the ones actually
// // // printing recharge receipts day-to-day.
// // locationReceiptSettingsRouter.post(
// //   "/:locationId/receipt-settings/generate-receipt-number",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   generateReceiptNumberHandler,
// // );

// // export default locationReceiptSettingsRouter;

// import express from "express";
// import multer from "multer";
// import {
//   getLocationReceiptSettingsHandler,
//   updateLocationReceiptSettingsHandler,
//   generateReceiptNumberHandler,
//   uploadSoftPlayChimeHandler,
//   clearSoftPlayChimeHandler,
// } from "../../controllers/locationReceiptSettings.controller";
// import { validateRequestBody } from "../../validators";
// import { updateLocationReceiptSettingsSchema } from "../../dto/locationReceiptSettings.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const upload = multer({ storage: multer.memoryStorage() });

// const locationReceiptSettingsRouter = express.Router();
// locationReceiptSettingsRouter.use(authenticate);

// // FIXED - CashierPOS.jsx's own print flow reads this (branchSettings
// // below feeds branchPhone/gstNumber/footerText/termsText/paperWidthMm
// // straight onto every printed receipt), so a cashier was always meant
// // to be able to GET this - they just weren't authorized to, so every
// // cashier dashboard load 403'd on this call and every receipt a
// // cashier printed was silently missing the branch's GST number,
// // footer and terms text (branchSettings came back undefined, so
// // those fields all fell through to their `|| null` defaults). Added
// // "cashier" here, GET only - the PATCH just below (actually changing
// // these settings) stays admin-only exactly as before.
// locationReceiptSettingsRouter.get(
//   "/:locationId/receipt-settings",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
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

// // NEW (soft-play chime per branch) - store manager (own branch only)
// // or super admin (any branch) can upload/replace or remove the
// // soft-play display's custom "timer's up" sound for this branch.
// // Cashier NOT included - this is a branch-settings action, same
// // level as editing receipt text/paper width above, not a
// // floor-staff action like pause/check-out.
// locationReceiptSettingsRouter.post(
//   "/:locationId/soft-play-chime",
//   authorize("tenant_super_admin", "location_admin"),
//   upload.single("audio"),
//   uploadSoftPlayChimeHandler,
// );
// locationReceiptSettingsRouter.delete(
//   "/:locationId/soft-play-chime",
//   authorize("tenant_super_admin", "location_admin"),
//   clearSoftPlayChimeHandler,
// );

// export default locationReceiptSettingsRouter;

// // import express from "express";
// // import {
// //   getLocationReceiptSettingsHandler,
// //   updateLocationReceiptSettingsHandler,
// //   generateReceiptNumberHandler,
// // } from "../../controllers/locationReceiptSettings.controller";
// // import { validateRequestBody } from "../../validators";
// // import { updateLocationReceiptSettingsSchema } from "../../dto/locationReceiptSettings.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const locationReceiptSettingsRouter = express.Router();
// // locationReceiptSettingsRouter.use(authenticate);

// // locationReceiptSettingsRouter.get(
// //   "/:locationId/receipt-settings",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getLocationReceiptSettingsHandler,
// // );
// // locationReceiptSettingsRouter.patch(
// //   "/:locationId/receipt-settings",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(updateLocationReceiptSettingsSchema),
// //   updateLocationReceiptSettingsHandler,
// // );
// // // NEW - cashiers can generate too, since they're the ones actually
// // // printing recharge receipts day-to-day.
// // locationReceiptSettingsRouter.post(
// //   "/:locationId/receipt-settings/generate-receipt-number",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   generateReceiptNumberHandler,
// // );

// // export default locationReceiptSettingsRouter;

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

// // FIXED - CashierPOS.jsx's own print flow reads this (branchSettings
// // below feeds branchPhone/gstNumber/footerText/termsText/paperWidthMm
// // straight onto every printed receipt), so a cashier was always meant
// // to be able to GET this - they just weren't authorized to, so every
// // cashier dashboard load 403'd on this call and every receipt a
// // cashier printed was silently missing the branch's GST number,
// // footer and terms text (branchSettings came back undefined, so
// // those fields all fell through to their `|| null` defaults). Added
// // "cashier" here, GET only - the PATCH just below (actually changing
// // these settings) stays admin-only exactly as before.
// locationReceiptSettingsRouter.get(
//   "/:locationId/receipt-settings",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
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
import multer from "multer";
import {
  getLocationReceiptSettingsHandler,
  updateLocationReceiptSettingsHandler,
  generateReceiptNumberHandler,
  uploadSoftPlayChimeHandler,
  clearSoftPlayChimeHandler,
  updateSoftPlayDefaultHandler,
} from "../../controllers/locationReceiptSettings.controller";
import { validateRequestBody } from "../../validators";
import {
  updateLocationReceiptSettingsSchema,
  updateSoftPlayDefaultSchema,
} from "../../dto/locationReceiptSettings.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const upload = multer({ storage: multer.memoryStorage() });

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

// NEW (soft-play chime per branch) - store manager (own branch only)
// or super admin (any branch) can upload/replace or remove the
// soft-play display's custom "timer's up" sound for this branch.
// Cashier NOT included - this is a branch-settings action, same
// level as editing receipt text/paper width above, not a
// floor-staff action like pause/check-out.
// NEW - the branch's own default soft-play time (store manager of THAT branch or the super admin)
locationReceiptSettingsRouter.patch(
  "/:locationId/soft-play-default",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(updateSoftPlayDefaultSchema),
  updateSoftPlayDefaultHandler,
);

locationReceiptSettingsRouter.post(
  "/:locationId/soft-play-chime",
  authorize("tenant_super_admin", "location_admin"),
  upload.single("audio"),
  uploadSoftPlayChimeHandler,
);
locationReceiptSettingsRouter.delete(
  "/:locationId/soft-play-chime",
  authorize("tenant_super_admin", "location_admin"),
  clearSoftPlayChimeHandler,
);

export default locationReceiptSettingsRouter;