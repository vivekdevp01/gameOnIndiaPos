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

/**
 * @openapi
 * /cards/rfid/{rfidUid}:
 *   get:
 *     summary: Look up a card by its RFID - the tap-to-lookup flow
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: rfidUid
 *         required: true
 *         schema:
 *           type: string
 *         example: 31D53084
 *     responses:
 *       200:
 *         description: Card found, includes customer name, branch, balances
 *       404:
 *         description: No card registered for this RFID yet
 */
cardRouter.get("/rfid/:rfidUid", lookupCardByRfidHandler);

/**
 * @openapi
 * /cards/{id}/transactions:
 *   get:
 *     summary: Get a card's full wallet transaction history
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: List of transactions, newest first
 */
cardRouter.get("/:id/transactions", getTransactionHistoryHandler);

/**
 * @openapi
 * /cards:
 *   post:
 *     summary: Issue a new or replacement card to an existing customer
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [customerId, locationId, rfidUid]
 *             properties:
 *               customerId:
 *                 type: string
 *                 format: uuid
 *               locationId:
 *                 type: string
 *                 format: uuid
 *               rfidUid:
 *                 type: string
 *               expireDate:
 *                 type: string
 *                 format: date
 *               initialMainAmount:
 *                 type: number
 *               initialBonusAmount:
 *                 type: number
 *     responses:
 *       201:
 *         description: Card issued
 *       409:
 *         description: RFID already registered to a card
 */
cardRouter.post("/", validateRequestBody(issueCardSchema), issueCardHandler);

/**
 * @openapi
 * /cards/reissue:
 *   post:
 *     summary: Replace a lost card - balance and points carry over, old card is marked lost
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [oldCardId, newRfidUid, locationId]
 *             properties:
 *               oldCardId:
 *                 type: string
 *                 format: uuid
 *               newRfidUid:
 *                 type: string
 *               locationId:
 *                 type: string
 *                 format: uuid
 *                 description: The branch where the reissue is physically happening
 *     responses:
 *       201:
 *         description: Card reissued, balance carried over
 *       400:
 *         description: Card was already reported lost
 *       404:
 *         description: Old card not found
 */
cardRouter.post(
  "/reissue",
  validateRequestBody(reissueCardSchema),
  reissueCardHandler,
);

/**
 * @openapi
 * /cards/{id}/recharge:
 *   post:
 *     summary: Recharge a card's balance
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [locationId, amountMain, paymentMode]
 *             properties:
 *               locationId:
 *                 type: string
 *                 format: uuid
 *               amountMain:
 *                 type: number
 *                 example: 5000
 *               amountBonus:
 *                 type: number
 *                 example: 2000
 *               discountPct:
 *                 type: number
 *                 example: 10
 *               paymentMode:
 *                 type: string
 *                 enum: [CASH, CARD, UPI]
 *               packageId:
 *                 type: string
 *                 format: uuid
 *               referenceId:
 *                 type: string
 *                 description: Optional - pass your own to make a retry safely idempotent
 *     responses:
 *       200:
 *         description: Recharge applied, returns new balances
 *       400:
 *         description: Card is not active (blocked/expired/lost)
 *       409:
 *         description: This referenceId was already processed
 */
cardRouter.post(
  "/:id/recharge",
  validateRequestBody(rechargeCardSchema),
  rechargeCardHandler,
);

/**
 * @openapi
 * /cards/register-with-customer:
 *   post:
 *     summary: Register a new customer and their first card together, in one atomic step
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, phone, locationId, rfidUid]
 *             properties:
 *               name:
 *                 type: string
 *               phone:
 *                 type: string
 *               email:
 *                 type: string
 *               dob:
 *                 type: string
 *                 format: date
 *               locationId:
 *                 type: string
 *                 format: uuid
 *               rfidUid:
 *                 type: string
 *               expireDate:
 *                 type: string
 *                 format: date
 *               initialMainAmount:
 *                 type: number
 *               initialBonusAmount:
 *                 type: number
 *     responses:
 *       201:
 *         description: Customer and card created together
 *       409:
 *         description: Phone number or RFID already registered
 */
cardRouter.post(
  "/register-with-customer",
  validateRequestBody(registerCustomerWithCardSchema),
  registerCustomerWithCardHandler,
);

export default cardRouter;
