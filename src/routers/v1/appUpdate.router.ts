// src/routers/v1/appUpdate.router.ts   mounted at /api/v1/updates
import express from "express";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import { authenticate } from "../../middlewares/authenticate.middleware";
import {
  checkUpdateHandler,
  reportUpdateHandler,
  updateFeedHandler,
} from "../../controllers/appUpdate.controller";

const appUpdateRouter = express.Router();

// A POS checks every few hours; these limits only stop a runaway loop.
const perUserLimiter = (limit: number) =>
  rateLimit({
    windowMs: 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) =>
      (req as any).user?.id || ipKeyGenerator(req.ip || "unknown"),
    message: {
      success: false,
      message: "Too many update requests - slow down",
    },
  });
// The feed carries no login (the download engine can't send one), so it is
// limited per IP. A whole shop shares one IP, hence the generous number.
const feedLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => ipKeyGenerator(req.ip || "unknown"),
  message: { success: false, message: "Too many requests" },
});

// NO login: protected by a short-lived signed ticket inside the URL path.
appUpdateRouter.get("/feed/:ticket/latest.yml", feedLimiter, updateFeedHandler);

appUpdateRouter.post(
  "/check",
  authenticate,
  perUserLimiter(30),
  checkUpdateHandler,
);
appUpdateRouter.post(
  "/report",
  authenticate,
  perUserLimiter(60),
  reportUpdateHandler,
);

export default appUpdateRouter;
