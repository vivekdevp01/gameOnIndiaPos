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
// } from "../../controllers/party.controller";
// import {
//   createPartySchema,
//   addCardsToPartySchema,
//   voidPartySchema,
// } from "../../dto/party.dto";

// const partyRouter = express.Router();
// partyRouter.use(authenticate);

// partyRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(createPartySchema),
//   createPartyHandler,
// );
// partyRouter.get(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   listPartiesHandler,
// );
// partyRouter.get(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   getPartyHandler,
// );
// partyRouter.post(
//   "/:id/cards",
//   authorize("tenant_super_admin", "location_admin"),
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
//   authorize("tenant_super_admin", "location_admin"),
//   decommissionAllPartyCardsHandler,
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
  voidPartyHandler,
  decommissionAllPartyCardsHandler,
} from "../../controllers/party.controller";
import {
  createPartySchema,
  addCardsToPartySchema,
  voidPartySchema,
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

export default partyRouter;
