// // src/routes/v1/card.route.ts
// import express from "express";
// import {
//   lookupCardByRfidHandler,
//   issueCardHandler,
//   reissueCardHandler,
//   rechargeCardHandler,
//   getTransactionHistoryHandler,
//   registerCustomerWithCardHandler,
//   resetCardHandler,
//   reverseTransactionHandler,
// } from "../../controllers/card.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   issueCardSchema,
//   reissueCardSchema,
//   registerCustomerWithCardSchema,
//   // resetCardSchema, reverseTransactionSchema
// } from "../../dto/card.dto";
// // import {resetCardSchema, reverse}
// import {
//   resetCardSchema,
//   reverseTransactionSchema,
// } from "../../dto/cardReset.dto";
// import { rechargeCardSchema } from "../../dto/wallet.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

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
//  *         content:
//  *           application/json:
//  *             example:
//  *               message: Transaction history found successfully
//  *               success: true
//  *               data:
//  *                 - id: a1b2c3d4-1111-4444-8888-000000000001
//  *                   cardId: 71c4dc51-4211-4431-904f-9f611e318b69
//  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
//  *                   cashierId: null
//  *                   type: deduct
//  *                   amountMain: "50.00"
//  *                   amountBonus: "0.00"
//  *                   amountTickets: 0
//  *                   discountPct: "0.00"
//  *                   finalAmount: "50.00"
//  *                   paymentMode: null
//  *                   packageId: null
//  *                   referenceId: ABCDEF-1-confirm_play
//  *                   balanceAfterMain: "753.00"
//  *                   balanceAfterBonus: "0.00"
//  *                   balanceAfterTickets: 40
//  *                   createdAt: "2026-08-02T14:08:23.000Z"
//  *                 - id: a1b2c3d4-1111-4444-8888-000000000002
//  *                   cardId: 71c4dc51-4211-4431-904f-9f611e318b69
//  *                   locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
//  *                   cashierId: 9f611e31-1234-4431-904f-9f611e318b69
//  *                   type: recharge
//  *                   amountMain: "500.00"
//  *                   amountBonus: "50.00"
//  *                   amountTickets: 0
//  *                   discountPct: "0.00"
//  *                   finalAmount: "500.00"
//  *                   paymentMode: CASH
//  *                   packageId: null
//  *                   referenceId: a1b2c3d4-5678-90ab-cdef-1234567890ab
//  *                   balanceAfterMain: "803.00"
//  *                   balanceAfterBonus: "50.00"
//  *                   balanceAfterTickets: 40
//  *                   createdAt: "2026-08-01T18:50:51.000Z"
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
//  *                 example: 2d8f5b5b-6246-47be-b1a7-b63ee97f0e39
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
//  *               rfidUid:
//  *                 type: string
//  *                 example: A1B2C3D4
//  *               expireDate:
//  *                 type: string
//  *                 format: date
//  *                 example: "2027-08-10"
//  *               initialMainAmount:
//  *                 type: number
//  *                 example: 1000
//  *               initialBonusAmount:
//  *                 type: number
//  *                 example: 200
//  *           example:
//  *             customerId: 2d8f5b5b-6246-47be-b1a7-b63ee97f0e39
//  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
//  *             rfidUid: A1B2C3D4
//  *             initialMainAmount: 1000
//  *             initialBonusAmount: 200
//  *     responses:
//  *       201:
//  *         description: Card issued
//  *         content:
//  *           application/json:
//  *             example:
//  *               message: Card issued successfully
//  *               success: true
//  *               data:
//  *                 id: 9f2e5a10-4444-4444-8888-000000000099
//  *                 customerId: 2d8f5b5b-6246-47be-b1a7-b63ee97f0e39
//  *                 rfidUid: A1B2C3D4
//  *                 mainBalance: "1000.00"
//  *                 bonusBalance: "200.00"
//  *                 ticketBalance: 0
//  *                 status: active
//  *                 expireDate: "2027-08-10"
//  *                 lastPunchAt: null
//  *       409:
//  *         description: RFID already registered to a card
//  *         content:
//  *           application/json:
//  *             example:
//  *               message: RFID "A1B2C3D4" is already registered to a card
//  *               success: false
//  */
// cardRouter.post("/", validateRequestBody(issueCardSchema), issueCardHandler);

// /**
//  * @openapi
//  * /cards/reissue:
//  *   post:
//  *     summary: Replace a lost card - main balance, bonus balance, and ticket balance all carry over, old card is marked lost
//  *     tags: [Cards]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [oldCardId, newRfidUid, locationId]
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
//  *           example:
//  *             oldCardId: 2f2eefde-2dcf-4e1a-b5d0-f4c3d0c71ae9
//  *             newRfidUid: 9E8D7C6B
//  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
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
//  *         description: Card was already reported lost
//  *         content:
//  *           application/json:
//  *             example:
//  *               message: This card has already been reported lost
//  *               success: false
//  *       404:
//  *         description: Old card not found
//  *         content:
//  *           application/json:
//  *             example:
//  *               message: Card not found
//  *               success: false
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
//  *         example: 71c4dc51-4211-4431-904f-9f611e318b69
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [locationId, amountMain, paymentMode]
//  *             properties:
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
//  *               amountMain:
//  *                 type: number
//  *                 example: 500
//  *               amountBonus:
//  *                 type: number
//  *                 example: 50
//  *               discountPct:
//  *                 type: number
//  *                 example: 0
//  *               paymentMode:
//  *                 type: string
//  *                 enum: [CASH, CARD, UPI]
//  *                 example: CASH
//  *               packageId:
//  *                 type: string
//  *                 format: uuid
//  *               referenceId:
//  *                 type: string
//  *                 description: Optional - pass your own to make a retry safely idempotent
//  *                 example: pos-terminal-2-txn-00417
//  *           example:
//  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
//  *             amountMain: 500
//  *             amountBonus: 50
//  *             discountPct: 0
//  *             paymentMode: CASH
//  *     responses:
//  *       200:
//  *         description: Recharge applied, returns the new balances
//  *         content:
//  *           application/json:
//  *             example:
//  *               message: Card recharged successfully
//  *               success: true
//  *               data:
//  *                 transactionId: a1b2c3d4-1111-4444-8888-000000000003
//  *                 finalAmount: "500.00"
//  *                 newMainBalance: "1253.00"
//  *                 newBonusBalance: "50.00"
//  *       400:
//  *         description: Card is not active (blocked/expired/lost)
//  *         content:
//  *           application/json:
//  *             example:
//  *               message: Card is lost, cannot recharge
//  *               success: false
//  *       409:
//  *         description: This referenceId was already processed
//  *         content:
//  *           application/json:
//  *             example:
//  *               message: Transaction "pos-terminal-2-txn-00417" was already processed - not applying it twice
//  *               success: false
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
//  *                 example: Ananya Rao
//  *               phone:
//  *                 type: string
//  *                 example: "9988776655"
//  *               email:
//  *                 type: string
//  *                 example: ananya.rao@example.com
//  *               dob:
//  *                 type: string
//  *                 format: date
//  *                 example: "1998-04-12"
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *                 example: 5f9786dd-45d8-44dc-93e4-da6318c47529
//  *               rfidUid:
//  *                 type: string
//  *                 example: F00DBABE
//  *               expireDate:
//  *                 type: string
//  *                 format: date
//  *                 example: "2027-08-10"
//  *               initialMainAmount:
//  *                 type: number
//  *                 example: 2000
//  *               initialBonusAmount:
//  *                 type: number
//  *                 example: 500
//  *           example:
//  *             name: Ananya Rao
//  *             phone: "9988776655"
//  *             locationId: 5f9786dd-45d8-44dc-93e4-da6318c47529
//  *             rfidUid: F00DBABE
//  *             initialMainAmount: 2000
//  *             initialBonusAmount: 500
//  *     responses:
//  *       201:
//  *         description: Customer and card created together
//  *         content:
//  *           application/json:
//  *             example:
//  *               message: Customer and card registered successfully
//  *               success: true
//  *               data:
//  *                 customer:
//  *                   id: 6a03918e-d8c7-4de0-a398-be82d0b45c80
//  *                   name: Ananya Rao
//  *                   phone: "9988776655"
//  *                 card:
//  *                   id: 8e5f158f-1adb-4182-9908-a8f8d8133f8b
//  *                   customerId: 6a03918e-d8c7-4de0-a398-be82d0b45c80
//  *                   rfidUid: F00DBABE
//  *                   mainBalance: "2000.00"
//  *                   bonusBalance: "500.00"
//  *                   ticketBalance: 0
//  *                   status: active
//  *                   expireDate: "2027-08-10"
//  *                   lastPunchAt: null
//  *       409:
//  *         description: Phone number or RFID already registered
//  *         content:
//  *           application/json:
//  *             example:
//  *               message: RFID "F00DBABE" is already registered to a card
//  *               success: false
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
//  *                 example: Customer confirmed by phone they're moving abroad permanently
//  *               forceZeroBalance:
//  *                 type: boolean
//  *                 description: Required true if the card still has a positive balance - a deliberate second confirmation before zeroing real money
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
//  *                 example: Customer wanted the 2000 package, cashier selected 1000 by mistake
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

// export default cardRouter;

// src/routes/v1/card.route.ts
import express from "express";
import {
  lookupCardByRfidHandler,
  issueCardHandler,
  reissueCardHandler,
  rechargeCardHandler,
  getTransactionHistoryHandler,
  registerCustomerWithCardHandler,
  resetCardHandler,
  reverseTransactionHandler,
  addTicketsHandler,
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

export default cardRouter;
