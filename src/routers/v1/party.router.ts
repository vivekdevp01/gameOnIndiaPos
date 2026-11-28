// // // // src/routers/v1/party.router.ts
// // // import express from "express";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";
// // // import { validateRequestBody } from "../../validators";
// // // import {
// // //   createPartyHandler,
// // //   getPartyHandler,
// // //   listPartiesHandler,
// // //   addCardsToPartyHandler,
// // //   voidPartyHandler,
// // //   decommissionAllPartyCardsHandler,
// // //   getPartyBillHandler,
// // //   setPartyPricingHandler,
// // //   removePartyCardsHandler,
// // //   settlePartyHandler,
// // //   previewPurgePartyHandler,
// // //   purgePartyHandler,
// // // } from "../../controllers/party.controller";
// // // import {
// // //   createPartySchema,
// // //   addCardsToPartySchema,
// // //   voidPartySchema,
// // //   setPartyPricingSchema,
// // //   removePartyCardsSchema,
// // //   purgePartySchema,
// // // } from "../../dto/party.dto";

// // // const partyRouter = express.Router();
// // // partyRouter.use(authenticate);

// // // // CHANGED - "cashier" added to create, list, detail, add-cards and
// // // // decommission. Cashiers now get, all from the POS "More" tab:
// // // //   - "Create party card" → POST /
// // // //   - "Add cards" to a party that's still running → GET /:id (to load
// // // //     the party's current cards/timing/rate first) + POST /:id/cards
// // // //   - "Decommission cards" once the event is over → POST /:id/
// // // //     decommission-cards
// // // //   - the list itself (GET /) to show the cashier which of their
// // // //     branch's parties can still take more cards or still have cards
// // // //     to free up
// // // // Only voiding a party stays admin-only - correcting a mistaken party
// // // // record is a manager-level call, not something cashier needs.
// // // partyRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   validateRequestBody(createPartySchema),
// // //   createPartyHandler,
// // // );
// // // partyRouter.get(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   listPartiesHandler,
// // // );
// // // partyRouter.get(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   getPartyHandler,
// // // );
// // // partyRouter.post(
// // //   "/:id/cards",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   validateRequestBody(addCardsToPartySchema),
// // //   addCardsToPartyHandler,
// // // );
// // // partyRouter.post(
// // //   "/:id/void",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(voidPartySchema),
// // //   voidPartyHandler,
// // // );
// // // partyRouter.post(
// // //   "/:id/decommission-cards",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   decommissionAllPartyCardsHandler,
// // // );

// // // // ---------------------------------------------------------------------
// // // // NEW - open bill (see the whole bill, change rate/discount, take unused
// // // // cards off, settle) and the super-admin "remove test party".
// // // // ---------------------------------------------------------------------
// // // partyRouter.get(
// // //   "/:id/bill",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   getPartyBillHandler,
// // // );
// // // // rate / discount: manager (max 10%) or super admin only - a cashier can't
// // // // discount, and the service also enforces the percentage cap.
// // // partyRouter.post(
// // //   "/:id/pricing",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(setPartyPricingSchema),
// // //   setPartyPricingHandler,
// // // );
// // // partyRouter.post(
// // //   "/:id/remove-cards",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   validateRequestBody(removePartyCardsSchema),
// // //   removePartyCardsHandler,
// // // );
// // // partyRouter.post(
// // //   "/:id/settle",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   settlePartyHandler,
// // // );
// // // partyRouter.get(
// // //   "/:id/purge-preview",
// // //   authorize("tenant_super_admin"),
// // //   previewPurgePartyHandler,
// // // );
// // // partyRouter.post(
// // //   "/:id/purge",
// // //   authorize("tenant_super_admin"),
// // //   validateRequestBody(purgePartySchema),
// // //   purgePartyHandler,
// // // );

// // // export default partyRouter;

// // // src/routers/v1/party.router.ts
// // import express from "express";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";
// // import { validateRequestBody } from "../../validators";
// // import {
// //   createPartyHandler,
// //   getPartyHandler,
// //   listPartiesHandler,
// //   addCardsToPartyHandler,
// //   voidPartyHandler,
// //   decommissionAllPartyCardsHandler,
// //   getPartyBillHandler,
// //   logPartyBillPrintHandler,
// //   setPartyPricingHandler,
// //   removePartyCardsHandler,
// //   settlePartyHandler,
// //   previewPurgePartyHandler,
// //   purgePartyHandler,
// // } from "../../controllers/party.controller";
// // import {
// //   createPartySchema,
// //   addCardsToPartySchema,
// //   voidPartySchema,
// //   setPartyPricingSchema,
// //   removePartyCardsSchema,
// //   purgePartySchema,
// // } from "../../dto/party.dto";

// // const partyRouter = express.Router();
// // partyRouter.use(authenticate);

// // // CHANGED - "cashier" added to create, list, detail, add-cards and
// // // decommission. Cashiers now get, all from the POS "More" tab:
// // //   - "Create party card" → POST /
// // //   - "Add cards" to a party that's still running → GET /:id (to load
// // //     the party's current cards/timing/rate first) + POST /:id/cards
// // //   - "Decommission cards" once the event is over → POST /:id/
// // //     decommission-cards
// // //   - the list itself (GET /) to show the cashier which of their
// // //     branch's parties can still take more cards or still have cards
// // //     to free up
// // // Only voiding a party stays admin-only - correcting a mistaken party
// // // record is a manager-level call, not something cashier needs.
// // partyRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   validateRequestBody(createPartySchema),
// //   createPartyHandler,
// // );
// // partyRouter.get(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   listPartiesHandler,
// // );
// // partyRouter.get(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getPartyHandler,
// // );
// // partyRouter.post(
// //   "/:id/cards",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   validateRequestBody(addCardsToPartySchema),
// //   addCardsToPartyHandler,
// // );
// // partyRouter.post(
// //   "/:id/void",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(voidPartySchema),
// //   voidPartyHandler,
// // );
// // partyRouter.post(
// //   "/:id/decommission-cards",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   decommissionAllPartyCardsHandler,
// // );

// // // ---------------------------------------------------------------------
// // // NEW - open bill (see the whole bill, change rate/discount, take unused
// // // cards off, settle) and the super-admin "remove test party".
// // // ---------------------------------------------------------------------
// // partyRouter.get(
// //   "/:id/bill",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getPartyBillHandler,
// // );
// // // NEW - audit entry for a printed bill / test print (nothing else changes)
// // partyRouter.post(
// //   "/:id/bill-print",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   logPartyBillPrintHandler,
// // );
// // // rate / discount: manager (max 10%) or super admin only - a cashier can't
// // // discount, and the service also enforces the percentage cap.
// // partyRouter.post(
// //   "/:id/pricing",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(setPartyPricingSchema),
// //   setPartyPricingHandler,
// // );
// // partyRouter.post(
// //   "/:id/remove-cards",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   validateRequestBody(removePartyCardsSchema),
// //   removePartyCardsHandler,
// // );
// // partyRouter.post(
// //   "/:id/settle",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   settlePartyHandler,
// // );
// // partyRouter.get(
// //   "/:id/purge-preview",
// //   authorize("tenant_super_admin"),
// //   previewPurgePartyHandler,
// // );
// // partyRouter.post(
// //   "/:id/purge",
// //   authorize("tenant_super_admin"),
// //   validateRequestBody(purgePartySchema),
// //   purgePartyHandler,
// // );

// // export default partyRouter;
// // // src/routers/v1/party.router.ts
// // import express from "express";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";
// // import { validateRequestBody } from "../../validators";
// // import {
// //   createPartyHandler,
// //   getPartyHandler,
// //   listPartiesHandler,
// //   addCardsToPartyHandler,
// //   voidPartyHandler,
// //   decommissionAllPartyCardsHandler,
// //   getPartyBillHandler,
// //   setPartyPricingHandler,
// //   removePartyCardsHandler,
// //   settlePartyHandler,
// //   previewPurgePartyHandler,
// //   purgePartyHandler,
// // } from "../../controllers/party.controller";
// // import {
// //   createPartySchema,
// //   addCardsToPartySchema,
// //   voidPartySchema,
// //   setPartyPricingSchema,
// //   removePartyCardsSchema,
// //   purgePartySchema,
// // } from "../../dto/party.dto";

// // const partyRouter = express.Router();
// // partyRouter.use(authenticate);

// // // CHANGED - "cashier" added to create, list, detail, add-cards and
// // // decommission. Cashiers now get, all from the POS "More" tab:
// // //   - "Create party card" → POST /
// // //   - "Add cards" to a party that's still running → GET /:id (to load
// // //     the party's current cards/timing/rate first) + POST /:id/cards
// // //   - "Decommission cards" once the event is over → POST /:id/
// // //     decommission-cards
// // //   - the list itself (GET /) to show the cashier which of their
// // //     branch's parties can still take more cards or still have cards
// // //     to free up
// // // Only voiding a party stays admin-only - correcting a mistaken party
// // // record is a manager-level call, not something cashier needs.
// // partyRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   validateRequestBody(createPartySchema),
// //   createPartyHandler,
// // );
// // partyRouter.get(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   listPartiesHandler,
// // );
// // partyRouter.get(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getPartyHandler,
// // );
// // partyRouter.post(
// //   "/:id/cards",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   validateRequestBody(addCardsToPartySchema),
// //   addCardsToPartyHandler,
// // );
// // partyRouter.post(
// //   "/:id/void",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(voidPartySchema),
// //   voidPartyHandler,
// // );
// // partyRouter.post(
// //   "/:id/decommission-cards",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   decommissionAllPartyCardsHandler,
// // );

// // // ---------------------------------------------------------------------
// // // NEW - open bill (see the whole bill, change rate/discount, take unused
// // // cards off, settle) and the super-admin "remove test party".
// // // ---------------------------------------------------------------------
// // partyRouter.get(
// //   "/:id/bill",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getPartyBillHandler,
// // );
// // // rate / discount: manager (max 10%) or super admin only - a cashier can't
// // // discount, and the service also enforces the percentage cap.
// // partyRouter.post(
// //   "/:id/pricing",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(setPartyPricingSchema),
// //   setPartyPricingHandler,
// // );
// // partyRouter.post(
// //   "/:id/remove-cards",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   validateRequestBody(removePartyCardsSchema),
// //   removePartyCardsHandler,
// // );
// // partyRouter.post(
// //   "/:id/settle",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   settlePartyHandler,
// // );
// // partyRouter.get(
// //   "/:id/purge-preview",
// //   authorize("tenant_super_admin"),
// //   previewPurgePartyHandler,
// // );
// // partyRouter.post(
// //   "/:id/purge",
// //   authorize("tenant_super_admin"),
// //   validateRequestBody(purgePartySchema),
// //   purgePartyHandler,
// // );

// // export default partyRouter;

// // src/routers/v1/party.router.ts
// import express from "express";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";
// import { validateRequestBody } from "../../validators";
// import {
//   createPartyHandler,
//   getPartyHandler,
//   listPartiesHandler,
//   addCardsToPartyHandler,
//   voidPartyHandler,
//   decommissionAllPartyCardsHandler,
//   getPartyBillHandler,
//   logPartyBillPrintHandler,
//   setPartyPricingHandler,
//   removePartyCardsHandler,
//   settlePartyHandler,
//   setLostCardsHandler,
//   addPartyChargeHandler,
//   removePartyChargeHandler,
//   waivePartyChargeHandler,
//   previewPurgePartyHandler,
//   purgePartyHandler,
// } from "../../controllers/party.controller";
// import {
//   createPartySchema,
//   addCardsToPartySchema,
//   voidPartySchema,
//   setPartyPricingSchema,
//   removePartyCardsSchema,
//   purgePartySchema,
//   settlePartySchema,
//   setLostCardsSchema,
//   addPartyChargeSchema,
//   waivePartyChargeSchema,
// } from "../../dto/party.dto";

// const partyRouter = express.Router();
// partyRouter.use(authenticate);

// // CHANGED - "cashier" added to create, list, detail, add-cards and
// // decommission. Cashiers now get, all from the POS "More" tab:
// //   - "Create party card" → POST /
// //   - "Add cards" to a party that's still running → GET /:id (to load
// //     the party's current cards/timing/rate first) + POST /:id/cards
// //   - "Decommission cards" once the event is over → POST /:id/
// //     decommission-cards
// //   - the list itself (GET /) to show the cashier which of their
// //     branch's parties can still take more cards or still have cards
// //     to free up
// // Only voiding a party stays admin-only - correcting a mistaken party
// // record is a manager-level call, not something cashier needs.
// partyRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   validateRequestBody(createPartySchema),
//   createPartyHandler,
// );
// partyRouter.get(
//   "/",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   listPartiesHandler,
// );
// partyRouter.get(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getPartyHandler,
// );
// partyRouter.post(
//   "/:id/cards",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   validateRequestBody(addCardsToPartySchema),
//   addCardsToPartyHandler,
// );
// partyRouter.post(
//   "/:id/void",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(voidPartySchema),
//   voidPartyHandler,
// );
// partyRouter.post(
//   "/:id/decommission-cards",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   decommissionAllPartyCardsHandler,
// );

// // ---------------------------------------------------------------------
// // NEW - open bill (see the whole bill, change rate/discount, take unused
// // cards off, settle) and the super-admin "remove test party".
// // ---------------------------------------------------------------------
// partyRouter.get(
//   "/:id/bill",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getPartyBillHandler,
// );
// // NEW - audit entry for a printed bill / test print (nothing else changes)
// partyRouter.post(
//   "/:id/bill-print",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   logPartyBillPrintHandler,
// );
// // rate / discount: manager (max 10%) or super admin only - a cashier can't
// // discount, and the service also enforces the percentage cap.
// partyRouter.post(
//   "/:id/pricing",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(setPartyPricingSchema),
//   setPartyPricingHandler,
// );
// partyRouter.post(
//   "/:id/remove-cards",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   validateRequestBody(removePartyCardsSchema),
//   removePartyCardsHandler,
// );
// partyRouter.post(
//   "/:id/settle",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   validateRequestBody(settlePartySchema),
//   settlePartyHandler,
// );
// // Phase 2 - bill charges. The cards tally is open to the counter (cashier);
// // extra lines and waives are manager / owner only (the service checks the
// // waive limit too).
// partyRouter.put(
//   "/:id/lost-cards",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   validateRequestBody(setLostCardsSchema),
//   setLostCardsHandler,
// );
// partyRouter.post(
//   "/:id/charges",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(addPartyChargeSchema),
//   addPartyChargeHandler,
// );
// partyRouter.delete(
//   "/:id/charges/:chargeId",
//   authorize("tenant_super_admin", "location_admin"),
//   removePartyChargeHandler,
// );
// partyRouter.post(
//   "/:id/charges/:chargeId/waive",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(waivePartyChargeSchema),
//   waivePartyChargeHandler,
// );
// partyRouter.get(
//   "/:id/purge-preview",
//   authorize("tenant_super_admin"),
//   previewPurgePartyHandler,
// );
// partyRouter.post(
//   "/:id/purge",
//   authorize("tenant_super_admin"),
//   validateRequestBody(purgePartySchema),
//   purgePartyHandler,
// );

// export default partyRouter;

// // src/routers/v1/party.router.ts
// import express from "express";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";
// import { validateRequestBody } from "../../validators";
// import {
//   createPartyHandler,
//   getPartyHandler,
//   listPartiesHandler,
//   addCardsToPartyHandler,
//   voidPartyHandler,
//   decommissionAllPartyCardsHandler,
//   getPartyBillHandler,
//   setPartyPricingHandler,
//   removePartyCardsHandler,
//   settlePartyHandler,
//   previewPurgePartyHandler,
//   purgePartyHandler,
// } from "../../controllers/party.controller";
// import {
//   createPartySchema,
//   addCardsToPartySchema,
//   voidPartySchema,
//   setPartyPricingSchema,
//   removePartyCardsSchema,
//   purgePartySchema,
// } from "../../dto/party.dto";

// const partyRouter = express.Router();
// partyRouter.use(authenticate);

// // CHANGED - "cashier" added to create, list, detail, add-cards and
// // decommission. Cashiers now get, all from the POS "More" tab:
// //   - "Create party card" → POST /
// //   - "Add cards" to a party that's still running → GET /:id (to load
// //     the party's current cards/timing/rate first) + POST /:id/cards
// //   - "Decommission cards" once the event is over → POST /:id/
// //     decommission-cards
// //   - the list itself (GET /) to show the cashier which of their
// //     branch's parties can still take more cards or still have cards
// //     to free up
// // Only voiding a party stays admin-only - correcting a mistaken party
// // record is a manager-level call, not something cashier needs.
// partyRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   validateRequestBody(createPartySchema),
//   createPartyHandler,
// );
// partyRouter.get(
//   "/",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   listPartiesHandler,
// );
// partyRouter.get(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getPartyHandler,
// );
// partyRouter.post(
//   "/:id/cards",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   validateRequestBody(addCardsToPartySchema),
//   addCardsToPartyHandler,
// );
// partyRouter.post(
//   "/:id/void",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(voidPartySchema),
//   voidPartyHandler,
// );
// partyRouter.post(
//   "/:id/decommission-cards",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   decommissionAllPartyCardsHandler,
// );

// // ---------------------------------------------------------------------
// // NEW - open bill (see the whole bill, change rate/discount, take unused
// // cards off, settle) and the super-admin "remove test party".
// // ---------------------------------------------------------------------
// partyRouter.get(
//   "/:id/bill",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getPartyBillHandler,
// );
// // rate / discount: manager (max 10%) or super admin only - a cashier can't
// // discount, and the service also enforces the percentage cap.
// partyRouter.post(
//   "/:id/pricing",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(setPartyPricingSchema),
//   setPartyPricingHandler,
// );
// partyRouter.post(
//   "/:id/remove-cards",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   validateRequestBody(removePartyCardsSchema),
//   removePartyCardsHandler,
// );
// partyRouter.post(
//   "/:id/settle",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   settlePartyHandler,
// );
// partyRouter.get(
//   "/:id/purge-preview",
//   authorize("tenant_super_admin"),
//   previewPurgePartyHandler,
// );
// partyRouter.post(
//   "/:id/purge",
//   authorize("tenant_super_admin"),
//   validateRequestBody(purgePartySchema),
//   purgePartyHandler,
// );

// export default partyRouter;

// src/routers/v1/party.router.ts
import express from "express";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { validateRequestBody } from "../../validators";
import {
  createPartyHandler,
  getPartyHandler,
  listPartiesHandler,
  addCardsToPartyHandler,
  extendPartyCardsHandler,
  voidPartyHandler,
  decommissionAllPartyCardsHandler,
  getPartyBillHandler,
  logPartyBillPrintHandler,
  setPartyPricingHandler,
  removePartyCardsHandler,
  settlePartyHandler,
  setLostCardsHandler,
  addPartyChargeHandler,
  removePartyChargeHandler,
  waivePartyChargeHandler,
  previewPurgePartyHandler,
  purgePartyHandler,
} from "../../controllers/party.controller";
import {
  createPartySchema,
  addCardsToPartySchema,
  extendPartySchema,
  voidPartySchema,
  setPartyPricingSchema,
  removePartyCardsSchema,
  purgePartySchema,
  settlePartySchema,
  setLostCardsSchema,
  addPartyChargeSchema,
  waivePartyChargeSchema,
} from "../../dto/party.dto";

const partyRouter = express.Router();
partyRouter.use(authenticate);

// CHANGED - "cashier" added to create, list, detail, add-cards and
// decommission. Cashiers now get, all from the POS "More" tab:
//   - "Create party card" → POST /
//   - "Add cards" to a party that's still running → GET /:id (to load
//     the party's current cards/timing/rate first) + POST /:id/cards
//   - "Decommission cards" once the event is over → POST /:id/
//     decommission-cards
//   - the list itself (GET /) to show the cashier which of their
//     branch's parties can still take more cards or still have cards
//     to free up
// Only voiding a party stays admin-only - correcting a mistaken party
// record is a manager-level call, not something cashier needs.
partyRouter.post(
  "/",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  validateRequestBody(createPartySchema),
  createPartyHandler,
);
partyRouter.get(
  "/",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  listPartiesHandler,
);
partyRouter.get(
  "/:id",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  getPartyHandler,
);
partyRouter.post(
  "/:id/cards",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  validateRequestBody(addCardsToPartySchema),
  addCardsToPartyHandler,
);
partyRouter.post(
  "/:id/extend",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  validateRequestBody(extendPartySchema),
  extendPartyCardsHandler,
);
partyRouter.post(
  "/:id/void",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(voidPartySchema),
  voidPartyHandler,
);
partyRouter.post(
  "/:id/decommission-cards",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  decommissionAllPartyCardsHandler,
);

// ---------------------------------------------------------------------
// NEW - open bill (see the whole bill, change rate/discount, take unused
// cards off, settle) and the super-admin "remove test party".
// ---------------------------------------------------------------------
partyRouter.get(
  "/:id/bill",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  getPartyBillHandler,
);
// NEW - audit entry for a printed bill / test print (nothing else changes)
partyRouter.post(
  "/:id/bill-print",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  logPartyBillPrintHandler,
);
// rate / discount: manager (max 10%) or super admin only - a cashier can't
// discount, and the service also enforces the percentage cap.
partyRouter.post(
  "/:id/pricing",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(setPartyPricingSchema),
  setPartyPricingHandler,
);
partyRouter.post(
  "/:id/remove-cards",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  validateRequestBody(removePartyCardsSchema),
  removePartyCardsHandler,
);
partyRouter.post(
  "/:id/settle",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  validateRequestBody(settlePartySchema),
  settlePartyHandler,
);
// Phase 2 - bill charges. The cards tally is open to the counter (cashier);
// extra lines and waives are manager / owner only (the service checks the
// waive limit too).
partyRouter.put(
  "/:id/lost-cards",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  validateRequestBody(setLostCardsSchema),
  setLostCardsHandler,
);
partyRouter.post(
  "/:id/charges",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(addPartyChargeSchema),
  addPartyChargeHandler,
);
partyRouter.delete(
  "/:id/charges/:chargeId",
  authorize("tenant_super_admin", "location_admin"),
  removePartyChargeHandler,
);
partyRouter.post(
  "/:id/charges/:chargeId/waive",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(waivePartyChargeSchema),
  waivePartyChargeHandler,
);
partyRouter.get(
  "/:id/purge-preview",
  authorize("tenant_super_admin"),
  previewPurgePartyHandler,
);
partyRouter.post(
  "/:id/purge",
  authorize("tenant_super_admin"),
  validateRequestBody(purgePartySchema),
  purgePartyHandler,
);

export default partyRouter;
