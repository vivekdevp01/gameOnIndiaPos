import express from "express";
import { getMeHandler } from "../../controllers/customerprofile.controller";
import { authenticateCustomer } from "../../middlewares/authenticateCustomer.middleware";

const customerProfileRouter = express.Router();

customerProfileRouter.use(authenticateCustomer);
customerProfileRouter.get("/me", getMeHandler);

export default customerProfileRouter;
