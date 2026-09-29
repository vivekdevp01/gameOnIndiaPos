// src/routers/v1/loginLog.router.ts
import express from "express";
import { listLoginLogsHandler } from "../../controllers/loginLog.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const loginLogRouter = express.Router();

/**
 * @openapi
 * /login-logs:
 *   get:
 *     summary: View login/logout activity, scoped by role
 *     tags: [LoginLogs]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Login activity, scoped to the caller's role
 */
loginLogRouter.get(
  "/",
  authenticate,
  authorize("platform_admin", "tenant_super_admin", "location_admin"),
  listLoginLogsHandler,
);

export default loginLogRouter;
