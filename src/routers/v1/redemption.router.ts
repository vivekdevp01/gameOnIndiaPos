// import express from "express";
// import {
//   tapLookupHandler,
//   confirmRedemptionHandler,
// } from "../../controllers/redemption.controller";
// import { validateRequestBody } from "../../validators";
// import { tapLookupSchema, createRedemptionSchema } from "../../dto/prize.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";

// const redemptionRouter = express.Router();
// redemptionRouter.use(authenticate);

// /**
//  * @openapi
//  * /redemptions/tap-lookup:
//  *   post:
//  *     summary: Scan/enter a card at the redemption counter - returns the customer and their ticket balance
//  *     tags: [Redemptions]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [card_uid]
//  *             properties:
//  *               card_uid:
//  *                 type: string
//  *                 example: 31D53084
//  *     responses:
//  *       200:
//  *         description: Customer found, with ticket balance
//  *       400:
//  *         description: Card is blocked/expired/lost
//  *       404:
//  *         description: Card not registered
//  */
// redemptionRouter.post(
//   "/tap-lookup",
//   validateRequestBody(tapLookupSchema),
//   tapLookupHandler,
// );

// /**
//  * @openapi
//  * /redemptions:
//  *   post:
//  *     summary: Confirm a redemption - deducts tickets, decrements prize stock, all atomically
//  *     tags: [Redemptions]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [customer_id, items]
//  *             properties:
//  *               customer_id:
//  *                 type: string
//  *                 format: uuid
//  *               items:
//  *                 type: array
//  *                 items:
//  *                   type: object
//  *                   properties:
//  *                     prize_id:
//  *                       type: string
//  *                       format: uuid
//  *                     qty:
//  *                       type: integer
//  *     responses:
//  *       201:
//  *         description: Redemption completed, returns remaining_tickets
//  *       400:
//  *         description: Not enough tickets, or not enough stock for one of the prizes
//  *       404:
//  *         description: No active card found for this customer, or a prize doesn't exist
//  */
// redemptionRouter.post(
//   "/",
//   validateRequestBody(createRedemptionSchema),
//   confirmRedemptionHandler,
// );

// export default redemptionRouter;

import express from "express";
import {
  tapLookupHandler,
  confirmRedemptionHandler,
} from "../../controllers/redemption.controller";
import { validateRequestBody } from "../../validators";
import { tapLookupSchema, createRedemptionSchema } from "../../dto/prize.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { requirePermission } from "../../middlewares/requirePermission.middleware";

const redemptionRouter = express.Router();
redemptionRouter.use(authenticate);

/**
 * @openapi
 * /redemptions/tap-lookup:
 *   post:
 *     summary: Scan/enter a card at the redemption counter - returns the customer and their ticket balance
 *     tags: [Redemptions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [card_uid]
 *             properties:
 *               card_uid:
 *                 type: string
 *                 example: 31D53084
 *     responses:
 *       200:
 *         description: Customer found, with ticket balance
 *       400:
 *         description: Card is blocked/expired/lost
 *       404:
 *         description: Card not registered
 */
redemptionRouter.post(
  "/tap-lookup",
  validateRequestBody(tapLookupSchema),
  tapLookupHandler,
);

/**
 * @openapi
 * /redemptions:
 *   post:
 *     summary: Confirm a redemption - deducts tickets, decrements prize stock, all atomically
 *     tags: [Redemptions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [customer_id, items]
 *             properties:
 *               customer_id:
 *                 type: string
 *                 format: uuid
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     prize_id:
 *                       type: string
 *                       format: uuid
 *                     qty:
 *                       type: integer
 *     responses:
 *       201:
 *         description: Redemption completed, returns remaining_tickets
 *       400:
 *         description: Not enough tickets, or not enough stock for one of the prizes
 *       404:
 *         description: No active card found for this customer, or a prize doesn't exist
 */
redemptionRouter.post(
  "/",
  requirePermission("redemption.redeem"),
  validateRequestBody(createRedemptionSchema),
  confirmRedemptionHandler,
);

export default redemptionRouter;
