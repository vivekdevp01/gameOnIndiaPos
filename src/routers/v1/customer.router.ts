import express from "express";
import {
  createCustomerHandler,
  searchCustomersHandler,
  getCustomerByPhoneHandler,
  getCustomerByIdHandler,
  updateCustomerHandler,
  deleteCustomerHandler,
  listCustomersHandler,
} from "../../controllers/customer.controller";
import { validateRequestBody } from "../../validators";
import {
  createCustomerSchema,
  updateCustomerSchema,
} from "../../dto/customer.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const customerRouter = express.Router();

customerRouter.use(authenticate);

// Registering, searching, and correcting a customer's details is routine
// day-to-day cashier work - every authenticated role can do this.
customerRouter.post(
  "/",
  validateRequestBody(createCustomerSchema),
  createCustomerHandler,
);
customerRouter.get("/", listCustomersHandler);
customerRouter.get("/search", searchCustomersHandler);
customerRouter.get("/phone/:phone", getCustomerByPhoneHandler);

customerRouter.get("/:id", getCustomerByIdHandler);
customerRouter.patch(
  "/:id",
  validateRequestBody(updateCustomerSchema),
  updateCustomerHandler,
);

// Removing a customer record entirely is not routine - restricted.
customerRouter.delete(
  "/:id",
  authorize("tenant_super_admin", "location_admin"),
  deleteCustomerHandler,
);

export default customerRouter;
