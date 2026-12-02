// import express from "express";
// import {
//   createInvoiceHandler,
//   updateInvoiceHandler,
//   issueInvoiceHandler,
//   deleteInvoiceHandler,
//   getInvoiceHandler,
//   listInvoicesHandler,
//   updateInvoiceStatusHandler,
// } from "../../controllers/invoice.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   createInvoiceSchema,
//   updateInvoiceSchema,
//   updateInvoiceStatusSchema,
// } from "../../dto/invoice.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { requireFeature } from "../../middlewares/requireFeature.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const invoiceRouter = express.Router();
// invoiceRouter.use(authenticate);
// // NEW - gated behind "gst_invoicing"
// invoiceRouter.use(requireFeature("gst_invoicing"));

// invoiceRouter.post(
//   "/",
//   authorize("tenant_super_admin"),
//   validateRequestBody(createInvoiceSchema),
//   createInvoiceHandler,
// );
// invoiceRouter.get("/", authorize("tenant_super_admin"), listInvoicesHandler);
// invoiceRouter.get("/:id", authorize("tenant_super_admin"), getInvoiceHandler);
// invoiceRouter.patch(
//   "/:id",
//   authorize("tenant_super_admin"),
//   validateRequestBody(updateInvoiceSchema),
//   updateInvoiceHandler,
// );
// invoiceRouter.post(
//   "/:id/issue",
//   authorize("tenant_super_admin"),
//   issueInvoiceHandler,
// );
// invoiceRouter.delete(
//   "/:id",
//   authorize("tenant_super_admin"),
//   deleteInvoiceHandler,
// );
// invoiceRouter.patch(
//   "/:id/status",
//   authorize("tenant_super_admin"),
//   validateRequestBody(updateInvoiceStatusSchema),
//   updateInvoiceStatusHandler,
// );

// export default invoiceRouter;

import express from "express";
import {
  createInvoiceHandler,
  updateInvoiceHandler,
  issueInvoiceHandler,
  deleteInvoiceHandler,
  getInvoiceHandler,
  listInvoicesHandler,
  updateInvoiceStatusHandler,
} from "../../controllers/invoice.controller";
import { validateRequestBody } from "../../validators";
import {
  createInvoiceSchema,
  updateInvoiceSchema,
  updateInvoiceStatusSchema,
} from "../../dto/invoice.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { requireFeature } from "../../middlewares/requireFeature.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { requirePermission } from "../../middlewares/requirePermission.middleware";

const invoiceRouter = express.Router();
invoiceRouter.use(authenticate);
// NEW - gated behind "gst_invoicing"
invoiceRouter.use(requireFeature("gst_invoicing"));

invoiceRouter.post(
  "/",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("invoices.create"),
  validateRequestBody(createInvoiceSchema),
  createInvoiceHandler,
);
invoiceRouter.get(
  "/",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("invoices.view"),
  listInvoicesHandler,
);
invoiceRouter.get(
  "/:id",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("invoices.view"),
  getInvoiceHandler,
);
invoiceRouter.patch(
  "/:id",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("invoices.create"),
  validateRequestBody(updateInvoiceSchema),
  updateInvoiceHandler,
);
invoiceRouter.post(
  "/:id/issue",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("invoices.create"),
  issueInvoiceHandler,
);
invoiceRouter.delete(
  "/:id",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("invoices.cancel"),
  deleteInvoiceHandler,
);
invoiceRouter.patch(
  "/:id/status",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  // permission (create vs cancel) is decided in the service from the
  // requested status, because one route handles both.
  validateRequestBody(updateInvoiceStatusSchema),
  updateInvoiceStatusHandler,
);

export default invoiceRouter;
