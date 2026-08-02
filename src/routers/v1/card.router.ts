import express from "express";
import {
  lookupCardByRfidHandler,
  issueCardHandler,
  reissueCardHandler,
  rechargeCardHandler,
  getTransactionHistoryHandler,
  registerCustomerWithCardHandler,
} from "../../controllers/card.controller";
import { validateRequestBody } from "../../validators";
import {
  issueCardSchema,
  reissueCardSchema,
  registerCustomerWithCardSchema,
} from "../../dto/card.dto";
import { rechargeCardSchema } from "../../dto/wallet.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";

const cardRouter = express.Router();

cardRouter.use(authenticate);

cardRouter.get("/rfid/:rfidUid", lookupCardByRfidHandler);
cardRouter.get("/:id/transactions", getTransactionHistoryHandler);
cardRouter.post("/", validateRequestBody(issueCardSchema), issueCardHandler);
cardRouter.post(
  "/reissue",
  validateRequestBody(reissueCardSchema),
  reissueCardHandler,
);
cardRouter.post(
  "/:id/recharge",
  validateRequestBody(rechargeCardSchema),
  rechargeCardHandler,
);
cardRouter.post(
  "/register-with-customer",
  validateRequestBody(registerCustomerWithCardSchema),
  registerCustomerWithCardHandler,
);

export default cardRouter;
