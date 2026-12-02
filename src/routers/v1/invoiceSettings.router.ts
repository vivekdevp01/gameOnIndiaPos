// import express from "express";
// import {
//   getInvoiceSettingsHandler,
//   updateInvoiceSettingsHandler,
// } from "../../controllers/invoiceSettings.controller";
// import { validateRequestBody } from "../../validators";
// import { updateInvoiceSettingsSchema } from "../../dto/invoiceSettings.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { requireFeature } from "../../middlewares/requireFeature.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const invoiceSettingsRouter = express.Router();
// invoiceSettingsRouter.use(authenticate);
// // NEW - same key as invoice.router.ts - settings for a feature the
// // tenant doesn't have shouldn't be reachable either
// invoiceSettingsRouter.use(requireFeature("gst_invoicing"));

// invoiceSettingsRouter.get(
//   "/",
//   authorize("tenant_super_admin"),
//   getInvoiceSettingsHandler,
// );
// invoiceSettingsRouter.patch(
//   "/",
//   authorize("tenant_super_admin"),
//   validateRequestBody(updateInvoiceSettingsSchema),
//   updateInvoiceSettingsHandler,
// );

// export default invoiceSettingsRouter;

import express from "express";
import {
  getInvoiceSettingsHandler,
  updateInvoiceSettingsHandler,
} from "../../controllers/invoiceSettings.controller";
import { validateRequestBody } from "../../validators";
import { updateInvoiceSettingsSchema } from "../../dto/invoiceSettings.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { requireFeature } from "../../middlewares/requireFeature.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { requirePermission } from "../../middlewares/requirePermission.middleware";

const invoiceSettingsRouter = express.Router();
invoiceSettingsRouter.use(authenticate);
// NEW - same key as invoice.router.ts - settings for a feature the
// tenant doesn't have shouldn't be reachable either
invoiceSettingsRouter.use(requireFeature("gst_invoicing"));

invoiceSettingsRouter.get(
  "/",
  // read-only (numbering / defaults shown on the invoice form)
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("invoices.view"),
  getInvoiceSettingsHandler,
);
invoiceSettingsRouter.patch(
  "/",
  authorize("tenant_super_admin"),
  validateRequestBody(updateInvoiceSettingsSchema),
  updateInvoiceSettingsHandler,
);

export default invoiceSettingsRouter;
