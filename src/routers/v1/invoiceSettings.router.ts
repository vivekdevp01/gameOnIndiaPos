import express from "express";
import {
  getInvoiceSettingsHandler,
  updateInvoiceSettingsHandler,
} from "../../controllers/invoiceSettings.controller";
import { validateRequestBody } from "../../validators";
import { updateInvoiceSettingsSchema } from "../../dto/invoiceSettings.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const invoiceSettingsRouter = express.Router();
invoiceSettingsRouter.use(authenticate);

invoiceSettingsRouter.get(
  "/",
  authorize("tenant_super_admin"),
  getInvoiceSettingsHandler,
);
invoiceSettingsRouter.patch(
  "/",
  authorize("tenant_super_admin"),
  validateRequestBody(updateInvoiceSettingsSchema),
  updateInvoiceSettingsHandler,
);

export default invoiceSettingsRouter;
