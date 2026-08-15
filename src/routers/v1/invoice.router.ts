import express from "express";
import {
  createInvoiceHandler,
  getInvoiceHandler,
  listInvoicesHandler,
  updateInvoiceStatusHandler,
} from "../../controllers/invoice.controller";
import { validateRequestBody } from "../../validators";
import {
  createInvoiceSchema,
  updateInvoiceStatusSchema,
} from "../../dto/invoice.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const invoiceRouter = express.Router();
invoiceRouter.use(authenticate);

invoiceRouter.post(
  "/",
  authorize("tenant_super_admin"),
  validateRequestBody(createInvoiceSchema),
  createInvoiceHandler,
);
invoiceRouter.get("/", authorize("tenant_super_admin"), listInvoicesHandler);
invoiceRouter.get("/:id", authorize("tenant_super_admin"), getInvoiceHandler);
invoiceRouter.patch(
  "/:id/status",
  authorize("tenant_super_admin"),
  validateRequestBody(updateInvoiceStatusSchema),
  updateInvoiceStatusHandler,
);

export default invoiceRouter;
