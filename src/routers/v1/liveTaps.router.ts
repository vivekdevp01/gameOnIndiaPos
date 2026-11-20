// NEW FILE - src/routers/v1/liveTaps.router.ts
//
// GET /api/v1/cards/reports/live-taps
//
// Mounted in index.router.ts BEFORE the main /cards router, so card.router.ts
// itself is not touched. Same roles as the Game Report.
import express from "express";
import { getLiveTapsHandler } from "../../controllers/liveTaps.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const liveTapsRouter = express.Router();

/**
 * @openapi
 * /cards/reports/live-taps:
 *   get:
 *     summary: Live tap feed - latest taps, tickets and gifts on ALL games, newest first
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: query, name: startDate, schema: { type: string }, description: "YYYY-MM-DD (IST). Default today" }
 *       - { in: query, name: endDate, schema: { type: string } }
 *       - { in: query, name: locationId, schema: { type: string } }
 *       - { in: query, name: deviceId, schema: { type: string }, description: "Only this game" }
 *       - { in: query, name: q, schema: { type: string }, description: "Name, phone or card number" }
 *       - { in: query, name: includeStaffCards, schema: { type: boolean } }
 *       - { in: query, name: view, schema: { type: string, enum: [all, customers, party] }, description: "Which cards: default all = customers + party" }
 *       - { in: query, name: limit, schema: { type: integer }, description: "Default 100, max 300" }
 *       - { in: query, name: since, schema: { type: string }, description: "cursor from the last answer - returns only newer entries" }
 *       - { in: query, name: before, schema: { type: string }, description: "load older entries" }
 *     responses:
 *       200:
 *         description: Live taps
 */
liveTapsRouter.get(
  "/reports/live-taps",
  authenticate,
  authorize("tenant_super_admin", "location_admin", "cashier"),
  getLiveTapsHandler,
);

export default liveTapsRouter;
