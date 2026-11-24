// src/middlewares/loginRateLimit.middleware.ts
//
// IP-level brake on /auth/login and /auth/refresh. This is the first of two
// layers; the second is the per-account lockout inside auth.service.login().
//
// A whole shop (counters, managers) often shares one public IP, so the limit
// is deliberately generous and counts only FAILED logins (status >= 400).
// A successful login does not use up the allowance.
//
// NOTE: the counter lives in this server's memory. With more than one app
// instance each instance counts separately; the per-account lockout in the
// database still applies across all of them.
import rateLimit, { ipKeyGenerator } from "express-rate-limit";

const FIFTEEN_MIN = 15 * 60 * 1000;

export const loginIpLimiter = rateLimit({
  windowMs: FIFTEEN_MIN,
  limit: 60,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => ipKeyGenerator(req.ip || "unknown"),
  message: {
    success: false,
    message: "Too many failed sign-in attempts. Please wait a few minutes and try again.",
  },
});

export const refreshIpLimiter = rateLimit({
  windowMs: FIFTEEN_MIN,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => ipKeyGenerator(req.ip || "unknown"),
  message: {
    success: false,
    message: "Too many token refresh requests. Please wait a few minutes.",
  },
});