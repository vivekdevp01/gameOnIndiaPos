// src/routers/v1/keycard.router.ts
// NEW (Reader Key Card) - mounted at /keycards. Super admin (all branches) + branch manager (own branches only, enforced in the service).
import express from "express";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { validateRequestBody } from "../../validators";
import {
  getKeyStatusHandler,
  getSettingsHandler,
  upsertSettingsHandler,
  planKeycardHandler,
  verifyKeycardHandler,
  confirmKeycardHandler,
  failKeycardHandler,
  lostKeycardHandler,
  erasePlanKeycardHandler,
  confirmEraseKeycardHandler,
  listKeycardsHandler,
} from "../../controllers/keycard.controller";
import {
  upsertKeycardSettingsSchema,
  planKeycardSchema,
  verifyKeycardSchema,
  confirmKeycardSchema,
  failKeycardSchema,
  lostKeycardSchema,
  erasePlanKeycardSchema,
  confirmEraseKeycardSchema,
} from "../../dto/keycard.dto";

const keycardRouter = express.Router();
keycardRouter.use(authenticate);
keycardRouter.use(authorize("tenant_super_admin", "location_admin"));

/**
 * @openapi
 * /keycards/key-status:
 *   get:
 *     summary: Are the Key Card keys configured, and are they the public TEST keys?
 *     tags: [KeyCards]
 */
keycardRouter.get("/key-status", getKeyStatusHandler);

/**
 * @openapi
 * /keycards/settings/{locationId}:
 *   get:
 *     summary: A branch's Key Card settings (secrets are never returned)
 *     tags: [KeyCards]
 *   put:
 *     summary: Create/update a branch's Key Card settings
 *     tags: [KeyCards]
 */
keycardRouter.get("/settings/:locationId", getSettingsHandler);
keycardRouter.put(
  "/settings/:locationId",
  validateRequestBody(upsertKeycardSettingsSchema),
  upsertSettingsHandler,
);

/**
 * @openapi
 * /keycards/plan:
 *   post:
 *     summary: Create the write plan (blocks + keys) for one card
 *     tags: [KeyCards]
 */
keycardRouter.post(
  "/plan",
  validateRequestBody(planKeycardSchema),
  planKeycardHandler,
);

/**
 * @openapi
 * /keycards:
 *   get:
 *     summary: List Key Cards made (filter by locationId, status)
 *     tags: [KeyCards]
 */
keycardRouter.get("/", listKeycardsHandler);

keycardRouter.post(
  "/:id/verify",
  validateRequestBody(verifyKeycardSchema),
  verifyKeycardHandler,
);
keycardRouter.post(
  "/:id/confirm",
  validateRequestBody(confirmKeycardSchema),
  confirmKeycardHandler,
);
keycardRouter.post(
  "/:id/fail",
  validateRequestBody(failKeycardSchema),
  failKeycardHandler,
);
keycardRouter.post(
  "/:id/lost",
  validateRequestBody(lostKeycardSchema),
  lostKeycardHandler,
);
keycardRouter.post(
  "/:id/erase-plan",
  validateRequestBody(erasePlanKeycardSchema),
  erasePlanKeycardHandler,
);
keycardRouter.post(
  "/:id/erase-confirm",
  validateRequestBody(confirmEraseKeycardSchema),
  confirmEraseKeycardHandler,
);

export default keycardRouter;
