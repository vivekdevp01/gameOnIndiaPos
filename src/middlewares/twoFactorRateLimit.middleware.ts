// src/middlewares/twoFactorRateLimit.middleware.ts
//
// IP brake on the public 2-step endpoints (code check, first-time setup).
// Counts only FAILED requests, like the login limiter. The per-person lock in
// twoFactor.service (5 wrong codes -> wait) is the second layer.
import rateLimit, { ipKeyGenerator } from "express-rate-limit";

export const twoFactorIpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => ipKeyGenerator(req.ip || "unknown"),
  message: {
    success: false,
    message: "Too many attempts. Please wait a few minutes and try again.",
  },
});
