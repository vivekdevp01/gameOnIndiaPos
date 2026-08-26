// // // // // // src/routes/v1/card.route.ts
// // // // // import express from "express";
// // // // // import {
// // // // //   lookupCardByRfidHandler,
// // // // //   issueCardHandler,
// // // // //   reissueCardHandler,
// // // // //   rechargeCardHandler,
// // // // //   getTransactionHistoryHandler,
// // // // //   registerCustomerWithCardHandler,
// // // // //   resetCardHandler,
// // // // //   reverseTransactionHandler,
// // // // //   addTicketsHandler,
// // // // //   getCardStockStatusHandler,
// // // // // } from "../../controllers/card.controller";
// // // // // import { validateRequestBody } from "../../validators";
// // // // // import {
// // // // //   issueCardSchema,
// // // // //   reissueCardSchema,
// // // // //   registerCustomerWithCardSchema,
// // // // // } from "../../dto/card.dto";
// // // // // import {
// // // // //   resetCardSchema,
// // // // //   reverseTransactionSchema,
// // // // // } from "../../dto/cardReset.dto";
// // // // // import { rechargeCardSchema } from "../../dto/wallet.dto";
// // // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // // import { authorize } from "../../middlewares/authorize.middleware";
// // // // // import { addTicketsSchema } from "../../dto/ticket.dto";

// // // // // const cardRouter = express.Router();

// // // // // cardRouter.use(authenticate);

// // // // // /**
// // // // //  * @openapi
// // // // //  * /cards/rfid/{rfidUid}:
// // // // //  *   get:
// // // // //  *     summary: Look up a card by its RFID - the tap-to-lookup flow
// // // // //  *     tags: [Cards]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     parameters:
// // // // //  *       - in: path
// // // // //  *         name: rfidUid
// // // // //  *         required: true
// // // // //  *         schema:
// // // // //  *           type: string
// // // // //  *         example: 31D53084
// // // // //  *     responses:
// // // // //  *       200:
// // // // //  *         description: Card found, includes customer name, branch, and balances
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: Card found successfully
// // // // //  *               success: true
// // // // //  *               data:
// // // // //  *                 id: 71c4dc51-4211-4431-904f-9f611e318b69
// // // // //  *                 customerId: 2d8f5b5b-6246-47be-b1a7-b63ee97f0e39
// // // // //  *                 rfidUid: 31D53084
// // // // //  *                 mainBalance: "753.00"
// // // // //  *                 bonusBalance: "0.00"
// // // // //  *                 ticketBalance: 40
// // // // //  *                 status: active
// // // // //  *                 expireDate: "2027-08-01"
// // // // //  *                 lastPunchAt: "2026-08-02T14:08:23.000Z"
// // // // //  *                 customerName: Priya Sharma
// // // // //  *                 customerPhone: "9876543210"
// // // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *                 locationName: Downtown Arcade
// // // // //  *       404:
// // // // //  *         description: No card registered for this RFID yet
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: No card registered for this RFID yet
// // // // //  *               success: false
// // // // //  */
// // // // // cardRouter.get("/rfid/:rfidUid", lookupCardByRfidHandler);

// // // // // /**
// // // // //  * @openapi
// // // // //  * /cards/{id}/transactions:
// // // // //  *   get:
// // // // //  *     summary: Get a card's full wallet transaction history
// // // // //  *     tags: [Cards]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     parameters:
// // // // //  *       - in: path
// // // // //  *         name: id
// // // // //  *         required: true
// // // // //  *         schema:
// // // // //  *           type: string
// // // // //  *           format: uuid
// // // // //  *         example: 71c4dc51-4211-4431-904f-9f611e318b69
// // // // //  *     responses:
// // // // //  *       200:
// // // // //  *         description: List of transactions, newest first (max 50)
// // // // //  */
// // // // // cardRouter.get("/:id/transactions", getTransactionHistoryHandler);

// // // // // /**
// // // // //  * @openapi
// // // // //  * /cards:
// // // // //  *   post:
// // // // //  *     summary: Issue a new or replacement card to an existing customer
// // // // //  *     tags: [Cards]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     requestBody:
// // // // //  *       required: true
// // // // //  *       content:
// // // // //  *         application/json:
// // // // //  *           schema:
// // // // //  *             type: object
// // // // //  *             required: [customerId, locationId, rfidUid]
// // // // //  *             properties:
// // // // //  *               customerId:
// // // // //  *                 type: string
// // // // //  *                 format: uuid
// // // // //  *               locationId:
// // // // //  *                 type: string
// // // // //  *                 format: uuid
// // // // //  *               rfidUid:
// // // // //  *                 type: string
// // // // //  *               expireDate:
// // // // //  *                 type: string
// // // // //  *                 format: date
// // // // //  *               initialMainAmount:
// // // // //  *                 type: number
// // // // //  *               initialBonusAmount:
// // // // //  *                 type: number
// // // // //  *     responses:
// // // // //  *       201:
// // // // //  *         description: Card issued
// // // // //  *       409:
// // // // //  *         description: RFID already registered to a card
// // // // //  */
// // // // // cardRouter.post("/", validateRequestBody(issueCardSchema), issueCardHandler);

// // // // // /**
// // // // //  * @openapi
// // // // //  * /cards/reissue:
// // // // //  *   post:
// // // // //  *     summary: Replace a lost/damaged/stolen card - main balance, bonus balance, and ticket balance all carry over, old card is marked lost. Charges a reissue fee (defaults to the tenant's configured minimum via /tenant-settings/reissue-fee if feeAmount is omitted) and creates a permanent audit record in card_reissues, visible in the Lost Card Report.
// // // // //  *     tags: [Cards]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     requestBody:
// // // // //  *       required: true
// // // // //  *       content:
// // // // //  *         application/json:
// // // // //  *           schema:
// // // // //  *             type: object
// // // // //  *             required: [oldCardId, newRfidUid, locationId, reason]
// // // // //  *             properties:
// // // // //  *               oldCardId:
// // // // //  *                 type: string
// // // // //  *                 format: uuid
// // // // //  *                 example: 2f2eefde-2dcf-4e1a-b5d0-f4c3d0c71ae9
// // // // //  *               newRfidUid:
// // // // //  *                 type: string
// // // // //  *                 example: 9E8D7C6B
// // // // //  *               locationId:
// // // // //  *                 type: string
// // // // //  *                 format: uuid
// // // // //  *                 description: The branch where the reissue is physically happening
// // // // //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *               reason:
// // // // //  *                 type: string
// // // // //  *                 enum: [lost, damaged, stolen, other]
// // // // //  *                 example: lost
// // // // //  *               remarks:
// // // // //  *                 type: string
// // // // //  *                 example: Customer confirmed by phone the old card fell out of his pocket
// // // // //  *               feeAmount:
// // // // //  *                 type: number
// // // // //  *                 description: Omit to use the tenant's configured minimum. Send 0 to explicitly waive the fee. Any other value must be at least the tenant's minimum.
// // // // //  *                 example: 50
// // // // //  *               paymentMode:
// // // // //  *                 type: string
// // // // //  *                 enum: [CASH, CARD, UPI]
// // // // //  *                 description: Required if feeAmount (or the tenant default) is greater than 0, unless splits is provided instead
// // // // //  *                 example: CASH
// // // // //  *               splits:
// // // // //  *                 type: array
// // // // //  *                 description: Alternative to paymentMode - split the fee across multiple tenders. Must total exactly feeAmount.
// // // // //  *                 items:
// // // // //  *                   type: object
// // // // //  *                   properties:
// // // // //  *                     paymentMode:
// // // // //  *                       type: string
// // // // //  *                       enum: [CASH, CARD, UPI]
// // // // //  *                     amount:
// // // // //  *                       type: number
// // // // //  *           example:
// // // // //  *             oldCardId: 2f2eefde-2dcf-4e1a-b5d0-f4c3d0c71ae9
// // // // //  *             newRfidUid: 9E8D7C6B
// // // // //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *             reason: lost
// // // // //  *             paymentMode: CASH
// // // // //  *     responses:
// // // // //  *       201:
// // // // //  *         description: Card reissued, main/bonus/ticket balances carried over from the old card
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: Card reissued successfully - balance carried over from the old card
// // // // //  *               success: true
// // // // //  *               data:
// // // // //  *                 id: b7c6a5d4-1111-2222-3333-000000000044
// // // // //  *                 customerId: 9a822fa2-2a7f-493c-9bbb-96b5c2654553
// // // // //  *                 rfidUid: 9E8D7C6B
// // // // //  *                 mainBalance: "0.00"
// // // // //  *                 bonusBalance: "0.00"
// // // // //  *                 ticketBalance: 0
// // // // //  *                 status: active
// // // // //  *                 expireDate: "2027-08-01"
// // // // //  *                 lastPunchAt: null
// // // // //  *                 customerName: Rohan Mehta
// // // // //  *                 customerPhone: "9123456780"
// // // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // // //  *                 locationName: Downtown Arcade
// // // // //  *       400:
// // // // //  *         description: Card already lost, no customer on the card, fee below the tenant's minimum, split total mismatch, or paymentMode/splits missing when a fee is due
// // // // //  *         content:
// // // // //  *           application/json:
// // // // //  *             example:
// // // // //  *               message: Reissue fee cannot be less than ₹50 - waive it entirely (₹0) or charge at least the minimum.
// // // // //  *               success: false
// // // // //  *       404:
// // // // //  *         description: Old card not found
// // // // //  *       409:
// // // // //  *         description: New RFID already registered to a card
// // // // //  */
// // // // // cardRouter.post(
// // // // //   "/reissue",
// // // // //   validateRequestBody(reissueCardSchema),
// // // // //   reissueCardHandler,
// // // // // );

// // // // // /**
// // // // //  * @openapi
// // // // //  * /cards/{id}/recharge:
// // // // //  *   post:
// // // // //  *     summary: Recharge a card's balance
// // // // //  *     tags: [Cards]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     parameters:
// // // // //  *       - in: path
// // // // //  *         name: id
// // // // //  *         required: true
// // // // //  *         schema:
// // // // //  *           type: string
// // // // //  *           format: uuid
// // // // //  *     requestBody:
// // // // //  *       required: true
// // // // //  *       content:
// // // // //  *         application/json:
// // // // //  *           schema:
// // // // //  *             type: object
// // // // //  *             required: [locationId, amountMain]
// // // // //  *             properties:
// // // // //  *               locationId:
// // // // //  *                 type: string
// // // // //  *                 format: uuid
// // // // //  *               amountMain:
// // // // //  *                 type: number
// // // // //  *               amountBonus:
// // // // //  *                 type: number
// // // // //  *               discountPct:
// // // // //  *                 type: number
// // // // //  *               paymentMode:
// // // // //  *                 type: string
// // // // //  *                 enum: [CASH, CARD, UPI]
// // // // //  *               splits:
// // // // //  *                 type: array
// // // // //  *                 items:
// // // // //  *                   type: object
// // // // //  *                   properties:
// // // // //  *                     paymentMode:
// // // // //  *                       type: string
// // // // //  *                       enum: [CASH, CARD, UPI]
// // // // //  *                     amount:
// // // // //  *                       type: number
// // // // //  *               packageId:
// // // // //  *                 type: string
// // // // //  *                 format: uuid
// // // // //  *               referenceId:
// // // // //  *                 type: string
// // // // //  *     responses:
// // // // //  *       200:
// // // // //  *         description: Recharge applied, returns the new balances
// // // // //  *       400:
// // // // //  *         description: Card is not active (blocked/expired/lost)
// // // // //  *       409:
// // // // //  *         description: This referenceId was already processed
// // // // //  */
// // // // // cardRouter.post(
// // // // //   "/:id/recharge",
// // // // //   validateRequestBody(rechargeCardSchema),
// // // // //   rechargeCardHandler,
// // // // // );

// // // // // /**
// // // // //  * @openapi
// // // // //  * /cards/register-with-customer:
// // // // //  *   post:
// // // // //  *     summary: Register a new customer and their first card together, in one atomic step
// // // // //  *     tags: [Cards]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     requestBody:
// // // // //  *       required: true
// // // // //  *       content:
// // // // //  *         application/json:
// // // // //  *           schema:
// // // // //  *             type: object
// // // // //  *             required: [name, phone, locationId, rfidUid]
// // // // //  *             properties:
// // // // //  *               name:
// // // // //  *                 type: string
// // // // //  *               phone:
// // // // //  *                 type: string
// // // // //  *               email:
// // // // //  *                 type: string
// // // // //  *               dob:
// // // // //  *                 type: string
// // // // //  *                 format: date
// // // // //  *               locationId:
// // // // //  *                 type: string
// // // // //  *                 format: uuid
// // // // //  *               rfidUid:
// // // // //  *                 type: string
// // // // //  *               expireDate:
// // // // //  *                 type: string
// // // // //  *                 format: date
// // // // //  *               initialMainAmount:
// // // // //  *                 type: number
// // // // //  *               initialBonusAmount:
// // // // //  *                 type: number
// // // // //  *               paymentMode:
// // // // //  *                 type: string
// // // // //  *                 enum: [CASH, CARD, UPI]
// // // // //  *               splits:
// // // // //  *                 type: array
// // // // //  *                 items:
// // // // //  *                   type: object
// // // // //  *                   properties:
// // // // //  *                     paymentMode:
// // // // //  *                       type: string
// // // // //  *                       enum: [CASH, CARD, UPI]
// // // // //  *                     amount:
// // // // //  *                       type: number
// // // // //  *     responses:
// // // // //  *       201:
// // // // //  *         description: Customer and card created together
// // // // //  *       409:
// // // // //  *         description: Phone number or RFID already registered
// // // // //  */
// // // // // cardRouter.post(
// // // // //   "/register-with-customer",
// // // // //   validateRequestBody(registerCustomerWithCardSchema),
// // // // //   registerCustomerWithCardHandler,
// // // // // );

// // // // // /**
// // // // //  * @openapi
// // // // //  * /cards/{id}/reset:
// // // // //  *   post:
// // // // //  *     summary: Detach a card from its customer and free it up for reassignment - tenant_super_admin or location_admin only. The old customer's record is soft-deleted (preserved for history, hidden from active lists), the card's balances are zeroed, and status becomes "unassigned" so it can be claimed again via customer registration.
// // // // //  *     tags: [Cards]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     parameters:
// // // // //  *       - in: path
// // // // //  *         name: id
// // // // //  *         required: true
// // // // //  *         schema:
// // // // //  *           type: string
// // // // //  *           format: uuid
// // // // //  *     requestBody:
// // // // //  *       required: true
// // // // //  *       content:
// // // // //  *         application/json:
// // // // //  *           schema:
// // // // //  *             type: object
// // // // //  *             required: [reason]
// // // // //  *             properties:
// // // // //  *               reason:
// // // // //  *                 type: string
// // // // //  *                 enum: [customer_relocated, card_abandoned, customer_lost_card_permanently, other]
// // // // //  *               remarks:
// // // // //  *                 type: string
// // // // //  *               forceZeroBalance:
// // // // //  *                 type: boolean
// // // // //  *     responses:
// // // // //  *       200:
// // // // //  *         description: Card reset - now unassigned and awaiting a new customer
// // // // //  *       400:
// // // // //  *         description: Card has no customer, or has a balance and forceZeroBalance wasn't set
// // // // //  *       404:
// // // // //  *         description: Card not found
// // // // //  */
// // // // // cardRouter.post(
// // // // //   "/:id/reset",
// // // // //   authorize("tenant_super_admin", "location_admin"),
// // // // //   validateRequestBody(resetCardSchema),
// // // // //   resetCardHandler,
// // // // // );

// // // // // /**
// // // // //  * @openapi
// // // // //  * /cards/transactions/{transactionId}/reverse:
// // // // //  *   post:
// // // // //  *     summary: Reverse exactly one transaction's balance effect - only works if it's still the card's most recent transaction (nothing, including gameplay, has happened since). tenant_super_admin or location_admin only.
// // // // //  *     tags: [Cards]
// // // // //  *     security:
// // // // //  *       - bearerAuth: []
// // // // //  *     parameters:
// // // // //  *       - in: path
// // // // //  *         name: transactionId
// // // // //  *         required: true
// // // // //  *         schema:
// // // // //  *           type: string
// // // // //  *           format: uuid
// // // // //  *     requestBody:
// // // // //  *       required: true
// // // // //  *       content:
// // // // //  *         application/json:
// // // // //  *           schema:
// // // // //  *             type: object
// // // // //  *             required: [reason]
// // // // //  *             properties:
// // // // //  *               reason:
// // // // //  *                 type: string
// // // // //  *                 enum: [wrong_package, cashier_error, customer_changed_mind, duplicate_charge, other]
// // // // //  *               remarks:
// // // // //  *                 type: string
// // // // //  *     responses:
// // // // //  *       200:
// // // // //  *         description: Transaction reversed - balances restored to their exact pre-transaction state
// // // // //  *       400:
// // // // //  *         description: Already reversed, or a newer transaction/game session exists since this one
// // // // //  *       404:
// // // // //  *         description: Transaction not found
// // // // //  */
// // // // // cardRouter.post(
// // // // //   "/transactions/:transactionId/reverse",
// // // // //   authorize("tenant_super_admin", "location_admin"),
// // // // //   validateRequestBody(reverseTransactionSchema),
// // // // //   reverseTransactionHandler,
// // // // // );
// // // // // cardRouter.post(
// // // // //   "/:id/tickets",
// // // // //   validateRequestBody(addTicketsSchema),
// // // // //   addTicketsHandler,
// // // // // );

// // // // // cardRouter.get("/card-stock-status", getCardStockStatusHandler);
// // // // // export default cardRouter;

// // // // // src/routes/v1/card.route.ts
// // // // import express from "express";
// // // // import {
// // // //   lookupCardByRfidHandler,
// // // //   issueCardHandler,
// // // //   reissueCardHandler,
// // // //   rechargeCardHandler,
// // // //   getTransactionHistoryHandler,
// // // //   registerCustomerWithCardHandler,
// // // //   resetCardHandler,
// // // //   reverseTransactionHandler,
// // // //   addTicketsHandler,
// // // //   getCardStockStatusHandler,
// // // //   getCardResetHistoryHandler,
// // // // } from "../../controllers/card.controller";
// // // // import { validateRequestBody } from "../../validators";
// // // // import {
// // // //   issueCardSchema,
// // // //   reissueCardSchema,
// // // //   registerCustomerWithCardSchema,
// // // // } from "../../dto/card.dto";
// // // // import {
// // // //   resetCardSchema,
// // // //   reverseTransactionSchema,
// // // // } from "../../dto/cardReset.dto";
// // // // import { rechargeCardSchema } from "../../dto/wallet.dto";
// // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // import { authorize } from "../../middlewares/authorize.middleware";
// // // // import { addTicketsSchema } from "../../dto/ticket.dto";

// // // // const cardRouter = express.Router();

// // // // cardRouter.use(authenticate);

// // // // /**
// // // //  * @openapi
// // // //  * /cards/rfid/{rfidUid}:
// // // //  *   get:
// // // //  *     summary: Look up a card by its RFID - the tap-to-lookup flow
// // // //  *     tags: [Cards]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     parameters:
// // // //  *       - in: path
// // // //  *         name: rfidUid
// // // //  *         required: true
// // // //  *         schema:
// // // //  *           type: string
// // // //  *         example: 31D53084
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Card found, includes customer name, branch, and balances
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Card found successfully
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 id: 71c4dc51-4211-4431-904f-9f611e318b69
// // // //  *                 customerId: 2d8f5b5b-6246-47be-b1a7-b63ee97f0e39
// // // //  *                 rfidUid: 31D53084
// // // //  *                 mainBalance: "753.00"
// // // //  *                 bonusBalance: "0.00"
// // // //  *                 ticketBalance: 40
// // // //  *                 status: active
// // // //  *                 expireDate: "2027-08-01"
// // // //  *                 lastPunchAt: "2026-08-02T14:08:23.000Z"
// // // //  *                 customerName: Priya Sharma
// // // //  *                 customerPhone: "9876543210"
// // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                 locationName: Downtown Arcade
// // // //  *       404:
// // // //  *         description: No card registered for this RFID yet
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: No card registered for this RFID yet
// // // //  *               success: false
// // // //  */
// // // // cardRouter.get("/rfid/:rfidUid", lookupCardByRfidHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /cards/{id}/transactions:
// // // //  *   get:
// // // //  *     summary: Get a card's full wallet transaction history
// // // //  *     tags: [Cards]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     parameters:
// // // //  *       - in: path
// // // //  *         name: id
// // // //  *         required: true
// // // //  *         schema:
// // // //  *           type: string
// // // //  *           format: uuid
// // // //  *         example: 71c4dc51-4211-4431-904f-9f611e318b69
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: List of transactions, newest first (max 50)
// // // //  */
// // // // cardRouter.get("/:id/transactions", getTransactionHistoryHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /cards:
// // // //  *   post:
// // // //  *     summary: Issue a new or replacement card to an existing customer
// // // //  *     tags: [Cards]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             required: [customerId, locationId, rfidUid]
// // // //  *             properties:
// // // //  *               customerId:
// // // //  *                 type: string
// // // //  *                 format: uuid
// // // //  *               locationId:
// // // //  *                 type: string
// // // //  *                 format: uuid
// // // //  *               rfidUid:
// // // //  *                 type: string
// // // //  *               expireDate:
// // // //  *                 type: string
// // // //  *                 format: date
// // // //  *               initialMainAmount:
// // // //  *                 type: number
// // // //  *               initialBonusAmount:
// // // //  *                 type: number
// // // //  *     responses:
// // // //  *       201:
// // // //  *         description: Card issued
// // // //  *       409:
// // // //  *         description: RFID already registered to a card
// // // //  */
// // // // cardRouter.post("/", validateRequestBody(issueCardSchema), issueCardHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /cards/reissue:
// // // //  *   post:
// // // //  *     summary: Replace a lost/damaged/stolen card - main balance, bonus balance, and ticket balance all carry over, old card is marked lost. Charges a reissue fee (defaults to the tenant's configured minimum via /tenant-settings/reissue-fee if feeAmount is omitted) and creates a permanent audit record in card_reissues, visible in the Lost Card Report.
// // // //  *     tags: [Cards]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             required: [oldCardId, newRfidUid, locationId, reason]
// // // //  *             properties:
// // // //  *               oldCardId:
// // // //  *                 type: string
// // // //  *                 format: uuid
// // // //  *                 example: 2f2eefde-2dcf-4e1a-b5d0-f4c3d0c71ae9
// // // //  *               newRfidUid:
// // // //  *                 type: string
// // // //  *                 example: 9E8D7C6B
// // // //  *               locationId:
// // // //  *                 type: string
// // // //  *                 format: uuid
// // // //  *                 description: The branch where the reissue is physically happening
// // // //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *               reason:
// // // //  *                 type: string
// // // //  *                 enum: [lost, damaged, stolen, other]
// // // //  *                 example: lost
// // // //  *               remarks:
// // // //  *                 type: string
// // // //  *                 example: Customer confirmed by phone the old card fell out of his pocket
// // // //  *               feeAmount:
// // // //  *                 type: number
// // // //  *                 description: Omit to use the tenant's configured minimum. Send 0 to explicitly waive the fee. Any other value must be at least the tenant's minimum.
// // // //  *                 example: 50
// // // //  *               paymentMode:
// // // //  *                 type: string
// // // //  *                 enum: [CASH, CARD, UPI]
// // // //  *                 description: Required if feeAmount (or the tenant default) is greater than 0, unless splits is provided instead
// // // //  *                 example: CASH
// // // //  *               splits:
// // // //  *                 type: array
// // // //  *                 description: Alternative to paymentMode - split the fee across multiple tenders. Must total exactly feeAmount.
// // // //  *                 items:
// // // //  *                   type: object
// // // //  *                   properties:
// // // //  *                     paymentMode:
// // // //  *                       type: string
// // // //  *                       enum: [CASH, CARD, UPI]
// // // //  *                     amount:
// // // //  *                       type: number
// // // //  *           example:
// // // //  *             oldCardId: 2f2eefde-2dcf-4e1a-b5d0-f4c3d0c71ae9
// // // //  *             newRfidUid: 9E8D7C6B
// // // //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *             reason: lost
// // // //  *             paymentMode: CASH
// // // //  *     responses:
// // // //  *       201:
// // // //  *         description: Card reissued, main/bonus/ticket balances carried over from the old card
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Card reissued successfully - balance carried over from the old card
// // // //  *               success: true
// // // //  *               data:
// // // //  *                 id: b7c6a5d4-1111-2222-3333-000000000044
// // // //  *                 customerId: 9a822fa2-2a7f-493c-9bbb-96b5c2654553
// // // //  *                 rfidUid: 9E8D7C6B
// // // //  *                 mainBalance: "0.00"
// // // //  *                 bonusBalance: "0.00"
// // // //  *                 ticketBalance: 0
// // // //  *                 status: active
// // // //  *                 expireDate: "2027-08-01"
// // // //  *                 lastPunchAt: null
// // // //  *                 customerName: Rohan Mehta
// // // //  *                 customerPhone: "9123456780"
// // // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // // //  *                 locationName: Downtown Arcade
// // // //  *       400:
// // // //  *         description: Card already lost, no customer on the card, fee below the tenant's minimum, split total mismatch, or paymentMode/splits missing when a fee is due
// // // //  *         content:
// // // //  *           application/json:
// // // //  *             example:
// // // //  *               message: Reissue fee cannot be less than ₹50 - waive it entirely (₹0) or charge at least the minimum.
// // // //  *               success: false
// // // //  *       404:
// // // //  *         description: Old card not found
// // // //  *       409:
// // // //  *         description: New RFID already registered to a card
// // // //  */
// // // // cardRouter.post(
// // // //   "/reissue",
// // // //   validateRequestBody(reissueCardSchema),
// // // //   reissueCardHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /cards/{id}/recharge:
// // // //  *   post:
// // // //  *     summary: Recharge a card's balance
// // // //  *     tags: [Cards]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     parameters:
// // // //  *       - in: path
// // // //  *         name: id
// // // //  *         required: true
// // // //  *         schema:
// // // //  *           type: string
// // // //  *           format: uuid
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             required: [locationId, amountMain]
// // // //  *             properties:
// // // //  *               locationId:
// // // //  *                 type: string
// // // //  *                 format: uuid
// // // //  *               amountMain:
// // // //  *                 type: number
// // // //  *               amountBonus:
// // // //  *                 type: number
// // // //  *               discountPct:
// // // //  *                 type: number
// // // //  *               paymentMode:
// // // //  *                 type: string
// // // //  *                 enum: [CASH, CARD, UPI]
// // // //  *               splits:
// // // //  *                 type: array
// // // //  *                 items:
// // // //  *                   type: object
// // // //  *                   properties:
// // // //  *                     paymentMode:
// // // //  *                       type: string
// // // //  *                       enum: [CASH, CARD, UPI]
// // // //  *                     amount:
// // // //  *                       type: number
// // // //  *               packageId:
// // // //  *                 type: string
// // // //  *                 format: uuid
// // // //  *               referenceId:
// // // //  *                 type: string
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Recharge applied, returns the new balances
// // // //  *       400:
// // // //  *         description: Card is not active (blocked/expired/lost)
// // // //  *       409:
// // // //  *         description: This referenceId was already processed
// // // //  */
// // // // cardRouter.post(
// // // //   "/:id/recharge",
// // // //   validateRequestBody(rechargeCardSchema),
// // // //   rechargeCardHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /cards/register-with-customer:
// // // //  *   post:
// // // //  *     summary: Register a new customer and their first card together, in one atomic step
// // // //  *     tags: [Cards]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             required: [name, phone, locationId, rfidUid]
// // // //  *             properties:
// // // //  *               name:
// // // //  *                 type: string
// // // //  *               phone:
// // // //  *                 type: string
// // // //  *               email:
// // // //  *                 type: string
// // // //  *               dob:
// // // //  *                 type: string
// // // //  *                 format: date
// // // //  *               locationId:
// // // //  *                 type: string
// // // //  *                 format: uuid
// // // //  *               rfidUid:
// // // //  *                 type: string
// // // //  *               expireDate:
// // // //  *                 type: string
// // // //  *                 format: date
// // // //  *               initialMainAmount:
// // // //  *                 type: number
// // // //  *               initialBonusAmount:
// // // //  *                 type: number
// // // //  *               paymentMode:
// // // //  *                 type: string
// // // //  *                 enum: [CASH, CARD, UPI]
// // // //  *               splits:
// // // //  *                 type: array
// // // //  *                 items:
// // // //  *                   type: object
// // // //  *                   properties:
// // // //  *                     paymentMode:
// // // //  *                       type: string
// // // //  *                       enum: [CASH, CARD, UPI]
// // // //  *                     amount:
// // // //  *                       type: number
// // // //  *     responses:
// // // //  *       201:
// // // //  *         description: Customer and card created together
// // // //  *       409:
// // // //  *         description: Phone number or RFID already registered
// // // //  */
// // // // cardRouter.post(
// // // //   "/register-with-customer",
// // // //   validateRequestBody(registerCustomerWithCardSchema),
// // // //   registerCustomerWithCardHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /cards/{id}/reset:
// // // //  *   post:
// // // //  *     summary: Detach a card from its customer and free it up for reassignment - tenant_super_admin or location_admin only. The old customer's record is soft-deleted (preserved for history, hidden from active lists), the card's balances are zeroed, and status becomes "unassigned" so it can be claimed again via customer registration.
// // // //  *     tags: [Cards]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     parameters:
// // // //  *       - in: path
// // // //  *         name: id
// // // //  *         required: true
// // // //  *         schema:
// // // //  *           type: string
// // // //  *           format: uuid
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             required: [reason]
// // // //  *             properties:
// // // //  *               reason:
// // // //  *                 type: string
// // // //  *                 enum: [customer_relocated, card_abandoned, customer_lost_card_permanently, other]
// // // //  *               remarks:
// // // //  *                 type: string
// // // //  *               forceZeroBalance:
// // // //  *                 type: boolean
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Card reset - now unassigned and awaiting a new customer
// // // //  *       400:
// // // //  *         description: Card has no customer, or has a balance and forceZeroBalance wasn't set
// // // //  *       404:
// // // //  *         description: Card not found
// // // //  */
// // // // cardRouter.post(
// // // //   "/:id/reset",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   validateRequestBody(resetCardSchema),
// // // //   resetCardHandler,
// // // // );

// // // // /**
// // // //  * @openapi
// // // //  * /cards/transactions/{transactionId}/reverse:
// // // //  *   post:
// // // //  *     summary: Reverse exactly one transaction's balance effect - only works if it's still the card's most recent transaction (nothing, including gameplay, has happened since). tenant_super_admin or location_admin only.
// // // //  *     tags: [Cards]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     parameters:
// // // //  *       - in: path
// // // //  *         name: transactionId
// // // //  *         required: true
// // // //  *         schema:
// // // //  *           type: string
// // // //  *           format: uuid
// // // //  *     requestBody:
// // // //  *       required: true
// // // //  *       content:
// // // //  *         application/json:
// // // //  *           schema:
// // // //  *             type: object
// // // //  *             required: [reason]
// // // //  *             properties:
// // // //  *               reason:
// // // //  *                 type: string
// // // //  *                 enum: [wrong_package, cashier_error, customer_changed_mind, duplicate_charge, other]
// // // //  *               remarks:
// // // //  *                 type: string
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Transaction reversed - balances restored to their exact pre-transaction state
// // // //  *       400:
// // // //  *         description: Already reversed, or a newer transaction/game session exists since this one
// // // //  *       404:
// // // //  *         description: Transaction not found
// // // //  */
// // // // cardRouter.post(
// // // //   "/transactions/:transactionId/reverse",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   validateRequestBody(reverseTransactionSchema),
// // // //   reverseTransactionHandler,
// // // // );
// // // // cardRouter.post(
// // // //   "/:id/tickets",
// // // //   validateRequestBody(addTicketsSchema),
// // // //   addTicketsHandler,
// // // // );

// // // // cardRouter.get("/card-stock-status", getCardStockStatusHandler);

// // // // /**
// // // //  * @openapi
// // // //  * /cards/reset-history:
// // // //  *   get:
// // // //  *     summary: View card reset history - location_admin sees only their own branch, tenant_super_admin sees every branch. tenant_super_admin or location_admin only.
// // // //  *     tags: [Cards]
// // // //  *     security:
// // // //  *       - bearerAuth: []
// // // //  *     parameters:
// // // //  *       - in: query
// // // //  *         name: cardId
// // // //  *         required: false
// // // //  *         schema:
// // // //  *           type: string
// // // //  *           format: uuid
// // // //  *         description: Optional - filter to one specific card's reset history
// // // //  *     responses:
// // // //  *       200:
// // // //  *         description: Reset history retrieved
// // // //  *       403:
// // // //  *         description: Not authorized
// // // //  */
// // // // cardRouter.get(
// // // //   "/reset-history",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   getCardResetHistoryHandler,
// // // // );
// // // // export default cardRouter;

// // // import express from "express";
// // // import {
// // //   lookupCardByRfidHandler,
// // //   issueCardHandler,
// // //   reissueCardHandler,
// // //   rechargeCardHandler,
// // //   getTransactionHistoryHandler,
// // //   registerCustomerWithCardHandler,
// // //   resetCardHandler,
// // //   recycleLostCardHandler,
// // //   listLostCardsHandler,
// // //   archiveCardHandler,
// // //   reverseTransactionHandler,
// // //   addTicketsHandler,
// // //   getCardStockStatusHandler,
// // //   getCardResetHistoryHandler,
// // // } from "../../controllers/card.controller";
// // // import { validateRequestBody } from "../../validators";
// // // import {
// // //   issueCardSchema,
// // //   reissueCardSchema,
// // //   registerCustomerWithCardSchema,
// // // } from "../../dto/card.dto";
// // // import {
// // //   resetCardSchema,
// // //   reverseTransactionSchema,
// // //   recycleLostCardSchema,
// // //   archiveCardSchema,
// // // } from "../../dto/cardReset.dto";
// // // import { rechargeCardSchema } from "../../dto/wallet.dto";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";
// // // import { addTicketsSchema } from "../../dto/ticket.dto";

// // // const cardRouter = express.Router();

// // // cardRouter.use(authenticate);

// // // /**
// // //  * @openapi
// // //  * /cards/rfid/{rfidUid}:
// // //  *   get:
// // //  *     summary: Look up a card by its RFID - the tap-to-lookup flow
// // //  *     tags: [Cards]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: rfidUid
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *         example: 31D53084
// // //  *     responses:
// // //  *       200:
// // //  *         description: Card found, includes customer name, branch, and balances
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Card found successfully
// // //  *               success: true
// // //  *               data:
// // //  *                 id: 71c4dc51-4211-4431-904f-9f611e318b69
// // //  *                 customerId: 2d8f5b5b-6246-47be-b1a7-b63ee97f0e39
// // //  *                 rfidUid: 31D53084
// // //  *                 mainBalance: "753.00"
// // //  *                 bonusBalance: "0.00"
// // //  *                 ticketBalance: 40
// // //  *                 status: active
// // //  *                 expireDate: "2027-08-01"
// // //  *                 lastPunchAt: "2026-08-02T14:08:23.000Z"
// // //  *                 customerName: Priya Sharma
// // //  *                 customerPhone: "9876543210"
// // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                 locationName: Downtown Arcade
// // //  *       404:
// // //  *         description: No card registered for this RFID yet
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: No card registered for this RFID yet
// // //  *               success: false
// // //  */
// // // cardRouter.get("/rfid/:rfidUid", lookupCardByRfidHandler);

// // // /**
// // //  * @openapi
// // //  * /cards/{id}/transactions:
// // //  *   get:
// // //  *     summary: Get a card's full wallet transaction history
// // //  *     tags: [Cards]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *         example: 71c4dc51-4211-4431-904f-9f611e318b69
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of transactions, newest first (max 50)
// // //  */
// // // cardRouter.get("/:id/transactions", getTransactionHistoryHandler);

// // // /**
// // //  * @openapi
// // //  * /cards:
// // //  *   post:
// // //  *     summary: Issue a new or replacement card to an existing customer
// // //  *     tags: [Cards]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [customerId, locationId, rfidUid]
// // //  *             properties:
// // //  *               customerId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               rfidUid:
// // //  *                 type: string
// // //  *               expireDate:
// // //  *                 type: string
// // //  *                 format: date
// // //  *               initialMainAmount:
// // //  *                 type: number
// // //  *               initialBonusAmount:
// // //  *                 type: number
// // //  *     responses:
// // //  *       201:
// // //  *         description: Card issued
// // //  *       409:
// // //  *         description: RFID already registered to a card
// // //  */
// // // cardRouter.post("/", validateRequestBody(issueCardSchema), issueCardHandler);

// // // /**
// // //  * @openapi
// // //  * /cards/reissue:
// // //  *   post:
// // //  *     summary: Replace a lost/damaged/stolen card - main balance, bonus balance, and ticket balance all carry over, old card is marked lost. Charges a reissue fee (defaults to the tenant's configured minimum via /tenant-settings/reissue-fee if feeAmount is omitted) and creates a permanent audit record in card_reissues, visible in the Lost Card Report.
// // //  *     tags: [Cards]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [oldCardId, newRfidUid, locationId, reason]
// // //  *             properties:
// // //  *               oldCardId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *                 example: 2f2eefde-2dcf-4e1a-b5d0-f4c3d0c71ae9
// // //  *               newRfidUid:
// // //  *                 type: string
// // //  *                 example: 9E8D7C6B
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *                 description: The branch where the reissue is physically happening
// // //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *               reason:
// // //  *                 type: string
// // //  *                 enum: [lost, damaged, stolen, other]
// // //  *                 example: lost
// // //  *               remarks:
// // //  *                 type: string
// // //  *                 example: Customer confirmed by phone the old card fell out of his pocket
// // //  *               feeAmount:
// // //  *                 type: number
// // //  *                 description: Omit to use the tenant's configured minimum. Send 0 to explicitly waive the fee. Any other value must be at least the tenant's minimum.
// // //  *                 example: 50
// // //  *               paymentMode:
// // //  *                 type: string
// // //  *                 enum: [CASH, CARD, UPI]
// // //  *                 description: Required if feeAmount (or the tenant default) is greater than 0, unless splits is provided instead
// // //  *                 example: CASH
// // //  *               splits:
// // //  *                 type: array
// // //  *                 description: Alternative to paymentMode - split the fee across multiple tenders. Must total exactly feeAmount.
// // //  *                 items:
// // //  *                   type: object
// // //  *                   properties:
// // //  *                     paymentMode:
// // //  *                       type: string
// // //  *                       enum: [CASH, CARD, UPI]
// // //  *                     amount:
// // //  *                       type: number
// // //  *           example:
// // //  *             oldCardId: 2f2eefde-2dcf-4e1a-b5d0-f4c3d0c71ae9
// // //  *             newRfidUid: 9E8D7C6B
// // //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *             reason: lost
// // //  *             paymentMode: CASH
// // //  *     responses:
// // //  *       201:
// // //  *         description: Card reissued, main/bonus/ticket balances carried over from the old card
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Card reissued successfully - balance carried over from the old card
// // //  *               success: true
// // //  *               data:
// // //  *                 id: b7c6a5d4-1111-2222-3333-000000000044
// // //  *                 customerId: 9a822fa2-2a7f-493c-9bbb-96b5c2654553
// // //  *                 rfidUid: 9E8D7C6B
// // //  *                 mainBalance: "0.00"
// // //  *                 bonusBalance: "0.00"
// // //  *                 ticketBalance: 0
// // //  *                 status: active
// // //  *                 expireDate: "2027-08-01"
// // //  *                 lastPunchAt: null
// // //  *                 customerName: Rohan Mehta
// // //  *                 customerPhone: "9123456780"
// // //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// // //  *                 locationName: Downtown Arcade
// // //  *       400:
// // //  *         description: Card already lost, no customer on the card, fee below the tenant's minimum, split total mismatch, or paymentMode/splits missing when a fee is due
// // //  *         content:
// // //  *           application/json:
// // //  *             example:
// // //  *               message: Reissue fee cannot be less than ₹50 - waive it entirely (₹0) or charge at least the minimum.
// // //  *               success: false
// // //  *       404:
// // //  *         description: Old card not found
// // //  *       409:
// // //  *         description: New RFID already registered to a card
// // //  */
// // // cardRouter.post(
// // //   "/reissue",
// // //   validateRequestBody(reissueCardSchema),
// // //   reissueCardHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /cards/{id}/recharge:
// // //  *   post:
// // //  *     summary: Recharge a card's balance
// // //  *     tags: [Cards]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [locationId, amountMain]
// // //  *             properties:
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               amountMain:
// // //  *                 type: number
// // //  *               amountBonus:
// // //  *                 type: number
// // //  *               discountPct:
// // //  *                 type: number
// // //  *               paymentMode:
// // //  *                 type: string
// // //  *                 enum: [CASH, CARD, UPI]
// // //  *               splits:
// // //  *                 type: array
// // //  *                 items:
// // //  *                   type: object
// // //  *                   properties:
// // //  *                     paymentMode:
// // //  *                       type: string
// // //  *                       enum: [CASH, CARD, UPI]
// // //  *                     amount:
// // //  *                       type: number
// // //  *               packageId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               referenceId:
// // //  *                 type: string
// // //  *     responses:
// // //  *       200:
// // //  *         description: Recharge applied, returns the new balances
// // //  *       400:
// // //  *         description: Card is not active (blocked/expired/lost)
// // //  *       409:
// // //  *         description: This referenceId was already processed
// // //  */
// // // cardRouter.post(
// // //   "/:id/recharge",
// // //   validateRequestBody(rechargeCardSchema),
// // //   rechargeCardHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /cards/register-with-customer:
// // //  *   post:
// // //  *     summary: Register a new customer and their first card together, in one atomic step
// // //  *     tags: [Cards]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [name, phone, locationId, rfidUid]
// // //  *             properties:
// // //  *               name:
// // //  *                 type: string
// // //  *               phone:
// // //  *                 type: string
// // //  *               email:
// // //  *                 type: string
// // //  *               dob:
// // //  *                 type: string
// // //  *                 format: date
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               rfidUid:
// // //  *                 type: string
// // //  *               expireDate:
// // //  *                 type: string
// // //  *                 format: date
// // //  *               initialMainAmount:
// // //  *                 type: number
// // //  *               initialBonusAmount:
// // //  *                 type: number
// // //  *               paymentMode:
// // //  *                 type: string
// // //  *                 enum: [CASH, CARD, UPI]
// // //  *               splits:
// // //  *                 type: array
// // //  *                 items:
// // //  *                   type: object
// // //  *                   properties:
// // //  *                     paymentMode:
// // //  *                       type: string
// // //  *                       enum: [CASH, CARD, UPI]
// // //  *                     amount:
// // //  *                       type: number
// // //  *     responses:
// // //  *       201:
// // //  *         description: Customer and card created together
// // //  *       409:
// // //  *         description: Phone number or RFID already registered
// // //  */
// // // cardRouter.post(
// // //   "/register-with-customer",
// // //   validateRequestBody(registerCustomerWithCardSchema),
// // //   registerCustomerWithCardHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /cards/{id}/reset:
// // //  *   post:
// // //  *     summary: Detach a card from its customer and free it up for reassignment - tenant_super_admin or location_admin only. The old customer's record is soft-deleted (preserved for history, hidden from active lists), the card's balances are zeroed, and status becomes "unassigned" so it can be claimed again via customer registration.
// // //  *     tags: [Cards]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [reason]
// // //  *             properties:
// // //  *               reason:
// // //  *                 type: string
// // //  *                 enum: [customer_relocated, card_abandoned, customer_lost_card_permanently, other]
// // //  *               remarks:
// // //  *                 type: string
// // //  *               forceZeroBalance:
// // //  *                 type: boolean
// // //  *     responses:
// // //  *       200:
// // //  *         description: Card reset - now unassigned and awaiting a new customer
// // //  *       400:
// // //  *         description: Card has no customer, or has a balance and forceZeroBalance wasn't set
// // //  *       404:
// // //  *         description: Card not found
// // //  */
// // // cardRouter.post(
// // //   "/:id/reset",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(resetCardSchema),
// // //   resetCardHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /cards/{id}/recycle:
// // //  *   post:
// // //  *     summary: Wipe a lost card's customer link and balance so it can be reused, WITHOUT touching the customer record - for the case where the customer already has a working replacement via reissue and is still active. tenant_super_admin or location_admin only.
// // //  *     tags: [Cards]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *     requestBody:
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             properties:
// // //  *               remarks:
// // //  *                 type: string
// // //  *               forceZeroBalance:
// // //  *                 type: boolean
// // //  *     responses:
// // //  *       200:
// // //  *         description: Card recycled - now unassigned and ready for a new customer
// // //  *       400:
// // //  *         description: Card isn't currently marked lost, or has a balance and forceZeroBalance wasn't set
// // //  *       404:
// // //  *         description: Card not found
// // //  */
// // // cardRouter.post(
// // //   "/:id/recycle",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(recycleLostCardSchema),
// // //   recycleLostCardHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /cards/{id}/archive:
// // //  *   post:
// // //  *     summary: Soft-delete a card that's already been recycled and has no further use - hides it from active views without breaking the reset/reissue history that references it. Only works on an unassigned card. tenant_super_admin or location_admin only.
// // //  *     tags: [Cards]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [reason]
// // //  *             properties:
// // //  *               reason:
// // //  *                 type: string
// // //  *     responses:
// // //  *       200:
// // //  *         description: Card archived
// // //  *       400:
// // //  *         description: Card isn't unassigned
// // //  *       404:
// // //  *         description: Card not found
// // //  */
// // // cardRouter.post(
// // //   "/:id/archive",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(archiveCardSchema),
// // //   archiveCardHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /cards/transactions/{transactionId}/reverse:
// // //  *   post:
// // //  *     summary: Reverse exactly one transaction's balance effect - only works if it's still the card's most recent transaction (nothing, including gameplay, has happened since). tenant_super_admin or location_admin only.
// // //  *     tags: [Cards]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: transactionId
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [reason]
// // //  *             properties:
// // //  *               reason:
// // //  *                 type: string
// // //  *                 enum: [wrong_package, cashier_error, customer_changed_mind, duplicate_charge, other]
// // //  *               remarks:
// // //  *                 type: string
// // //  *     responses:
// // //  *       200:
// // //  *         description: Transaction reversed - balances restored to their exact pre-transaction state
// // //  *       400:
// // //  *         description: Already reversed, or a newer transaction/game session exists since this one
// // //  *       404:
// // //  *         description: Transaction not found
// // //  */
// // // cardRouter.post(
// // //   "/transactions/:transactionId/reverse",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(reverseTransactionSchema),
// // //   reverseTransactionHandler,
// // // );
// // // cardRouter.post(
// // //   "/:id/tickets",
// // //   validateRequestBody(addTicketsSchema),
// // //   addTicketsHandler,
// // // );

// // // cardRouter.get("/card-stock-status", getCardStockStatusHandler);

// // // /**
// // //  * @openapi
// // //  * /cards/lost:
// // //  *   get:
// // //  *     summary: List every card currently marked lost - who it belonged to, and what replaced it if already reissued. Powers the lost-card management page. location_admin sees only their own branch, tenant_super_admin sees every branch (or filters to one via locationId).
// // //  *     tags: [Cards]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: query
// // //  *         name: locationId
// // //  *         required: false
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *         description: tenant_super_admin only - filter to one branch
// // //  *     responses:
// // //  *       200:
// // //  *         description: Lost cards retrieved
// // //  */
// // // cardRouter.get(
// // //   "/lost",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   listLostCardsHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /cards/reset-history:
// // //  *   get:
// // //  *     summary: View card reset history - location_admin sees only their own branch, tenant_super_admin sees every branch. tenant_super_admin or location_admin only.
// // //  *     tags: [Cards]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: query
// // //  *         name: cardId
// // //  *         required: false
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *         description: Optional - filter to one specific card's reset history
// // //  *     responses:
// // //  *       200:
// // //  *         description: Reset history retrieved
// // //  *       403:
// // //  *         description: Not authorized
// // //  */
// // // cardRouter.get(
// // //   "/reset-history",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getCardResetHistoryHandler,
// // // );
// // // export default cardRouter;

// // import express from "express";
// // import {
// //   lookupCardByRfidHandler,
// //   issueCardHandler,
// //   reissueCardHandler,
// //   rechargeCardHandler,
// //   getTransactionHistoryHandler,
// //   registerCustomerWithCardHandler,
// //   resetCardHandler,
// //   recycleLostCardHandler,
// //   listLostCardsHandler,
// //   archiveCardHandler,
// //   reverseTransactionHandler,
// //   addTicketsHandler,
// //   getCardStockStatusHandler,
// //   getCardResetHistoryHandler,
// //   getBranchCardCacheHandler,
// // } from "../../controllers/card.controller";
// // import { validateRequestBody } from "../../validators";
// // import {
// //   issueCardSchema,
// //   reissueCardSchema,
// //   registerCustomerWithCardSchema,
// // } from "../../dto/card.dto";
// // import {
// //   resetCardSchema,
// //   reverseTransactionSchema,
// //   recycleLostCardSchema,
// //   archiveCardSchema,
// // } from "../../dto/cardReset.dto";
// // import { rechargeCardSchema } from "../../dto/wallet.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";
// // import { addTicketsSchema } from "../../dto/ticket.dto";

// // const cardRouter = express.Router();

// // cardRouter.use(authenticate);

// // /**
// //  * @openapi
// //  * /cards/rfid/{rfidUid}:
// //  *   get:
// //  *     summary: Look up a card by its RFID - the tap-to-lookup flow
// //  *     tags: [Cards]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: rfidUid
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *         example: 31D53084
// //  *     responses:
// //  *       200:
// //  *         description: Card found, includes customer name, branch, and balances
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: Card found successfully
// //  *               success: true
// //  *               data:
// //  *                 id: 71c4dc51-4211-4431-904f-9f611e318b69
// //  *                 customerId: 2d8f5b5b-6246-47be-b1a7-b63ee97f0e39
// //  *                 rfidUid: 31D53084
// //  *                 mainBalance: "753.00"
// //  *                 bonusBalance: "0.00"
// //  *                 ticketBalance: 40
// //  *                 status: active
// //  *                 expireDate: "2027-08-01"
// //  *                 lastPunchAt: "2026-08-02T14:08:23.000Z"
// //  *                 customerName: Priya Sharma
// //  *                 customerPhone: "9876543210"
// //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *                 locationName: Downtown Arcade
// //  *       404:
// //  *         description: No card registered for this RFID yet
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: No card registered for this RFID yet
// //  *               success: false
// //  */
// // cardRouter.get("/rfid/:rfidUid", lookupCardByRfidHandler);

// // /**
// //  * @openapi
// //  * /cards/{id}/transactions:
// //  *   get:
// //  *     summary: Get a card's full wallet transaction history
// //  *     tags: [Cards]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *         example: 71c4dc51-4211-4431-904f-9f611e318b69
// //  *     responses:
// //  *       200:
// //  *         description: List of transactions, newest first (max 50)
// //  */
// // cardRouter.get("/:id/transactions", getTransactionHistoryHandler);

// // /**
// //  * @openapi
// //  * /cards:
// //  *   post:
// //  *     summary: Issue a new or replacement card to an existing customer
// //  *     tags: [Cards]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [customerId, locationId, rfidUid]
// //  *             properties:
// //  *               customerId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               rfidUid:
// //  *                 type: string
// //  *               expireDate:
// //  *                 type: string
// //  *                 format: date
// //  *               initialMainAmount:
// //  *                 type: number
// //  *               initialBonusAmount:
// //  *                 type: number
// //  *     responses:
// //  *       201:
// //  *         description: Card issued
// //  *       409:
// //  *         description: RFID already registered to a card
// //  */
// // cardRouter.post("/", validateRequestBody(issueCardSchema), issueCardHandler);

// // /**
// //  * @openapi
// //  * /cards/reissue:
// //  *   post:
// //  *     summary: Replace a lost/damaged/stolen card - main balance, bonus balance, and ticket balance all carry over, old card is marked lost. Charges a reissue fee (defaults to the tenant's configured minimum via /tenant-settings/reissue-fee if feeAmount is omitted) and creates a permanent audit record in card_reissues, visible in the Lost Card Report.
// //  *     tags: [Cards]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [oldCardId, newRfidUid, locationId, reason]
// //  *             properties:
// //  *               oldCardId:
// //  *                 type: string
// //  *                 format: uuid
// //  *                 example: 2f2eefde-2dcf-4e1a-b5d0-f4c3d0c71ae9
// //  *               newRfidUid:
// //  *                 type: string
// //  *                 example: 9E8D7C6B
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *                 description: The branch where the reissue is physically happening
// //  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *               reason:
// //  *                 type: string
// //  *                 enum: [lost, damaged, stolen, other]
// //  *                 example: lost
// //  *               remarks:
// //  *                 type: string
// //  *                 example: Customer confirmed by phone the old card fell out of his pocket
// //  *               feeAmount:
// //  *                 type: number
// //  *                 description: Omit to use the tenant's configured minimum. Send 0 to explicitly waive the fee. Any other value must be at least the tenant's minimum.
// //  *                 example: 50
// //  *               paymentMode:
// //  *                 type: string
// //  *                 enum: [CASH, CARD, UPI]
// //  *                 description: Required if feeAmount (or the tenant default) is greater than 0, unless splits is provided instead
// //  *                 example: CASH
// //  *               splits:
// //  *                 type: array
// //  *                 description: Alternative to paymentMode - split the fee across multiple tenders. Must total exactly feeAmount.
// //  *                 items:
// //  *                   type: object
// //  *                   properties:
// //  *                     paymentMode:
// //  *                       type: string
// //  *                       enum: [CASH, CARD, UPI]
// //  *                     amount:
// //  *                       type: number
// //  *           example:
// //  *             oldCardId: 2f2eefde-2dcf-4e1a-b5d0-f4c3d0c71ae9
// //  *             newRfidUid: 9E8D7C6B
// //  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *             reason: lost
// //  *             paymentMode: CASH
// //  *     responses:
// //  *       201:
// //  *         description: Card reissued, main/bonus/ticket balances carried over from the old card
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: Card reissued successfully - balance carried over from the old card
// //  *               success: true
// //  *               data:
// //  *                 id: b7c6a5d4-1111-2222-3333-000000000044
// //  *                 customerId: 9a822fa2-2a7f-493c-9bbb-96b5c2654553
// //  *                 rfidUid: 9E8D7C6B
// //  *                 mainBalance: "0.00"
// //  *                 bonusBalance: "0.00"
// //  *                 ticketBalance: 0
// //  *                 status: active
// //  *                 expireDate: "2027-08-01"
// //  *                 lastPunchAt: null
// //  *                 customerName: Rohan Mehta
// //  *                 customerPhone: "9123456780"
// //  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
// //  *                 locationName: Downtown Arcade
// //  *       400:
// //  *         description: Card already lost, no customer on the card, fee below the tenant's minimum, split total mismatch, or paymentMode/splits missing when a fee is due
// //  *         content:
// //  *           application/json:
// //  *             example:
// //  *               message: Reissue fee cannot be less than ₹50 - waive it entirely (₹0) or charge at least the minimum.
// //  *               success: false
// //  *       404:
// //  *         description: Old card not found
// //  *       409:
// //  *         description: New RFID already registered to a card
// //  */
// // cardRouter.post(
// //   "/reissue",
// //   validateRequestBody(reissueCardSchema),
// //   reissueCardHandler,
// // );

// // /**
// //  * @openapi
// //  * /cards/{id}/recharge:
// //  *   post:
// //  *     summary: Recharge a card's balance
// //  *     tags: [Cards]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [locationId, amountMain]
// //  *             properties:
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               amountMain:
// //  *                 type: number
// //  *               amountBonus:
// //  *                 type: number
// //  *               discountPct:
// //  *                 type: number
// //  *               paymentMode:
// //  *                 type: string
// //  *                 enum: [CASH, CARD, UPI]
// //  *               splits:
// //  *                 type: array
// //  *                 items:
// //  *                   type: object
// //  *                   properties:
// //  *                     paymentMode:
// //  *                       type: string
// //  *                       enum: [CASH, CARD, UPI]
// //  *                     amount:
// //  *                       type: number
// //  *               packageId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               referenceId:
// //  *                 type: string
// //  *     responses:
// //  *       200:
// //  *         description: Recharge applied, returns the new balances
// //  *       400:
// //  *         description: Card is not active (blocked/expired/lost)
// //  *       409:
// //  *         description: This referenceId was already processed
// //  */
// // cardRouter.post(
// //   "/:id/recharge",
// //   validateRequestBody(rechargeCardSchema),
// //   rechargeCardHandler,
// // );

// // /**
// //  * @openapi
// //  * /cards/register-with-customer:
// //  *   post:
// //  *     summary: Register a new customer and their first card together, in one atomic step
// //  *     tags: [Cards]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [name, phone, locationId, rfidUid]
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *               phone:
// //  *                 type: string
// //  *               email:
// //  *                 type: string
// //  *               dob:
// //  *                 type: string
// //  *                 format: date
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               rfidUid:
// //  *                 type: string
// //  *               expireDate:
// //  *                 type: string
// //  *                 format: date
// //  *               initialMainAmount:
// //  *                 type: number
// //  *               initialBonusAmount:
// //  *                 type: number
// //  *               paymentMode:
// //  *                 type: string
// //  *                 enum: [CASH, CARD, UPI]
// //  *               splits:
// //  *                 type: array
// //  *                 items:
// //  *                   type: object
// //  *                   properties:
// //  *                     paymentMode:
// //  *                       type: string
// //  *                       enum: [CASH, CARD, UPI]
// //  *                     amount:
// //  *                       type: number
// //  *     responses:
// //  *       201:
// //  *         description: Customer and card created together
// //  *       409:
// //  *         description: Phone number or RFID already registered
// //  */
// // cardRouter.post(
// //   "/register-with-customer",
// //   validateRequestBody(registerCustomerWithCardSchema),
// //   registerCustomerWithCardHandler,
// // );

// // /**
// //  * @openapi
// //  * /cards/{id}/reset:
// //  *   post:
// //  *     summary: Detach a card from its customer and free it up for reassignment - tenant_super_admin or location_admin only. The old customer's record is soft-deleted (preserved for history, hidden from active lists), the card's balances are zeroed, and status becomes "unassigned" so it can be claimed again via customer registration.
// //  *     tags: [Cards]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [reason]
// //  *             properties:
// //  *               reason:
// //  *                 type: string
// //  *                 enum: [customer_relocated, card_abandoned, customer_lost_card_permanently, other]
// //  *               remarks:
// //  *                 type: string
// //  *               forceZeroBalance:
// //  *                 type: boolean
// //  *     responses:
// //  *       200:
// //  *         description: Card reset - now unassigned and awaiting a new customer
// //  *       400:
// //  *         description: Card has no customer, or has a balance and forceZeroBalance wasn't set
// //  *       404:
// //  *         description: Card not found
// //  */
// // cardRouter.post(
// //   "/:id/reset",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(resetCardSchema),
// //   resetCardHandler,
// // );

// // /**
// //  * @openapi
// //  * /cards/{id}/recycle:
// //  *   post:
// //  *     summary: Wipe a lost card's customer link and balance so it can be reused, WITHOUT touching the customer record - for the case where the customer already has a working replacement via reissue and is still active. tenant_super_admin or location_admin only.
// //  *     tags: [Cards]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *     requestBody:
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             properties:
// //  *               remarks:
// //  *                 type: string
// //  *               forceZeroBalance:
// //  *                 type: boolean
// //  *     responses:
// //  *       200:
// //  *         description: Card recycled - now unassigned and ready for a new customer
// //  *       400:
// //  *         description: Card isn't currently marked lost, or has a balance and forceZeroBalance wasn't set
// //  *       404:
// //  *         description: Card not found
// //  */
// // cardRouter.post(
// //   "/:id/recycle",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(recycleLostCardSchema),
// //   recycleLostCardHandler,
// // );

// // /**
// //  * @openapi
// //  * /cards/{id}/archive:
// //  *   post:
// //  *     summary: Soft-delete a card that's already been recycled and has no further use - hides it from active views without breaking the reset/reissue history that references it. Only works on an unassigned card. tenant_super_admin or location_admin only.
// //  *     tags: [Cards]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [reason]
// //  *             properties:
// //  *               reason:
// //  *                 type: string
// //  *     responses:
// //  *       200:
// //  *         description: Card archived
// //  *       400:
// //  *         description: Card isn't unassigned
// //  *       404:
// //  *         description: Card not found
// //  */
// // cardRouter.post(
// //   "/:id/archive",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(archiveCardSchema),
// //   archiveCardHandler,
// // );

// // /**
// //  * @openapi
// //  * /cards/transactions/{transactionId}/reverse:
// //  *   post:
// //  *     summary: Reverse exactly one transaction's balance effect - only works if it's still the card's most recent transaction (nothing, including gameplay, has happened since). tenant_super_admin or location_admin only.
// //  *     tags: [Cards]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: transactionId
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [reason]
// //  *             properties:
// //  *               reason:
// //  *                 type: string
// //  *                 enum: [wrong_package, cashier_error, customer_changed_mind, duplicate_charge, other]
// //  *               remarks:
// //  *                 type: string
// //  *     responses:
// //  *       200:
// //  *         description: Transaction reversed - balances restored to their exact pre-transaction state
// //  *       400:
// //  *         description: Already reversed, or a newer transaction/game session exists since this one
// //  *       404:
// //  *         description: Transaction not found
// //  */
// // cardRouter.post(
// //   "/transactions/:transactionId/reverse",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(reverseTransactionSchema),
// //   reverseTransactionHandler,
// // );
// // cardRouter.post(
// //   "/:id/tickets",
// //   validateRequestBody(addTicketsSchema),
// //   addTicketsHandler,
// // );

// // cardRouter.get("/card-stock-status", getCardStockStatusHandler);

// // /**
// //  * @openapi
// //  * /cards/lost:
// //  *   get:
// //  *     summary: List every card currently marked lost - who it belonged to, and what replaced it if already reissued. Powers the lost-card management page. location_admin sees only their own branch, tenant_super_admin sees every branch (or filters to one via locationId).
// //  *     tags: [Cards]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: query
// //  *         name: locationId
// //  *         required: false
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *         description: tenant_super_admin only - filter to one branch
// //  *     responses:
// //  *       200:
// //  *         description: Lost cards retrieved
// //  */
// // cardRouter.get(
// //   "/lost",
// //   authorize("tenant_super_admin", "location_admin"),
// //   listLostCardsHandler,
// // );

// // /**
// //  * @openapi
// //  * /cards/reset-history:
// //  *   get:
// //  *     summary: View card reset history - location_admin sees only their own branch, tenant_super_admin sees every branch. tenant_super_admin or location_admin only.
// //  *     tags: [Cards]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: query
// //  *         name: cardId
// //  *         required: false
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *         description: Optional - filter to one specific card's reset history
// //  *     responses:
// //  *       200:
// //  *         description: Reset history retrieved
// //  *       403:
// //  *         description: Not authorized
// //  */
// // cardRouter.get(
// //   "/reset-history",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getCardResetHistoryHandler,
// // );

// // cardRouter.get(
// //   "/branch-card-cache",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getBranchCardCacheHandler,
// // );

// // export default cardRouter;

// import express from "express";
// import {
//   lookupCardByRfidHandler,
//   issueCardHandler,
//   reissueCardHandler,
//   rechargeCardHandler,
//   getTransactionHistoryHandler,
//   registerCustomerWithCardHandler,
//   resetCardHandler,
//   recycleLostCardHandler,
//   listLostCardsHandler,
//   archiveCardHandler,
//   reverseTransactionHandler,
//   addTicketsHandler,
//   getCardStockStatusHandler,
//   getCardResetHistoryHandler,
//   getBranchCardCacheHandler,
//   editPaymentModeHandler,
// } from "../../controllers/card.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   issueCardSchema,
//   reissueCardSchema,
//   registerCustomerWithCardSchema,
// } from "../../dto/card.dto";
// import {
//   resetCardSchema,
//   reverseTransactionSchema,
//   recycleLostCardSchema,
//   archiveCardSchema,
//   editPaymentModeSchema,
// } from "../../dto/cardReset.dto";
// import { rechargeCardSchema } from "../../dto/wallet.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";
// import { addTicketsSchema } from "../../dto/ticket.dto";

// const cardRouter = express.Router();

// cardRouter.use(authenticate);

// /**
//  * @openapi
//  * /cards/rfid/{rfidUid}:
//  *   get:
//  *     summary: Look up a card by its RFID - the tap-to-lookup flow
//  *     tags: [Cards]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: rfidUid
//  *         required: true
//  *         schema:
//  *           type: string
//  *         example: 31D53084
//  *     responses:
//  *       200:
//  *         description: Card found, includes customer name, branch, and balances
//  *         content:
//  *           application/json:
//  *             example:
//  *               message: Card found successfully
//  *               success: true
//  *               data:
//  *                 id: 71c4dc51-4211-4431-904f-9f611e318b69
//  *                 customerId: 2d8f5b5b-6246-47be-b1a7-b63ee97f0e39
//  *                 rfidUid: 31D53084
//  *                 mainBalance: "753.00"
//  *                 bonusBalance: "0.00"
//  *                 ticketBalance: 40
//  *                 status: active
//  *                 expireDate: "2027-08-01"
//  *                 lastPunchAt: "2026-08-02T14:08:23.000Z"
//  *                 customerName: Priya Sharma
//  *                 customerPhone: "9876543210"
//  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
//  *                 locationName: Downtown Arcade
//  *       404:
//  *         description: No card registered for this RFID yet
//  *         content:
//  *           application/json:
//  *             example:
//  *               message: No card registered for this RFID yet
//  *               success: false
//  */
// cardRouter.get("/rfid/:rfidUid", lookupCardByRfidHandler);

// /**
//  * @openapi
//  * /cards/{id}/transactions:
//  *   get:
//  *     summary: Get a card's full wallet transaction history
//  *     tags: [Cards]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *         example: 71c4dc51-4211-4431-904f-9f611e318b69
//  *     responses:
//  *       200:
//  *         description: List of transactions, newest first (max 50)
//  */
// cardRouter.get("/:id/transactions", getTransactionHistoryHandler);

// /**
//  * @openapi
//  * /cards:
//  *   post:
//  *     summary: Issue a new or replacement card to an existing customer
//  *     tags: [Cards]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [customerId, locationId, rfidUid]
//  *             properties:
//  *               customerId:
//  *                 type: string
//  *                 format: uuid
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *               rfidUid:
//  *                 type: string
//  *               expireDate:
//  *                 type: string
//  *                 format: date
//  *               initialMainAmount:
//  *                 type: number
//  *               initialBonusAmount:
//  *                 type: number
//  *     responses:
//  *       201:
//  *         description: Card issued
//  *       409:
//  *         description: RFID already registered to a card
//  */
// cardRouter.post("/", validateRequestBody(issueCardSchema), issueCardHandler);

// /**
//  * @openapi
//  * /cards/reissue:
//  *   post:
//  *     summary: Replace a lost/damaged/stolen card - main balance, bonus balance, and ticket balance all carry over, old card is marked lost. Charges a reissue fee (defaults to the tenant's configured minimum via /tenant-settings/reissue-fee if feeAmount is omitted) and creates a permanent audit record in card_reissues, visible in the Lost Card Report.
//  *     tags: [Cards]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [oldCardId, newRfidUid, locationId, reason]
//  *             properties:
//  *               oldCardId:
//  *                 type: string
//  *                 format: uuid
//  *                 example: 2f2eefde-2dcf-4e1a-b5d0-f4c3d0c71ae9
//  *               newRfidUid:
//  *                 type: string
//  *                 example: 9E8D7C6B
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *                 description: The branch where the reissue is physically happening
//  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
//  *               reason:
//  *                 type: string
//  *                 enum: [lost, damaged, stolen, other]
//  *                 example: lost
//  *               remarks:
//  *                 type: string
//  *                 example: Customer confirmed by phone the old card fell out of his pocket
//  *               feeAmount:
//  *                 type: number
//  *                 description: Omit to use the tenant's configured minimum. Send 0 to explicitly waive the fee. Any other value must be at least the tenant's minimum.
//  *                 example: 50
//  *               paymentMode:
//  *                 type: string
//  *                 enum: [CASH, CARD, UPI]
//  *                 description: Required if feeAmount (or the tenant default) is greater than 0, unless splits is provided instead
//  *                 example: CASH
//  *               splits:
//  *                 type: array
//  *                 description: Alternative to paymentMode - split the fee across multiple tenders. Must total exactly feeAmount.
//  *                 items:
//  *                   type: object
//  *                   properties:
//  *                     paymentMode:
//  *                       type: string
//  *                       enum: [CASH, CARD, UPI]
//  *                     amount:
//  *                       type: number
//  *           example:
//  *             oldCardId: 2f2eefde-2dcf-4e1a-b5d0-f4c3d0c71ae9
//  *             newRfidUid: 9E8D7C6B
//  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
//  *             reason: lost
//  *             paymentMode: CASH
//  *     responses:
//  *       201:
//  *         description: Card reissued, main/bonus/ticket balances carried over from the old card
//  *         content:
//  *           application/json:
//  *             example:
//  *               message: Card reissued successfully - balance carried over from the old card
//  *               success: true
//  *               data:
//  *                 id: b7c6a5d4-1111-2222-3333-000000000044
//  *                 customerId: 9a822fa2-2a7f-493c-9bbb-96b5c2654553
//  *                 rfidUid: 9E8D7C6B
//  *                 mainBalance: "0.00"
//  *                 bonusBalance: "0.00"
//  *                 ticketBalance: 0
//  *                 status: active
//  *                 expireDate: "2027-08-01"
//  *                 lastPunchAt: null
//  *                 customerName: Rohan Mehta
//  *                 customerPhone: "9123456780"
//  *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
//  *                 locationName: Downtown Arcade
//  *       400:
//  *         description: Card already lost, no customer on the card, fee below the tenant's minimum, split total mismatch, or paymentMode/splits missing when a fee is due
//  *         content:
//  *           application/json:
//  *             example:
//  *               message: Reissue fee cannot be less than ₹50 - waive it entirely (₹0) or charge at least the minimum.
//  *               success: false
//  *       404:
//  *         description: Old card not found
//  *       409:
//  *         description: New RFID already registered to a card
//  */
// cardRouter.post(
//   "/reissue",
//   validateRequestBody(reissueCardSchema),
//   reissueCardHandler,
// );

// /**
//  * @openapi
//  * /cards/{id}/recharge:
//  *   post:
//  *     summary: Recharge a card's balance
//  *     tags: [Cards]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [locationId, amountMain]
//  *             properties:
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *               amountMain:
//  *                 type: number
//  *               amountBonus:
//  *                 type: number
//  *               discountPct:
//  *                 type: number
//  *               paymentMode:
//  *                 type: string
//  *                 enum: [CASH, CARD, UPI]
//  *               splits:
//  *                 type: array
//  *                 items:
//  *                   type: object
//  *                   properties:
//  *                     paymentMode:
//  *                       type: string
//  *                       enum: [CASH, CARD, UPI]
//  *                     amount:
//  *                       type: number
//  *               packageId:
//  *                 type: string
//  *                 format: uuid
//  *               referenceId:
//  *                 type: string
//  *     responses:
//  *       200:
//  *         description: Recharge applied, returns the new balances
//  *       400:
//  *         description: Card is not active (blocked/expired/lost)
//  *       409:
//  *         description: This referenceId was already processed
//  */
// cardRouter.post(
//   "/:id/recharge",
//   validateRequestBody(rechargeCardSchema),
//   rechargeCardHandler,
// );

// /**
//  * @openapi
//  * /cards/register-with-customer:
//  *   post:
//  *     summary: Register a new customer and their first card together, in one atomic step
//  *     tags: [Cards]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [name, phone, locationId, rfidUid]
//  *             properties:
//  *               name:
//  *                 type: string
//  *               phone:
//  *                 type: string
//  *               email:
//  *                 type: string
//  *               dob:
//  *                 type: string
//  *                 format: date
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *               rfidUid:
//  *                 type: string
//  *               expireDate:
//  *                 type: string
//  *                 format: date
//  *               initialMainAmount:
//  *                 type: number
//  *               initialBonusAmount:
//  *                 type: number
//  *               paymentMode:
//  *                 type: string
//  *                 enum: [CASH, CARD, UPI]
//  *               splits:
//  *                 type: array
//  *                 items:
//  *                   type: object
//  *                   properties:
//  *                     paymentMode:
//  *                       type: string
//  *                       enum: [CASH, CARD, UPI]
//  *                     amount:
//  *                       type: number
//  *     responses:
//  *       201:
//  *         description: Customer and card created together
//  *       409:
//  *         description: Phone number or RFID already registered
//  */
// cardRouter.post(
//   "/register-with-customer",
//   validateRequestBody(registerCustomerWithCardSchema),
//   registerCustomerWithCardHandler,
// );

// /**
//  * @openapi
//  * /cards/{id}/reset:
//  *   post:
//  *     summary: Detach a card from its customer and free it up for reassignment - tenant_super_admin or location_admin only. The old customer's record is soft-deleted (preserved for history, hidden from active lists), the card's balances are zeroed, and status becomes "unassigned" so it can be claimed again via customer registration.
//  *     tags: [Cards]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [reason]
//  *             properties:
//  *               reason:
//  *                 type: string
//  *                 enum: [customer_relocated, card_abandoned, customer_lost_card_permanently, other]
//  *               remarks:
//  *                 type: string
//  *               forceZeroBalance:
//  *                 type: boolean
//  *     responses:
//  *       200:
//  *         description: Card reset - now unassigned and awaiting a new customer
//  *       400:
//  *         description: Card has no customer, or has a balance and forceZeroBalance wasn't set
//  *       404:
//  *         description: Card not found
//  */
// cardRouter.post(
//   "/:id/reset",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(resetCardSchema),
//   resetCardHandler,
// );

// /**
//  * @openapi
//  * /cards/{id}/recycle:
//  *   post:
//  *     summary: Wipe a lost card's customer link and balance so it can be reused, WITHOUT touching the customer record - for the case where the customer already has a working replacement via reissue and is still active. tenant_super_admin or location_admin only.
//  *     tags: [Cards]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     requestBody:
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             properties:
//  *               remarks:
//  *                 type: string
//  *               forceZeroBalance:
//  *                 type: boolean
//  *     responses:
//  *       200:
//  *         description: Card recycled - now unassigned and ready for a new customer
//  *       400:
//  *         description: Card isn't currently marked lost, or has a balance and forceZeroBalance wasn't set
//  *       404:
//  *         description: Card not found
//  */
// cardRouter.post(
//   "/:id/recycle",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(recycleLostCardSchema),
//   recycleLostCardHandler,
// );

// /**
//  * @openapi
//  * /cards/{id}/archive:
//  *   post:
//  *     summary: Soft-delete a card that's already been recycled and has no further use - hides it from active views without breaking the reset/reissue history that references it. Only works on an unassigned card. tenant_super_admin or location_admin only.
//  *     tags: [Cards]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [reason]
//  *             properties:
//  *               reason:
//  *                 type: string
//  *     responses:
//  *       200:
//  *         description: Card archived
//  *       400:
//  *         description: Card isn't unassigned
//  *       404:
//  *         description: Card not found
//  */
// cardRouter.post(
//   "/:id/archive",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(archiveCardSchema),
//   archiveCardHandler,
// );

// /**
//  * @openapi
//  * /cards/transactions/{transactionId}/reverse:
//  *   post:
//  *     summary: Reverse exactly one transaction's balance effect - only works if it's still the card's most recent transaction (nothing, including gameplay, has happened since). tenant_super_admin or location_admin only.
//  *     tags: [Cards]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: transactionId
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [reason]
//  *             properties:
//  *               reason:
//  *                 type: string
//  *                 enum: [wrong_package, cashier_error, customer_changed_mind, duplicate_charge, other]
//  *               remarks:
//  *                 type: string
//  *     responses:
//  *       200:
//  *         description: Transaction reversed - balances restored to their exact pre-transaction state
//  *       400:
//  *         description: Already reversed, or a newer transaction/game session exists since this one
//  *       404:
//  *         description: Transaction not found
//  */
// cardRouter.post(
//   "/transactions/:transactionId/reverse",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(reverseTransactionSchema),
//   reverseTransactionHandler,
// );
// cardRouter.post(
//   "/:id/tickets",
//   validateRequestBody(addTicketsSchema),
//   addTicketsHandler,
// );

// cardRouter.get("/card-stock-status", getCardStockStatusHandler);

// /**
//  * @openapi
//  * /cards/lost:
//  *   get:
//  *     summary: List every card currently marked lost - who it belonged to, and what replaced it if already reissued. Powers the lost-card management page. location_admin sees only their own branch, tenant_super_admin sees every branch (or filters to one via locationId).
//  *     tags: [Cards]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: query
//  *         name: locationId
//  *         required: false
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *         description: tenant_super_admin only - filter to one branch
//  *     responses:
//  *       200:
//  *         description: Lost cards retrieved
//  */
// cardRouter.get(
//   "/lost",
//   authorize("tenant_super_admin", "location_admin"),
//   listLostCardsHandler,
// );

// /**
//  * @openapi
//  * /cards/reset-history:
//  *   get:
//  *     summary: View card reset history - location_admin sees only their own branch, tenant_super_admin sees every branch. tenant_super_admin or location_admin only.
//  *     tags: [Cards]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: query
//  *         name: cardId
//  *         required: false
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *         description: Optional - filter to one specific card's reset history
//  *     responses:
//  *       200:
//  *         description: Reset history retrieved
//  *       403:
//  *         description: Not authorized
//  */
// cardRouter.get(
//   "/reset-history",
//   authorize("tenant_super_admin", "location_admin"),
//   getCardResetHistoryHandler,
// );

// cardRouter.get(
//   "/branch-card-cache",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getBranchCardCacheHandler,
// );

// /**
//  * @openapi
//  * /cards/transactions/{transactionId}/edit-payment-mode:
//  *   post:
//  *     summary: Correct a mistakenly recorded payment mode (Cash tapped instead of UPI, etc). Does NOT reverse the transaction - the recharge/deduct itself stays exactly as it happened, only the tender is corrected. Split (MIXED) payments can't be edited here. Admin/manager only.
//  *     tags: [Cards]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: transactionId
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [newPaymentMode, reason]
//  *             properties:
//  *               newPaymentMode:
//  *                 type: string
//  *                 enum: [CASH, CARD, UPI]
//  *               reason:
//  *                 type: string
//  *     responses:
//  *       200:
//  *         description: Payment mode corrected
//  *       400:
//  *         description: Already reversed, already this mode, or a MIXED/split payment
//  *       404:
//  *         description: Transaction not found
//  */
// cardRouter.post(
//   "/transactions/:transactionId/edit-payment-mode",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(editPaymentModeSchema),
//   editPaymentModeHandler,
// );

// export default cardRouter;

import express from "express";
import {
  lookupCardByRfidHandler,
  issueCardHandler,
  reissueCardHandler,
  rechargeCardHandler,
  getTransactionHistoryHandler,
  registerCustomerWithCardHandler,
  resetCardHandler,
  recycleLostCardHandler,
  listLostCardsHandler,
  archiveCardHandler,
  reverseTransactionHandler,
  addTicketsHandler,
  getCardStockStatusHandler,
  getCardResetHistoryHandler,
  getBranchCardCacheHandler,
  editPaymentModeHandler,
} from "../../controllers/card.controller";
import { validateRequestBody } from "../../validators";
import {
  issueCardSchema,
  reissueCardSchema,
  registerCustomerWithCardSchema,
} from "../../dto/card.dto";
import {
  resetCardSchema,
  reverseTransactionSchema,
  recycleLostCardSchema,
  archiveCardSchema,
  editPaymentModeSchema,
} from "../../dto/cardReset.dto";
import { rechargeCardSchema } from "../../dto/wallet.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { addTicketsSchema } from "../../dto/ticket.dto";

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
 *         description: Card found, includes customer name, branch, and balances
 *         content:
 *           application/json:
 *             example:
 *               message: Card found successfully
 *               success: true
 *               data:
 *                 id: 71c4dc51-4211-4431-904f-9f611e318b69
 *                 customerId: 2d8f5b5b-6246-47be-b1a7-b63ee97f0e39
 *                 rfidUid: 31D53084
 *                 mainBalance: "753.00"
 *                 bonusBalance: "0.00"
 *                 ticketBalance: 40
 *                 status: active
 *                 expireDate: "2027-08-01"
 *                 lastPunchAt: "2026-08-02T14:08:23.000Z"
 *                 customerName: Priya Sharma
 *                 customerPhone: "9876543210"
 *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
 *                 locationName: Downtown Arcade
 *       404:
 *         description: No card registered for this RFID yet
 *         content:
 *           application/json:
 *             example:
 *               message: No card registered for this RFID yet
 *               success: false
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
 *         example: 71c4dc51-4211-4431-904f-9f611e318b69
 *     responses:
 *       200:
 *         description: List of transactions, newest first (max 50)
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
 *     summary: Replace a lost/damaged/stolen card - main balance, bonus balance, and ticket balance all carry over, old card is marked lost. Charges a reissue fee (defaults to the tenant's configured minimum via /tenant-settings/reissue-fee if feeAmount is omitted) and creates a permanent audit record in card_reissues, visible in the Lost Card Report.
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [oldCardId, newRfidUid, locationId, reason]
 *             properties:
 *               oldCardId:
 *                 type: string
 *                 format: uuid
 *                 example: 2f2eefde-2dcf-4e1a-b5d0-f4c3d0c71ae9
 *               newRfidUid:
 *                 type: string
 *                 example: 9E8D7C6B
 *               locationId:
 *                 type: string
 *                 format: uuid
 *                 description: The branch where the reissue is physically happening
 *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
 *               reason:
 *                 type: string
 *                 enum: [lost, damaged, stolen, other]
 *                 example: lost
 *               remarks:
 *                 type: string
 *                 example: Customer confirmed by phone the old card fell out of his pocket
 *               feeAmount:
 *                 type: number
 *                 description: Omit to use the tenant's configured minimum. Send 0 to explicitly waive the fee. Any other value must be at least the tenant's minimum.
 *                 example: 50
 *               paymentMode:
 *                 type: string
 *                 enum: [CASH, CARD, UPI]
 *                 description: Required if feeAmount (or the tenant default) is greater than 0, unless splits is provided instead
 *                 example: CASH
 *               splits:
 *                 type: array
 *                 description: Alternative to paymentMode - split the fee across multiple tenders. Must total exactly feeAmount.
 *                 items:
 *                   type: object
 *                   properties:
 *                     paymentMode:
 *                       type: string
 *                       enum: [CASH, CARD, UPI]
 *                     amount:
 *                       type: number
 *           example:
 *             oldCardId: 2f2eefde-2dcf-4e1a-b5d0-f4c3d0c71ae9
 *             newRfidUid: 9E8D7C6B
 *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
 *             reason: lost
 *             paymentMode: CASH
 *     responses:
 *       201:
 *         description: Card reissued, main/bonus/ticket balances carried over from the old card
 *         content:
 *           application/json:
 *             example:
 *               message: Card reissued successfully - balance carried over from the old card
 *               success: true
 *               data:
 *                 id: b7c6a5d4-1111-2222-3333-000000000044
 *                 customerId: 9a822fa2-2a7f-493c-9bbb-96b5c2654553
 *                 rfidUid: 9E8D7C6B
 *                 mainBalance: "0.00"
 *                 bonusBalance: "0.00"
 *                 ticketBalance: 0
 *                 status: active
 *                 expireDate: "2027-08-01"
 *                 lastPunchAt: null
 *                 customerName: Rohan Mehta
 *                 customerPhone: "9123456780"
 *                 locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
 *                 locationName: Downtown Arcade
 *       400:
 *         description: Card already lost, no customer on the card, fee below the tenant's minimum, split total mismatch, or paymentMode/splits missing when a fee is due
 *         content:
 *           application/json:
 *             example:
 *               message: Reissue fee cannot be less than ₹50 - waive it entirely (₹0) or charge at least the minimum.
 *               success: false
 *       404:
 *         description: Old card not found
 *       409:
 *         description: New RFID already registered to a card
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
 *             required: [locationId, amountMain]
 *             properties:
 *               locationId:
 *                 type: string
 *                 format: uuid
 *               amountMain:
 *                 type: number
 *               amountBonus:
 *                 type: number
 *               discountPct:
 *                 type: number
 *               paymentMode:
 *                 type: string
 *                 enum: [CASH, CARD, UPI]
 *               splits:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     paymentMode:
 *                       type: string
 *                       enum: [CASH, CARD, UPI]
 *                     amount:
 *                       type: number
 *               packageId:
 *                 type: string
 *                 format: uuid
 *               referenceId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Recharge applied, returns the new balances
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
 *               paymentMode:
 *                 type: string
 *                 enum: [CASH, CARD, UPI]
 *               splits:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     paymentMode:
 *                       type: string
 *                       enum: [CASH, CARD, UPI]
 *                     amount:
 *                       type: number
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

/**
 * @openapi
 * /cards/{id}/reset:
 *   post:
 *     summary: Detach a card from its customer and free it up for reassignment - tenant_super_admin or location_admin only. The old customer's record is soft-deleted (preserved for history, hidden from active lists), the card's balances are zeroed, and status becomes "unassigned" so it can be claimed again via customer registration.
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
 *             required: [reason]
 *             properties:
 *               reason:
 *                 type: string
 *                 enum: [customer_relocated, card_abandoned, customer_lost_card_permanently, other]
 *               remarks:
 *                 type: string
 *               forceZeroBalance:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Card reset - now unassigned and awaiting a new customer
 *       400:
 *         description: Card has no customer, or has a balance and forceZeroBalance wasn't set
 *       404:
 *         description: Card not found
 */
cardRouter.post(
  "/:id/reset",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(resetCardSchema),
  resetCardHandler,
);

/**
 * @openapi
 * /cards/{id}/recycle:
 *   post:
 *     summary: Wipe a lost card's customer link and balance so it can be reused, WITHOUT touching the customer record - for the case where the customer already has a working replacement via reissue and is still active. tenant_super_admin or location_admin only.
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
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               remarks:
 *                 type: string
 *               forceZeroBalance:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Card recycled - now unassigned and ready for a new customer
 *       400:
 *         description: Card isn't currently marked lost, or has a balance and forceZeroBalance wasn't set
 *       404:
 *         description: Card not found
 */
cardRouter.post(
  "/:id/recycle",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(recycleLostCardSchema),
  recycleLostCardHandler,
);

/**
 * @openapi
 * /cards/{id}/archive:
 *   post:
 *     summary: Soft-delete a card that's already been recycled and has no further use - hides it from active views without breaking the reset/reissue history that references it. Only works on an unassigned card. tenant_super_admin or location_admin only.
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
 *             required: [reason]
 *             properties:
 *               reason:
 *                 type: string
 *     responses:
 *       200:
 *         description: Card archived
 *       400:
 *         description: Card isn't unassigned
 *       404:
 *         description: Card not found
 */
cardRouter.post(
  "/:id/archive",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(archiveCardSchema),
  archiveCardHandler,
);

/**
 * @openapi
 * /cards/transactions/{transactionId}/reverse:
 *   post:
 *     summary: Reverse exactly one transaction's balance effect - only works if it's still the card's most recent transaction (nothing, including gameplay, has happened since). tenant_super_admin or location_admin only.
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: transactionId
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
 *             required: [reason]
 *             properties:
 *               reason:
 *                 type: string
 *                 enum: [wrong_package, cashier_error, customer_changed_mind, duplicate_charge, other]
 *               remarks:
 *                 type: string
 *     responses:
 *       200:
 *         description: Transaction reversed - balances restored to their exact pre-transaction state
 *       400:
 *         description: Already reversed, or a newer transaction/game session exists since this one
 *       404:
 *         description: Transaction not found
 */
cardRouter.post(
  "/transactions/:transactionId/reverse",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(reverseTransactionSchema),
  reverseTransactionHandler,
);
cardRouter.post(
  "/:id/tickets",
  validateRequestBody(addTicketsSchema),
  addTicketsHandler,
);

cardRouter.get("/card-stock-status", getCardStockStatusHandler);

/**
 * @openapi
 * /cards/lost:
 *   get:
 *     summary: List every card currently marked lost - who it belonged to, and what replaced it if already reissued. Powers the lost-card management page. location_admin sees only their own branch, tenant_super_admin sees every branch (or filters to one via locationId).
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: locationId
 *         required: false
 *         schema:
 *           type: string
 *           format: uuid
 *         description: tenant_super_admin only - filter to one branch
 *     responses:
 *       200:
 *         description: Lost cards retrieved
 */
cardRouter.get(
  "/lost",
  authorize("tenant_super_admin", "location_admin"),
  listLostCardsHandler,
);

/**
 * @openapi
 * /cards/reset-history:
 *   get:
 *     summary: View card reset history - location_admin sees only their own branch, tenant_super_admin sees every branch. tenant_super_admin or location_admin only.
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: cardId
 *         required: false
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Optional - filter to one specific card's reset history
 *     responses:
 *       200:
 *         description: Reset history retrieved
 *       403:
 *         description: Not authorized
 */
cardRouter.get(
  "/reset-history",
  authorize("tenant_super_admin", "location_admin"),
  getCardResetHistoryHandler,
);

cardRouter.get(
  "/branch-card-cache",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  getBranchCardCacheHandler,
);

/**
 * @openapi
 * /cards/transactions/{transactionId}/edit-payment-mode:
 *   post:
 *     summary: Correct a mistakenly recorded payment mode (Cash tapped instead of UPI, etc). Does NOT reverse the transaction - the recharge/deduct itself stays exactly as it happened, only the tender is corrected. Split (MIXED) payments can't be edited here. Cashier and above - the cashier who took the payment is usually the one who catches their own mistake.
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: transactionId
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
 *             required: [newPaymentMode, reason]
 *             properties:
 *               newPaymentMode:
 *                 type: string
 *                 enum: [CASH, CARD, UPI]
 *               reason:
 *                 type: string
 *     responses:
 *       200:
 *         description: Payment mode corrected
 *       400:
 *         description: Already reversed, already this mode, or a MIXED/split payment
 *       404:
 *         description: Transaction not found
 */
cardRouter.post(
  "/transactions/:transactionId/edit-payment-mode",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  validateRequestBody(editPaymentModeSchema),
  editPaymentModeHandler,
);

export default cardRouter;
