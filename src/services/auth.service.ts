// // import bcrypt from "bcryptjs";
// // import { userRepository } from "../repositories/user.repository";
// // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // import {
// //   UnauthorizedError,
// //   NotFoundError,
// //   BadRequestError,
// //   ForbiddenError,
// // } from "../utils/errors/app.error";
// // import Tenant from "../db/models/tenant";
// // import Plan from "../db/models/plan";
// // import loginLogService from "./loginLog.service";

// // interface AuthResult {
// //   token: string;
// //   user: {
// //     id: string;
// //     name: string;
// //     username: string;
// //     role: string;
// //     tenantId: string | null;
// //     locationIds: string[];
// //     is_internal: boolean;
// //     plan_features: string[];
// //     kioskLocked: boolean;
// //   };
// // }

// // class AuthService {
// //   async login(
// //     username: string,
// //     password: string,
// //     ipAddress: string | null,
// //     userAgent: string | null,
// //   ): Promise<AuthResult> {
// //     const user = await userRepository.findByUsernameWithRole(username);
// //     if (!user || !user.isActive) {
// //       // Same error for "no such user" and "wrong password" on purpose -
// //       // never reveal which one it was, that leaks which usernames exist.
// //       throw new UnauthorizedError("Invalid username or password");
// //     }

// //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// //     if (!passwordMatches) {
// //       throw new UnauthorizedError("Invalid username or password");
// //     }

// //     // NEW - the actual gap that let a suspended tenant's staff keep
// //     // logging in freely. platform_admin has tenantId: null and skips
// //     // this entirely - there's no tenant to check for them.
// //     let tenantFeatureInfo: {
// //       isInternal: boolean;
// //       planFeatures: string[];
// //     } | null = null;
// //     if (user.tenantId) {
// //       const tenant = await Tenant.findByPk(user.tenantId);
// //       if (!tenant || tenant.status !== "active") {
// //         throw new ForbiddenError(
// //           "Your company's account is currently suspended. Contact support to restore access.",
// //         );
// //       }
// //       // NEW - resolved once here (reusing the same tenant row already
// //       // fetched for the suspension check above) and returned to the
// //       // frontend, so it knows which features this tenant's plan
// //       // actually includes without a separate round-trip.
// //       const plan = await Plan.findByPk(tenant.plan);
// //       tenantFeatureInfo = {
// //         isInternal: tenant.isInternal,
// //         planFeatures: plan?.features ?? [],
// //       };
// //     }

// //     const role = (user as any).Role;
// //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// //     const token = signAuthToken({
// //       sub: user.id,
// //       tenantId: user.tenantId,
// //       role: role.name,
// //       scopeLevel: role.scopeLevel,
// //       locationIds,
// //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// //     });

// //     // NEW - records this login for the audit trail (Login/Logout
// //     // Activity Log). Placed here, after every validation above has
// //     // already succeeded, so a failed attempt (wrong password,
// //     // suspended tenant) never gets logged as a "login". Fire-and-
// //     // forget by design (loginLogService.record() never throws) - a
// //     // logging hiccup must never block a real login.
// //     loginLogService.record({
// //       userId: user.id,
// //       tenantId: user.tenantId,
// //       roleName: role.name,
// //       action: "login",
// //       ipAddress,
// //       userAgent,
// //     });

// //     return {
// //       token,
// //       user: {
// //         id: user.id,
// //         name: user.name,
// //         username: user.username,
// //         role: role.name,
// //         tenantId: user.tenantId,
// //         locationIds,
// //         kioskLocked: user.kioskLocked, // NEW
// //         // NEW - lets the frontend gate nav/UI without a separate
// //         // round-trip. Both null/empty for platform_admin (no tenant).
// //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// //       },
// //     };
// //   }

// //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// //   // logged-in user's current profile using only the token, no separate
// //   // username/password needed.
// //   async getCurrentUser(userId: string) {
// //     const user = await userRepository.findByIdWithRole(userId);
// //     if (!user || !user.isActive) {
// //       throw new NotFoundError("User not found");
// //     }

// //     const role = (user as any).Role;

// //     let isInternal = false;
// //     let planFeatures: string[] = [];
// //     if (user.tenantId) {
// //       const tenant = await Tenant.findByPk(user.tenantId);
// //       if (tenant) {
// //         isInternal = tenant.isInternal;
// //         const plan = await Plan.findByPk(tenant.plan);
// //         planFeatures = plan?.features ?? [];
// //       }
// //     }

// //     return {
// //       id: user.id,
// //       name: user.name,
// //       username: user.username,
// //       role: role.name,
// //       tenantId: user.tenantId,
// //       is_internal: isInternal,
// //       plan_features: planFeatures,
// //       kioskLocked: user.kioskLocked, // NEW
// //     };
// //   }

// //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// //   // that to actually change, rather than being a suggestion nobody acts on.
// //   async changePassword(
// //     userId: string,
// //     oldPassword: string,
// //     newPassword: string,
// //   ): Promise<void> {
// //     const user = await userRepository.findById(userId);
// //     if (!user) {
// //       throw new NotFoundError("User not found");
// //     }

// //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// //     if (!matches) {
// //       throw new BadRequestError("Current password is incorrect");
// //     }

// //     if (newPassword.length < 8) {
// //       throw new BadRequestError("New password must be at least 8 characters");
// //     }

// //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// //     await user.save();
// //   }

// //   // Issues a fresh token from a still-valid one, without re-asking for
// //   // username/password - lets a frontend silently extend a session.
// //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// //     let payload: AuthTokenPayload;
// //     try {
// //       payload = verifyAuthToken(oldToken);
// //     } catch {
// //       throw new UnauthorizedError("Invalid or expired token");
// //     }

// //     const token = signAuthToken({
// //       sub: payload.sub,
// //       tenantId: payload.tenantId,
// //       role: payload.role,
// //       scopeLevel: payload.scopeLevel,
// //       locationIds: payload.locationIds,
// //     });

// //     return { token };
// //   }

// //   // NEW - the actual logout endpoint's backing logic. Tokens are
// //   // stateless (no server-side session to invalidate), so this doesn't
// //   // technically "log the user out" - the frontend discards its own
// //   // token regardless of what happens here. What this genuinely does
// //   // is record that a logout HAPPENED, so the Login/Logout Activity
// //   // Log shows a complete login+logout picture instead of logins only.
// //   async logout(
// //     userId: string,
// //     tenantId: string | null,
// //     roleName: string,
// //     ipAddress: string | null,
// //     userAgent: string | null,
// //   ): Promise<void> {
// //     await loginLogService.record({
// //       userId,
// //       tenantId,
// //       roleName,
// //       action: "logout",
// //       ipAddress,
// //       userAgent,
// //     });
// //   }

// //   private async resolveLocationIds(
// //     userId: string,
// //     scopeLevel: string,
// //   ): Promise<string[]> {
// //     if (scopeLevel === "location") {
// //       return userRepository.getLocationIds(userId);
// //     }
// //     return [];
// //   }
// // }

// // export default new AuthService();

// import bcrypt from "bcryptjs";
// import { userRepository } from "../repositories/user.repository";
// import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// import {
//   UnauthorizedError,
//   NotFoundError,
//   BadRequestError,
//   ForbiddenError,
//   TooManyRequestsError,
// } from "../utils/errors/app.error";
// import Tenant from "../db/models/tenant";
// import Plan from "../db/models/plan";
// import User from "../db/models/user";
// import loginLogService from "./loginLog.service";
// import userSessionService from "./userSession.service";
// import {
//   getRoleDefinition,
//   isRoleAvailableForTenant,
//   isRoleEnabled,
// } from "../constants/roles.registry";

// interface AuthResult {
//   token: string;
//   user: {
//     id: string;
//     name: string;
//     username: string;
//     role: string;
//     tenantId: string | null;
//     locationIds: string[];
//     is_internal: boolean;
//     plan_features: string[];
//     kioskLocked: boolean;
//   };
// }

// // Phase 1A - temporary lockout after repeated wrong passwords.
// // 5 wrong passwords in a row -> that account cannot sign in for 15 minutes.
// // A correct password resets the counter. Tunable without a code change.
// const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;

// // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // we still run one bcrypt compare against it, so "no such user" and "wrong
// // password" take about the same time and can't be told apart by timing.
// const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// const SUSPENDED_MESSAGE =
//   "Your company's account is currently suspended. Contact support to restore access.";

// class AuthService {
//   async login(
//     username: string,
//     password: string,
//     ipAddress: string | null,
//     userAgent: string | null,
//   ): Promise<AuthResult> {
//     const user = await userRepository.findByUsernameWithRole(username);
//     if (!user) {
//       // Same error for "no such user" and "wrong password" on purpose -
//       // never reveal which one it was, that leaks which usernames exist.
//       await bcrypt.compare(password, DUMMY_HASH);
//       throw new UnauthorizedError("Invalid username or password");
//     }

//     const role = (user as any).Role;
//     const logFail = (reason: string) =>
//       loginLogService.record({
//         userId: user.id,
//         tenantId: user.tenantId,
//         roleName: role.name,
//         action: "login_failed",
//         reason,
//         ipAddress,
//         userAgent,
//       });

//     // Locked: don't even look at the password while the lock is on, so a
//     // guesser gets nothing from the lock window.
//     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
//       const minutes = Math.max(
//         1,
//         Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000),
//       );
//       logFail("locked");
//       throw new TooManyRequestsError(
//         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
//       );
//     }

//     if (!user.isActive) {
//       await bcrypt.compare(password, DUMMY_HASH);
//       logFail("inactive");
//       throw new UnauthorizedError("Invalid username or password");
//     }

//     const passwordMatches = await bcrypt.compare(password, user.passwordHash);
//     if (!passwordMatches) {
//       await this.registerFailedAttempt(user.id);
//       logFail("wrong_password");
//       throw new UnauthorizedError("Invalid username or password");
//     }

//     // Phase 1B - a role that is defined in the registry but not switched on
//     // (or not allowed in this kind of tenant) cannot sign in, even if a row
//     // for it was created by hand. Roles unknown to the registry keep the old
//     // behaviour.
//     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
//       logFail("role_disabled");
//       throw new ForbiddenError(
//         "This account type is not enabled yet. Please contact support.",
//       );
//     }

//     // The actual gap that let a suspended tenant's staff keep logging in
//     // freely. platform_admin has tenantId: null and skips this entirely -
//     // there's no tenant to check for them.
//     let tenantFeatureInfo: {
//       isInternal: boolean;
//       planFeatures: string[];
//     } | null = null;
//     if (user.tenantId) {
//       const tenant = await Tenant.findByPk(user.tenantId);
//       if (!tenant || tenant.status !== "active") {
//         logFail("tenant_suspended");
//         throw new ForbiddenError(SUSPENDED_MESSAGE);
//       }
//       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
//         logFail("role_not_available");
//         throw new ForbiddenError(
//           "This account type is not available for your company. Please contact support.",
//         );
//       }
//       // Resolved once here (reusing the same tenant row already fetched for
//       // the suspension check above) and returned to the frontend, so it
//       // knows which features this tenant's plan actually includes without a
//       // separate round-trip.
//       const plan = await Plan.findByPk(tenant.plan);
//       tenantFeatureInfo = {
//         isInternal: tenant.isInternal,
//         planFeatures: plan?.features ?? [],
//       };
//     } else if (!isRoleAvailableForTenant(role.name, null)) {
//       // A tenant-only role row with no tenant attached: refuse.
//       logFail("role_not_available");
//       throw new ForbiddenError(
//         "This account type is not available. Please contact support.",
//       );
//     }

//     // Correct password: forget earlier wrong guesses.
//     if (user.failedLoginCount > 0 || user.lockedUntil) {
//       await User.update(
//         { failedLoginCount: 0, lockedUntil: null },
//         { where: { id: user.id } },
//       );
//     }

//     const payload = await this.buildTokenPayload(user, role);
//     const token = signAuthToken(payload);

//     // Records this login for the audit trail (Login/Logout Activity Log).
//     // Placed here, after every validation above has already succeeded, so a
//     // failed attempt is recorded as "login_failed", never as a "login".
//     // Fire-and-forget by design (loginLogService.record() never throws) - a
//     // logging hiccup must never block a real login.
//     loginLogService.record({
//       userId: user.id,
//       tenantId: user.tenantId,
//       roleName: role.name,
//       action: "login",
//       ipAddress,
//       userAgent,
//     });

//     return {
//       token,
//       user: {
//         id: user.id,
//         name: user.name,
//         username: user.username,
//         role: role.name,
//         tenantId: user.tenantId,
//         locationIds: payload.locationIds,
//         kioskLocked: user.kioskLocked,
//         // Lets the frontend gate nav/UI without a separate round-trip. Both
//         // null/empty for platform_admin (no tenant).
//         is_internal: tenantFeatureInfo?.isInternal ?? false,
//         plan_features: tenantFeatureInfo?.planFeatures ?? [],
//       },
//     };
//   }

//   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
//   // logged-in user's current profile using only the token, no separate
//   // username/password needed.
//   async getCurrentUser(userId: string) {
//     const user = await userRepository.findByIdWithRole(userId);
//     if (!user || !user.isActive) {
//       throw new NotFoundError("User not found");
//     }

//     const role = (user as any).Role;

//     let isInternal = false;
//     let planFeatures: string[] = [];
//     if (user.tenantId) {
//       const tenant = await Tenant.findByPk(user.tenantId);
//       if (tenant) {
//         isInternal = tenant.isInternal;
//         const plan = await Plan.findByPk(tenant.plan);
//         planFeatures = plan?.features ?? [];
//       }
//     }

//     return {
//       id: user.id,
//       name: user.name,
//       username: user.username,
//       role: role.name,
//       tenantId: user.tenantId,
//       is_internal: isInternal,
//       plan_features: planFeatures,
//       kioskLocked: user.kioskLocked,
//     };
//   }

//   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
//   // actually change, rather than being a suggestion nobody acts on.
//   //
//   // Phase 1A - a new password ends every OLDER session of this user (their
//   // token_version is bumped), so a stolen token stops working. The caller
//   // gets a fresh token back so the screen they are on keeps working.
//   async changePassword(
//     userId: string,
//     oldPassword: string,
//     newPassword: string,
//   ): Promise<{ token: string }> {
//     const user = await userRepository.findByIdWithRole(userId);
//     if (!user) {
//       throw new NotFoundError("User not found");
//     }

//     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
//     if (!matches) {
//       throw new BadRequestError("Current password is incorrect");
//     }

//     if (newPassword.length < 8) {
//       throw new BadRequestError("New password must be at least 8 characters");
//     }

//     const passwordHash = await bcrypt.hash(newPassword, 10);
//     await User.update(
//       { passwordHash, failedLoginCount: 0, lockedUntil: null },
//       { where: { id: userId } },
//     );
//     await userSessionService.revokeAllSessions(userId);

//     const fresh = await userRepository.findByIdWithRole(userId);
//     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
//     return { token: signAuthToken(payload) };
//   }

//   // Issues a fresh token from a still-valid one, without re-asking for
//   // username/password - lets a frontend silently extend a session.
//   //
//   // Phase 1A - the new token is built from the user's CURRENT database row,
//   // not copied from the old token. So a refresh now (a) stops for a
//   // deactivated user or a revoked session, (b) picks up a changed role or
//   // branch list, and (c) keeps kioskLocked, which the old copy silently
//   // dropped (a kiosk-locked account could refresh into an unlocked token).
//   async refreshToken(oldToken: string): Promise<{ token: string }> {
//     let payload: AuthTokenPayload;
//     try {
//       payload = verifyAuthToken(oldToken);
//     } catch {
//       throw new UnauthorizedError("Invalid or expired token");
//     }

//     const user = await userRepository.findByIdWithRole(payload.sub);
//     if (!user || !user.isActive) {
//       throw new UnauthorizedError("Invalid or expired token");
//     }
//     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
//       throw new UnauthorizedError(
//         "Your session has ended. Please sign in again.",
//       );
//     }
//     if (user.tenantId) {
//       const tenant = await Tenant.findByPk(user.tenantId);
//       if (!tenant || tenant.status !== "active") {
//         throw new ForbiddenError(SUSPENDED_MESSAGE);
//       }
//     }

//     const fresh = await this.buildTokenPayload(user, (user as any).Role);
//     return { token: signAuthToken(fresh) };
//   }

//   // The actual logout endpoint's backing logic. Tokens are stateless, so
//   // this doesn't technically "log the user out" - the frontend discards its
//   // own token regardless of what happens here. What this genuinely does is
//   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
//   // complete login+logout picture instead of logins only.
//   async logout(
//     userId: string,
//     tenantId: string | null,
//     roleName: string,
//     ipAddress: string | null,
//     userAgent: string | null,
//   ): Promise<void> {
//     await loginLogService.record({
//       userId,
//       tenantId,
//       roleName,
//       action: "logout",
//       ipAddress,
//       userAgent,
//     });
//   }

//   // One wrong password: count it atomically, and lock the account once the
//   // limit is reached.
//   private async registerFailedAttempt(userId: string): Promise<void> {
//     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
//     const row = await User.findByPk(userId, {
//       attributes: ["id", "failedLoginCount"],
//     });
//     if (row && row.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
//       await User.update(
//         {
//           lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
//           failedLoginCount: 0,
//         },
//         { where: { id: userId } },
//       );
//     }
//   }

//   // Single place that turns a user row into a JWT payload, used by login,
//   // refresh and change-password so they can never drift apart.
//   private async buildTokenPayload(
//     user: User,
//     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
//   ): Promise<AuthTokenPayload> {
//     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
//     return {
//       sub: user.id,
//       tenantId: user.tenantId,
//       role: role.name,
//       scopeLevel: role.scopeLevel,
//       locationIds,
//       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
//       tv: user.tokenVersion ?? 0,
//     };
//   }

//   private async resolveLocationIds(
//     userId: string,
//     scopeLevel: string,
//   ): Promise<string[]> {
//     if (scopeLevel === "location") {
//       return userRepository.getLocationIds(userId);
//     }
//     return [];
//   }
// }

// export default new AuthService();

// import bcrypt from "bcryptjs";
// import { userRepository } from "../repositories/user.repository";
// import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// import {
//   UnauthorizedError,
//   NotFoundError,
//   BadRequestError,
//   ForbiddenError,
// } from "../utils/errors/app.error";
// import Tenant from "../db/models/tenant";
// import Plan from "../db/models/plan";
// import loginLogService from "./loginLog.service";

// interface AuthResult {
//   token: string;
//   user: {
//     id: string;
//     name: string;
//     username: string;
//     role: string;
//     tenantId: string | null;
//     locationIds: string[];
//     is_internal: boolean;
//     plan_features: string[];
//     kioskLocked: boolean;
//   };
// }

// class AuthService {
//   async login(
//     username: string,
//     password: string,
//     ipAddress: string | null,
//     userAgent: string | null,
//   ): Promise<AuthResult> {
//     const user = await userRepository.findByUsernameWithRole(username);
//     if (!user || !user.isActive) {
//       // Same error for "no such user" and "wrong password" on purpose -
//       // never reveal which one it was, that leaks which usernames exist.
//       throw new UnauthorizedError("Invalid username or password");
//     }

//     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
//     if (!passwordMatches) {
//       throw new UnauthorizedError("Invalid username or password");
//     }

//     // NEW - the actual gap that let a suspended tenant's staff keep
//     // logging in freely. platform_admin has tenantId: null and skips
//     // this entirely - there's no tenant to check for them.
//     let tenantFeatureInfo: {
//       isInternal: boolean;
//       planFeatures: string[];
//     } | null = null;
//     if (user.tenantId) {
//       const tenant = await Tenant.findByPk(user.tenantId);
//       if (!tenant || tenant.status !== "active") {
//         throw new ForbiddenError(
//           "Your company's account is currently suspended. Contact support to restore access.",
//         );
//       }
//       // NEW - resolved once here (reusing the same tenant row already
//       // fetched for the suspension check above) and returned to the
//       // frontend, so it knows which features this tenant's plan
//       // actually includes without a separate round-trip.
//       const plan = await Plan.findByPk(tenant.plan);
//       tenantFeatureInfo = {
//         isInternal: tenant.isInternal,
//         planFeatures: plan?.features ?? [],
//       };
//     }

//     const role = (user as any).Role;
//     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

//     const token = signAuthToken({
//       sub: user.id,
//       tenantId: user.tenantId,
//       role: role.name,
//       scopeLevel: role.scopeLevel,
//       locationIds,
//       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
//     });

//     // NEW - records this login for the audit trail (Login/Logout
//     // Activity Log). Placed here, after every validation above has
//     // already succeeded, so a failed attempt (wrong password,
//     // suspended tenant) never gets logged as a "login". Fire-and-
//     // forget by design (loginLogService.record() never throws) - a
//     // logging hiccup must never block a real login.
//     loginLogService.record({
//       userId: user.id,
//       tenantId: user.tenantId,
//       roleName: role.name,
//       action: "login",
//       ipAddress,
//       userAgent,
//     });

//     return {
//       token,
//       user: {
//         id: user.id,
//         name: user.name,
//         username: user.username,
//         role: role.name,
//         tenantId: user.tenantId,
//         locationIds,
//         kioskLocked: user.kioskLocked, // NEW
//         // NEW - lets the frontend gate nav/UI without a separate
//         // round-trip. Both null/empty for platform_admin (no tenant).
//         is_internal: tenantFeatureInfo?.isInternal ?? false,
//         plan_features: tenantFeatureInfo?.planFeatures ?? [],
//       },
//     };
//   }

//   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
//   // logged-in user's current profile using only the token, no separate
//   // username/password needed.
//   async getCurrentUser(userId: string) {
//     const user = await userRepository.findByIdWithRole(userId);
//     if (!user || !user.isActive) {
//       throw new NotFoundError("User not found");
//     }

//     const role = (user as any).Role;

//     let isInternal = false;
//     let planFeatures: string[] = [];
//     if (user.tenantId) {
//       const tenant = await Tenant.findByPk(user.tenantId);
//       if (tenant) {
//         isInternal = tenant.isInternal;
//         const plan = await Plan.findByPk(tenant.plan);
//         planFeatures = plan?.features ?? [];
//       }
//     }

//     return {
//       id: user.id,
//       name: user.name,
//       username: user.username,
//       role: role.name,
//       tenantId: user.tenantId,
//       is_internal: isInternal,
//       plan_features: planFeatures,
//       kioskLocked: user.kioskLocked, // NEW
//     };
//   }

//   // Every seeded user starts on "ChangeMe123!" - this is what forces
//   // that to actually change, rather than being a suggestion nobody acts on.
//   async changePassword(
//     userId: string,
//     oldPassword: string,
//     newPassword: string,
//   ): Promise<void> {
//     const user = await userRepository.findById(userId);
//     if (!user) {
//       throw new NotFoundError("User not found");
//     }

//     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
//     if (!matches) {
//       throw new BadRequestError("Current password is incorrect");
//     }

//     if (newPassword.length < 8) {
//       throw new BadRequestError("New password must be at least 8 characters");
//     }

//     user.passwordHash = bcrypt.hashSync(newPassword, 10);
//     await user.save();
//   }

//   // Issues a fresh token from a still-valid one, without re-asking for
//   // username/password - lets a frontend silently extend a session.
//   async refreshToken(oldToken: string): Promise<{ token: string }> {
//     let payload: AuthTokenPayload;
//     try {
//       payload = verifyAuthToken(oldToken);
//     } catch {
//       throw new UnauthorizedError("Invalid or expired token");
//     }

//     const token = signAuthToken({
//       sub: payload.sub,
//       tenantId: payload.tenantId,
//       role: payload.role,
//       scopeLevel: payload.scopeLevel,
//       locationIds: payload.locationIds,
//     });

//     return { token };
//   }

//   // NEW - the actual logout endpoint's backing logic. Tokens are
//   // stateless (no server-side session to invalidate), so this doesn't
//   // technically "log the user out" - the frontend discards its own
//   // token regardless of what happens here. What this genuinely does
//   // is record that a logout HAPPENED, so the Login/Logout Activity
//   // Log shows a complete login+logout picture instead of logins only.
//   async logout(
//     userId: string,
//     tenantId: string | null,
//     roleName: string,
//     ipAddress: string | null,
//     userAgent: string | null,
//   ): Promise<void> {
//     await loginLogService.record({
//       userId,
//       tenantId,
//       roleName,
//       action: "logout",
//       ipAddress,
//       userAgent,
//     });
//   }

//   private async resolveLocationIds(
//     userId: string,
//     scopeLevel: string,
//   ): Promise<string[]> {
//     if (scopeLevel === "location") {
//       return userRepository.getLocationIds(userId);
//     }
//     return [];
//   }
// }

// export default new AuthService();

import bcrypt from "bcryptjs";
import { userRepository } from "../repositories/user.repository";
import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
import {
  UnauthorizedError,
  NotFoundError,
  BadRequestError,
  ForbiddenError,
  TooManyRequestsError,
} from "../utils/errors/app.error";
import Tenant from "../db/models/tenant";
import Plan from "../db/models/plan";
import User from "../db/models/user";
import loginLogService from "./loginLog.service";
import { splitLoginId } from "../utils/usernameRules";
import userSessionService from "./userSession.service";
import {
  getRoleDefinition,
  isRoleAvailableForTenant,
  isRoleEnabled,
} from "../constants/roles.registry";

interface AuthResult {
  token: string;
  user: {
    id: string;
    name: string;
    username: string;
    role: string;
    tenantId: string | null;
    locationIds: string[];
    is_internal: boolean;
    plan_features: string[];
    kioskLocked: boolean;
    // NEW - the company's sign-in code (null for platform staff). The app can
    // remember it so next time "ravi" is enough.
    companyCode: string | null;
  };
}

// Phase 1A - temporary lockout after repeated wrong passwords.
// 5 wrong passwords in a row -> that account cannot sign in for 15 minutes.
// A correct password resets the counter. Tunable without a code change.
const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;

// A real bcrypt hash of a throw-away string. When the username doesn't exist
// we still run one bcrypt compare against it, so "no such user" and "wrong
// password" take about the same time and can't be told apart by timing.
const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// When the sign-in has no company code and several companies share the
// username, we tell them apart by password - but only up to this many
// accounts. Above it the user is asked for the company code instead.
const MAX_SHARED_USERNAME_CHECK = 5;

const SUSPENDED_MESSAGE =
  "Your company's account is currently suspended. Contact support to restore access.";

class AuthService {
  async login(
    username: string,
    password: string,
    ipAddress: string | null,
    userAgent: string | null,
    // NEW - both optional. Old clients send neither and behave exactly as
    // before. `tenant` = company code (slug); `scope: "platform"` = platform
    // staff sign-in.
    opts: { tenant?: string; scope?: "platform" } = {},
  ): Promise<AuthResult> {
    const user = await this.resolveLoginUser(username, password, opts);
    if (!user) {
      // Same error for "no such user" and "wrong password" on purpose -
      // never reveal which one it was, that leaks which usernames exist.
      await bcrypt.compare(password, DUMMY_HASH);
      throw new UnauthorizedError("Invalid username or password");
    }

    const role = (user as any).Role;
    const logFail = (reason: string) =>
      loginLogService.record({
        userId: user.id,
        tenantId: user.tenantId,
        roleName: role.name,
        action: "login_failed",
        reason,
        ipAddress,
        userAgent,
      });

    // Locked: don't even look at the password while the lock is on, so a
    // guesser gets nothing from the lock window.
    if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
      const minutes = Math.max(
        1,
        Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000),
      );
      logFail("locked");
      throw new TooManyRequestsError(
        `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
      );
    }

    if (!user.isActive) {
      await bcrypt.compare(password, DUMMY_HASH);
      logFail("inactive");
      throw new UnauthorizedError("Invalid username or password");
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      await this.registerFailedAttempt(user.id);
      logFail("wrong_password");
      throw new UnauthorizedError("Invalid username or password");
    }

    // Phase 1B - a role that is defined in the registry but not switched on
    // (or not allowed in this kind of tenant) cannot sign in, even if a row
    // for it was created by hand. Roles unknown to the registry keep the old
    // behaviour.
    if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
      logFail("role_disabled");
      throw new ForbiddenError(
        "This account type is not enabled yet. Please contact support.",
      );
    }

    // The actual gap that let a suspended tenant's staff keep logging in
    // freely. platform_admin has tenantId: null and skips this entirely -
    // there's no tenant to check for them.
    let tenantFeatureInfo: {
      isInternal: boolean;
      planFeatures: string[];
      slug: string;
    } | null = null;
    if (user.tenantId) {
      const tenant = await Tenant.findByPk(user.tenantId);
      if (!tenant || tenant.status !== "active") {
        logFail("tenant_suspended");
        throw new ForbiddenError(SUSPENDED_MESSAGE);
      }
      if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
        logFail("role_not_available");
        throw new ForbiddenError(
          "This account type is not available for your company. Please contact support.",
        );
      }
      // Resolved once here (reusing the same tenant row already fetched for
      // the suspension check above) and returned to the frontend, so it
      // knows which features this tenant's plan actually includes without a
      // separate round-trip.
      const plan = await Plan.findByPk(tenant.plan);
      tenantFeatureInfo = {
        isInternal: tenant.isInternal,
        planFeatures: plan?.features ?? [],
        slug: tenant.slug,
      };
    } else if (!isRoleAvailableForTenant(role.name, null)) {
      // A tenant-only role row with no tenant attached: refuse.
      logFail("role_not_available");
      throw new ForbiddenError(
        "This account type is not available. Please contact support.",
      );
    }

    // Correct password: forget earlier wrong guesses.
    if (user.failedLoginCount > 0 || user.lockedUntil) {
      await User.update(
        { failedLoginCount: 0, lockedUntil: null },
        { where: { id: user.id } },
      );
    }

    const payload = await this.buildTokenPayload(user, role);
    const token = signAuthToken(payload);

    // Records this login for the audit trail (Login/Logout Activity Log).
    // Placed here, after every validation above has already succeeded, so a
    // failed attempt is recorded as "login_failed", never as a "login".
    // Fire-and-forget by design (loginLogService.record() never throws) - a
    // logging hiccup must never block a real login.
    loginLogService.record({
      userId: user.id,
      tenantId: user.tenantId,
      roleName: role.name,
      action: "login",
      ipAddress,
      userAgent,
    });

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        role: role.name,
        tenantId: user.tenantId,
        locationIds: payload.locationIds,
        kioskLocked: user.kioskLocked,
        // Lets the frontend gate nav/UI without a separate round-trip. Both
        // null/empty for platform_admin (no tenant).
        is_internal: tenantFeatureInfo?.isInternal ?? false,
        plan_features: tenantFeatureInfo?.planFeatures ?? [],
        companyCode: tenantFeatureInfo?.slug ?? null,
      },
    };
  }

  // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
  // logged-in user's current profile using only the token, no separate
  // username/password needed.
  async getCurrentUser(userId: string) {
    const user = await userRepository.findByIdWithRole(userId);
    if (!user || !user.isActive) {
      throw new NotFoundError("User not found");
    }

    const role = (user as any).Role;

    let isInternal = false;
    let planFeatures: string[] = [];
    if (user.tenantId) {
      const tenant = await Tenant.findByPk(user.tenantId);
      if (tenant) {
        isInternal = tenant.isInternal;
        const plan = await Plan.findByPk(tenant.plan);
        planFeatures = plan?.features ?? [];
      }
    }

    return {
      id: user.id,
      name: user.name,
      username: user.username,
      role: role.name,
      tenantId: user.tenantId,
      is_internal: isInternal,
      plan_features: planFeatures,
      kioskLocked: user.kioskLocked,
    };
  }

  // Every seeded user starts on "ChangeMe123!" - this is what forces that to
  // actually change, rather than being a suggestion nobody acts on.
  //
  // Phase 1A - a new password ends every OLDER session of this user (their
  // token_version is bumped), so a stolen token stops working. The caller
  // gets a fresh token back so the screen they are on keeps working.
  async changePassword(
    userId: string,
    oldPassword: string,
    newPassword: string,
  ): Promise<{ token: string }> {
    const user = await userRepository.findByIdWithRole(userId);
    if (!user) {
      throw new NotFoundError("User not found");
    }

    const matches = await bcrypt.compare(oldPassword, user.passwordHash);
    if (!matches) {
      throw new BadRequestError("Current password is incorrect");
    }

    if (newPassword.length < 8) {
      throw new BadRequestError("New password must be at least 8 characters");
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await User.update(
      { passwordHash, failedLoginCount: 0, lockedUntil: null },
      { where: { id: userId } },
    );
    await userSessionService.revokeAllSessions(userId);

    const fresh = await userRepository.findByIdWithRole(userId);
    const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
    return { token: signAuthToken(payload) };
  }

  // Issues a fresh token from a still-valid one, without re-asking for
  // username/password - lets a frontend silently extend a session.
  //
  // Phase 1A - the new token is built from the user's CURRENT database row,
  // not copied from the old token. So a refresh now (a) stops for a
  // deactivated user or a revoked session, (b) picks up a changed role or
  // branch list, and (c) keeps kioskLocked, which the old copy silently
  // dropped (a kiosk-locked account could refresh into an unlocked token).
  async refreshToken(oldToken: string): Promise<{ token: string }> {
    let payload: AuthTokenPayload;
    try {
      payload = verifyAuthToken(oldToken);
    } catch {
      throw new UnauthorizedError("Invalid or expired token");
    }

    const user = await userRepository.findByIdWithRole(payload.sub);
    if (!user || !user.isActive) {
      throw new UnauthorizedError("Invalid or expired token");
    }
    if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
      throw new UnauthorizedError(
        "Your session has ended. Please sign in again.",
      );
    }
    if (user.tenantId) {
      const tenant = await Tenant.findByPk(user.tenantId);
      if (!tenant || tenant.status !== "active") {
        throw new ForbiddenError(SUSPENDED_MESSAGE);
      }
    }

    const fresh = await this.buildTokenPayload(user, (user as any).Role);
    return { token: signAuthToken(fresh) };
  }

  // The actual logout endpoint's backing logic. Tokens are stateless, so
  // this doesn't technically "log the user out" - the frontend discards its
  // own token regardless of what happens here. What this genuinely does is
  // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
  // complete login+logout picture instead of logins only.
  async logout(
    userId: string,
    tenantId: string | null,
    roleName: string,
    ipAddress: string | null,
    userAgent: string | null,
  ): Promise<void> {
    await loginLogService.record({
      userId,
      tenantId,
      roleName,
      action: "logout",
      ipAddress,
      userAgent,
    });
  }

  // NEW - picks WHICH account a sign-in is for.
  //   * company code given   -> only that company's user
  //   * scope "platform"     -> only platform staff
  //   * neither (old clients)-> every account with this username
  // Zero or one candidate is returned as-is, so the sign-in that follows is
  // identical to before. Only when several companies share the username do we
  // use the password to tell them apart: exactly one match signs in, several
  // matches ask for the company code, none behaves like a wrong password (and
  // is counted against every candidate, like any wrong password). Locked
  // accounts are never password-checked, so a lockout can't be used to probe
  // passwords.
  private async resolveLoginUser(
    username: string,
    password: string,
    opts: { tenant?: string; scope?: "platform" },
  ): Promise<User | null> {
    let candidates: User[];
    if (opts.scope === "platform") {
      const u = await userRepository.findByUsernameInScope(username, null);
      candidates = u ? [u] : [];
    } else if (opts.tenant) {
      const tenant = await Tenant.findOne({ where: { slug: opts.tenant } });
      let u = tenant
        ? await userRepository.findByUsernameInScope(username, tenant.id)
        : null;
      // "ravi@gameon" together with company code "gameon" is the same thing.
      if (!u && tenant) {
        const split = splitLoginId(username);
        if (split && split.company === tenant.slug.toLowerCase()) {
          u = await userRepository.findByUsernameInScope(
            split.local,
            tenant.id,
          );
        }
      }
      candidates = u ? [u] : [];
    } else {
      // One more than the limit, so "too many" can be told from "exactly the
      // limit".
      candidates = await userRepository.findAllByUsernameWithRole(
        username,
        MAX_SHARED_USERNAME_CHECK + 1,
      );
      // Nobody has exactly this username: read it as a Login ID
      // ("ravi@gameon" = user "ravi" of company "gameon"). A stored username
      // that really contains an @ (an email) is always tried first above.
      if (candidates.length === 0) {
        const split = splitLoginId(username);
        if (split) {
          const t = await Tenant.findOne({ where: { slug: split.company } });
          const u = t
            ? await userRepository.findByUsernameInScope(split.local, t.id)
            : null;
          if (u) candidates = [u];
        }
      }
    }

    if (candidates.length <= 1) return candidates[0] ?? null;
    // A very common username ("admin") shared by many companies: don't try
    // every password (slow, and a wrong guess would be counted against
    // strangers) - just ask for the company code.
    if (candidates.length > MAX_SHARED_USERNAME_CHECK) {
      throw new BadRequestError(
        "More than one account uses this username. Enter your company code to sign in.",
      );
    }

    const now = Date.now();
    const isLocked = (c: User) =>
      !!c.lockedUntil && c.lockedUntil.getTime() > now;
    const usable = candidates.filter((c) => c.isActive && !isLocked(c));

    const matches: User[] = [];
    for (const c of usable) {
      if (await bcrypt.compare(password, c.passwordHash)) matches.push(c);
    }
    if (matches.length === 1) return matches[0];
    if (matches.length > 1) {
      throw new BadRequestError(
        "More than one account uses this username. Enter your company code to sign in.",
      );
    }

    const locked = candidates.filter(isLocked);
    if (locked.length > 0) {
      const until = Math.max(...locked.map((c) => c.lockedUntil!.getTime()));
      const minutes = Math.max(1, Math.ceil((until - now) / 60_000));
      throw new TooManyRequestsError(
        `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
      );
    }
    for (const c of usable) await this.registerFailedAttempt(c.id);
    return null;
  }

  // One wrong password: count it atomically, and lock the account once the
  // limit is reached.
  private async registerFailedAttempt(userId: string): Promise<void> {
    await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
    const row = await User.findByPk(userId, {
      attributes: ["id", "failedLoginCount"],
    });
    if (row && row.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
      await User.update(
        {
          lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
          failedLoginCount: 0,
        },
        { where: { id: userId } },
      );
    }
  }

  // Single place that turns a user row into a JWT payload, used by login,
  // refresh and change-password so they can never drift apart.
  private async buildTokenPayload(
    user: User,
    role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
  ): Promise<AuthTokenPayload> {
    const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
    return {
      sub: user.id,
      tenantId: user.tenantId,
      role: role.name,
      scopeLevel: role.scopeLevel,
      locationIds,
      kioskLocked: user.kioskLocked, // only populated for location-scoped roles
      tv: user.tokenVersion ?? 0,
    };
  }

  private async resolveLocationIds(
    userId: string,
    scopeLevel: string,
  ): Promise<string[]> {
    if (scopeLevel === "location") {
      return userRepository.getLocationIds(userId);
    }
    return [];
  }
}

export default new AuthService();
