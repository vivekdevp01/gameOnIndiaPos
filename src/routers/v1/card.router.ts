// // import express from "express";
// // import {
// //   lookupCardByRfidHandler,
// //   searchCardsForPosHandler,
// //   mergeCardsHandler,
// //   issueCardHandler,
// //   reissueCardHandler,
// //   rechargeCardHandler,
// //   getTransactionHistoryHandler,
// //   registerCustomerWithCardHandler,
// //   migrateLegacyCustomerHandler,
// //   resetCardHandler,
// //   recycleLostCardHandler,
// //   listLostCardsHandler,
// //   archiveCardHandler,
// //   reverseTransactionHandler,
// //   reverseTransactionCascadeHandler,
// //   addTicketsHandler,
// //   getCardStockStatusHandler,
// //   getCardResetHistoryHandler,
// //   getBranchCardCacheHandler,
// //   editPaymentModeHandler,
// //   resetPartyCardHandler,
// //   updateGameCardEntitlementsHandler,
// //   issueGameCardHandler,
// //   getGameCardUsageReportHandler,
// //   getCardsForPackageHandler,
// //   listGameCardsHandler,
// //   decommissionGameCardHandler,
// //   unblockCardHandler,
// //   blockCardHandler,
// //   getCardsByPartyLabelHandler,
// //   voidPartyCardAssignmentHandler,
// //   getRecentPartyLabelsHandler,
// //   getGameReportHandler,
// //   getCardGameSummaryHandler,
// // } from "../../controllers/card.controller";
// // // NEW - live per-game tap history (drill-down behind the Game Report)
// // import { getGamePlaysHandler } from "../../controllers/gamePlays.controller";
// // // NEW - fix a sale whose card was RESET before the sale was reversed
// // // (Reset History tab -> "Fix sale"). Card balance is never touched.
// // import {
// //   reverseSaleAfterResetHandler,
// //   listReversibleSalesForResetHandler,
// // } from "../../controllers/orphanSaleReversal.controller";
// // import { validateRequestBody } from "../../validators";
// // import {
// //   issueCardSchema,
// //   reissueCardSchema,
// //   registerCustomerWithCardSchema,
// //   resetPartyCardSchema,
// //   updateGameCardEntitlementsSchema,
// //   issueGameCardSchema,
// //   blockCardSchema,
// //   mergeCardsSchema,
// // } from "../../dto/card.dto";
// // import { migrateLegacyCustomerSchema } from "../../dto/migrateCustomer.dto";
// // import {
// //   resetCardSchema,
// //   reverseTransactionSchema,
// //   recycleLostCardSchema,
// //   archiveCardSchema,
// //   editPaymentModeSchema,
// // } from "../../dto/cardReset.dto";
// // import { rechargeCardSchema } from "../../dto/wallet.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";
// // // NEW - Super Admin can switch money / game reversals and card reset on or off per role.
// // import { requirePermission } from "../../middlewares/requirePermission.middleware";
// // import { requireReversalPermission } from "../../middlewares/requireReversalPermission.middleware";
// // import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";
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
// //  *       404:
// //  *         description: No card registered for this RFID yet
// //  */
// // cardRouter.get("/rfid/:rfidUid", lookupCardByRfidHandler);

// // /**
// //  * @openapi
// //  * /cards/search-for-pos:
// //  *   get:
// //  *     summary: Fast search for the POS "Find a customer" (F2) flow and the reissue flow - find a customer/card by name, phone, or (partial) card number WITHOUT needing to tap the physical card. This is the fix for reissue's chicken-and-egg problem - a lost card can't be tapped, so this is how the cashier finds the right customer/card instead. Each matching CARD is its own row (not one row per customer), so a customer with several cards shows as several rows for the UI to render as a picker.
// //  *     tags: [Cards]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: query
// //  *         name: q
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *         description: Customer name, phone, or RFID/card number - prefix-matched for index use, so type the start of the value (not the middle).
// //  *     responses:
// //  *       200:
// //  *         description: Up to 8 best-matching cards, newest-active first. Empty array if nothing matches or query is too short.
// //  */
// // cardRouter.get("/search-for-pos", searchCardsForPosHandler);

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
// //  *     responses:
// //  *       200:
// //  *         description: List of transactions, newest first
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
// //  *     summary: Replace a lost/damaged/stolen card - balances carry over, old card is marked lost.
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
// //  *               newRfidUid:
// //  *                 type: string
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               reason:
// //  *                 type: string
// //  *                 enum: [lost, damaged, stolen, other]
// //  *               remarks:
// //  *                 type: string
// //  *               feeAmount:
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
// //  *         description: Card reissued, balances carried over from the old card
// //  *       400:
// //  *         description: Card already lost, no customer on the card, fee below minimum, split mismatch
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
// //  * /cards/migrate-legacy:
// //  *   post:
// //  *     summary: Onboard a customer from the old, separate software system - cashier manually enters the balance/bonus/tickets shown on that other system's screen, taps a new blank card, and this creates the customer + card with that starting balance via a dedicated "migration_credit" transaction. Never counted as revenue in any report - deliberately a distinct transaction type from "recharge".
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
// //  *               legacyMainBalance:
// //  *                 type: number
// //  *                 default: 0
// //  *               legacyBonusBalance:
// //  *                 type: number
// //  *                 default: 0
// //  *               legacyTicketBalance:
// //  *                 type: integer
// //  *                 default: 0
// //  *               legacyReference:
// //  *                 type: string
// //  *                 description: Optional - old card number or ID from the legacy system, for audit trail
// //  *               remarks:
// //  *                 type: string
// //  *     responses:
// //  *       201:
// //  *         description: Customer and card created with the migrated starting balance
// //  *       409:
// //  *         description: RFID already registered to a card
// //  */
// // cardRouter.post(
// //   "/migrate-legacy",
// //   validateRequestBody(migrateLegacyCustomerSchema),
// //   migrateLegacyCustomerHandler,
// // );

// // /**
// //  * @openapi
// //  * /cards/{id}/reset:
// //  *   post:
// //  *     summary: Detach a card from its customer and free it up for reassignment - tenant_super_admin or location_admin only.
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
// //   requirePermission("cards.reset"),
// //   validateRequestBody(resetCardSchema),
// //   resetCardHandler,
// // );

// // /**
// //  * @openapi
// //  * /cards/{id}/recycle:
// //  *   post:
// //  *     summary: Wipe a lost card's customer link and balance so it can be reused, WITHOUT touching the customer record - tenant_super_admin or location_admin only.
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
// //   requirePermission("cards.reset"),
// //   validateRequestBody(recycleLostCardSchema),
// //   recycleLostCardHandler,
// // );

// // /**
// //  * @openapi
// //  * /cards/{id}/archive:
// //  *   post:
// //  *     summary: Soft-delete a card that's already been recycled and has no further use - tenant_super_admin or location_admin only.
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
// //  *     summary: Reverse exactly one transaction's balance effect - only works if it's still the card's most recent transaction. tenant_super_admin or location_admin only.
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
// //   requireReversalPermission(),
// //   validateRequestBody(reverseTransactionSchema),
// //   reverseTransactionHandler,
// // );

// // /**
// //  * @openapi
// //  * /cards/transactions/{transactionId}/reverse-today:
// //  *   post:
// //  *     summary: Reverse ANY of a card's transactions from today - not just the single most recent one. Everything on the card AFTER the target, today, is cascaded-reversed too (newest first) so the running balance stays correct. Refuses anything from an earlier day outright. tenant_super_admin or location_admin only - same tier as the plain reverse above.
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
// //  *         description: Target transaction (and everything after it today) reversed
// //  *       400:
// //  *         description: Already reversed, a reversal entry itself, from an earlier day, or would push a balance below zero
// //  *       404:
// //  *         description: Transaction not found
// //  */
// // cardRouter.post(
// //   "/transactions/:transactionId/reverse-today",
// //   authorize("tenant_super_admin", "location_admin"),
// //   requireReversalPermission(),
// //   validateRequestBody(reverseTransactionSchema),
// //   reverseTransactionCascadeHandler,
// // );
// // cardRouter.post(
// //   "/:id/tickets",
// //   validateRequestBody(addTicketsSchema),
// //   auditMoney({
// //     entityType: "money.tickets",
// //     action: "update",
// //     describe: ({ req, body }) => ({
// //       summary: `Added ${body.amountTickets} tickets to a card (${body.reason})`,
// //       amount: null,
// //       reason: [body.reason, body.remarks].filter(Boolean).join(" - ") || null,
// //       locationId: body.locationId,
// //       entityId: String(req.params.id),
// //       extra: { tickets: body.amountTickets, cardId: String(req.params.id) },
// //     }),
// //   }),
// //   addTicketsHandler,
// // );

// // cardRouter.get("/card-stock-status", getCardStockStatusHandler);

// // /**
// //  * @openapi
// //  * /cards/lost:
// //  *   get:
// //  *     summary: List every card currently marked lost - who it belonged to, and what replaced it if already reissued.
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
// //  *     summary: View card reset history - location_admin sees only their own branch, tenant_super_admin sees every branch.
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

// // // NEW - which of today's recharges did this card reset wipe the
// // // balance of? Read-only list that powers the "Fix sale" button.
// // cardRouter.get(
// //   "/reset-history/:resetLogId/reversible-sales",
// //   authorize("tenant_super_admin", "location_admin"),
// //   listReversibleSalesForResetHandler,
// // );

// // // NEW - reverse such a sale WITHOUT touching the card (its balance was
// // // already wiped by the reset). The cash-drawer entry is reversed by the
// // // existing wallet-transaction hook, same as a normal reversal. Admin
// // // tier only, today only.
// // cardRouter.post(
// //   "/transactions/:transactionId/reverse-after-reset",
// //   authorize("tenant_super_admin", "location_admin"),
// //   requireReversalPermission(),
// //   validateRequestBody(reverseTransactionSchema),
// //   reverseSaleAfterResetHandler,
// // );

// // cardRouter.get(
// //   "/branch-card-cache",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getBranchCardCacheHandler,
// // );

// // /**
// //  * @openapi
// //  * /cards/transactions/{transactionId}/edit-payment-mode:
// //  *   post:
// //  *     summary: Correct a mistakenly recorded payment mode (Cash tapped instead of UPI, etc). Does NOT reverse the transaction. Cashier and above.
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
// //  *             required: [newPaymentMode, reason]
// //  *             properties:
// //  *               newPaymentMode:
// //  *                 type: string
// //  *                 enum: [CASH, CARD, UPI]
// //  *               reason:
// //  *                 type: string
// //  *     responses:
// //  *       200:
// //  *         description: Payment mode corrected
// //  *       400:
// //  *         description: Already reversed, already this mode, or a MIXED/split payment
// //  *       404:
// //  *         description: Transaction not found
// //  */
// // cardRouter.post(
// //   "/transactions/:transactionId/edit-payment-mode",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   validateRequestBody(editPaymentModeSchema),
// //   editPaymentModeHandler,
// // );
// // cardRouter.post(
// //   "/game-card",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(issueGameCardSchema),
// //   issueGameCardHandler,
// // );

// // cardRouter.patch(
// //   "/:id/game-entitlements",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(updateGameCardEntitlementsSchema),
// //   updateGameCardEntitlementsHandler,
// // );

// // cardRouter.post(
// //   "/:id/reset-party",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(resetPartyCardSchema),
// //   resetPartyCardHandler,
// // );
// // cardRouter.get(
// //   "/game-card-usage-report",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getGameCardUsageReportHandler,
// // );
// // cardRouter.get(
// //   "/package/:packageId/cards",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getCardsForPackageHandler,
// // );
// // cardRouter.get(
// //   "/game-cards",
// //   authorize("tenant_super_admin", "location_admin"),
// //   listGameCardsHandler,
// // );
// // cardRouter.post(
// //   "/:id/block",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(blockCardSchema),
// //   blockCardHandler,
// // );
// // cardRouter.post(
// //   "/:id/unblock",
// //   authorize("tenant_super_admin", "location_admin"),
// //   unblockCardHandler,
// // );
// // cardRouter.post(
// //   "/:id/decommission",
// //   authorize("tenant_super_admin", "location_admin"),
// //   decommissionGameCardHandler,
// // );
// // cardRouter.get(
// //   "/party-cards-by-label",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getCardsByPartyLabelHandler,
// // );
// // cardRouter.post(
// //   "/party-assignments/:assignmentId/void",
// //   authorize("tenant_super_admin", "location_admin"),
// //   auditMoney({
// //     entityType: "money.party_void",
// //     action: "update",
// //     describe: ({ req, body }) => ({
// //       summary: "Voided a party card assignment",
// //       reason: body.reason || body.remarks || null,
// //       entityId: String(req.params.assignmentId),
// //     }),
// //   }),
// //   voidPartyCardAssignmentHandler,
// // );
// // cardRouter.get(
// //   "/party-labels/recent",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getRecentPartyLabelsHandler,
// // );
// // // NEW - cashier can now see the Game Report too (one of the three
// // // reports they're meant to have access to - Reports.jsx's own
// // // CASHIER_ALLOWED_SECTIONS is what narrows the Reports PAGE down to
// // // just these three; this is what actually lets the request through
// // // at the API layer, which the page gating alone doesn't do).
// // cardRouter.get(
// //   "/reports/games",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getGameReportHandler,
// // );
// // cardRouter.get(
// //   "/reports/games/:deviceId/plays",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getGamePlaysHandler,
// // );
// // cardRouter.get(
// //   "/:id/game-summary",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getCardGameSummaryHandler,
// // );

// // /**
// //  * @openapi
// //  * /cards/merge:
// //  *   post:
// //  *     summary: Merge several of one customer's cards onto a single surviving card - every balance (main/bonus/tickets/play-time) moves onto targetCardId, and every sourceCardId is detached from the customer, zeroed, and marked unassigned (so it no longer shows as an active card anywhere in the app). tenant_super_admin or location_admin only - this moves real balance and permanently retires cards, same admin-only tier as Reset/Reverse-last-sale.
// //  *     tags: [Cards]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [targetCardId, sourceCardIds]
// //  *             properties:
// //  *               targetCardId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               sourceCardIds:
// //  *                 type: array
// //  *                 items:
// //  *                   type: string
// //  *                   format: uuid
// //  *               remarks:
// //  *                 type: string
// //  *     responses:
// //  *       200:
// //  *         description: Cards merged - the surviving card's new combined balances are returned
// //  *       400:
// //  *         description: Target/source not active, cards belong to different customers, or a source card is already unassigned
// //  *       404:
// //  *         description: Target or a source card not found
// //  */
// // cardRouter.post(
// //   "/merge",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(mergeCardsSchema),
// //   auditMoney({
// //     entityType: "money.merge",
// //     action: "update",
// //     describe: ({ body }) => ({
// //       summary: `Merged ${(body.sourceCardIds || []).length} card(s) into one card`,
// //       reason: body.remarks || null,
// //       entityId: body.targetCardId,
// //       extra: {
// //         targetCardId: body.targetCardId,
// //         sourceCardIds: body.sourceCardIds,
// //       },
// //     }),
// //   }),
// //   mergeCardsHandler,
// // );

// // export default cardRouter;

// // // import express from "express";
// // // import {
// // //   lookupCardByRfidHandler,
// // //   searchCardsForPosHandler,
// // //   mergeCardsHandler,
// // //   issueCardHandler,
// // //   reissueCardHandler,
// // //   rechargeCardHandler,
// // //   getTransactionHistoryHandler,
// // //   registerCustomerWithCardHandler,
// // //   migrateLegacyCustomerHandler,
// // //   resetCardHandler,
// // //   recycleLostCardHandler,
// // //   listLostCardsHandler,
// // //   archiveCardHandler,
// // //   reverseTransactionHandler,
// // //   reverseTransactionCascadeHandler,
// // //   addTicketsHandler,
// // //   getCardStockStatusHandler,
// // //   getCardResetHistoryHandler,
// // //   getBranchCardCacheHandler,
// // //   editPaymentModeHandler,
// // //   resetPartyCardHandler,
// // //   updateGameCardEntitlementsHandler,
// // //   issueGameCardHandler,
// // //   getGameCardUsageReportHandler,
// // //   getCardsForPackageHandler,
// // //   listGameCardsHandler,
// // //   decommissionGameCardHandler,
// // //   unblockCardHandler,
// // //   blockCardHandler,
// // //   getCardsByPartyLabelHandler,
// // //   voidPartyCardAssignmentHandler,
// // //   getRecentPartyLabelsHandler,
// // //   getGameReportHandler,
// // //   getCardGameSummaryHandler,
// // // } from "../../controllers/card.controller";
// // // // NEW - live per-game tap history (drill-down behind the Game Report)
// // // import { getGamePlaysHandler } from "../../controllers/gamePlays.controller";
// // // // NEW - fix a sale whose card was RESET before the sale was reversed
// // // // (Reset History tab -> "Fix sale"). Card balance is never touched.
// // // import {
// // //   reverseSaleAfterResetHandler,
// // //   listReversibleSalesForResetHandler,
// // // } from "../../controllers/orphanSaleReversal.controller";
// // // import { validateRequestBody } from "../../validators";
// // // import {
// // //   issueCardSchema,
// // //   reissueCardSchema,
// // //   registerCustomerWithCardSchema,
// // //   resetPartyCardSchema,
// // //   updateGameCardEntitlementsSchema,
// // //   issueGameCardSchema,
// // //   blockCardSchema,
// // //   mergeCardsSchema,
// // // } from "../../dto/card.dto";
// // // import { migrateLegacyCustomerSchema } from "../../dto/migrateCustomer.dto";
// // // import {
// // //   resetCardSchema,
// // //   reverseTransactionSchema,
// // //   recycleLostCardSchema,
// // //   archiveCardSchema,
// // //   editPaymentModeSchema,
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
// // //  *       404:
// // //  *         description: No card registered for this RFID yet
// // //  */
// // // cardRouter.get("/rfid/:rfidUid", lookupCardByRfidHandler);

// // // /**
// // //  * @openapi
// // //  * /cards/search-for-pos:
// // //  *   get:
// // //  *     summary: Fast search for the POS "Find a customer" (F2) flow and the reissue flow - find a customer/card by name, phone, or (partial) card number WITHOUT needing to tap the physical card. This is the fix for reissue's chicken-and-egg problem - a lost card can't be tapped, so this is how the cashier finds the right customer/card instead. Each matching CARD is its own row (not one row per customer), so a customer with several cards shows as several rows for the UI to render as a picker.
// // //  *     tags: [Cards]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: query
// // //  *         name: q
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *         description: Customer name, phone, or RFID/card number - prefix-matched for index use, so type the start of the value (not the middle).
// // //  *     responses:
// // //  *       200:
// // //  *         description: Up to 8 best-matching cards, newest-active first. Empty array if nothing matches or query is too short.
// // //  */
// // // cardRouter.get("/search-for-pos", searchCardsForPosHandler);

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
// // //  *     responses:
// // //  *       200:
// // //  *         description: List of transactions, newest first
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
// // //  *     summary: Replace a lost/damaged/stolen card - balances carry over, old card is marked lost.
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
// // //  *               newRfidUid:
// // //  *                 type: string
// // //  *               locationId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               reason:
// // //  *                 type: string
// // //  *                 enum: [lost, damaged, stolen, other]
// // //  *               remarks:
// // //  *                 type: string
// // //  *               feeAmount:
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
// // //  *         description: Card reissued, balances carried over from the old card
// // //  *       400:
// // //  *         description: Card already lost, no customer on the card, fee below minimum, split mismatch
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
// // //  * /cards/migrate-legacy:
// // //  *   post:
// // //  *     summary: Onboard a customer from the old, separate software system - cashier manually enters the balance/bonus/tickets shown on that other system's screen, taps a new blank card, and this creates the customer + card with that starting balance via a dedicated "migration_credit" transaction. Never counted as revenue in any report - deliberately a distinct transaction type from "recharge".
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
// // //  *               legacyMainBalance:
// // //  *                 type: number
// // //  *                 default: 0
// // //  *               legacyBonusBalance:
// // //  *                 type: number
// // //  *                 default: 0
// // //  *               legacyTicketBalance:
// // //  *                 type: integer
// // //  *                 default: 0
// // //  *               legacyReference:
// // //  *                 type: string
// // //  *                 description: Optional - old card number or ID from the legacy system, for audit trail
// // //  *               remarks:
// // //  *                 type: string
// // //  *     responses:
// // //  *       201:
// // //  *         description: Customer and card created with the migrated starting balance
// // //  *       409:
// // //  *         description: RFID already registered to a card
// // //  */
// // // cardRouter.post(
// // //   "/migrate-legacy",
// // //   validateRequestBody(migrateLegacyCustomerSchema),
// // //   migrateLegacyCustomerHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /cards/{id}/reset:
// // //  *   post:
// // //  *     summary: Detach a card from its customer and free it up for reassignment - tenant_super_admin or location_admin only.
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
// // //  *     summary: Wipe a lost card's customer link and balance so it can be reused, WITHOUT touching the customer record - tenant_super_admin or location_admin only.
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
// // //  *     summary: Soft-delete a card that's already been recycled and has no further use - tenant_super_admin or location_admin only.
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
// // //  *     summary: Reverse exactly one transaction's balance effect - only works if it's still the card's most recent transaction. tenant_super_admin or location_admin only.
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

// // // /**
// // //  * @openapi
// // //  * /cards/transactions/{transactionId}/reverse-today:
// // //  *   post:
// // //  *     summary: Reverse ANY of a card's transactions from today - not just the single most recent one. Everything on the card AFTER the target, today, is cascaded-reversed too (newest first) so the running balance stays correct. Refuses anything from an earlier day outright. tenant_super_admin or location_admin only - same tier as the plain reverse above.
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
// // //  *         description: Target transaction (and everything after it today) reversed
// // //  *       400:
// // //  *         description: Already reversed, a reversal entry itself, from an earlier day, or would push a balance below zero
// // //  *       404:
// // //  *         description: Transaction not found
// // //  */
// // // cardRouter.post(
// // //   "/transactions/:transactionId/reverse-today",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(reverseTransactionSchema),
// // //   reverseTransactionCascadeHandler,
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
// // //  *     summary: List every card currently marked lost - who it belonged to, and what replaced it if already reissued.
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
// // //  *     summary: View card reset history - location_admin sees only their own branch, tenant_super_admin sees every branch.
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

// // // // NEW - which of today's recharges did this card reset wipe the
// // // // balance of? Read-only list that powers the "Fix sale" button.
// // // cardRouter.get(
// // //   "/reset-history/:resetLogId/reversible-sales",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   listReversibleSalesForResetHandler,
// // // );

// // // // NEW - reverse such a sale WITHOUT touching the card (its balance was
// // // // already wiped by the reset). The cash-drawer entry is reversed by the
// // // // existing wallet-transaction hook, same as a normal reversal. Admin
// // // // tier only, today only.
// // // cardRouter.post(
// // //   "/transactions/:transactionId/reverse-after-reset",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(reverseTransactionSchema),
// // //   reverseSaleAfterResetHandler,
// // // );

// // // cardRouter.get(
// // //   "/branch-card-cache",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   getBranchCardCacheHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /cards/transactions/{transactionId}/edit-payment-mode:
// // //  *   post:
// // //  *     summary: Correct a mistakenly recorded payment mode (Cash tapped instead of UPI, etc). Does NOT reverse the transaction. Cashier and above.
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
// // //  *             required: [newPaymentMode, reason]
// // //  *             properties:
// // //  *               newPaymentMode:
// // //  *                 type: string
// // //  *                 enum: [CASH, CARD, UPI]
// // //  *               reason:
// // //  *                 type: string
// // //  *     responses:
// // //  *       200:
// // //  *         description: Payment mode corrected
// // //  *       400:
// // //  *         description: Already reversed, already this mode, or a MIXED/split payment
// // //  *       404:
// // //  *         description: Transaction not found
// // //  */
// // // cardRouter.post(
// // //   "/transactions/:transactionId/edit-payment-mode",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   validateRequestBody(editPaymentModeSchema),
// // //   editPaymentModeHandler,
// // // );
// // // cardRouter.post(
// // //   "/game-card",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(issueGameCardSchema),
// // //   issueGameCardHandler,
// // // );

// // // cardRouter.patch(
// // //   "/:id/game-entitlements",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(updateGameCardEntitlementsSchema),
// // //   updateGameCardEntitlementsHandler,
// // // );

// // // cardRouter.post(
// // //   "/:id/reset-party",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(resetPartyCardSchema),
// // //   resetPartyCardHandler,
// // // );
// // // cardRouter.get(
// // //   "/game-card-usage-report",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getGameCardUsageReportHandler,
// // // );
// // // cardRouter.get(
// // //   "/package/:packageId/cards",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getCardsForPackageHandler,
// // // );
// // // cardRouter.get(
// // //   "/game-cards",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   listGameCardsHandler,
// // // );
// // // cardRouter.post(
// // //   "/:id/block",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(blockCardSchema),
// // //   blockCardHandler,
// // // );
// // // cardRouter.post(
// // //   "/:id/unblock",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   unblockCardHandler,
// // // );
// // // cardRouter.post(
// // //   "/:id/decommission",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   decommissionGameCardHandler,
// // // );
// // // cardRouter.get(
// // //   "/party-cards-by-label",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   getCardsByPartyLabelHandler,
// // // );
// // // cardRouter.post(
// // //   "/party-assignments/:assignmentId/void",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   voidPartyCardAssignmentHandler,
// // // );
// // // cardRouter.get(
// // //   "/party-labels/recent",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   getRecentPartyLabelsHandler,
// // // );
// // // // NEW - cashier can now see the Game Report too (one of the three
// // // // reports they're meant to have access to - Reports.jsx's own
// // // // CASHIER_ALLOWED_SECTIONS is what narrows the Reports PAGE down to
// // // // just these three; this is what actually lets the request through
// // // // at the API layer, which the page gating alone doesn't do).
// // // cardRouter.get(
// // //   "/reports/games",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   getGameReportHandler,
// // // );
// // // cardRouter.get(
// // //   "/reports/games/:deviceId/plays",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   getGamePlaysHandler,
// // // );
// // // cardRouter.get(
// // //   "/:id/game-summary",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   getCardGameSummaryHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /cards/merge:
// // //  *   post:
// // //  *     summary: Merge several of one customer's cards onto a single surviving card - every balance (main/bonus/tickets/play-time) moves onto targetCardId, and every sourceCardId is detached from the customer, zeroed, and marked unassigned (so it no longer shows as an active card anywhere in the app). tenant_super_admin or location_admin only - this moves real balance and permanently retires cards, same admin-only tier as Reset/Reverse-last-sale.
// // //  *     tags: [Cards]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [targetCardId, sourceCardIds]
// // //  *             properties:
// // //  *               targetCardId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               sourceCardIds:
// // //  *                 type: array
// // //  *                 items:
// // //  *                   type: string
// // //  *                   format: uuid
// // //  *               remarks:
// // //  *                 type: string
// // //  *     responses:
// // //  *       200:
// // //  *         description: Cards merged - the surviving card's new combined balances are returned
// // //  *       400:
// // //  *         description: Target/source not active, cards belong to different customers, or a source card is already unassigned
// // //  *       404:
// // //  *         description: Target or a source card not found
// // //  */
// // // cardRouter.post(
// // //   "/merge",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(mergeCardsSchema),
// // //   mergeCardsHandler,
// // // );

// // // export default cardRouter;
// // import express from "express";
// // import {
// //   lookupCardByRfidHandler,
// //   searchCardsForPosHandler,
// //   mergeCardsHandler,
// //   issueCardHandler,
// //   reissueCardHandler,
// //   rechargeCardHandler,
// //   getTransactionHistoryHandler,
// //   registerCustomerWithCardHandler,
// //   migrateLegacyCustomerHandler,
// //   resetCardHandler,
// //   recycleLostCardHandler,
// //   listLostCardsHandler,
// //   archiveCardHandler,
// //   reverseTransactionHandler,
// //   reverseTransactionCascadeHandler,
// //   addTicketsHandler,
// //   getCardStockStatusHandler,
// //   getCardResetHistoryHandler,
// //   getBranchCardCacheHandler,
// //   editPaymentModeHandler,
// //   resetPartyCardHandler,
// //   updateGameCardEntitlementsHandler,
// //   issueGameCardHandler,
// //   getGameCardUsageReportHandler,
// //   getCardsForPackageHandler,
// //   listGameCardsHandler,
// //   decommissionGameCardHandler,
// //   unblockCardHandler,
// //   blockCardHandler,
// //   getCardsByPartyLabelHandler,
// //   voidPartyCardAssignmentHandler,
// //   getRecentPartyLabelsHandler,
// //   getGameReportHandler,
// //   getCardGameSummaryHandler,
// // } from "../../controllers/card.controller";
// // // NEW - live per-game tap history (drill-down behind the Game Report)
// // import { getGamePlaysHandler } from "../../controllers/gamePlays.controller";
// // // NEW - fix a sale whose card was RESET before the sale was reversed
// // // (Reset History tab -> "Fix sale"). Card balance is never touched.
// // import {
// //   reverseSaleAfterResetHandler,
// //   listReversibleSalesForResetHandler,
// // } from "../../controllers/orphanSaleReversal.controller";
// // import { validateRequestBody } from "../../validators";
// // import {
// //   issueCardSchema,
// //   reissueCardSchema,
// //   registerCustomerWithCardSchema,
// //   resetPartyCardSchema,
// //   updateGameCardEntitlementsSchema,
// //   issueGameCardSchema,
// //   blockCardSchema,
// //   mergeCardsSchema,
// // } from "../../dto/card.dto";
// // import { migrateLegacyCustomerSchema } from "../../dto/migrateCustomer.dto";
// // import {
// //   resetCardSchema,
// //   reverseTransactionSchema,
// //   recycleLostCardSchema,
// //   archiveCardSchema,
// //   editPaymentModeSchema,
// // } from "../../dto/cardReset.dto";
// // import { rechargeCardSchema } from "../../dto/wallet.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";
// // // NEW - Super Admin can switch money / game reversals and card reset on or off per role.
// // import { requirePermission } from "../../middlewares/requirePermission.middleware";
// // import { requireReversalPermission } from "../../middlewares/requireReversalPermission.middleware";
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
// //  *       404:
// //  *         description: No card registered for this RFID yet
// //  */
// // cardRouter.get("/rfid/:rfidUid", lookupCardByRfidHandler);

// // /**
// //  * @openapi
// //  * /cards/search-for-pos:
// //  *   get:
// //  *     summary: Fast search for the POS "Find a customer" (F2) flow and the reissue flow - find a customer/card by name, phone, or (partial) card number WITHOUT needing to tap the physical card. This is the fix for reissue's chicken-and-egg problem - a lost card can't be tapped, so this is how the cashier finds the right customer/card instead. Each matching CARD is its own row (not one row per customer), so a customer with several cards shows as several rows for the UI to render as a picker.
// //  *     tags: [Cards]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: query
// //  *         name: q
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *         description: Customer name, phone, or RFID/card number - prefix-matched for index use, so type the start of the value (not the middle).
// //  *     responses:
// //  *       200:
// //  *         description: Up to 8 best-matching cards, newest-active first. Empty array if nothing matches or query is too short.
// //  */
// // cardRouter.get("/search-for-pos", searchCardsForPosHandler);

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
// //  *     responses:
// //  *       200:
// //  *         description: List of transactions, newest first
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
// //  *     summary: Replace a lost/damaged/stolen card - balances carry over, old card is marked lost.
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
// //  *               newRfidUid:
// //  *                 type: string
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               reason:
// //  *                 type: string
// //  *                 enum: [lost, damaged, stolen, other]
// //  *               remarks:
// //  *                 type: string
// //  *               feeAmount:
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
// //  *         description: Card reissued, balances carried over from the old card
// //  *       400:
// //  *         description: Card already lost, no customer on the card, fee below minimum, split mismatch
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
// //  * /cards/migrate-legacy:
// //  *   post:
// //  *     summary: Onboard a customer from the old, separate software system - cashier manually enters the balance/bonus/tickets shown on that other system's screen, taps a new blank card, and this creates the customer + card with that starting balance via a dedicated "migration_credit" transaction. Never counted as revenue in any report - deliberately a distinct transaction type from "recharge".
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
// //  *               legacyMainBalance:
// //  *                 type: number
// //  *                 default: 0
// //  *               legacyBonusBalance:
// //  *                 type: number
// //  *                 default: 0
// //  *               legacyTicketBalance:
// //  *                 type: integer
// //  *                 default: 0
// //  *               legacyReference:
// //  *                 type: string
// //  *                 description: Optional - old card number or ID from the legacy system, for audit trail
// //  *               remarks:
// //  *                 type: string
// //  *     responses:
// //  *       201:
// //  *         description: Customer and card created with the migrated starting balance
// //  *       409:
// //  *         description: RFID already registered to a card
// //  */
// // cardRouter.post(
// //   "/migrate-legacy",
// //   validateRequestBody(migrateLegacyCustomerSchema),
// //   migrateLegacyCustomerHandler,
// // );

// // /**
// //  * @openapi
// //  * /cards/{id}/reset:
// //  *   post:
// //  *     summary: Detach a card from its customer and free it up for reassignment - tenant_super_admin or location_admin only.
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
// //   requirePermission("cards.reset"),
// //   validateRequestBody(resetCardSchema),
// //   resetCardHandler,
// // );

// // /**
// //  * @openapi
// //  * /cards/{id}/recycle:
// //  *   post:
// //  *     summary: Wipe a lost card's customer link and balance so it can be reused, WITHOUT touching the customer record - tenant_super_admin or location_admin only.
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
// //   requirePermission("cards.reset"),
// //   validateRequestBody(recycleLostCardSchema),
// //   recycleLostCardHandler,
// // );

// // /**
// //  * @openapi
// //  * /cards/{id}/archive:
// //  *   post:
// //  *     summary: Soft-delete a card that's already been recycled and has no further use - tenant_super_admin or location_admin only.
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
// //  *     summary: Reverse exactly one transaction's balance effect - only works if it's still the card's most recent transaction. tenant_super_admin or location_admin only.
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
// //   requireReversalPermission(),
// //   validateRequestBody(reverseTransactionSchema),
// //   reverseTransactionHandler,
// // );

// // /**
// //  * @openapi
// //  * /cards/transactions/{transactionId}/reverse-today:
// //  *   post:
// //  *     summary: Reverse ANY of a card's transactions from today - not just the single most recent one. Everything on the card AFTER the target, today, is cascaded-reversed too (newest first) so the running balance stays correct. Refuses anything from an earlier day outright. tenant_super_admin or location_admin only - same tier as the plain reverse above.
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
// //  *         description: Target transaction (and everything after it today) reversed
// //  *       400:
// //  *         description: Already reversed, a reversal entry itself, from an earlier day, or would push a balance below zero
// //  *       404:
// //  *         description: Transaction not found
// //  */
// // cardRouter.post(
// //   "/transactions/:transactionId/reverse-today",
// //   authorize("tenant_super_admin", "location_admin"),
// //   requireReversalPermission(),
// //   validateRequestBody(reverseTransactionSchema),
// //   reverseTransactionCascadeHandler,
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
// //  *     summary: List every card currently marked lost - who it belonged to, and what replaced it if already reissued.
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
// //  *     summary: View card reset history - location_admin sees only their own branch, tenant_super_admin sees every branch.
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

// // // NEW - which of today's recharges did this card reset wipe the
// // // balance of? Read-only list that powers the "Fix sale" button.
// // cardRouter.get(
// //   "/reset-history/:resetLogId/reversible-sales",
// //   authorize("tenant_super_admin", "location_admin"),
// //   listReversibleSalesForResetHandler,
// // );

// // // NEW - reverse such a sale WITHOUT touching the card (its balance was
// // // already wiped by the reset). The cash-drawer entry is reversed by the
// // // existing wallet-transaction hook, same as a normal reversal. Admin
// // // tier only, today only.
// // cardRouter.post(
// //   "/transactions/:transactionId/reverse-after-reset",
// //   authorize("tenant_super_admin", "location_admin"),
// //   requireReversalPermission(),
// //   validateRequestBody(reverseTransactionSchema),
// //   reverseSaleAfterResetHandler,
// // );

// // cardRouter.get(
// //   "/branch-card-cache",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getBranchCardCacheHandler,
// // );

// // /**
// //  * @openapi
// //  * /cards/transactions/{transactionId}/edit-payment-mode:
// //  *   post:
// //  *     summary: Correct a mistakenly recorded payment mode (Cash tapped instead of UPI, etc). Does NOT reverse the transaction. Cashier and above.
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
// //  *             required: [newPaymentMode, reason]
// //  *             properties:
// //  *               newPaymentMode:
// //  *                 type: string
// //  *                 enum: [CASH, CARD, UPI]
// //  *               reason:
// //  *                 type: string
// //  *     responses:
// //  *       200:
// //  *         description: Payment mode corrected
// //  *       400:
// //  *         description: Already reversed, already this mode, or a MIXED/split payment
// //  *       404:
// //  *         description: Transaction not found
// //  */
// // cardRouter.post(
// //   "/transactions/:transactionId/edit-payment-mode",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   validateRequestBody(editPaymentModeSchema),
// //   editPaymentModeHandler,
// // );
// // cardRouter.post(
// //   "/game-card",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(issueGameCardSchema),
// //   issueGameCardHandler,
// // );

// // cardRouter.patch(
// //   "/:id/game-entitlements",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(updateGameCardEntitlementsSchema),
// //   updateGameCardEntitlementsHandler,
// // );

// // cardRouter.post(
// //   "/:id/reset-party",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(resetPartyCardSchema),
// //   resetPartyCardHandler,
// // );
// // cardRouter.get(
// //   "/game-card-usage-report",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getGameCardUsageReportHandler,
// // );
// // cardRouter.get(
// //   "/package/:packageId/cards",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getCardsForPackageHandler,
// // );
// // cardRouter.get(
// //   "/game-cards",
// //   authorize("tenant_super_admin", "location_admin"),
// //   listGameCardsHandler,
// // );
// // cardRouter.post(
// //   "/:id/block",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(blockCardSchema),
// //   blockCardHandler,
// // );
// // cardRouter.post(
// //   "/:id/unblock",
// //   authorize("tenant_super_admin", "location_admin"),
// //   unblockCardHandler,
// // );
// // cardRouter.post(
// //   "/:id/decommission",
// //   authorize("tenant_super_admin", "location_admin"),
// //   decommissionGameCardHandler,
// // );
// // cardRouter.get(
// //   "/party-cards-by-label",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getCardsByPartyLabelHandler,
// // );
// // cardRouter.post(
// //   "/party-assignments/:assignmentId/void",
// //   authorize("tenant_super_admin", "location_admin"),
// //   voidPartyCardAssignmentHandler,
// // );
// // cardRouter.get(
// //   "/party-labels/recent",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getRecentPartyLabelsHandler,
// // );
// // // NEW - cashier can now see the Game Report too (one of the three
// // // reports they're meant to have access to - Reports.jsx's own
// // // CASHIER_ALLOWED_SECTIONS is what narrows the Reports PAGE down to
// // // just these three; this is what actually lets the request through
// // // at the API layer, which the page gating alone doesn't do).
// // cardRouter.get(
// //   "/reports/games",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getGameReportHandler,
// // );
// // cardRouter.get(
// //   "/reports/games/:deviceId/plays",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getGamePlaysHandler,
// // );
// // cardRouter.get(
// //   "/:id/game-summary",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getCardGameSummaryHandler,
// // );

// // /**
// //  * @openapi
// //  * /cards/merge:
// //  *   post:
// //  *     summary: Merge several of one customer's cards onto a single surviving card - every balance (main/bonus/tickets/play-time) moves onto targetCardId, and every sourceCardId is detached from the customer, zeroed, and marked unassigned (so it no longer shows as an active card anywhere in the app). tenant_super_admin or location_admin only - this moves real balance and permanently retires cards, same admin-only tier as Reset/Reverse-last-sale.
// //  *     tags: [Cards]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [targetCardId, sourceCardIds]
// //  *             properties:
// //  *               targetCardId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               sourceCardIds:
// //  *                 type: array
// //  *                 items:
// //  *                   type: string
// //  *                   format: uuid
// //  *               remarks:
// //  *                 type: string
// //  *     responses:
// //  *       200:
// //  *         description: Cards merged - the surviving card's new combined balances are returned
// //  *       400:
// //  *         description: Target/source not active, cards belong to different customers, or a source card is already unassigned
// //  *       404:
// //  *         description: Target or a source card not found
// //  */
// // cardRouter.post(
// //   "/merge",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(mergeCardsSchema),
// //   mergeCardsHandler,
// // );

// // export default cardRouter;

// import express from "express";
// import {
//   lookupCardByRfidHandler,
//   searchCardsForPosHandler,
//   mergeCardsHandler,
//   issueCardHandler,
//   reissueCardHandler,
//   rechargeCardHandler,
//   getTransactionHistoryHandler,
//   registerCustomerWithCardHandler,
//   migrateLegacyCustomerHandler,
//   resetCardHandler,
//   recycleLostCardHandler,
//   listLostCardsHandler,
//   archiveCardHandler,
//   reverseTransactionHandler,
//   reverseTransactionCascadeHandler,
//   addTicketsHandler,
//   getCardStockStatusHandler,
//   getCardResetHistoryHandler,
//   getBranchCardCacheHandler,
//   editPaymentModeHandler,
//   resetPartyCardHandler,
//   updateGameCardEntitlementsHandler,
//   issueGameCardHandler,
//   getGameCardUsageReportHandler,
//   getCardsForPackageHandler,
//   listGameCardsHandler,
//   decommissionGameCardHandler,
//   unblockCardHandler,
//   blockCardHandler,
//   getCardsByPartyLabelHandler,
//   voidPartyCardAssignmentHandler,
//   getRecentPartyLabelsHandler,
//   getGameReportHandler,
//   getCardGameSummaryHandler,
// } from "../../controllers/card.controller";
// // NEW - live per-game tap history (drill-down behind the Game Report)
// import { getGamePlaysHandler } from "../../controllers/gamePlays.controller";
// // NEW - fix a sale whose card was RESET before the sale was reversed
// // (Reset History tab -> "Fix sale"). Card balance is never touched.
// import {
//   reverseSaleAfterResetHandler,
//   listReversibleSalesForResetHandler,
// } from "../../controllers/orphanSaleReversal.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   issueCardSchema,
//   reissueCardSchema,
//   registerCustomerWithCardSchema,
//   resetPartyCardSchema,
//   updateGameCardEntitlementsSchema,
//   issueGameCardSchema,
//   blockCardSchema,
//   mergeCardsSchema,
// } from "../../dto/card.dto";
// import { migrateLegacyCustomerSchema } from "../../dto/migrateCustomer.dto";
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
// // NEW - Super Admin can switch money / game reversals and card reset on or off per role.
// import { requirePermission } from "../../middlewares/requirePermission.middleware";
// import { requireReversalPermission } from "../../middlewares/requireReversalPermission.middleware";
// import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";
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
//  *       404:
//  *         description: No card registered for this RFID yet
//  */
// cardRouter.get("/rfid/:rfidUid", lookupCardByRfidHandler);

// /**
//  * @openapi
//  * /cards/search-for-pos:
//  *   get:
//  *     summary: Fast search for the POS "Find a customer" (F2) flow and the reissue flow - find a customer/card by name, phone, or (partial) card number WITHOUT needing to tap the physical card. This is the fix for reissue's chicken-and-egg problem - a lost card can't be tapped, so this is how the cashier finds the right customer/card instead. Each matching CARD is its own row (not one row per customer), so a customer with several cards shows as several rows for the UI to render as a picker.
//  *     tags: [Cards]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: query
//  *         name: q
//  *         required: true
//  *         schema:
//  *           type: string
//  *         description: Customer name, phone, or RFID/card number - prefix-matched for index use, so type the start of the value (not the middle).
//  *     responses:
//  *       200:
//  *         description: Up to 8 best-matching cards, newest-active first. Empty array if nothing matches or query is too short.
//  */
// cardRouter.get("/search-for-pos", searchCardsForPosHandler);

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
//  *     responses:
//  *       200:
//  *         description: List of transactions, newest first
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
//  *     summary: Replace a lost/damaged/stolen card - balances carry over, old card is marked lost.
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
//  *               newRfidUid:
//  *                 type: string
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *               reason:
//  *                 type: string
//  *                 enum: [lost, damaged, stolen, other]
//  *               remarks:
//  *                 type: string
//  *               feeAmount:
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
//  *         description: Card reissued, balances carried over from the old card
//  *       400:
//  *         description: Card already lost, no customer on the card, fee below minimum, split mismatch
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
//  * /cards/migrate-legacy:
//  *   post:
//  *     summary: Onboard a customer from the old, separate software system - cashier manually enters the balance/bonus/tickets shown on that other system's screen, taps a new blank card, and this creates the customer + card with that starting balance via a dedicated "migration_credit" transaction. Never counted as revenue in any report - deliberately a distinct transaction type from "recharge".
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
//  *               legacyMainBalance:
//  *                 type: number
//  *                 default: 0
//  *               legacyBonusBalance:
//  *                 type: number
//  *                 default: 0
//  *               legacyTicketBalance:
//  *                 type: integer
//  *                 default: 0
//  *               legacyReference:
//  *                 type: string
//  *                 description: Optional - old card number or ID from the legacy system, for audit trail
//  *               remarks:
//  *                 type: string
//  *     responses:
//  *       201:
//  *         description: Customer and card created with the migrated starting balance
//  *       409:
//  *         description: RFID already registered to a card
//  */
// cardRouter.post(
//   "/migrate-legacy",
//   validateRequestBody(migrateLegacyCustomerSchema),
//   migrateLegacyCustomerHandler,
// );

// /**
//  * @openapi
//  * /cards/{id}/reset:
//  *   post:
//  *     summary: Detach a card from its customer and free it up for reassignment - tenant_super_admin or location_admin only.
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
//   requirePermission("cards.reset"),
//   validateRequestBody(resetCardSchema),
//   resetCardHandler,
// );

// /**
//  * @openapi
//  * /cards/{id}/recycle:
//  *   post:
//  *     summary: Wipe a lost card's customer link and balance so it can be reused, WITHOUT touching the customer record - tenant_super_admin or location_admin only.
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
//   requirePermission("cards.reset"),
//   validateRequestBody(recycleLostCardSchema),
//   recycleLostCardHandler,
// );

// /**
//  * @openapi
//  * /cards/{id}/archive:
//  *   post:
//  *     summary: Soft-delete a card that's already been recycled and has no further use - tenant_super_admin or location_admin only.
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
//   requirePermission("cards.manage"),
//   validateRequestBody(archiveCardSchema),
//   archiveCardHandler,
// );

// /**
//  * @openapi
//  * /cards/transactions/{transactionId}/reverse:
//  *   post:
//  *     summary: Reverse exactly one transaction's balance effect - only works if it's still the card's most recent transaction. tenant_super_admin or location_admin only.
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
//   requireReversalPermission(),
//   validateRequestBody(reverseTransactionSchema),
//   reverseTransactionHandler,
// );

// /**
//  * @openapi
//  * /cards/transactions/{transactionId}/reverse-today:
//  *   post:
//  *     summary: Reverse ANY of a card's transactions from today - not just the single most recent one. Everything on the card AFTER the target, today, is cascaded-reversed too (newest first) so the running balance stays correct. Refuses anything from an earlier day outright. tenant_super_admin or location_admin only - same tier as the plain reverse above.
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
//  *         description: Target transaction (and everything after it today) reversed
//  *       400:
//  *         description: Already reversed, a reversal entry itself, from an earlier day, or would push a balance below zero
//  *       404:
//  *         description: Transaction not found
//  */
// cardRouter.post(
//   "/transactions/:transactionId/reverse-today",
//   authorize("tenant_super_admin", "location_admin"),
//   requireReversalPermission(),
//   validateRequestBody(reverseTransactionSchema),
//   reverseTransactionCascadeHandler,
// );
// cardRouter.post(
//   "/:id/tickets",
//   validateRequestBody(addTicketsSchema),
//   auditMoney({
//     entityType: "money.tickets",
//     action: "update",
//     describe: ({ req, body }) => ({
//       summary: `Added ${body.amountTickets} tickets to a card (${body.reason})`,
//       amount: null,
//       reason: [body.reason, body.remarks].filter(Boolean).join(" - ") || null,
//       locationId: body.locationId,
//       entityId: String(req.params.id),
//       extra: { tickets: body.amountTickets, cardId: String(req.params.id) },
//     }),
//   }),
//   addTicketsHandler,
// );

// cardRouter.get("/card-stock-status", getCardStockStatusHandler);

// /**
//  * @openapi
//  * /cards/lost:
//  *   get:
//  *     summary: List every card currently marked lost - who it belonged to, and what replaced it if already reissued.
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
//  *     summary: View card reset history - location_admin sees only their own branch, tenant_super_admin sees every branch.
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

// // NEW - which of today's recharges did this card reset wipe the
// // balance of? Read-only list that powers the "Fix sale" button.
// cardRouter.get(
//   "/reset-history/:resetLogId/reversible-sales",
//   authorize("tenant_super_admin", "location_admin"),
//   listReversibleSalesForResetHandler,
// );

// // NEW - reverse such a sale WITHOUT touching the card (its balance was
// // already wiped by the reset). The cash-drawer entry is reversed by the
// // existing wallet-transaction hook, same as a normal reversal. Admin
// // tier only, today only.
// cardRouter.post(
//   "/transactions/:transactionId/reverse-after-reset",
//   authorize("tenant_super_admin", "location_admin"),
//   requireReversalPermission(),
//   validateRequestBody(reverseTransactionSchema),
//   reverseSaleAfterResetHandler,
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
//  *     summary: Correct a mistakenly recorded payment mode (Cash tapped instead of UPI, etc). Does NOT reverse the transaction. Cashier and above.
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
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   validateRequestBody(editPaymentModeSchema),
//   editPaymentModeHandler,
// );
// cardRouter.post(
//   "/game-card",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(issueGameCardSchema),
//   issueGameCardHandler,
// );

// cardRouter.patch(
//   "/:id/game-entitlements",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(updateGameCardEntitlementsSchema),
//   updateGameCardEntitlementsHandler,
// );

// cardRouter.post(
//   "/:id/reset-party",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(resetPartyCardSchema),
//   resetPartyCardHandler,
// );
// cardRouter.get(
//   "/game-card-usage-report",
//   authorize("tenant_super_admin", "location_admin"),
//   getGameCardUsageReportHandler,
// );
// cardRouter.get(
//   "/package/:packageId/cards",
//   authorize("tenant_super_admin", "location_admin"),
//   getCardsForPackageHandler,
// );
// cardRouter.get(
//   "/game-cards",
//   authorize("tenant_super_admin", "location_admin"),
//   listGameCardsHandler,
// );
// cardRouter.post(
//   "/:id/block",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("cards.manage"),
//   validateRequestBody(blockCardSchema),
//   blockCardHandler,
// );
// cardRouter.post(
//   "/:id/unblock",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("cards.manage"),
//   unblockCardHandler,
// );
// cardRouter.post(
//   "/:id/decommission",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("cards.manage"),
//   decommissionGameCardHandler,
// );
// cardRouter.get(
//   "/party-cards-by-label",
//   authorize("tenant_super_admin", "location_admin"),
//   getCardsByPartyLabelHandler,
// );
// cardRouter.post(
//   "/party-assignments/:assignmentId/void",
//   authorize("tenant_super_admin", "location_admin"),
//   auditMoney({
//     entityType: "money.party_void",
//     action: "update",
//     describe: ({ req, body }) => ({
//       summary: "Voided a party card assignment",
//       reason: body.reason || body.remarks || null,
//       entityId: String(req.params.assignmentId),
//     }),
//   }),
//   voidPartyCardAssignmentHandler,
// );
// cardRouter.get(
//   "/party-labels/recent",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getRecentPartyLabelsHandler,
// );
// // NEW - cashier can now see the Game Report too (one of the three
// // reports they're meant to have access to - Reports.jsx's own
// // CASHIER_ALLOWED_SECTIONS is what narrows the Reports PAGE down to
// // just these three; this is what actually lets the request through
// // at the API layer, which the page gating alone doesn't do).
// cardRouter.get(
//   "/reports/games",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getGameReportHandler,
// );
// cardRouter.get(
//   "/reports/games/:deviceId/plays",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getGamePlaysHandler,
// );
// cardRouter.get(
//   "/:id/game-summary",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getCardGameSummaryHandler,
// );

// /**
//  * @openapi
//  * /cards/merge:
//  *   post:
//  *     summary: Merge several of one customer's cards onto a single surviving card - every balance (main/bonus/tickets/play-time) moves onto targetCardId, and every sourceCardId is detached from the customer, zeroed, and marked unassigned (so it no longer shows as an active card anywhere in the app). tenant_super_admin or location_admin only - this moves real balance and permanently retires cards, same admin-only tier as Reset/Reverse-last-sale.
//  *     tags: [Cards]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [targetCardId, sourceCardIds]
//  *             properties:
//  *               targetCardId:
//  *                 type: string
//  *                 format: uuid
//  *               sourceCardIds:
//  *                 type: array
//  *                 items:
//  *                   type: string
//  *                   format: uuid
//  *               remarks:
//  *                 type: string
//  *     responses:
//  *       200:
//  *         description: Cards merged - the surviving card's new combined balances are returned
//  *       400:
//  *         description: Target/source not active, cards belong to different customers, or a source card is already unassigned
//  *       404:
//  *         description: Target or a source card not found
//  */
// cardRouter.post(
//   "/merge",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("cards.manage"),
//   validateRequestBody(mergeCardsSchema),
//   auditMoney({
//     entityType: "money.merge",
//     action: "update",
//     describe: ({ body }) => ({
//       summary: `Merged ${(body.sourceCardIds || []).length} card(s) into one card`,
//       reason: body.remarks || null,
//       entityId: body.targetCardId,
//       extra: {
//         targetCardId: body.targetCardId,
//         sourceCardIds: body.sourceCardIds,
//       },
//     }),
//   }),
//   mergeCardsHandler,
// );

// export default cardRouter;

// import express from "express";
// import {
//   lookupCardByRfidHandler,
//   searchCardsForPosHandler,
//   mergeCardsHandler,
//   issueCardHandler,
//   reissueCardHandler,
//   rechargeCardHandler,
//   getTransactionHistoryHandler,
//   registerCustomerWithCardHandler,
//   migrateLegacyCustomerHandler,
//   resetCardHandler,
//   recycleLostCardHandler,
//   listLostCardsHandler,
//   archiveCardHandler,
//   reverseTransactionHandler,
//   reverseTransactionCascadeHandler,
//   addTicketsHandler,
//   getCardStockStatusHandler,
//   getCardResetHistoryHandler,
//   getBranchCardCacheHandler,
//   editPaymentModeHandler,
//   resetPartyCardHandler,
//   updateGameCardEntitlementsHandler,
//   issueGameCardHandler,
//   getGameCardUsageReportHandler,
//   getCardsForPackageHandler,
//   listGameCardsHandler,
//   decommissionGameCardHandler,
//   unblockCardHandler,
//   blockCardHandler,
//   getCardsByPartyLabelHandler,
//   voidPartyCardAssignmentHandler,
//   getRecentPartyLabelsHandler,
//   getGameReportHandler,
//   getCardGameSummaryHandler,
// } from "../../controllers/card.controller";
// // NEW - live per-game tap history (drill-down behind the Game Report)
// import { getGamePlaysHandler } from "../../controllers/gamePlays.controller";
// // NEW - fix a sale whose card was RESET before the sale was reversed
// // (Reset History tab -> "Fix sale"). Card balance is never touched.
// import {
//   reverseSaleAfterResetHandler,
//   listReversibleSalesForResetHandler,
// } from "../../controllers/orphanSaleReversal.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   issueCardSchema,
//   reissueCardSchema,
//   registerCustomerWithCardSchema,
//   resetPartyCardSchema,
//   updateGameCardEntitlementsSchema,
//   issueGameCardSchema,
//   blockCardSchema,
//   mergeCardsSchema,
// } from "../../dto/card.dto";
// import { migrateLegacyCustomerSchema } from "../../dto/migrateCustomer.dto";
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
// // NEW - Super Admin can switch money / game reversals and card reset on or off per role.
// import { requirePermission } from "../../middlewares/requirePermission.middleware";
// import { requireReversalPermission } from "../../middlewares/requireReversalPermission.middleware";
// import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";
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
//  *       404:
//  *         description: No card registered for this RFID yet
//  */
// cardRouter.get("/rfid/:rfidUid", lookupCardByRfidHandler);

// /**
//  * @openapi
//  * /cards/search-for-pos:
//  *   get:
//  *     summary: Fast search for the POS "Find a customer" (F2) flow and the reissue flow - find a customer/card by name, phone, or (partial) card number WITHOUT needing to tap the physical card. This is the fix for reissue's chicken-and-egg problem - a lost card can't be tapped, so this is how the cashier finds the right customer/card instead. Each matching CARD is its own row (not one row per customer), so a customer with several cards shows as several rows for the UI to render as a picker.
//  *     tags: [Cards]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: query
//  *         name: q
//  *         required: true
//  *         schema:
//  *           type: string
//  *         description: Customer name, phone, or RFID/card number - prefix-matched for index use, so type the start of the value (not the middle).
//  *     responses:
//  *       200:
//  *         description: Up to 8 best-matching cards, newest-active first. Empty array if nothing matches or query is too short.
//  */
// cardRouter.get("/search-for-pos", searchCardsForPosHandler);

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
//  *     responses:
//  *       200:
//  *         description: List of transactions, newest first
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
//  *     summary: Replace a lost/damaged/stolen card - balances carry over, old card is marked lost.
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
//  *               newRfidUid:
//  *                 type: string
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *               reason:
//  *                 type: string
//  *                 enum: [lost, damaged, stolen, other]
//  *               remarks:
//  *                 type: string
//  *               feeAmount:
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
//  *         description: Card reissued, balances carried over from the old card
//  *       400:
//  *         description: Card already lost, no customer on the card, fee below minimum, split mismatch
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
//  * /cards/migrate-legacy:
//  *   post:
//  *     summary: Onboard a customer from the old, separate software system - cashier manually enters the balance/bonus/tickets shown on that other system's screen, taps a new blank card, and this creates the customer + card with that starting balance via a dedicated "migration_credit" transaction. Never counted as revenue in any report - deliberately a distinct transaction type from "recharge".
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
//  *               legacyMainBalance:
//  *                 type: number
//  *                 default: 0
//  *               legacyBonusBalance:
//  *                 type: number
//  *                 default: 0
//  *               legacyTicketBalance:
//  *                 type: integer
//  *                 default: 0
//  *               legacyReference:
//  *                 type: string
//  *                 description: Optional - old card number or ID from the legacy system, for audit trail
//  *               remarks:
//  *                 type: string
//  *     responses:
//  *       201:
//  *         description: Customer and card created with the migrated starting balance
//  *       409:
//  *         description: RFID already registered to a card
//  */
// cardRouter.post(
//   "/migrate-legacy",
//   validateRequestBody(migrateLegacyCustomerSchema),
//   migrateLegacyCustomerHandler,
// );

// /**
//  * @openapi
//  * /cards/{id}/reset:
//  *   post:
//  *     summary: Detach a card from its customer and free it up for reassignment - tenant_super_admin or location_admin only.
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
//   requirePermission("cards.reset"),
//   validateRequestBody(resetCardSchema),
//   resetCardHandler,
// );

// /**
//  * @openapi
//  * /cards/{id}/recycle:
//  *   post:
//  *     summary: Wipe a lost card's customer link and balance so it can be reused, WITHOUT touching the customer record - tenant_super_admin or location_admin only.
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
//   requirePermission("cards.reset"),
//   validateRequestBody(recycleLostCardSchema),
//   recycleLostCardHandler,
// );

// /**
//  * @openapi
//  * /cards/{id}/archive:
//  *   post:
//  *     summary: Soft-delete a card that's already been recycled and has no further use - tenant_super_admin or location_admin only.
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
//  *     summary: Reverse exactly one transaction's balance effect - only works if it's still the card's most recent transaction. tenant_super_admin or location_admin only.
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
//   requireReversalPermission(),
//   validateRequestBody(reverseTransactionSchema),
//   reverseTransactionHandler,
// );

// /**
//  * @openapi
//  * /cards/transactions/{transactionId}/reverse-today:
//  *   post:
//  *     summary: Reverse ANY of a card's transactions from today - not just the single most recent one. Everything on the card AFTER the target, today, is cascaded-reversed too (newest first) so the running balance stays correct. Refuses anything from an earlier day outright. tenant_super_admin or location_admin only - same tier as the plain reverse above.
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
//  *         description: Target transaction (and everything after it today) reversed
//  *       400:
//  *         description: Already reversed, a reversal entry itself, from an earlier day, or would push a balance below zero
//  *       404:
//  *         description: Transaction not found
//  */
// cardRouter.post(
//   "/transactions/:transactionId/reverse-today",
//   authorize("tenant_super_admin", "location_admin"),
//   requireReversalPermission(),
//   validateRequestBody(reverseTransactionSchema),
//   reverseTransactionCascadeHandler,
// );
// cardRouter.post(
//   "/:id/tickets",
//   validateRequestBody(addTicketsSchema),
//   auditMoney({
//     entityType: "money.tickets",
//     action: "update",
//     describe: ({ req, body }) => ({
//       summary: `Added ${body.amountTickets} tickets to a card (${body.reason})`,
//       amount: null,
//       reason: [body.reason, body.remarks].filter(Boolean).join(" - ") || null,
//       locationId: body.locationId,
//       entityId: String(req.params.id),
//       extra: { tickets: body.amountTickets, cardId: String(req.params.id) },
//     }),
//   }),
//   addTicketsHandler,
// );

// cardRouter.get("/card-stock-status", getCardStockStatusHandler);

// /**
//  * @openapi
//  * /cards/lost:
//  *   get:
//  *     summary: List every card currently marked lost - who it belonged to, and what replaced it if already reissued.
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
//  *     summary: View card reset history - location_admin sees only their own branch, tenant_super_admin sees every branch.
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

// // NEW - which of today's recharges did this card reset wipe the
// // balance of? Read-only list that powers the "Fix sale" button.
// cardRouter.get(
//   "/reset-history/:resetLogId/reversible-sales",
//   authorize("tenant_super_admin", "location_admin"),
//   listReversibleSalesForResetHandler,
// );

// // NEW - reverse such a sale WITHOUT touching the card (its balance was
// // already wiped by the reset). The cash-drawer entry is reversed by the
// // existing wallet-transaction hook, same as a normal reversal. Admin
// // tier only, today only.
// cardRouter.post(
//   "/transactions/:transactionId/reverse-after-reset",
//   authorize("tenant_super_admin", "location_admin"),
//   requireReversalPermission(),
//   validateRequestBody(reverseTransactionSchema),
//   reverseSaleAfterResetHandler,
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
//  *     summary: Correct a mistakenly recorded payment mode (Cash tapped instead of UPI, etc). Does NOT reverse the transaction. Cashier and above.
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
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   validateRequestBody(editPaymentModeSchema),
//   editPaymentModeHandler,
// );
// cardRouter.post(
//   "/game-card",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(issueGameCardSchema),
//   issueGameCardHandler,
// );

// cardRouter.patch(
//   "/:id/game-entitlements",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(updateGameCardEntitlementsSchema),
//   updateGameCardEntitlementsHandler,
// );

// cardRouter.post(
//   "/:id/reset-party",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(resetPartyCardSchema),
//   resetPartyCardHandler,
// );
// cardRouter.get(
//   "/game-card-usage-report",
//   authorize("tenant_super_admin", "location_admin"),
//   getGameCardUsageReportHandler,
// );
// cardRouter.get(
//   "/package/:packageId/cards",
//   authorize("tenant_super_admin", "location_admin"),
//   getCardsForPackageHandler,
// );
// cardRouter.get(
//   "/game-cards",
//   authorize("tenant_super_admin", "location_admin"),
//   listGameCardsHandler,
// );
// cardRouter.post(
//   "/:id/block",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(blockCardSchema),
//   blockCardHandler,
// );
// cardRouter.post(
//   "/:id/unblock",
//   authorize("tenant_super_admin", "location_admin"),
//   unblockCardHandler,
// );
// cardRouter.post(
//   "/:id/decommission",
//   authorize("tenant_super_admin", "location_admin"),
//   decommissionGameCardHandler,
// );
// cardRouter.get(
//   "/party-cards-by-label",
//   authorize("tenant_super_admin", "location_admin"),
//   getCardsByPartyLabelHandler,
// );
// cardRouter.post(
//   "/party-assignments/:assignmentId/void",
//   authorize("tenant_super_admin", "location_admin"),
//   auditMoney({
//     entityType: "money.party_void",
//     action: "update",
//     describe: ({ req, body }) => ({
//       summary: "Voided a party card assignment",
//       reason: body.reason || body.remarks || null,
//       entityId: String(req.params.assignmentId),
//     }),
//   }),
//   voidPartyCardAssignmentHandler,
// );
// cardRouter.get(
//   "/party-labels/recent",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getRecentPartyLabelsHandler,
// );
// // NEW - cashier can now see the Game Report too (one of the three
// // reports they're meant to have access to - Reports.jsx's own
// // CASHIER_ALLOWED_SECTIONS is what narrows the Reports PAGE down to
// // just these three; this is what actually lets the request through
// // at the API layer, which the page gating alone doesn't do).
// cardRouter.get(
//   "/reports/games",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getGameReportHandler,
// );
// cardRouter.get(
//   "/reports/games/:deviceId/plays",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getGamePlaysHandler,
// );
// cardRouter.get(
//   "/:id/game-summary",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getCardGameSummaryHandler,
// );

// /**
//  * @openapi
//  * /cards/merge:
//  *   post:
//  *     summary: Merge several of one customer's cards onto a single surviving card - every balance (main/bonus/tickets/play-time) moves onto targetCardId, and every sourceCardId is detached from the customer, zeroed, and marked unassigned (so it no longer shows as an active card anywhere in the app). tenant_super_admin or location_admin only - this moves real balance and permanently retires cards, same admin-only tier as Reset/Reverse-last-sale.
//  *     tags: [Cards]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [targetCardId, sourceCardIds]
//  *             properties:
//  *               targetCardId:
//  *                 type: string
//  *                 format: uuid
//  *               sourceCardIds:
//  *                 type: array
//  *                 items:
//  *                   type: string
//  *                   format: uuid
//  *               remarks:
//  *                 type: string
//  *     responses:
//  *       200:
//  *         description: Cards merged - the surviving card's new combined balances are returned
//  *       400:
//  *         description: Target/source not active, cards belong to different customers, or a source card is already unassigned
//  *       404:
//  *         description: Target or a source card not found
//  */
// cardRouter.post(
//   "/merge",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(mergeCardsSchema),
//   auditMoney({
//     entityType: "money.merge",
//     action: "update",
//     describe: ({ body }) => ({
//       summary: `Merged ${(body.sourceCardIds || []).length} card(s) into one card`,
//       reason: body.remarks || null,
//       entityId: body.targetCardId,
//       extra: {
//         targetCardId: body.targetCardId,
//         sourceCardIds: body.sourceCardIds,
//       },
//     }),
//   }),
//   mergeCardsHandler,
// );

// export default cardRouter;

// // import express from "express";
// // import {
// //   lookupCardByRfidHandler,
// //   searchCardsForPosHandler,
// //   mergeCardsHandler,
// //   issueCardHandler,
// //   reissueCardHandler,
// //   rechargeCardHandler,
// //   getTransactionHistoryHandler,
// //   registerCustomerWithCardHandler,
// //   migrateLegacyCustomerHandler,
// //   resetCardHandler,
// //   recycleLostCardHandler,
// //   listLostCardsHandler,
// //   archiveCardHandler,
// //   reverseTransactionHandler,
// //   reverseTransactionCascadeHandler,
// //   addTicketsHandler,
// //   getCardStockStatusHandler,
// //   getCardResetHistoryHandler,
// //   getBranchCardCacheHandler,
// //   editPaymentModeHandler,
// //   resetPartyCardHandler,
// //   updateGameCardEntitlementsHandler,
// //   issueGameCardHandler,
// //   getGameCardUsageReportHandler,
// //   getCardsForPackageHandler,
// //   listGameCardsHandler,
// //   decommissionGameCardHandler,
// //   unblockCardHandler,
// //   blockCardHandler,
// //   getCardsByPartyLabelHandler,
// //   voidPartyCardAssignmentHandler,
// //   getRecentPartyLabelsHandler,
// //   getGameReportHandler,
// //   getCardGameSummaryHandler,
// // } from "../../controllers/card.controller";
// // // NEW - live per-game tap history (drill-down behind the Game Report)
// // import { getGamePlaysHandler } from "../../controllers/gamePlays.controller";
// // // NEW - fix a sale whose card was RESET before the sale was reversed
// // // (Reset History tab -> "Fix sale"). Card balance is never touched.
// // import {
// //   reverseSaleAfterResetHandler,
// //   listReversibleSalesForResetHandler,
// // } from "../../controllers/orphanSaleReversal.controller";
// // import { validateRequestBody } from "../../validators";
// // import {
// //   issueCardSchema,
// //   reissueCardSchema,
// //   registerCustomerWithCardSchema,
// //   resetPartyCardSchema,
// //   updateGameCardEntitlementsSchema,
// //   issueGameCardSchema,
// //   blockCardSchema,
// //   mergeCardsSchema,
// // } from "../../dto/card.dto";
// // import { migrateLegacyCustomerSchema } from "../../dto/migrateCustomer.dto";
// // import {
// //   resetCardSchema,
// //   reverseTransactionSchema,
// //   recycleLostCardSchema,
// //   archiveCardSchema,
// //   editPaymentModeSchema,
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
// //  *       404:
// //  *         description: No card registered for this RFID yet
// //  */
// // cardRouter.get("/rfid/:rfidUid", lookupCardByRfidHandler);

// // /**
// //  * @openapi
// //  * /cards/search-for-pos:
// //  *   get:
// //  *     summary: Fast search for the POS "Find a customer" (F2) flow and the reissue flow - find a customer/card by name, phone, or (partial) card number WITHOUT needing to tap the physical card. This is the fix for reissue's chicken-and-egg problem - a lost card can't be tapped, so this is how the cashier finds the right customer/card instead. Each matching CARD is its own row (not one row per customer), so a customer with several cards shows as several rows for the UI to render as a picker.
// //  *     tags: [Cards]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: query
// //  *         name: q
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *         description: Customer name, phone, or RFID/card number - prefix-matched for index use, so type the start of the value (not the middle).
// //  *     responses:
// //  *       200:
// //  *         description: Up to 8 best-matching cards, newest-active first. Empty array if nothing matches or query is too short.
// //  */
// // cardRouter.get("/search-for-pos", searchCardsForPosHandler);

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
// //  *     responses:
// //  *       200:
// //  *         description: List of transactions, newest first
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
// //  *     summary: Replace a lost/damaged/stolen card - balances carry over, old card is marked lost.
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
// //  *               newRfidUid:
// //  *                 type: string
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               reason:
// //  *                 type: string
// //  *                 enum: [lost, damaged, stolen, other]
// //  *               remarks:
// //  *                 type: string
// //  *               feeAmount:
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
// //  *         description: Card reissued, balances carried over from the old card
// //  *       400:
// //  *         description: Card already lost, no customer on the card, fee below minimum, split mismatch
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
// //  * /cards/migrate-legacy:
// //  *   post:
// //  *     summary: Onboard a customer from the old, separate software system - cashier manually enters the balance/bonus/tickets shown on that other system's screen, taps a new blank card, and this creates the customer + card with that starting balance via a dedicated "migration_credit" transaction. Never counted as revenue in any report - deliberately a distinct transaction type from "recharge".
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
// //  *               legacyMainBalance:
// //  *                 type: number
// //  *                 default: 0
// //  *               legacyBonusBalance:
// //  *                 type: number
// //  *                 default: 0
// //  *               legacyTicketBalance:
// //  *                 type: integer
// //  *                 default: 0
// //  *               legacyReference:
// //  *                 type: string
// //  *                 description: Optional - old card number or ID from the legacy system, for audit trail
// //  *               remarks:
// //  *                 type: string
// //  *     responses:
// //  *       201:
// //  *         description: Customer and card created with the migrated starting balance
// //  *       409:
// //  *         description: RFID already registered to a card
// //  */
// // cardRouter.post(
// //   "/migrate-legacy",
// //   validateRequestBody(migrateLegacyCustomerSchema),
// //   migrateLegacyCustomerHandler,
// // );

// // /**
// //  * @openapi
// //  * /cards/{id}/reset:
// //  *   post:
// //  *     summary: Detach a card from its customer and free it up for reassignment - tenant_super_admin or location_admin only.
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
// //  *     summary: Wipe a lost card's customer link and balance so it can be reused, WITHOUT touching the customer record - tenant_super_admin or location_admin only.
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
// //  *     summary: Soft-delete a card that's already been recycled and has no further use - tenant_super_admin or location_admin only.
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
// //  *     summary: Reverse exactly one transaction's balance effect - only works if it's still the card's most recent transaction. tenant_super_admin or location_admin only.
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

// // /**
// //  * @openapi
// //  * /cards/transactions/{transactionId}/reverse-today:
// //  *   post:
// //  *     summary: Reverse ANY of a card's transactions from today - not just the single most recent one. Everything on the card AFTER the target, today, is cascaded-reversed too (newest first) so the running balance stays correct. Refuses anything from an earlier day outright. tenant_super_admin or location_admin only - same tier as the plain reverse above.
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
// //  *         description: Target transaction (and everything after it today) reversed
// //  *       400:
// //  *         description: Already reversed, a reversal entry itself, from an earlier day, or would push a balance below zero
// //  *       404:
// //  *         description: Transaction not found
// //  */
// // cardRouter.post(
// //   "/transactions/:transactionId/reverse-today",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(reverseTransactionSchema),
// //   reverseTransactionCascadeHandler,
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
// //  *     summary: List every card currently marked lost - who it belonged to, and what replaced it if already reissued.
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
// //  *     summary: View card reset history - location_admin sees only their own branch, tenant_super_admin sees every branch.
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

// // // NEW - which of today's recharges did this card reset wipe the
// // // balance of? Read-only list that powers the "Fix sale" button.
// // cardRouter.get(
// //   "/reset-history/:resetLogId/reversible-sales",
// //   authorize("tenant_super_admin", "location_admin"),
// //   listReversibleSalesForResetHandler,
// // );

// // // NEW - reverse such a sale WITHOUT touching the card (its balance was
// // // already wiped by the reset). The cash-drawer entry is reversed by the
// // // existing wallet-transaction hook, same as a normal reversal. Admin
// // // tier only, today only.
// // cardRouter.post(
// //   "/transactions/:transactionId/reverse-after-reset",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(reverseTransactionSchema),
// //   reverseSaleAfterResetHandler,
// // );

// // cardRouter.get(
// //   "/branch-card-cache",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getBranchCardCacheHandler,
// // );

// // /**
// //  * @openapi
// //  * /cards/transactions/{transactionId}/edit-payment-mode:
// //  *   post:
// //  *     summary: Correct a mistakenly recorded payment mode (Cash tapped instead of UPI, etc). Does NOT reverse the transaction. Cashier and above.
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
// //  *             required: [newPaymentMode, reason]
// //  *             properties:
// //  *               newPaymentMode:
// //  *                 type: string
// //  *                 enum: [CASH, CARD, UPI]
// //  *               reason:
// //  *                 type: string
// //  *     responses:
// //  *       200:
// //  *         description: Payment mode corrected
// //  *       400:
// //  *         description: Already reversed, already this mode, or a MIXED/split payment
// //  *       404:
// //  *         description: Transaction not found
// //  */
// // cardRouter.post(
// //   "/transactions/:transactionId/edit-payment-mode",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   validateRequestBody(editPaymentModeSchema),
// //   editPaymentModeHandler,
// // );
// // cardRouter.post(
// //   "/game-card",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(issueGameCardSchema),
// //   issueGameCardHandler,
// // );

// // cardRouter.patch(
// //   "/:id/game-entitlements",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(updateGameCardEntitlementsSchema),
// //   updateGameCardEntitlementsHandler,
// // );

// // cardRouter.post(
// //   "/:id/reset-party",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(resetPartyCardSchema),
// //   resetPartyCardHandler,
// // );
// // cardRouter.get(
// //   "/game-card-usage-report",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getGameCardUsageReportHandler,
// // );
// // cardRouter.get(
// //   "/package/:packageId/cards",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getCardsForPackageHandler,
// // );
// // cardRouter.get(
// //   "/game-cards",
// //   authorize("tenant_super_admin", "location_admin"),
// //   listGameCardsHandler,
// // );
// // cardRouter.post(
// //   "/:id/block",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(blockCardSchema),
// //   blockCardHandler,
// // );
// // cardRouter.post(
// //   "/:id/unblock",
// //   authorize("tenant_super_admin", "location_admin"),
// //   unblockCardHandler,
// // );
// // cardRouter.post(
// //   "/:id/decommission",
// //   authorize("tenant_super_admin", "location_admin"),
// //   decommissionGameCardHandler,
// // );
// // cardRouter.get(
// //   "/party-cards-by-label",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getCardsByPartyLabelHandler,
// // );
// // cardRouter.post(
// //   "/party-assignments/:assignmentId/void",
// //   authorize("tenant_super_admin", "location_admin"),
// //   voidPartyCardAssignmentHandler,
// // );
// // cardRouter.get(
// //   "/party-labels/recent",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getRecentPartyLabelsHandler,
// // );
// // // NEW - cashier can now see the Game Report too (one of the three
// // // reports they're meant to have access to - Reports.jsx's own
// // // CASHIER_ALLOWED_SECTIONS is what narrows the Reports PAGE down to
// // // just these three; this is what actually lets the request through
// // // at the API layer, which the page gating alone doesn't do).
// // cardRouter.get(
// //   "/reports/games",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getGameReportHandler,
// // );
// // cardRouter.get(
// //   "/reports/games/:deviceId/plays",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getGamePlaysHandler,
// // );
// // cardRouter.get(
// //   "/:id/game-summary",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getCardGameSummaryHandler,
// // );

// // /**
// //  * @openapi
// //  * /cards/merge:
// //  *   post:
// //  *     summary: Merge several of one customer's cards onto a single surviving card - every balance (main/bonus/tickets/play-time) moves onto targetCardId, and every sourceCardId is detached from the customer, zeroed, and marked unassigned (so it no longer shows as an active card anywhere in the app). tenant_super_admin or location_admin only - this moves real balance and permanently retires cards, same admin-only tier as Reset/Reverse-last-sale.
// //  *     tags: [Cards]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [targetCardId, sourceCardIds]
// //  *             properties:
// //  *               targetCardId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               sourceCardIds:
// //  *                 type: array
// //  *                 items:
// //  *                   type: string
// //  *                   format: uuid
// //  *               remarks:
// //  *                 type: string
// //  *     responses:
// //  *       200:
// //  *         description: Cards merged - the surviving card's new combined balances are returned
// //  *       400:
// //  *         description: Target/source not active, cards belong to different customers, or a source card is already unassigned
// //  *       404:
// //  *         description: Target or a source card not found
// //  */
// // cardRouter.post(
// //   "/merge",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(mergeCardsSchema),
// //   mergeCardsHandler,
// // );

// // export default cardRouter;
// import express from "express";
// import {
//   lookupCardByRfidHandler,
//   searchCardsForPosHandler,
//   mergeCardsHandler,
//   issueCardHandler,
//   reissueCardHandler,
//   rechargeCardHandler,
//   getTransactionHistoryHandler,
//   registerCustomerWithCardHandler,
//   migrateLegacyCustomerHandler,
//   resetCardHandler,
//   recycleLostCardHandler,
//   listLostCardsHandler,
//   archiveCardHandler,
//   reverseTransactionHandler,
//   reverseTransactionCascadeHandler,
//   addTicketsHandler,
//   getCardStockStatusHandler,
//   getCardResetHistoryHandler,
//   getBranchCardCacheHandler,
//   editPaymentModeHandler,
//   resetPartyCardHandler,
//   updateGameCardEntitlementsHandler,
//   issueGameCardHandler,
//   getGameCardUsageReportHandler,
//   getCardsForPackageHandler,
//   listGameCardsHandler,
//   decommissionGameCardHandler,
//   unblockCardHandler,
//   blockCardHandler,
//   getCardsByPartyLabelHandler,
//   voidPartyCardAssignmentHandler,
//   getRecentPartyLabelsHandler,
//   getGameReportHandler,
//   getCardGameSummaryHandler,
// } from "../../controllers/card.controller";
// // NEW - live per-game tap history (drill-down behind the Game Report)
// import { getGamePlaysHandler } from "../../controllers/gamePlays.controller";
// // NEW - fix a sale whose card was RESET before the sale was reversed
// // (Reset History tab -> "Fix sale"). Card balance is never touched.
// import {
//   reverseSaleAfterResetHandler,
//   listReversibleSalesForResetHandler,
// } from "../../controllers/orphanSaleReversal.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   issueCardSchema,
//   reissueCardSchema,
//   registerCustomerWithCardSchema,
//   resetPartyCardSchema,
//   updateGameCardEntitlementsSchema,
//   issueGameCardSchema,
//   blockCardSchema,
//   mergeCardsSchema,
// } from "../../dto/card.dto";
// import { migrateLegacyCustomerSchema } from "../../dto/migrateCustomer.dto";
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
// // NEW - Super Admin can switch money / game reversals and card reset on or off per role.
// import { requirePermission } from "../../middlewares/requirePermission.middleware";
// import { requireReversalPermission } from "../../middlewares/requireReversalPermission.middleware";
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
//  *       404:
//  *         description: No card registered for this RFID yet
//  */
// cardRouter.get("/rfid/:rfidUid", lookupCardByRfidHandler);

// /**
//  * @openapi
//  * /cards/search-for-pos:
//  *   get:
//  *     summary: Fast search for the POS "Find a customer" (F2) flow and the reissue flow - find a customer/card by name, phone, or (partial) card number WITHOUT needing to tap the physical card. This is the fix for reissue's chicken-and-egg problem - a lost card can't be tapped, so this is how the cashier finds the right customer/card instead. Each matching CARD is its own row (not one row per customer), so a customer with several cards shows as several rows for the UI to render as a picker.
//  *     tags: [Cards]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: query
//  *         name: q
//  *         required: true
//  *         schema:
//  *           type: string
//  *         description: Customer name, phone, or RFID/card number - prefix-matched for index use, so type the start of the value (not the middle).
//  *     responses:
//  *       200:
//  *         description: Up to 8 best-matching cards, newest-active first. Empty array if nothing matches or query is too short.
//  */
// cardRouter.get("/search-for-pos", searchCardsForPosHandler);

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
//  *     responses:
//  *       200:
//  *         description: List of transactions, newest first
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
//  *     summary: Replace a lost/damaged/stolen card - balances carry over, old card is marked lost.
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
//  *               newRfidUid:
//  *                 type: string
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *               reason:
//  *                 type: string
//  *                 enum: [lost, damaged, stolen, other]
//  *               remarks:
//  *                 type: string
//  *               feeAmount:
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
//  *         description: Card reissued, balances carried over from the old card
//  *       400:
//  *         description: Card already lost, no customer on the card, fee below minimum, split mismatch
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
//  * /cards/migrate-legacy:
//  *   post:
//  *     summary: Onboard a customer from the old, separate software system - cashier manually enters the balance/bonus/tickets shown on that other system's screen, taps a new blank card, and this creates the customer + card with that starting balance via a dedicated "migration_credit" transaction. Never counted as revenue in any report - deliberately a distinct transaction type from "recharge".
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
//  *               legacyMainBalance:
//  *                 type: number
//  *                 default: 0
//  *               legacyBonusBalance:
//  *                 type: number
//  *                 default: 0
//  *               legacyTicketBalance:
//  *                 type: integer
//  *                 default: 0
//  *               legacyReference:
//  *                 type: string
//  *                 description: Optional - old card number or ID from the legacy system, for audit trail
//  *               remarks:
//  *                 type: string
//  *     responses:
//  *       201:
//  *         description: Customer and card created with the migrated starting balance
//  *       409:
//  *         description: RFID already registered to a card
//  */
// cardRouter.post(
//   "/migrate-legacy",
//   validateRequestBody(migrateLegacyCustomerSchema),
//   migrateLegacyCustomerHandler,
// );

// /**
//  * @openapi
//  * /cards/{id}/reset:
//  *   post:
//  *     summary: Detach a card from its customer and free it up for reassignment - tenant_super_admin or location_admin only.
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
//   requirePermission("cards.reset"),
//   validateRequestBody(resetCardSchema),
//   resetCardHandler,
// );

// /**
//  * @openapi
//  * /cards/{id}/recycle:
//  *   post:
//  *     summary: Wipe a lost card's customer link and balance so it can be reused, WITHOUT touching the customer record - tenant_super_admin or location_admin only.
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
//   requirePermission("cards.reset"),
//   validateRequestBody(recycleLostCardSchema),
//   recycleLostCardHandler,
// );

// /**
//  * @openapi
//  * /cards/{id}/archive:
//  *   post:
//  *     summary: Soft-delete a card that's already been recycled and has no further use - tenant_super_admin or location_admin only.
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
//  *     summary: Reverse exactly one transaction's balance effect - only works if it's still the card's most recent transaction. tenant_super_admin or location_admin only.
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
//   requireReversalPermission(),
//   validateRequestBody(reverseTransactionSchema),
//   reverseTransactionHandler,
// );

// /**
//  * @openapi
//  * /cards/transactions/{transactionId}/reverse-today:
//  *   post:
//  *     summary: Reverse ANY of a card's transactions from today - not just the single most recent one. Everything on the card AFTER the target, today, is cascaded-reversed too (newest first) so the running balance stays correct. Refuses anything from an earlier day outright. tenant_super_admin or location_admin only - same tier as the plain reverse above.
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
//  *         description: Target transaction (and everything after it today) reversed
//  *       400:
//  *         description: Already reversed, a reversal entry itself, from an earlier day, or would push a balance below zero
//  *       404:
//  *         description: Transaction not found
//  */
// cardRouter.post(
//   "/transactions/:transactionId/reverse-today",
//   authorize("tenant_super_admin", "location_admin"),
//   requireReversalPermission(),
//   validateRequestBody(reverseTransactionSchema),
//   reverseTransactionCascadeHandler,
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
//  *     summary: List every card currently marked lost - who it belonged to, and what replaced it if already reissued.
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
//  *     summary: View card reset history - location_admin sees only their own branch, tenant_super_admin sees every branch.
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

// // NEW - which of today's recharges did this card reset wipe the
// // balance of? Read-only list that powers the "Fix sale" button.
// cardRouter.get(
//   "/reset-history/:resetLogId/reversible-sales",
//   authorize("tenant_super_admin", "location_admin"),
//   listReversibleSalesForResetHandler,
// );

// // NEW - reverse such a sale WITHOUT touching the card (its balance was
// // already wiped by the reset). The cash-drawer entry is reversed by the
// // existing wallet-transaction hook, same as a normal reversal. Admin
// // tier only, today only.
// cardRouter.post(
//   "/transactions/:transactionId/reverse-after-reset",
//   authorize("tenant_super_admin", "location_admin"),
//   requireReversalPermission(),
//   validateRequestBody(reverseTransactionSchema),
//   reverseSaleAfterResetHandler,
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
//  *     summary: Correct a mistakenly recorded payment mode (Cash tapped instead of UPI, etc). Does NOT reverse the transaction. Cashier and above.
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
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   validateRequestBody(editPaymentModeSchema),
//   editPaymentModeHandler,
// );
// cardRouter.post(
//   "/game-card",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(issueGameCardSchema),
//   issueGameCardHandler,
// );

// cardRouter.patch(
//   "/:id/game-entitlements",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(updateGameCardEntitlementsSchema),
//   updateGameCardEntitlementsHandler,
// );

// cardRouter.post(
//   "/:id/reset-party",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(resetPartyCardSchema),
//   resetPartyCardHandler,
// );
// cardRouter.get(
//   "/game-card-usage-report",
//   authorize("tenant_super_admin", "location_admin"),
//   getGameCardUsageReportHandler,
// );
// cardRouter.get(
//   "/package/:packageId/cards",
//   authorize("tenant_super_admin", "location_admin"),
//   getCardsForPackageHandler,
// );
// cardRouter.get(
//   "/game-cards",
//   authorize("tenant_super_admin", "location_admin"),
//   listGameCardsHandler,
// );
// cardRouter.post(
//   "/:id/block",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(blockCardSchema),
//   blockCardHandler,
// );
// cardRouter.post(
//   "/:id/unblock",
//   authorize("tenant_super_admin", "location_admin"),
//   unblockCardHandler,
// );
// cardRouter.post(
//   "/:id/decommission",
//   authorize("tenant_super_admin", "location_admin"),
//   decommissionGameCardHandler,
// );
// cardRouter.get(
//   "/party-cards-by-label",
//   authorize("tenant_super_admin", "location_admin"),
//   getCardsByPartyLabelHandler,
// );
// cardRouter.post(
//   "/party-assignments/:assignmentId/void",
//   authorize("tenant_super_admin", "location_admin"),
//   voidPartyCardAssignmentHandler,
// );
// cardRouter.get(
//   "/party-labels/recent",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getRecentPartyLabelsHandler,
// );
// // NEW - cashier can now see the Game Report too (one of the three
// // reports they're meant to have access to - Reports.jsx's own
// // CASHIER_ALLOWED_SECTIONS is what narrows the Reports PAGE down to
// // just these three; this is what actually lets the request through
// // at the API layer, which the page gating alone doesn't do).
// cardRouter.get(
//   "/reports/games",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getGameReportHandler,
// );
// cardRouter.get(
//   "/reports/games/:deviceId/plays",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getGamePlaysHandler,
// );
// cardRouter.get(
//   "/:id/game-summary",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getCardGameSummaryHandler,
// );

// /**
//  * @openapi
//  * /cards/merge:
//  *   post:
//  *     summary: Merge several of one customer's cards onto a single surviving card - every balance (main/bonus/tickets/play-time) moves onto targetCardId, and every sourceCardId is detached from the customer, zeroed, and marked unassigned (so it no longer shows as an active card anywhere in the app). tenant_super_admin or location_admin only - this moves real balance and permanently retires cards, same admin-only tier as Reset/Reverse-last-sale.
//  *     tags: [Cards]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [targetCardId, sourceCardIds]
//  *             properties:
//  *               targetCardId:
//  *                 type: string
//  *                 format: uuid
//  *               sourceCardIds:
//  *                 type: array
//  *                 items:
//  *                   type: string
//  *                   format: uuid
//  *               remarks:
//  *                 type: string
//  *     responses:
//  *       200:
//  *         description: Cards merged - the surviving card's new combined balances are returned
//  *       400:
//  *         description: Target/source not active, cards belong to different customers, or a source card is already unassigned
//  *       404:
//  *         description: Target or a source card not found
//  */
// cardRouter.post(
//   "/merge",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(mergeCardsSchema),
//   mergeCardsHandler,
// );

// export default cardRouter;

import express from "express";
import {
  lookupCardByRfidHandler,
  searchCardsForPosHandler,
  mergeCardsHandler,
  issueCardHandler,
  reissueCardHandler,
  rechargeCardHandler,
  getTransactionHistoryHandler,
  registerCustomerWithCardHandler,
  migrateLegacyCustomerHandler,
  resetCardHandler,
  recycleLostCardHandler,
  listLostCardsHandler,
  archiveCardHandler,
  reverseTransactionHandler,
  reverseTransactionCascadeHandler,
  addTicketsHandler,
  getCardStockStatusHandler,
  getCardResetHistoryHandler,
  getBranchCardCacheHandler,
  editPaymentModeHandler,
  resetPartyCardHandler,
  updateGameCardEntitlementsHandler,
  issueGameCardHandler,
  getGameCardUsageReportHandler,
  getCardsForPackageHandler,
  listGameCardsHandler,
  decommissionGameCardHandler,
  unblockCardHandler,
  blockCardHandler,
  getCardsByPartyLabelHandler,
  voidPartyCardAssignmentHandler,
  getRecentPartyLabelsHandler,
  getGameReportHandler,
  getCardGameSummaryHandler,
} from "../../controllers/card.controller";
// NEW - live per-game tap history (drill-down behind the Game Report)
import { getGamePlaysHandler } from "../../controllers/gamePlays.controller";
// NEW - fix a sale whose card was RESET before the sale was reversed
// (Reset History tab -> "Fix sale"). Card balance is never touched.
import {
  reverseSaleAfterResetHandler,
  listReversibleSalesForResetHandler,
} from "../../controllers/orphanSaleReversal.controller";
import { validateRequestBody } from "../../validators";
import {
  issueCardSchema,
  reissueCardSchema,
  registerCustomerWithCardSchema,
  resetPartyCardSchema,
  updateGameCardEntitlementsSchema,
  issueGameCardSchema,
  blockCardSchema,
  mergeCardsSchema,
} from "../../dto/card.dto";
import { migrateLegacyCustomerSchema } from "../../dto/migrateCustomer.dto";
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
// NEW - Super Admin can switch money / game reversals and card reset on or off per role.
import { requirePermission } from "../../middlewares/requirePermission.middleware";
import { requireReversalPermission } from "../../middlewares/requireReversalPermission.middleware";
import { auditMoney } from "../../middlewares/auditMoneyAction.middleware";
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
 *       404:
 *         description: No card registered for this RFID yet
 */
cardRouter.get("/rfid/:rfidUid", lookupCardByRfidHandler);

/**
 * @openapi
 * /cards/search-for-pos:
 *   get:
 *     summary: Fast search for the POS "Find a customer" (F2) flow and the reissue flow - find a customer/card by name, phone, or (partial) card number WITHOUT needing to tap the physical card. This is the fix for reissue's chicken-and-egg problem - a lost card can't be tapped, so this is how the cashier finds the right customer/card instead. Each matching CARD is its own row (not one row per customer), so a customer with several cards shows as several rows for the UI to render as a picker.
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *         description: Customer name, phone, or RFID/card number - prefix-matched for index use, so type the start of the value (not the middle).
 *     responses:
 *       200:
 *         description: Up to 8 best-matching cards, newest-active first. Empty array if nothing matches or query is too short.
 */
cardRouter.get("/search-for-pos", searchCardsForPosHandler);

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
 *     summary: Replace a lost/damaged/stolen card - balances carry over, old card is marked lost.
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
 *               newRfidUid:
 *                 type: string
 *               locationId:
 *                 type: string
 *                 format: uuid
 *               reason:
 *                 type: string
 *                 enum: [lost, damaged, stolen, other]
 *               remarks:
 *                 type: string
 *               feeAmount:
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
 *         description: Card reissued, balances carried over from the old card
 *       400:
 *         description: Card already lost, no customer on the card, fee below minimum, split mismatch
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
 * /cards/migrate-legacy:
 *   post:
 *     summary: Onboard a customer from the old, separate software system - cashier manually enters the balance/bonus/tickets shown on that other system's screen, taps a new blank card, and this creates the customer + card with that starting balance via a dedicated "migration_credit" transaction. Never counted as revenue in any report - deliberately a distinct transaction type from "recharge".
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
 *               legacyMainBalance:
 *                 type: number
 *                 default: 0
 *               legacyBonusBalance:
 *                 type: number
 *                 default: 0
 *               legacyTicketBalance:
 *                 type: integer
 *                 default: 0
 *               legacyReference:
 *                 type: string
 *                 description: Optional - old card number or ID from the legacy system, for audit trail
 *               remarks:
 *                 type: string
 *     responses:
 *       201:
 *         description: Customer and card created with the migrated starting balance
 *       409:
 *         description: RFID already registered to a card
 */
cardRouter.post(
  "/migrate-legacy",
  validateRequestBody(migrateLegacyCustomerSchema),
  migrateLegacyCustomerHandler,
);

/**
 * @openapi
 * /cards/{id}/reset:
 *   post:
 *     summary: Detach a card from its customer and free it up for reassignment - tenant_super_admin or location_admin only.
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
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("cards.reset"),
  validateRequestBody(resetCardSchema),
  resetCardHandler,
);

/**
 * @openapi
 * /cards/{id}/recycle:
 *   post:
 *     summary: Wipe a lost card's customer link and balance so it can be reused, WITHOUT touching the customer record - tenant_super_admin or location_admin only.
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
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("cards.reset"),
  validateRequestBody(recycleLostCardSchema),
  recycleLostCardHandler,
);

/**
 * @openapi
 * /cards/{id}/archive:
 *   post:
 *     summary: Soft-delete a card that's already been recycled and has no further use - tenant_super_admin or location_admin only.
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
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("cards.manage"),
  validateRequestBody(archiveCardSchema),
  archiveCardHandler,
);

/**
 * @openapi
 * /cards/transactions/{transactionId}/reverse:
 *   post:
 *     summary: Reverse exactly one transaction's balance effect - only works if it's still the card's most recent transaction. tenant_super_admin or location_admin only.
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
  // "cashier" is allowed through the role ceiling; whether a particular
  // cashier may really reverse is decided by requireReversalPermission()
  // (role matrix + person-specific grant). Without a grant a cashier
  // still gets a 403 exactly like before.
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requireReversalPermission(),
  validateRequestBody(reverseTransactionSchema),
  reverseTransactionHandler,
);

/**
 * @openapi
 * /cards/transactions/{transactionId}/reverse-today:
 *   post:
 *     summary: Reverse ANY of a card's transactions from today - not just the single most recent one. Everything on the card AFTER the target, today, is cascaded-reversed too (newest first) so the running balance stays correct. Refuses anything from an earlier day outright. tenant_super_admin or location_admin only - same tier as the plain reverse above.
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
 *         description: Target transaction (and everything after it today) reversed
 *       400:
 *         description: Already reversed, a reversal entry itself, from an earlier day, or would push a balance below zero
 *       404:
 *         description: Transaction not found
 */
cardRouter.post(
  "/transactions/:transactionId/reverse-today",
  // "cashier" is allowed through the role ceiling; whether a particular
  // cashier may really reverse is decided by requireReversalPermission()
  // (role matrix + person-specific grant). Without a grant a cashier
  // still gets a 403 exactly like before.
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requireReversalPermission(),
  validateRequestBody(reverseTransactionSchema),
  reverseTransactionCascadeHandler,
);
cardRouter.post(
  "/:id/tickets",
  validateRequestBody(addTicketsSchema),
  auditMoney({
    entityType: "money.tickets",
    action: "update",
    describe: ({ req, body }) => ({
      summary: `Added ${body.amountTickets} tickets to a card (${body.reason})`,
      amount: null,
      reason: [body.reason, body.remarks].filter(Boolean).join(" - ") || null,
      locationId: body.locationId,
      entityId: String(req.params.id),
      extra: { tickets: body.amountTickets, cardId: String(req.params.id) },
    }),
  }),
  addTicketsHandler,
);

cardRouter.get("/card-stock-status", getCardStockStatusHandler);

/**
 * @openapi
 * /cards/lost:
 *   get:
 *     summary: List every card currently marked lost - who it belonged to, and what replaced it if already reissued.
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
 *     summary: View card reset history - location_admin sees only their own branch, tenant_super_admin sees every branch.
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

// NEW - which of today's recharges did this card reset wipe the
// balance of? Read-only list that powers the "Fix sale" button.
cardRouter.get(
  "/reset-history/:resetLogId/reversible-sales",
  authorize("tenant_super_admin", "location_admin"),
  listReversibleSalesForResetHandler,
);

// NEW - reverse such a sale WITHOUT touching the card (its balance was
// already wiped by the reset). The cash-drawer entry is reversed by the
// existing wallet-transaction hook, same as a normal reversal. Admin
// tier only, today only.
cardRouter.post(
  "/transactions/:transactionId/reverse-after-reset",
  // "cashier" is allowed through the role ceiling; whether a particular
  // cashier may really reverse is decided by requireReversalPermission()
  // (role matrix + person-specific grant). Without a grant a cashier
  // still gets a 403 exactly like before.
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requireReversalPermission(),
  validateRequestBody(reverseTransactionSchema),
  reverseSaleAfterResetHandler,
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
 *     summary: Correct a mistakenly recorded payment mode (Cash tapped instead of UPI, etc). Does NOT reverse the transaction. Cashier and above.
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
cardRouter.post(
  "/game-card",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(issueGameCardSchema),
  issueGameCardHandler,
);

cardRouter.patch(
  "/:id/game-entitlements",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(updateGameCardEntitlementsSchema),
  updateGameCardEntitlementsHandler,
);

cardRouter.post(
  "/:id/reset-party",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(resetPartyCardSchema),
  resetPartyCardHandler,
);
cardRouter.get(
  "/game-card-usage-report",
  authorize("tenant_super_admin", "location_admin"),
  getGameCardUsageReportHandler,
);
cardRouter.get(
  "/package/:packageId/cards",
  authorize("tenant_super_admin", "location_admin"),
  getCardsForPackageHandler,
);
cardRouter.get(
  "/game-cards",
  authorize("tenant_super_admin", "location_admin"),
  listGameCardsHandler,
);
cardRouter.post(
  "/:id/block",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("cards.manage"),
  validateRequestBody(blockCardSchema),
  blockCardHandler,
);
cardRouter.post(
  "/:id/unblock",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("cards.manage"),
  unblockCardHandler,
);
cardRouter.post(
  "/:id/decommission",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("cards.manage"),
  decommissionGameCardHandler,
);
cardRouter.get(
  "/party-cards-by-label",
  authorize("tenant_super_admin", "location_admin"),
  getCardsByPartyLabelHandler,
);
cardRouter.post(
  "/party-assignments/:assignmentId/void",
  authorize("tenant_super_admin", "location_admin"),
  auditMoney({
    entityType: "money.party_void",
    action: "update",
    describe: ({ req, body }) => ({
      summary: "Voided a party card assignment",
      reason: body.reason || body.remarks || null,
      entityId: String(req.params.assignmentId),
    }),
  }),
  voidPartyCardAssignmentHandler,
);
cardRouter.get(
  "/party-labels/recent",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  getRecentPartyLabelsHandler,
);
// NEW - cashier can now see the Game Report too (one of the three
// reports they're meant to have access to - Reports.jsx's own
// CASHIER_ALLOWED_SECTIONS is what narrows the Reports PAGE down to
// just these three; this is what actually lets the request through
// at the API layer, which the page gating alone doesn't do).
cardRouter.get(
  "/reports/games",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  getGameReportHandler,
);
cardRouter.get(
  "/reports/games/:deviceId/plays",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  getGamePlaysHandler,
);
cardRouter.get(
  "/:id/game-summary",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  getCardGameSummaryHandler,
);

/**
 * @openapi
 * /cards/merge:
 *   post:
 *     summary: Merge several of one customer's cards onto a single surviving card - every balance (main/bonus/tickets/play-time) moves onto targetCardId, and every sourceCardId is detached from the customer, zeroed, and marked unassigned (so it no longer shows as an active card anywhere in the app). tenant_super_admin or location_admin only - this moves real balance and permanently retires cards, same admin-only tier as Reset/Reverse-last-sale.
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [targetCardId, sourceCardIds]
 *             properties:
 *               targetCardId:
 *                 type: string
 *                 format: uuid
 *               sourceCardIds:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: uuid
 *               remarks:
 *                 type: string
 *     responses:
 *       200:
 *         description: Cards merged - the surviving card's new combined balances are returned
 *       400:
 *         description: Target/source not active, cards belong to different customers, or a source card is already unassigned
 *       404:
 *         description: Target or a source card not found
 */
cardRouter.post(
  "/merge",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("cards.manage"),
  validateRequestBody(mergeCardsSchema),
  auditMoney({
    entityType: "money.merge",
    action: "update",
    describe: ({ body }) => ({
      summary: `Merged ${(body.sourceCardIds || []).length} card(s) into one card`,
      reason: body.remarks || null,
      entityId: body.targetCardId,
      extra: {
        targetCardId: body.targetCardId,
        sourceCardIds: body.sourceCardIds,
      },
    }),
  }),
  mergeCardsHandler,
);

export default cardRouter;
