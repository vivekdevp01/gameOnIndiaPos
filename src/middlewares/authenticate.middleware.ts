// // // import { Request, Response, NextFunction } from "express";
// // // import { verifyAuthToken } from "../utils/jwt";
// // // import { UnauthorizedError, ForbiddenError } from "../utils/errors/app.error";
// // // import Tenant from "../db/models/tenant";
// // // import { getCachedTenant, setCachedTenant } from "../utils/tenantCache";

// // // // FIXED - the actual gap: suspending a tenant only ever changed a
// // // // database row, nothing enforced it. A staff member already logged
// // // // in kept full access for up to 12 hours (JWT_EXPIRES_IN) after
// // // // suspension, and login() alone wasn't enough to close that window -
// // // // only a fresh login attempt would have been blocked. Checking here,
// // // // on every authenticated request, means suspension takes effect
// // // // immediately regardless of how long ago the token was issued.
// // // //
// // // // PERFORMANCE FIX - this originally queried MySQL on every single
// // // // authenticated request, which noticeably slowed the whole app down.
// // // // A tenant's status/plan changes rarely, so this checks a short-lived
// // // // in-memory cache first, only hitting the database on a miss.
// // // // Suspending/reactivating/changing a tenant's plan explicitly
// // // // invalidates their cache entry immediately, so the deliberate case
// // // // stays instant; the 30s TTL is purely a backstop.
// // // //
// // // const KIOSK_ALLOWED_PATHS: RegExp[] = [
// // //   /^\/api\/v1\/auth\/me$/,
// // //   /^\/api\/v1\/auth\/logout$/,
// // //   /^\/api\/v1\/auth\/change-password$/,
// // //   /^\/api\/v1\/locations(\/.*)?$/,
// // //   /^\/api\/v1\/soft-play(\/.*)?$/,
// // // ];
// // // // EXTENDED - the cache now also carries isInternal and plan, not just
// // // // status. requireFeature.middleware.ts (plan-based feature gating)
// // // // reads the same cached tenant row this middleware already
// // // // populates, rather than doing its own separate DB lookup.
// // // export async function authenticate(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const header = req.header("authorization");
// // //   if (!header || !header.startsWith("Bearer ")) {
// // //     throw new UnauthorizedError("Missing or invalid Authorization header");
// // //   }

// // //   const token = header.slice("Bearer ".length);

// // //   let payload;
// // //   try {
// // //     payload = verifyAuthToken(token);
// // //   } catch (err) {
// // //     throw new UnauthorizedError("Invalid or expired token");
// // //   }

// // //   // platform_admin has tenantId: null by design - nothing to check.
// // //   if (payload.tenantId) {
// // //     let tenantInfo = getCachedTenant(payload.tenantId);
// // //     if (tenantInfo === null) {
// // //       const tenant = await Tenant.findByPk(payload.tenantId);
// // //       tenantInfo = {
// // //         status: tenant?.status ?? "suspended",
// // //         isInternal: tenant?.isInternal ?? false,
// // //         plan: tenant?.plan ?? "starter",
// // //       };
// // //       setCachedTenant(payload.tenantId, tenantInfo);
// // //     }
// // //     if (tenantInfo.status !== "active") {
// // //       throw new ForbiddenError(
// // //         "Your company's account is currently suspended. Contact support to restore access.",
// // //       );
// // //     }
// // //   }
// // //   if (payload.kioskLocked) {
// // //     const path = req.originalUrl.split("?")[0];
// // //     const allowed = KIOSK_ALLOWED_PATHS.some((re) => re.test(path));
// // //     if (!allowed) {
// // //       throw new ForbiddenError(
// // //         "This account is restricted to the Soft Play display only.",
// // //       );
// // //     }
// // //   }

// // //   req.user = {
// // //     id: payload.sub,
// // //     tenantId: payload.tenantId,
// // //     role: payload.role as any,
// // //     scopeLevel: payload.scopeLevel,
// // //     locationIds: payload.locationIds,
// // //     kioskLocked: payload.kioskLocked, // NEW
// // //   };
// // //   next();
// // // }
// // import { Request, Response, NextFunction } from "express";
// // import { verifyAuthToken } from "../utils/jwt";
// // import { UnauthorizedError, ForbiddenError } from "../utils/errors/app.error";
// // import Tenant from "../db/models/tenant";
// // import { getCachedTenant, setCachedTenant } from "../utils/tenantCache";
// // import { getUserAuthState } from "../utils/userAuthCache";

// // // FIXED - the actual gap: suspending a tenant only ever changed a
// // // database row, nothing enforced it. A staff member already logged
// // // in kept full access for up to 12 hours (JWT_EXPIRES_IN) after
// // // suspension, and login() alone wasn't enough to close that window -
// // // only a fresh login attempt would have been blocked. Checking here,
// // // on every authenticated request, means suspension takes effect
// // // immediately regardless of how long ago the token was issued.
// // //
// // // PERFORMANCE FIX - this originally queried MySQL on every single
// // // authenticated request, which noticeably slowed the whole app down.
// // // A tenant's status/plan changes rarely, so this checks a short-lived
// // // in-memory cache first, only hitting the database on a miss.
// // // Suspending/reactivating/changing a tenant's plan explicitly
// // // invalidates their cache entry immediately, so the deliberate case
// // // stays instant; the 30s TTL is purely a backstop.
// // //
// // const KIOSK_ALLOWED_PATHS: RegExp[] = [
// //   /^\/api\/v1\/auth\/me$/,
// //   /^\/api\/v1\/auth\/logout$/,
// //   /^\/api\/v1\/auth\/change-password$/,
// //   /^\/api\/v1\/locations(\/.*)?$/,
// //   /^\/api\/v1\/soft-play(\/.*)?$/,
// // ];
// // // EXTENDED - the cache now also carries isInternal and plan, not just
// // // status. requireFeature.middleware.ts (plan-based feature gating)
// // // reads the same cached tenant row this middleware already
// // // populates, rather than doing its own separate DB lookup.
// // export async function authenticate(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const header = req.header("authorization");
// //   if (!header || !header.startsWith("Bearer ")) {
// //     throw new UnauthorizedError("Missing or invalid Authorization header");
// //   }

// //   const token = header.slice("Bearer ".length);

// //   let payload;
// //   try {
// //     payload = verifyAuthToken(token);
// //   } catch (err) {
// //     throw new UnauthorizedError("Invalid or expired token");
// //   }

// //   // Phase 1A - a valid signature is not enough. The user must still exist,
// //   // still be active, and the token must carry their CURRENT token_version
// //   // (bumped on password change, role/branch change, deactivation). This is
// //   // what makes "deactivate" and "log out everywhere" take effect on the next
// //   // request instead of when the 8h token finally expires.
// //   // Kill switch: AUTH_USER_CHECK=off skips it (rollback without a redeploy).
// //   if (process.env.AUTH_USER_CHECK !== "off") {
// //     const state = await getUserAuthState(payload.sub);
// //     if (!state || !state.isActive) {
// //       throw new UnauthorizedError(
// //         "Your account is no longer active. Please contact your manager.",
// //       );
// //     }
// //     if ((payload.tv ?? 0) !== state.tokenVersion) {
// //       throw new UnauthorizedError(
// //         "Your session has ended. Please sign in again.",
// //       );
// //     }
// //   }

// //   // platform_admin has tenantId: null by design - nothing to check.
// //   if (payload.tenantId) {
// //     let tenantInfo = getCachedTenant(payload.tenantId);
// //     if (tenantInfo === null) {
// //       const tenant = await Tenant.findByPk(payload.tenantId);
// //       tenantInfo = {
// //         status: tenant?.status ?? "suspended",
// //         isInternal: tenant?.isInternal ?? false,
// //         plan: tenant?.plan ?? "starter",
// //       };
// //       setCachedTenant(payload.tenantId, tenantInfo);
// //     }
// //     if (tenantInfo.status !== "active") {
// //       throw new ForbiddenError(
// //         "Your company's account is currently suspended. Contact support to restore access.",
// //       );
// //     }
// //   }
// //   if (payload.kioskLocked) {
// //     const path = req.originalUrl.split("?")[0];
// //     const allowed = KIOSK_ALLOWED_PATHS.some((re) => re.test(path));
// //     if (!allowed) {
// //       throw new ForbiddenError(
// //         "This account is restricted to the Soft Play display only.",
// //       );
// //     }
// //   }

// //   req.user = {
// //     id: payload.sub,
// //     tenantId: payload.tenantId,
// //     role: payload.role as any,
// //     scopeLevel: payload.scopeLevel,
// //     locationIds: payload.locationIds,
// //     kioskLocked: payload.kioskLocked, // NEW
// //   };
// //   next();
// // }

// // import { Request, Response, NextFunction } from "express";
// // import { verifyAuthToken } from "../utils/jwt";
// // import { UnauthorizedError, ForbiddenError } from "../utils/errors/app.error";
// // import Tenant from "../db/models/tenant";
// // import { getCachedTenant, setCachedTenant } from "../utils/tenantCache";

// // // FIXED - the actual gap: suspending a tenant only ever changed a
// // // database row, nothing enforced it. A staff member already logged
// // // in kept full access for up to 12 hours (JWT_EXPIRES_IN) after
// // // suspension, and login() alone wasn't enough to close that window -
// // // only a fresh login attempt would have been blocked. Checking here,
// // // on every authenticated request, means suspension takes effect
// // // immediately regardless of how long ago the token was issued.
// // //
// // // PERFORMANCE FIX - this originally queried MySQL on every single
// // // authenticated request, which noticeably slowed the whole app down.
// // // A tenant's status/plan changes rarely, so this checks a short-lived
// // // in-memory cache first, only hitting the database on a miss.
// // // Suspending/reactivating/changing a tenant's plan explicitly
// // // invalidates their cache entry immediately, so the deliberate case
// // // stays instant; the 30s TTL is purely a backstop.
// // //
// // const KIOSK_ALLOWED_PATHS: RegExp[] = [
// //   /^\/api\/v1\/auth\/me$/,
// //   /^\/api\/v1\/auth\/logout$/,
// //   /^\/api\/v1\/auth\/change-password$/,
// //   /^\/api\/v1\/locations(\/.*)?$/,
// //   /^\/api\/v1\/soft-play(\/.*)?$/,
// // ];
// // // EXTENDED - the cache now also carries isInternal and plan, not just
// // // status. requireFeature.middleware.ts (plan-based feature gating)
// // // reads the same cached tenant row this middleware already
// // // populates, rather than doing its own separate DB lookup.
// // export async function authenticate(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const header = req.header("authorization");
// //   if (!header || !header.startsWith("Bearer ")) {
// //     throw new UnauthorizedError("Missing or invalid Authorization header");
// //   }

// //   const token = header.slice("Bearer ".length);

// //   let payload;
// //   try {
// //     payload = verifyAuthToken(token);
// //   } catch (err) {
// //     throw new UnauthorizedError("Invalid or expired token");
// //   }

// //   // platform_admin has tenantId: null by design - nothing to check.
// //   if (payload.tenantId) {
// //     let tenantInfo = getCachedTenant(payload.tenantId);
// //     if (tenantInfo === null) {
// //       const tenant = await Tenant.findByPk(payload.tenantId);
// //       tenantInfo = {
// //         status: tenant?.status ?? "suspended",
// //         isInternal: tenant?.isInternal ?? false,
// //         plan: tenant?.plan ?? "starter",
// //       };
// //       setCachedTenant(payload.tenantId, tenantInfo);
// //     }
// //     if (tenantInfo.status !== "active") {
// //       throw new ForbiddenError(
// //         "Your company's account is currently suspended. Contact support to restore access.",
// //       );
// //     }
// //   }
// //   if (payload.kioskLocked) {
// //     const path = req.originalUrl.split("?")[0];
// //     const allowed = KIOSK_ALLOWED_PATHS.some((re) => re.test(path));
// //     if (!allowed) {
// //       throw new ForbiddenError(
// //         "This account is restricted to the Soft Play display only.",
// //       );
// //     }
// //   }

// //   req.user = {
// //     id: payload.sub,
// //     tenantId: payload.tenantId,
// //     role: payload.role as any,
// //     scopeLevel: payload.scopeLevel,
// //     locationIds: payload.locationIds,
// //     kioskLocked: payload.kioskLocked, // NEW
// //   };
// //   next();
// // }
// import { Request, Response, NextFunction } from "express";
// import { verifyAuthToken } from "../utils/jwt";
// import userSessionService from "../services/userSession.service";
// import { UnauthorizedError, ForbiddenError } from "../utils/errors/app.error";
// import Tenant from "../db/models/tenant";
// import { getCachedTenant, setCachedTenant } from "../utils/tenantCache";
// import { getUserAuthState } from "../utils/userAuthCache";

// // FIXED - the actual gap: suspending a tenant only ever changed a
// // database row, nothing enforced it. A staff member already logged
// // in kept full access for up to 12 hours (JWT_EXPIRES_IN) after
// // suspension, and login() alone wasn't enough to close that window -
// // only a fresh login attempt would have been blocked. Checking here,
// // on every authenticated request, means suspension takes effect
// // immediately regardless of how long ago the token was issued.
// //
// // PERFORMANCE FIX - this originally queried MySQL on every single
// // authenticated request, which noticeably slowed the whole app down.
// // A tenant's status/plan changes rarely, so this checks a short-lived
// // in-memory cache first, only hitting the database on a miss.
// // Suspending/reactivating/changing a tenant's plan explicitly
// // invalidates their cache entry immediately, so the deliberate case
// // stays instant; the 30s TTL is purely a backstop.
// //
// const KIOSK_ALLOWED_PATHS: RegExp[] = [
//   /^\/api\/v1\/auth\/me$/,
//   /^\/api\/v1\/auth\/logout$/,
//   /^\/api\/v1\/auth\/change-password$/,
//   /^\/api\/v1\/locations(\/.*)?$/,
//   /^\/api\/v1\/soft-play(\/.*)?$/,
// ];
// // EXTENDED - the cache now also carries isInternal and plan, not just
// // status. requireFeature.middleware.ts (plan-based feature gating)
// // reads the same cached tenant row this middleware already
// // populates, rather than doing its own separate DB lookup.
// export async function authenticate(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const header = req.header("authorization");
//   if (!header || !header.startsWith("Bearer ")) {
//     throw new UnauthorizedError("Missing or invalid Authorization header");
//   }

//   const token = header.slice("Bearer ".length);

//   let payload;
//   try {
//     payload = verifyAuthToken(token);
//   } catch (err) {
//     throw new UnauthorizedError("Invalid or expired token");
//   }

//   // Phase 1A - a valid signature is not enough. The user must still exist,
//   // still be active, and the token must carry their CURRENT token_version
//   // (bumped on password change, role/branch change, deactivation). This is
//   // what makes "deactivate" and "log out everywhere" take effect on the next
//   // request instead of when the 8h token finally expires.
//   // Kill switch: AUTH_USER_CHECK=off skips it (rollback without a redeploy).
//   if (process.env.AUTH_USER_CHECK !== "off") {
//     const state = await getUserAuthState(payload.sub);
//     if (!state || !state.isActive) {
//       throw new UnauthorizedError(
//         "Your account is no longer active. Please contact your manager.",
//       );
//     }
//     if ((payload.tv ?? 0) !== state.tokenVersion) {
//       throw new UnauthorizedError(
//         "Your session has ended. Please sign in again.",
//       );
//     }
//   }

//   // NEW (sessions) - a token that carries a session id must belong to a
//   // session that is still open: not ended by a logout or by an admin, not
//   // idle for too long, not expired. Tokens issued before sessions existed have
//   // no `sid` and are still accepted until they expire. SESSIONS=off skips
//   // this whole check.
//   if (payload.sid && userSessionService.enabled()) {
//     const s = await userSessionService.check(payload.sid, {
//       userId: payload.sub,
//       role: payload.role,
//       kioskLocked: payload.kioskLocked,
//     });
//     if (!s.ok) {
//       throw new UnauthorizedError(
//         s.reason === "idle"
//           ? "Your session has ended because you were away for a while. Please sign in again."
//           : "Your session has ended. Please sign in again.",
//       );
//     }
//   }

//   // platform_admin has tenantId: null by design - nothing to check.
//   if (payload.tenantId) {
//     let tenantInfo = getCachedTenant(payload.tenantId);
//     if (tenantInfo === null) {
//       const tenant = await Tenant.findByPk(payload.tenantId);
//       tenantInfo = {
//         status: tenant?.status ?? "suspended",
//         isInternal: tenant?.isInternal ?? false,
//         plan: tenant?.plan ?? "starter",
//       };
//       setCachedTenant(payload.tenantId, tenantInfo);
//     }
//     if (tenantInfo.status !== "active") {
//       throw new ForbiddenError(
//         "Your company's account is currently suspended. Contact support to restore access.",
//       );
//     }
//   }
//   if (payload.kioskLocked) {
//     const path = req.originalUrl.split("?")[0];
//     const allowed = KIOSK_ALLOWED_PATHS.some((re) => re.test(path));
//     if (!allowed) {
//       throw new ForbiddenError(
//         "This account is restricted to the Soft Play display only.",
//       );
//     }
//   }

//   req.user = {
//     id: payload.sub,
//     tenantId: payload.tenantId,
//     role: payload.role as any,
//     scopeLevel: payload.scopeLevel,
//     locationIds: payload.locationIds,
//     kioskLocked: payload.kioskLocked, // NEW
//     sessionId: payload.sid, // NEW (sessions) - undefined for older tokens
//   };
//   next();
// }

// // import { Request, Response, NextFunction } from "express";
// // import { verifyAuthToken } from "../utils/jwt";
// // import { UnauthorizedError, ForbiddenError } from "../utils/errors/app.error";
// // import Tenant from "../db/models/tenant";
// // import { getCachedTenant, setCachedTenant } from "../utils/tenantCache";

// // // FIXED - the actual gap: suspending a tenant only ever changed a
// // // database row, nothing enforced it. A staff member already logged
// // // in kept full access for up to 12 hours (JWT_EXPIRES_IN) after
// // // suspension, and login() alone wasn't enough to close that window -
// // // only a fresh login attempt would have been blocked. Checking here,
// // // on every authenticated request, means suspension takes effect
// // // immediately regardless of how long ago the token was issued.
// // //
// // // PERFORMANCE FIX - this originally queried MySQL on every single
// // // authenticated request, which noticeably slowed the whole app down.
// // // A tenant's status/plan changes rarely, so this checks a short-lived
// // // in-memory cache first, only hitting the database on a miss.
// // // Suspending/reactivating/changing a tenant's plan explicitly
// // // invalidates their cache entry immediately, so the deliberate case
// // // stays instant; the 30s TTL is purely a backstop.
// // //
// // const KIOSK_ALLOWED_PATHS: RegExp[] = [
// //   /^\/api\/v1\/auth\/me$/,
// //   /^\/api\/v1\/auth\/logout$/,
// //   /^\/api\/v1\/auth\/change-password$/,
// //   /^\/api\/v1\/locations(\/.*)?$/,
// //   /^\/api\/v1\/soft-play(\/.*)?$/,
// // ];
// // // EXTENDED - the cache now also carries isInternal and plan, not just
// // // status. requireFeature.middleware.ts (plan-based feature gating)
// // // reads the same cached tenant row this middleware already
// // // populates, rather than doing its own separate DB lookup.
// // export async function authenticate(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const header = req.header("authorization");
// //   if (!header || !header.startsWith("Bearer ")) {
// //     throw new UnauthorizedError("Missing or invalid Authorization header");
// //   }

// //   const token = header.slice("Bearer ".length);

// //   let payload;
// //   try {
// //     payload = verifyAuthToken(token);
// //   } catch (err) {
// //     throw new UnauthorizedError("Invalid or expired token");
// //   }

// //   // platform_admin has tenantId: null by design - nothing to check.
// //   if (payload.tenantId) {
// //     let tenantInfo = getCachedTenant(payload.tenantId);
// //     if (tenantInfo === null) {
// //       const tenant = await Tenant.findByPk(payload.tenantId);
// //       tenantInfo = {
// //         status: tenant?.status ?? "suspended",
// //         isInternal: tenant?.isInternal ?? false,
// //         plan: tenant?.plan ?? "starter",
// //       };
// //       setCachedTenant(payload.tenantId, tenantInfo);
// //     }
// //     if (tenantInfo.status !== "active") {
// //       throw new ForbiddenError(
// //         "Your company's account is currently suspended. Contact support to restore access.",
// //       );
// //     }
// //   }
// //   if (payload.kioskLocked) {
// //     const path = req.originalUrl.split("?")[0];
// //     const allowed = KIOSK_ALLOWED_PATHS.some((re) => re.test(path));
// //     if (!allowed) {
// //       throw new ForbiddenError(
// //         "This account is restricted to the Soft Play display only.",
// //       );
// //     }
// //   }

// //   req.user = {
// //     id: payload.sub,
// //     tenantId: payload.tenantId,
// //     role: payload.role as any,
// //     scopeLevel: payload.scopeLevel,
// //     locationIds: payload.locationIds,
// //     kioskLocked: payload.kioskLocked, // NEW
// //   };
// //   next();
// // }
// import { Request, Response, NextFunction } from "express";
// import { verifyAuthToken } from "../utils/jwt";
// import { UnauthorizedError, ForbiddenError } from "../utils/errors/app.error";
// import Tenant from "../db/models/tenant";
// import { getCachedTenant, setCachedTenant } from "../utils/tenantCache";
// import { getUserAuthState } from "../utils/userAuthCache";

// // FIXED - the actual gap: suspending a tenant only ever changed a
// // database row, nothing enforced it. A staff member already logged
// // in kept full access for up to 12 hours (JWT_EXPIRES_IN) after
// // suspension, and login() alone wasn't enough to close that window -
// // only a fresh login attempt would have been blocked. Checking here,
// // on every authenticated request, means suspension takes effect
// // immediately regardless of how long ago the token was issued.
// //
// // PERFORMANCE FIX - this originally queried MySQL on every single
// // authenticated request, which noticeably slowed the whole app down.
// // A tenant's status/plan changes rarely, so this checks a short-lived
// // in-memory cache first, only hitting the database on a miss.
// // Suspending/reactivating/changing a tenant's plan explicitly
// // invalidates their cache entry immediately, so the deliberate case
// // stays instant; the 30s TTL is purely a backstop.
// //
// const KIOSK_ALLOWED_PATHS: RegExp[] = [
//   /^\/api\/v1\/auth\/me$/,
//   /^\/api\/v1\/auth\/logout$/,
//   /^\/api\/v1\/auth\/change-password$/,
//   /^\/api\/v1\/locations(\/.*)?$/,
//   /^\/api\/v1\/soft-play(\/.*)?$/,
// ];
// // EXTENDED - the cache now also carries isInternal and plan, not just
// // status. requireFeature.middleware.ts (plan-based feature gating)
// // reads the same cached tenant row this middleware already
// // populates, rather than doing its own separate DB lookup.
// export async function authenticate(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const header = req.header("authorization");
//   if (!header || !header.startsWith("Bearer ")) {
//     throw new UnauthorizedError("Missing or invalid Authorization header");
//   }

//   const token = header.slice("Bearer ".length);

//   let payload;
//   try {
//     payload = verifyAuthToken(token);
//   } catch (err) {
//     throw new UnauthorizedError("Invalid or expired token");
//   }

//   // Phase 1A - a valid signature is not enough. The user must still exist,
//   // still be active, and the token must carry their CURRENT token_version
//   // (bumped on password change, role/branch change, deactivation). This is
//   // what makes "deactivate" and "log out everywhere" take effect on the next
//   // request instead of when the 8h token finally expires.
//   // Kill switch: AUTH_USER_CHECK=off skips it (rollback without a redeploy).
//   if (process.env.AUTH_USER_CHECK !== "off") {
//     const state = await getUserAuthState(payload.sub);
//     if (!state || !state.isActive) {
//       throw new UnauthorizedError(
//         "Your account is no longer active. Please contact your manager.",
//       );
//     }
//     if ((payload.tv ?? 0) !== state.tokenVersion) {
//       throw new UnauthorizedError(
//         "Your session has ended. Please sign in again.",
//       );
//     }
//   }

//   // platform_admin has tenantId: null by design - nothing to check.
//   if (payload.tenantId) {
//     let tenantInfo = getCachedTenant(payload.tenantId);
//     if (tenantInfo === null) {
//       const tenant = await Tenant.findByPk(payload.tenantId);
//       tenantInfo = {
//         status: tenant?.status ?? "suspended",
//         isInternal: tenant?.isInternal ?? false,
//         plan: tenant?.plan ?? "starter",
//       };
//       setCachedTenant(payload.tenantId, tenantInfo);
//     }
//     if (tenantInfo.status !== "active") {
//       throw new ForbiddenError(
//         "Your company's account is currently suspended. Contact support to restore access.",
//       );
//     }
//   }
//   if (payload.kioskLocked) {
//     const path = req.originalUrl.split("?")[0];
//     const allowed = KIOSK_ALLOWED_PATHS.some((re) => re.test(path));
//     if (!allowed) {
//       throw new ForbiddenError(
//         "This account is restricted to the Soft Play display only.",
//       );
//     }
//   }

//   req.user = {
//     id: payload.sub,
//     tenantId: payload.tenantId,
//     role: payload.role as any,
//     scopeLevel: payload.scopeLevel,
//     locationIds: payload.locationIds,
//     kioskLocked: payload.kioskLocked, // NEW
//   };
//   next();
// }

// import { Request, Response, NextFunction } from "express";
// import { verifyAuthToken } from "../utils/jwt";
// import { UnauthorizedError, ForbiddenError } from "../utils/errors/app.error";
// import Tenant from "../db/models/tenant";
// import { getCachedTenant, setCachedTenant } from "../utils/tenantCache";

// // FIXED - the actual gap: suspending a tenant only ever changed a
// // database row, nothing enforced it. A staff member already logged
// // in kept full access for up to 12 hours (JWT_EXPIRES_IN) after
// // suspension, and login() alone wasn't enough to close that window -
// // only a fresh login attempt would have been blocked. Checking here,
// // on every authenticated request, means suspension takes effect
// // immediately regardless of how long ago the token was issued.
// //
// // PERFORMANCE FIX - this originally queried MySQL on every single
// // authenticated request, which noticeably slowed the whole app down.
// // A tenant's status/plan changes rarely, so this checks a short-lived
// // in-memory cache first, only hitting the database on a miss.
// // Suspending/reactivating/changing a tenant's plan explicitly
// // invalidates their cache entry immediately, so the deliberate case
// // stays instant; the 30s TTL is purely a backstop.
// //
// const KIOSK_ALLOWED_PATHS: RegExp[] = [
//   /^\/api\/v1\/auth\/me$/,
//   /^\/api\/v1\/auth\/logout$/,
//   /^\/api\/v1\/auth\/change-password$/,
//   /^\/api\/v1\/locations(\/.*)?$/,
//   /^\/api\/v1\/soft-play(\/.*)?$/,
// ];
// // EXTENDED - the cache now also carries isInternal and plan, not just
// // status. requireFeature.middleware.ts (plan-based feature gating)
// // reads the same cached tenant row this middleware already
// // populates, rather than doing its own separate DB lookup.
// export async function authenticate(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const header = req.header("authorization");
//   if (!header || !header.startsWith("Bearer ")) {
//     throw new UnauthorizedError("Missing or invalid Authorization header");
//   }

//   const token = header.slice("Bearer ".length);

//   let payload;
//   try {
//     payload = verifyAuthToken(token);
//   } catch (err) {
//     throw new UnauthorizedError("Invalid or expired token");
//   }

//   // platform_admin has tenantId: null by design - nothing to check.
//   if (payload.tenantId) {
//     let tenantInfo = getCachedTenant(payload.tenantId);
//     if (tenantInfo === null) {
//       const tenant = await Tenant.findByPk(payload.tenantId);
//       tenantInfo = {
//         status: tenant?.status ?? "suspended",
//         isInternal: tenant?.isInternal ?? false,
//         plan: tenant?.plan ?? "starter",
//       };
//       setCachedTenant(payload.tenantId, tenantInfo);
//     }
//     if (tenantInfo.status !== "active") {
//       throw new ForbiddenError(
//         "Your company's account is currently suspended. Contact support to restore access.",
//       );
//     }
//   }
//   if (payload.kioskLocked) {
//     const path = req.originalUrl.split("?")[0];
//     const allowed = KIOSK_ALLOWED_PATHS.some((re) => re.test(path));
//     if (!allowed) {
//       throw new ForbiddenError(
//         "This account is restricted to the Soft Play display only.",
//       );
//     }
//   }

//   req.user = {
//     id: payload.sub,
//     tenantId: payload.tenantId,
//     role: payload.role as any,
//     scopeLevel: payload.scopeLevel,
//     locationIds: payload.locationIds,
//     kioskLocked: payload.kioskLocked, // NEW
//   };
//   next();
// }
import { Request, Response, NextFunction } from "express";
import { verifyAuthToken } from "../utils/jwt";
import userSessionService from "../services/userSession.service";
import counterGuard from "../services/counterGuard.service";
import { UnauthorizedError, ForbiddenError } from "../utils/errors/app.error";
import Tenant from "../db/models/tenant";
import { getCachedTenant, setCachedTenant } from "../utils/tenantCache";
import { getUserAuthState } from "../utils/userAuthCache";

// FIXED - the actual gap: suspending a tenant only ever changed a
// database row, nothing enforced it. A staff member already logged
// in kept full access for up to 12 hours (JWT_EXPIRES_IN) after
// suspension, and login() alone wasn't enough to close that window -
// only a fresh login attempt would have been blocked. Checking here,
// on every authenticated request, means suspension takes effect
// immediately regardless of how long ago the token was issued.
//
// PERFORMANCE FIX - this originally queried MySQL on every single
// authenticated request, which noticeably slowed the whole app down.
// A tenant's status/plan changes rarely, so this checks a short-lived
// in-memory cache first, only hitting the database on a miss.
// Suspending/reactivating/changing a tenant's plan explicitly
// invalidates their cache entry immediately, so the deliberate case
// stays instant; the 30s TTL is purely a backstop.
//
const KIOSK_ALLOWED_PATHS: RegExp[] = [
  /^\/api\/v1\/auth\/me$/,
  /^\/api\/v1\/auth\/logout$/,
  /^\/api\/v1\/auth\/change-password$/,
  /^\/api\/v1\/locations(\/.*)?$/,
  /^\/api\/v1\/soft-play(\/.*)?$/,
];
// EXTENDED - the cache now also carries isInternal and plan, not just
// status. requireFeature.middleware.ts (plan-based feature gating)
// reads the same cached tenant row this middleware already
// populates, rather than doing its own separate DB lookup.
export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const header = req.header("authorization");
  if (!header || !header.startsWith("Bearer ")) {
    throw new UnauthorizedError("Missing or invalid Authorization header");
  }

  const token = header.slice("Bearer ".length);

  let payload;
  try {
    payload = verifyAuthToken(token);
  } catch (err) {
    throw new UnauthorizedError("Invalid or expired token");
  }

  // Phase 1A - a valid signature is not enough. The user must still exist,
  // still be active, and the token must carry their CURRENT token_version
  // (bumped on password change, role/branch change, deactivation). This is
  // what makes "deactivate" and "log out everywhere" take effect on the next
  // request instead of when the 8h token finally expires.
  // Kill switch: AUTH_USER_CHECK=off skips it (rollback without a redeploy).
  if (process.env.AUTH_USER_CHECK !== "off") {
    const state = await getUserAuthState(payload.sub);
    if (!state || !state.isActive) {
      throw new UnauthorizedError(
        "Your account is no longer active. Please contact your manager.",
      );
    }
    if ((payload.tv ?? 0) !== state.tokenVersion) {
      throw new UnauthorizedError(
        "Your session has ended. Please sign in again.",
      );
    }
  }

  // NEW (sessions) - a token that carries a session id must belong to a
  // session that is still open: not ended by a logout or by an admin, not
  // idle for too long, not expired. Tokens issued before sessions existed have
  // no `sid` and are still accepted until they expire. SESSIONS=off skips
  // this whole check.
  let sessionClient: string | undefined;
  if (payload.sid && userSessionService.enabled()) {
    const s = await userSessionService.check(payload.sid, {
      userId: payload.sub,
      role: payload.role,
      kioskLocked: payload.kioskLocked,
    });
    if (!s.ok) {
      throw new UnauthorizedError(
        s.reason === "idle"
          ? "Your session has ended because you were away for a while. Please sign in again."
          : "Your session has ended. Please sign in again.",
      );
    }
    sessionClient = s.client;
  }

  // platform_admin has tenantId: null by design - nothing to check.
  if (payload.tenantId) {
    let tenantInfo = getCachedTenant(payload.tenantId);
    if (tenantInfo === null) {
      const tenant = await Tenant.findByPk(payload.tenantId);
      tenantInfo = {
        status: tenant?.status ?? "suspended",
        isInternal: tenant?.isInternal ?? false,
        plan: tenant?.plan ?? "starter",
      };
      setCachedTenant(payload.tenantId, tenantInfo);
    }
    if (tenantInfo.status !== "active") {
      throw new ForbiddenError(
        "Your company's account is currently suspended. Contact support to restore access.",
      );
    }
  }
  // NEW (counters) - a session opened on a counter must be used from that
  // counter (signed request); in "enforce" an old desktop session without a
  // counter is refused. No effect for companies in "off" mode or DEVICE_MAPPING=off.
  await counterGuard.enforceOnRequest({
    tenantId: payload.tenantId,
    role: payload.role,
    kioskLocked: payload.kioskLocked,
    cid: payload.cid,
    sessionClient,
  });

  if (payload.kioskLocked) {
    const path = req.originalUrl.split("?")[0];
    const allowed = KIOSK_ALLOWED_PATHS.some((re) => re.test(path));
    if (!allowed) {
      throw new ForbiddenError(
        "This account is restricted to the Soft Play display only.",
      );
    }
  }

  req.user = {
    id: payload.sub,
    tenantId: payload.tenantId,
    role: payload.role as any,
    scopeLevel: payload.scopeLevel,
    locationIds: payload.locationIds,
    kioskLocked: payload.kioskLocked, // NEW
    sessionId: payload.sid, // NEW (sessions) - undefined for older tokens
  };
  next();
}
