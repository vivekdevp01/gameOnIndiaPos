// // // // // // import bcrypt from "bcryptjs";
// // // // // // import { userRepository } from "../repositories/user.repository";
// // // // // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // // // // import {
// // // // // //   UnauthorizedError,
// // // // // //   NotFoundError,
// // // // // //   BadRequestError,
// // // // // //   ForbiddenError,
// // // // // // } from "../utils/errors/app.error";
// // // // // // import Tenant from "../db/models/tenant";
// // // // // // import Plan from "../db/models/plan";
// // // // // // import loginLogService from "./loginLog.service";

// // // // // // interface AuthResult {
// // // // // //   token: string;
// // // // // //   user: {
// // // // // //     id: string;
// // // // // //     name: string;
// // // // // //     username: string;
// // // // // //     role: string;
// // // // // //     tenantId: string | null;
// // // // // //     locationIds: string[];
// // // // // //     is_internal: boolean;
// // // // // //     plan_features: string[];
// // // // // //     kioskLocked: boolean;
// // // // // //   };
// // // // // // }

// // // // // // class AuthService {
// // // // // //   async login(
// // // // // //     username: string,
// // // // // //     password: string,
// // // // // //     ipAddress: string | null,
// // // // // //     userAgent: string | null,
// // // // // //   ): Promise<AuthResult> {
// // // // // //     const user = await userRepository.findByUsernameWithRole(username);
// // // // // //     if (!user || !user.isActive) {
// // // // // //       // Same error for "no such user" and "wrong password" on purpose -
// // // // // //       // never reveal which one it was, that leaks which usernames exist.
// // // // // //       throw new UnauthorizedError("Invalid username or password");
// // // // // //     }

// // // // // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // // // // //     if (!passwordMatches) {
// // // // // //       throw new UnauthorizedError("Invalid username or password");
// // // // // //     }

// // // // // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // // // // //     // logging in freely. platform_admin has tenantId: null and skips
// // // // // //     // this entirely - there's no tenant to check for them.
// // // // // //     let tenantFeatureInfo: {
// // // // // //       isInternal: boolean;
// // // // // //       planFeatures: string[];
// // // // // //     } | null = null;
// // // // // //     if (user.tenantId) {
// // // // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // // // //       if (!tenant || tenant.status !== "active") {
// // // // // //         throw new ForbiddenError(
// // // // // //           "Your company's account is currently suspended. Contact support to restore access.",
// // // // // //         );
// // // // // //       }
// // // // // //       // NEW - resolved once here (reusing the same tenant row already
// // // // // //       // fetched for the suspension check above) and returned to the
// // // // // //       // frontend, so it knows which features this tenant's plan
// // // // // //       // actually includes without a separate round-trip.
// // // // // //       const plan = await Plan.findByPk(tenant.plan);
// // // // // //       tenantFeatureInfo = {
// // // // // //         isInternal: tenant.isInternal,
// // // // // //         planFeatures: plan?.features ?? [],
// // // // // //       };
// // // // // //     }

// // // // // //     const role = (user as any).Role;
// // // // // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // // // // //     const token = signAuthToken({
// // // // // //       sub: user.id,
// // // // // //       tenantId: user.tenantId,
// // // // // //       role: role.name,
// // // // // //       scopeLevel: role.scopeLevel,
// // // // // //       locationIds,
// // // // // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // // // // //     });

// // // // // //     // NEW - records this login for the audit trail (Login/Logout
// // // // // //     // Activity Log). Placed here, after every validation above has
// // // // // //     // already succeeded, so a failed attempt (wrong password,
// // // // // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // // // // //     // forget by design (loginLogService.record() never throws) - a
// // // // // //     // logging hiccup must never block a real login.
// // // // // //     loginLogService.record({
// // // // // //       userId: user.id,
// // // // // //       tenantId: user.tenantId,
// // // // // //       roleName: role.name,
// // // // // //       action: "login",
// // // // // //       ipAddress,
// // // // // //       userAgent,
// // // // // //     });

// // // // // //     return {
// // // // // //       token,
// // // // // //       user: {
// // // // // //         id: user.id,
// // // // // //         name: user.name,
// // // // // //         username: user.username,
// // // // // //         role: role.name,
// // // // // //         tenantId: user.tenantId,
// // // // // //         locationIds,
// // // // // //         kioskLocked: user.kioskLocked, // NEW
// // // // // //         // NEW - lets the frontend gate nav/UI without a separate
// // // // // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // // // // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // // // // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // // // // //       },
// // // // // //     };
// // // // // //   }

// // // // // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // // // // //   // logged-in user's current profile using only the token, no separate
// // // // // //   // username/password needed.
// // // // // //   async getCurrentUser(userId: string) {
// // // // // //     const user = await userRepository.findByIdWithRole(userId);
// // // // // //     if (!user || !user.isActive) {
// // // // // //       throw new NotFoundError("User not found");
// // // // // //     }

// // // // // //     const role = (user as any).Role;

// // // // // //     let isInternal = false;
// // // // // //     let planFeatures: string[] = [];
// // // // // //     if (user.tenantId) {
// // // // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // // // //       if (tenant) {
// // // // // //         isInternal = tenant.isInternal;
// // // // // //         const plan = await Plan.findByPk(tenant.plan);
// // // // // //         planFeatures = plan?.features ?? [];
// // // // // //       }
// // // // // //     }

// // // // // //     return {
// // // // // //       id: user.id,
// // // // // //       name: user.name,
// // // // // //       username: user.username,
// // // // // //       role: role.name,
// // // // // //       tenantId: user.tenantId,
// // // // // //       is_internal: isInternal,
// // // // // //       plan_features: planFeatures,
// // // // // //       kioskLocked: user.kioskLocked, // NEW
// // // // // //     };
// // // // // //   }

// // // // // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // // // // //   // that to actually change, rather than being a suggestion nobody acts on.
// // // // // //   async changePassword(
// // // // // //     userId: string,
// // // // // //     oldPassword: string,
// // // // // //     newPassword: string,
// // // // // //   ): Promise<void> {
// // // // // //     const user = await userRepository.findById(userId);
// // // // // //     if (!user) {
// // // // // //       throw new NotFoundError("User not found");
// // // // // //     }

// // // // // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // // // // //     if (!matches) {
// // // // // //       throw new BadRequestError("Current password is incorrect");
// // // // // //     }

// // // // // //     if (newPassword.length < 8) {
// // // // // //       throw new BadRequestError("New password must be at least 8 characters");
// // // // // //     }

// // // // // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // // // // //     await user.save();
// // // // // //   }

// // // // // //   // Issues a fresh token from a still-valid one, without re-asking for
// // // // // //   // username/password - lets a frontend silently extend a session.
// // // // // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // // // // //     let payload: AuthTokenPayload;
// // // // // //     try {
// // // // // //       payload = verifyAuthToken(oldToken);
// // // // // //     } catch {
// // // // // //       throw new UnauthorizedError("Invalid or expired token");
// // // // // //     }

// // // // // //     const token = signAuthToken({
// // // // // //       sub: payload.sub,
// // // // // //       tenantId: payload.tenantId,
// // // // // //       role: payload.role,
// // // // // //       scopeLevel: payload.scopeLevel,
// // // // // //       locationIds: payload.locationIds,
// // // // // //     });

// // // // // //     return { token };
// // // // // //   }

// // // // // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // // // // //   // stateless (no server-side session to invalidate), so this doesn't
// // // // // //   // technically "log the user out" - the frontend discards its own
// // // // // //   // token regardless of what happens here. What this genuinely does
// // // // // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // // // // //   // Log shows a complete login+logout picture instead of logins only.
// // // // // //   async logout(
// // // // // //     userId: string,
// // // // // //     tenantId: string | null,
// // // // // //     roleName: string,
// // // // // //     ipAddress: string | null,
// // // // // //     userAgent: string | null,
// // // // // //   ): Promise<void> {
// // // // // //     await loginLogService.record({
// // // // // //       userId,
// // // // // //       tenantId,
// // // // // //       roleName,
// // // // // //       action: "logout",
// // // // // //       ipAddress,
// // // // // //       userAgent,
// // // // // //     });
// // // // // //   }

// // // // // //   private async resolveLocationIds(
// // // // // //     userId: string,
// // // // // //     scopeLevel: string,
// // // // // //   ): Promise<string[]> {
// // // // // //     if (scopeLevel === "location") {
// // // // // //       return userRepository.getLocationIds(userId);
// // // // // //     }
// // // // // //     return [];
// // // // // //   }
// // // // // // }

// // // // // // export default new AuthService();

// // // // // import bcrypt from "bcryptjs";
// // // // // import { userRepository } from "../repositories/user.repository";
// // // // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // // // import {
// // // // //   UnauthorizedError,
// // // // //   NotFoundError,
// // // // //   BadRequestError,
// // // // //   ForbiddenError,
// // // // //   TooManyRequestsError,
// // // // // } from "../utils/errors/app.error";
// // // // // import Tenant from "../db/models/tenant";
// // // // // import Plan from "../db/models/plan";
// // // // // import User from "../db/models/user";
// // // // // import loginLogService from "./loginLog.service";
// // // // // import userSessionService from "./userSession.service";
// // // // // import {
// // // // //   getRoleDefinition,
// // // // //   isRoleAvailableForTenant,
// // // // //   isRoleEnabled,
// // // // // } from "../constants/roles.registry";

// // // // // interface AuthResult {
// // // // //   token: string;
// // // // //   user: {
// // // // //     id: string;
// // // // //     name: string;
// // // // //     username: string;
// // // // //     role: string;
// // // // //     tenantId: string | null;
// // // // //     locationIds: string[];
// // // // //     is_internal: boolean;
// // // // //     plan_features: string[];
// // // // //     kioskLocked: boolean;
// // // // //   };
// // // // // }

// // // // // // Phase 1A - temporary lockout after repeated wrong passwords.
// // // // // // 5 wrong passwords in a row -> that account cannot sign in for 15 minutes.
// // // // // // A correct password resets the counter. Tunable without a code change.
// // // // // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // // // // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;

// // // // // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // // // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // // // // password" take about the same time and can't be told apart by timing.
// // // // // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // // // // const SUSPENDED_MESSAGE =
// // // // //   "Your company's account is currently suspended. Contact support to restore access.";

// // // // // class AuthService {
// // // // //   async login(
// // // // //     username: string,
// // // // //     password: string,
// // // // //     ipAddress: string | null,
// // // // //     userAgent: string | null,
// // // // //   ): Promise<AuthResult> {
// // // // //     const user = await userRepository.findByUsernameWithRole(username);
// // // // //     if (!user) {
// // // // //       // Same error for "no such user" and "wrong password" on purpose -
// // // // //       // never reveal which one it was, that leaks which usernames exist.
// // // // //       await bcrypt.compare(password, DUMMY_HASH);
// // // // //       throw new UnauthorizedError("Invalid username or password");
// // // // //     }

// // // // //     const role = (user as any).Role;
// // // // //     const logFail = (reason: string) =>
// // // // //       loginLogService.record({
// // // // //         userId: user.id,
// // // // //         tenantId: user.tenantId,
// // // // //         roleName: role.name,
// // // // //         action: "login_failed",
// // // // //         reason,
// // // // //         ipAddress,
// // // // //         userAgent,
// // // // //       });

// // // // //     // Locked: don't even look at the password while the lock is on, so a
// // // // //     // guesser gets nothing from the lock window.
// // // // //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// // // // //       const minutes = Math.max(
// // // // //         1,
// // // // //         Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000),
// // // // //       );
// // // // //       logFail("locked");
// // // // //       throw new TooManyRequestsError(
// // // // //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// // // // //       );
// // // // //     }

// // // // //     if (!user.isActive) {
// // // // //       await bcrypt.compare(password, DUMMY_HASH);
// // // // //       logFail("inactive");
// // // // //       throw new UnauthorizedError("Invalid username or password");
// // // // //     }

// // // // //     const passwordMatches = await bcrypt.compare(password, user.passwordHash);
// // // // //     if (!passwordMatches) {
// // // // //       await this.registerFailedAttempt(user.id);
// // // // //       logFail("wrong_password");
// // // // //       throw new UnauthorizedError("Invalid username or password");
// // // // //     }

// // // // //     // Phase 1B - a role that is defined in the registry but not switched on
// // // // //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// // // // //     // for it was created by hand. Roles unknown to the registry keep the old
// // // // //     // behaviour.
// // // // //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// // // // //       logFail("role_disabled");
// // // // //       throw new ForbiddenError(
// // // // //         "This account type is not enabled yet. Please contact support.",
// // // // //       );
// // // // //     }

// // // // //     // The actual gap that let a suspended tenant's staff keep logging in
// // // // //     // freely. platform_admin has tenantId: null and skips this entirely -
// // // // //     // there's no tenant to check for them.
// // // // //     let tenantFeatureInfo: {
// // // // //       isInternal: boolean;
// // // // //       planFeatures: string[];
// // // // //     } | null = null;
// // // // //     if (user.tenantId) {
// // // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // // //       if (!tenant || tenant.status !== "active") {
// // // // //         logFail("tenant_suspended");
// // // // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // // // //       }
// // // // //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// // // // //         logFail("role_not_available");
// // // // //         throw new ForbiddenError(
// // // // //           "This account type is not available for your company. Please contact support.",
// // // // //         );
// // // // //       }
// // // // //       // Resolved once here (reusing the same tenant row already fetched for
// // // // //       // the suspension check above) and returned to the frontend, so it
// // // // //       // knows which features this tenant's plan actually includes without a
// // // // //       // separate round-trip.
// // // // //       const plan = await Plan.findByPk(tenant.plan);
// // // // //       tenantFeatureInfo = {
// // // // //         isInternal: tenant.isInternal,
// // // // //         planFeatures: plan?.features ?? [],
// // // // //       };
// // // // //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// // // // //       // A tenant-only role row with no tenant attached: refuse.
// // // // //       logFail("role_not_available");
// // // // //       throw new ForbiddenError(
// // // // //         "This account type is not available. Please contact support.",
// // // // //       );
// // // // //     }

// // // // //     // Correct password: forget earlier wrong guesses.
// // // // //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// // // // //       await User.update(
// // // // //         { failedLoginCount: 0, lockedUntil: null },
// // // // //         { where: { id: user.id } },
// // // // //       );
// // // // //     }

// // // // //     const payload = await this.buildTokenPayload(user, role);
// // // // //     const token = signAuthToken(payload);

// // // // //     // Records this login for the audit trail (Login/Logout Activity Log).
// // // // //     // Placed here, after every validation above has already succeeded, so a
// // // // //     // failed attempt is recorded as "login_failed", never as a "login".
// // // // //     // Fire-and-forget by design (loginLogService.record() never throws) - a
// // // // //     // logging hiccup must never block a real login.
// // // // //     loginLogService.record({
// // // // //       userId: user.id,
// // // // //       tenantId: user.tenantId,
// // // // //       roleName: role.name,
// // // // //       action: "login",
// // // // //       ipAddress,
// // // // //       userAgent,
// // // // //     });

// // // // //     return {
// // // // //       token,
// // // // //       user: {
// // // // //         id: user.id,
// // // // //         name: user.name,
// // // // //         username: user.username,
// // // // //         role: role.name,
// // // // //         tenantId: user.tenantId,
// // // // //         locationIds: payload.locationIds,
// // // // //         kioskLocked: user.kioskLocked,
// // // // //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// // // // //         // null/empty for platform_admin (no tenant).
// // // // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // // // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // // // //       },
// // // // //     };
// // // // //   }

// // // // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // // // //   // logged-in user's current profile using only the token, no separate
// // // // //   // username/password needed.
// // // // //   async getCurrentUser(userId: string) {
// // // // //     const user = await userRepository.findByIdWithRole(userId);
// // // // //     if (!user || !user.isActive) {
// // // // //       throw new NotFoundError("User not found");
// // // // //     }

// // // // //     const role = (user as any).Role;

// // // // //     let isInternal = false;
// // // // //     let planFeatures: string[] = [];
// // // // //     if (user.tenantId) {
// // // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // // //       if (tenant) {
// // // // //         isInternal = tenant.isInternal;
// // // // //         const plan = await Plan.findByPk(tenant.plan);
// // // // //         planFeatures = plan?.features ?? [];
// // // // //       }
// // // // //     }

// // // // //     return {
// // // // //       id: user.id,
// // // // //       name: user.name,
// // // // //       username: user.username,
// // // // //       role: role.name,
// // // // //       tenantId: user.tenantId,
// // // // //       is_internal: isInternal,
// // // // //       plan_features: planFeatures,
// // // // //       kioskLocked: user.kioskLocked,
// // // // //     };
// // // // //   }

// // // // //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// // // // //   // actually change, rather than being a suggestion nobody acts on.
// // // // //   //
// // // // //   // Phase 1A - a new password ends every OLDER session of this user (their
// // // // //   // token_version is bumped), so a stolen token stops working. The caller
// // // // //   // gets a fresh token back so the screen they are on keeps working.
// // // // //   async changePassword(
// // // // //     userId: string,
// // // // //     oldPassword: string,
// // // // //     newPassword: string,
// // // // //   ): Promise<{ token: string }> {
// // // // //     const user = await userRepository.findByIdWithRole(userId);
// // // // //     if (!user) {
// // // // //       throw new NotFoundError("User not found");
// // // // //     }

// // // // //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// // // // //     if (!matches) {
// // // // //       throw new BadRequestError("Current password is incorrect");
// // // // //     }

// // // // //     if (newPassword.length < 8) {
// // // // //       throw new BadRequestError("New password must be at least 8 characters");
// // // // //     }

// // // // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // // // //     await User.update(
// // // // //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// // // // //       { where: { id: userId } },
// // // // //     );
// // // // //     await userSessionService.revokeAllSessions(userId);

// // // // //     const fresh = await userRepository.findByIdWithRole(userId);
// // // // //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// // // // //     return { token: signAuthToken(payload) };
// // // // //   }

// // // // //   // Issues a fresh token from a still-valid one, without re-asking for
// // // // //   // username/password - lets a frontend silently extend a session.
// // // // //   //
// // // // //   // Phase 1A - the new token is built from the user's CURRENT database row,
// // // // //   // not copied from the old token. So a refresh now (a) stops for a
// // // // //   // deactivated user or a revoked session, (b) picks up a changed role or
// // // // //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// // // // //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// // // // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // // // //     let payload: AuthTokenPayload;
// // // // //     try {
// // // // //       payload = verifyAuthToken(oldToken);
// // // // //     } catch {
// // // // //       throw new UnauthorizedError("Invalid or expired token");
// // // // //     }

// // // // //     const user = await userRepository.findByIdWithRole(payload.sub);
// // // // //     if (!user || !user.isActive) {
// // // // //       throw new UnauthorizedError("Invalid or expired token");
// // // // //     }
// // // // //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// // // // //       throw new UnauthorizedError(
// // // // //         "Your session has ended. Please sign in again.",
// // // // //       );
// // // // //     }
// // // // //     if (user.tenantId) {
// // // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // // //       if (!tenant || tenant.status !== "active") {
// // // // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // // // //       }
// // // // //     }

// // // // //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// // // // //     return { token: signAuthToken(fresh) };
// // // // //   }

// // // // //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// // // // //   // this doesn't technically "log the user out" - the frontend discards its
// // // // //   // own token regardless of what happens here. What this genuinely does is
// // // // //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// // // // //   // complete login+logout picture instead of logins only.
// // // // //   async logout(
// // // // //     userId: string,
// // // // //     tenantId: string | null,
// // // // //     roleName: string,
// // // // //     ipAddress: string | null,
// // // // //     userAgent: string | null,
// // // // //   ): Promise<void> {
// // // // //     await loginLogService.record({
// // // // //       userId,
// // // // //       tenantId,
// // // // //       roleName,
// // // // //       action: "logout",
// // // // //       ipAddress,
// // // // //       userAgent,
// // // // //     });
// // // // //   }

// // // // //   // One wrong password: count it atomically, and lock the account once the
// // // // //   // limit is reached.
// // // // //   private async registerFailedAttempt(userId: string): Promise<void> {
// // // // //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// // // // //     const row = await User.findByPk(userId, {
// // // // //       attributes: ["id", "failedLoginCount"],
// // // // //     });
// // // // //     if (row && row.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
// // // // //       await User.update(
// // // // //         {
// // // // //           lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
// // // // //           failedLoginCount: 0,
// // // // //         },
// // // // //         { where: { id: userId } },
// // // // //       );
// // // // //     }
// // // // //   }

// // // // //   // Single place that turns a user row into a JWT payload, used by login,
// // // // //   // refresh and change-password so they can never drift apart.
// // // // //   private async buildTokenPayload(
// // // // //     user: User,
// // // // //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// // // // //   ): Promise<AuthTokenPayload> {
// // // // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// // // // //     return {
// // // // //       sub: user.id,
// // // // //       tenantId: user.tenantId,
// // // // //       role: role.name,
// // // // //       scopeLevel: role.scopeLevel,
// // // // //       locationIds,
// // // // //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// // // // //       tv: user.tokenVersion ?? 0,
// // // // //     };
// // // // //   }

// // // // //   private async resolveLocationIds(
// // // // //     userId: string,
// // // // //     scopeLevel: string,
// // // // //   ): Promise<string[]> {
// // // // //     if (scopeLevel === "location") {
// // // // //       return userRepository.getLocationIds(userId);
// // // // //     }
// // // // //     return [];
// // // // //   }
// // // // // }

// // // // // export default new AuthService();

// // // // // import bcrypt from "bcryptjs";
// // // // // import { userRepository } from "../repositories/user.repository";
// // // // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // // // import {
// // // // //   UnauthorizedError,
// // // // //   NotFoundError,
// // // // //   BadRequestError,
// // // // //   ForbiddenError,
// // // // // } from "../utils/errors/app.error";
// // // // // import Tenant from "../db/models/tenant";
// // // // // import Plan from "../db/models/plan";
// // // // // import loginLogService from "./loginLog.service";

// // // // // interface AuthResult {
// // // // //   token: string;
// // // // //   user: {
// // // // //     id: string;
// // // // //     name: string;
// // // // //     username: string;
// // // // //     role: string;
// // // // //     tenantId: string | null;
// // // // //     locationIds: string[];
// // // // //     is_internal: boolean;
// // // // //     plan_features: string[];
// // // // //     kioskLocked: boolean;
// // // // //   };
// // // // // }

// // // // // class AuthService {
// // // // //   async login(
// // // // //     username: string,
// // // // //     password: string,
// // // // //     ipAddress: string | null,
// // // // //     userAgent: string | null,
// // // // //   ): Promise<AuthResult> {
// // // // //     const user = await userRepository.findByUsernameWithRole(username);
// // // // //     if (!user || !user.isActive) {
// // // // //       // Same error for "no such user" and "wrong password" on purpose -
// // // // //       // never reveal which one it was, that leaks which usernames exist.
// // // // //       throw new UnauthorizedError("Invalid username or password");
// // // // //     }

// // // // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // // // //     if (!passwordMatches) {
// // // // //       throw new UnauthorizedError("Invalid username or password");
// // // // //     }

// // // // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // // // //     // logging in freely. platform_admin has tenantId: null and skips
// // // // //     // this entirely - there's no tenant to check for them.
// // // // //     let tenantFeatureInfo: {
// // // // //       isInternal: boolean;
// // // // //       planFeatures: string[];
// // // // //     } | null = null;
// // // // //     if (user.tenantId) {
// // // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // // //       if (!tenant || tenant.status !== "active") {
// // // // //         throw new ForbiddenError(
// // // // //           "Your company's account is currently suspended. Contact support to restore access.",
// // // // //         );
// // // // //       }
// // // // //       // NEW - resolved once here (reusing the same tenant row already
// // // // //       // fetched for the suspension check above) and returned to the
// // // // //       // frontend, so it knows which features this tenant's plan
// // // // //       // actually includes without a separate round-trip.
// // // // //       const plan = await Plan.findByPk(tenant.plan);
// // // // //       tenantFeatureInfo = {
// // // // //         isInternal: tenant.isInternal,
// // // // //         planFeatures: plan?.features ?? [],
// // // // //       };
// // // // //     }

// // // // //     const role = (user as any).Role;
// // // // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // // // //     const token = signAuthToken({
// // // // //       sub: user.id,
// // // // //       tenantId: user.tenantId,
// // // // //       role: role.name,
// // // // //       scopeLevel: role.scopeLevel,
// // // // //       locationIds,
// // // // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // // // //     });

// // // // //     // NEW - records this login for the audit trail (Login/Logout
// // // // //     // Activity Log). Placed here, after every validation above has
// // // // //     // already succeeded, so a failed attempt (wrong password,
// // // // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // // // //     // forget by design (loginLogService.record() never throws) - a
// // // // //     // logging hiccup must never block a real login.
// // // // //     loginLogService.record({
// // // // //       userId: user.id,
// // // // //       tenantId: user.tenantId,
// // // // //       roleName: role.name,
// // // // //       action: "login",
// // // // //       ipAddress,
// // // // //       userAgent,
// // // // //     });

// // // // //     return {
// // // // //       token,
// // // // //       user: {
// // // // //         id: user.id,
// // // // //         name: user.name,
// // // // //         username: user.username,
// // // // //         role: role.name,
// // // // //         tenantId: user.tenantId,
// // // // //         locationIds,
// // // // //         kioskLocked: user.kioskLocked, // NEW
// // // // //         // NEW - lets the frontend gate nav/UI without a separate
// // // // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // // // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // // // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // // // //       },
// // // // //     };
// // // // //   }

// // // // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // // // //   // logged-in user's current profile using only the token, no separate
// // // // //   // username/password needed.
// // // // //   async getCurrentUser(userId: string) {
// // // // //     const user = await userRepository.findByIdWithRole(userId);
// // // // //     if (!user || !user.isActive) {
// // // // //       throw new NotFoundError("User not found");
// // // // //     }

// // // // //     const role = (user as any).Role;

// // // // //     let isInternal = false;
// // // // //     let planFeatures: string[] = [];
// // // // //     if (user.tenantId) {
// // // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // // //       if (tenant) {
// // // // //         isInternal = tenant.isInternal;
// // // // //         const plan = await Plan.findByPk(tenant.plan);
// // // // //         planFeatures = plan?.features ?? [];
// // // // //       }
// // // // //     }

// // // // //     return {
// // // // //       id: user.id,
// // // // //       name: user.name,
// // // // //       username: user.username,
// // // // //       role: role.name,
// // // // //       tenantId: user.tenantId,
// // // // //       is_internal: isInternal,
// // // // //       plan_features: planFeatures,
// // // // //       kioskLocked: user.kioskLocked, // NEW
// // // // //     };
// // // // //   }

// // // // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // // // //   // that to actually change, rather than being a suggestion nobody acts on.
// // // // //   async changePassword(
// // // // //     userId: string,
// // // // //     oldPassword: string,
// // // // //     newPassword: string,
// // // // //   ): Promise<void> {
// // // // //     const user = await userRepository.findById(userId);
// // // // //     if (!user) {
// // // // //       throw new NotFoundError("User not found");
// // // // //     }

// // // // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // // // //     if (!matches) {
// // // // //       throw new BadRequestError("Current password is incorrect");
// // // // //     }

// // // // //     if (newPassword.length < 8) {
// // // // //       throw new BadRequestError("New password must be at least 8 characters");
// // // // //     }

// // // // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // // // //     await user.save();
// // // // //   }

// // // // //   // Issues a fresh token from a still-valid one, without re-asking for
// // // // //   // username/password - lets a frontend silently extend a session.
// // // // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // // // //     let payload: AuthTokenPayload;
// // // // //     try {
// // // // //       payload = verifyAuthToken(oldToken);
// // // // //     } catch {
// // // // //       throw new UnauthorizedError("Invalid or expired token");
// // // // //     }

// // // // //     const token = signAuthToken({
// // // // //       sub: payload.sub,
// // // // //       tenantId: payload.tenantId,
// // // // //       role: payload.role,
// // // // //       scopeLevel: payload.scopeLevel,
// // // // //       locationIds: payload.locationIds,
// // // // //     });

// // // // //     return { token };
// // // // //   }

// // // // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // // // //   // stateless (no server-side session to invalidate), so this doesn't
// // // // //   // technically "log the user out" - the frontend discards its own
// // // // //   // token regardless of what happens here. What this genuinely does
// // // // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // // // //   // Log shows a complete login+logout picture instead of logins only.
// // // // //   async logout(
// // // // //     userId: string,
// // // // //     tenantId: string | null,
// // // // //     roleName: string,
// // // // //     ipAddress: string | null,
// // // // //     userAgent: string | null,
// // // // //   ): Promise<void> {
// // // // //     await loginLogService.record({
// // // // //       userId,
// // // // //       tenantId,
// // // // //       roleName,
// // // // //       action: "logout",
// // // // //       ipAddress,
// // // // //       userAgent,
// // // // //     });
// // // // //   }

// // // // //   private async resolveLocationIds(
// // // // //     userId: string,
// // // // //     scopeLevel: string,
// // // // //   ): Promise<string[]> {
// // // // //     if (scopeLevel === "location") {
// // // // //       return userRepository.getLocationIds(userId);
// // // // //     }
// // // // //     return [];
// // // // //   }
// // // // // }

// // // // // export default new AuthService();

// // // // import bcrypt from "bcryptjs";
// // // // import { userRepository } from "../repositories/user.repository";
// // // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // // import {
// // // //   UnauthorizedError,
// // // //   NotFoundError,
// // // //   BadRequestError,
// // // //   ForbiddenError,
// // // //   TooManyRequestsError,
// // // // } from "../utils/errors/app.error";
// // // // import Tenant from "../db/models/tenant";
// // // // import Plan from "../db/models/plan";
// // // // import User from "../db/models/user";
// // // // import loginLogService from "./loginLog.service";
// // // // import { splitLoginId } from "../utils/usernameRules";
// // // // import userSessionService from "./userSession.service";
// // // // import {
// // // //   getRoleDefinition,
// // // //   isRoleAvailableForTenant,
// // // //   isRoleEnabled,
// // // // } from "../constants/roles.registry";

// // // // interface AuthResult {
// // // //   token: string;
// // // //   user: {
// // // //     id: string;
// // // //     name: string;
// // // //     username: string;
// // // //     role: string;
// // // //     tenantId: string | null;
// // // //     locationIds: string[];
// // // //     is_internal: boolean;
// // // //     plan_features: string[];
// // // //     kioskLocked: boolean;
// // // //     // NEW - the company's sign-in code (null for platform staff). The app can
// // // //     // remember it so next time "ravi" is enough.
// // // //     companyCode: string | null;
// // // //   };
// // // // }

// // // // // Phase 1A - temporary lockout after repeated wrong passwords.
// // // // // 5 wrong passwords in a row -> that account cannot sign in for 15 minutes.
// // // // // A correct password resets the counter. Tunable without a code change.
// // // // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // // // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;

// // // // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // // // password" take about the same time and can't be told apart by timing.
// // // // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // // // // When the sign-in has no company code and several companies share the
// // // // // username, we tell them apart by password - but only up to this many
// // // // // accounts. Above it the user is asked for the company code instead.
// // // // const MAX_SHARED_USERNAME_CHECK = 5;

// // // // const SUSPENDED_MESSAGE =
// // // //   "Your company's account is currently suspended. Contact support to restore access.";

// // // // class AuthService {
// // // //   async login(
// // // //     username: string,
// // // //     password: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //     // NEW - both optional. Old clients send neither and behave exactly as
// // // //     // before. `tenant` = company code (slug); `scope: "platform"` = platform
// // // //     // staff sign-in.
// // // //     opts: { tenant?: string; scope?: "platform" } = {},
// // // //   ): Promise<AuthResult> {
// // // //     const user = await this.resolveLoginUser(username, password, opts);
// // // //     if (!user) {
// // // //       // Same error for "no such user" and "wrong password" on purpose -
// // // //       // never reveal which one it was, that leaks which usernames exist.
// // // //       await bcrypt.compare(password, DUMMY_HASH);
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     const role = (user as any).Role;
// // // //     const logFail = (reason: string) =>
// // // //       loginLogService.record({
// // // //         userId: user.id,
// // // //         tenantId: user.tenantId,
// // // //         roleName: role.name,
// // // //         action: "login_failed",
// // // //         reason,
// // // //         ipAddress,
// // // //         userAgent,
// // // //       });

// // // //     // Locked: don't even look at the password while the lock is on, so a
// // // //     // guesser gets nothing from the lock window.
// // // //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// // // //       const minutes = Math.max(
// // // //         1,
// // // //         Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000),
// // // //       );
// // // //       logFail("locked");
// // // //       throw new TooManyRequestsError(
// // // //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// // // //       );
// // // //     }

// // // //     if (!user.isActive) {
// // // //       await bcrypt.compare(password, DUMMY_HASH);
// // // //       logFail("inactive");
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     const passwordMatches = await bcrypt.compare(password, user.passwordHash);
// // // //     if (!passwordMatches) {
// // // //       await this.registerFailedAttempt(user.id);
// // // //       logFail("wrong_password");
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     // Phase 1B - a role that is defined in the registry but not switched on
// // // //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// // // //     // for it was created by hand. Roles unknown to the registry keep the old
// // // //     // behaviour.
// // // //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// // // //       logFail("role_disabled");
// // // //       throw new ForbiddenError(
// // // //         "This account type is not enabled yet. Please contact support.",
// // // //       );
// // // //     }

// // // //     // The actual gap that let a suspended tenant's staff keep logging in
// // // //     // freely. platform_admin has tenantId: null and skips this entirely -
// // // //     // there's no tenant to check for them.
// // // //     let tenantFeatureInfo: {
// // // //       isInternal: boolean;
// // // //       planFeatures: string[];
// // // //       slug: string;
// // // //     } | null = null;
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (!tenant || tenant.status !== "active") {
// // // //         logFail("tenant_suspended");
// // // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // // //       }
// // // //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// // // //         logFail("role_not_available");
// // // //         throw new ForbiddenError(
// // // //           "This account type is not available for your company. Please contact support.",
// // // //         );
// // // //       }
// // // //       // Resolved once here (reusing the same tenant row already fetched for
// // // //       // the suspension check above) and returned to the frontend, so it
// // // //       // knows which features this tenant's plan actually includes without a
// // // //       // separate round-trip.
// // // //       const plan = await Plan.findByPk(tenant.plan);
// // // //       tenantFeatureInfo = {
// // // //         isInternal: tenant.isInternal,
// // // //         planFeatures: plan?.features ?? [],
// // // //         slug: tenant.slug,
// // // //       };
// // // //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// // // //       // A tenant-only role row with no tenant attached: refuse.
// // // //       logFail("role_not_available");
// // // //       throw new ForbiddenError(
// // // //         "This account type is not available. Please contact support.",
// // // //       );
// // // //     }

// // // //     // Correct password: forget earlier wrong guesses.
// // // //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// // // //       await User.update(
// // // //         { failedLoginCount: 0, lockedUntil: null },
// // // //         { where: { id: user.id } },
// // // //       );
// // // //     }

// // // //     const payload = await this.buildTokenPayload(user, role);
// // // //     const token = signAuthToken(payload);

// // // //     // Records this login for the audit trail (Login/Logout Activity Log).
// // // //     // Placed here, after every validation above has already succeeded, so a
// // // //     // failed attempt is recorded as "login_failed", never as a "login".
// // // //     // Fire-and-forget by design (loginLogService.record() never throws) - a
// // // //     // logging hiccup must never block a real login.
// // // //     loginLogService.record({
// // // //       userId: user.id,
// // // //       tenantId: user.tenantId,
// // // //       roleName: role.name,
// // // //       action: "login",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });

// // // //     return {
// // // //       token,
// // // //       user: {
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: role.name,
// // // //         tenantId: user.tenantId,
// // // //         locationIds: payload.locationIds,
// // // //         kioskLocked: user.kioskLocked,
// // // //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// // // //         // null/empty for platform_admin (no tenant).
// // // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // // //         companyCode: tenantFeatureInfo?.slug ?? null,
// // // //       },
// // // //     };
// // // //   }

// // // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // // //   // logged-in user's current profile using only the token, no separate
// // // //   // username/password needed.
// // // //   async getCurrentUser(userId: string) {
// // // //     const user = await userRepository.findByIdWithRole(userId);
// // // //     if (!user || !user.isActive) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const role = (user as any).Role;

// // // //     let isInternal = false;
// // // //     let planFeatures: string[] = [];
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (tenant) {
// // // //         isInternal = tenant.isInternal;
// // // //         const plan = await Plan.findByPk(tenant.plan);
// // // //         planFeatures = plan?.features ?? [];
// // // //       }
// // // //     }

// // // //     return {
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: role.name,
// // // //       tenantId: user.tenantId,
// // // //       is_internal: isInternal,
// // // //       plan_features: planFeatures,
// // // //       kioskLocked: user.kioskLocked,
// // // //     };
// // // //   }

// // // //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// // // //   // actually change, rather than being a suggestion nobody acts on.
// // // //   //
// // // //   // Phase 1A - a new password ends every OLDER session of this user (their
// // // //   // token_version is bumped), so a stolen token stops working. The caller
// // // //   // gets a fresh token back so the screen they are on keeps working.
// // // //   async changePassword(
// // // //     userId: string,
// // // //     oldPassword: string,
// // // //     newPassword: string,
// // // //   ): Promise<{ token: string }> {
// // // //     const user = await userRepository.findByIdWithRole(userId);
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// // // //     if (!matches) {
// // // //       throw new BadRequestError("Current password is incorrect");
// // // //     }

// // // //     if (newPassword.length < 8) {
// // // //       throw new BadRequestError("New password must be at least 8 characters");
// // // //     }

// // // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // // //     await User.update(
// // // //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// // // //       { where: { id: userId } },
// // // //     );
// // // //     await userSessionService.revokeAllSessions(userId);

// // // //     const fresh = await userRepository.findByIdWithRole(userId);
// // // //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// // // //     return { token: signAuthToken(payload) };
// // // //   }

// // // //   // Issues a fresh token from a still-valid one, without re-asking for
// // // //   // username/password - lets a frontend silently extend a session.
// // // //   //
// // // //   // Phase 1A - the new token is built from the user's CURRENT database row,
// // // //   // not copied from the old token. So a refresh now (a) stops for a
// // // //   // deactivated user or a revoked session, (b) picks up a changed role or
// // // //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// // // //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// // // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // // //     let payload: AuthTokenPayload;
// // // //     try {
// // // //       payload = verifyAuthToken(oldToken);
// // // //     } catch {
// // // //       throw new UnauthorizedError("Invalid or expired token");
// // // //     }

// // // //     const user = await userRepository.findByIdWithRole(payload.sub);
// // // //     if (!user || !user.isActive) {
// // // //       throw new UnauthorizedError("Invalid or expired token");
// // // //     }
// // // //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// // // //       throw new UnauthorizedError(
// // // //         "Your session has ended. Please sign in again.",
// // // //       );
// // // //     }
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (!tenant || tenant.status !== "active") {
// // // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // // //       }
// // // //     }

// // // //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// // // //     return { token: signAuthToken(fresh) };
// // // //   }

// // // //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// // // //   // this doesn't technically "log the user out" - the frontend discards its
// // // //   // own token regardless of what happens here. What this genuinely does is
// // // //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// // // //   // complete login+logout picture instead of logins only.
// // // //   async logout(
// // // //     userId: string,
// // // //     tenantId: string | null,
// // // //     roleName: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<void> {
// // // //     await loginLogService.record({
// // // //       userId,
// // // //       tenantId,
// // // //       roleName,
// // // //       action: "logout",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });
// // // //   }

// // // //   // NEW - picks WHICH account a sign-in is for.
// // // //   //   * company code given   -> only that company's user
// // // //   //   * scope "platform"     -> only platform staff
// // // //   //   * neither (old clients)-> every account with this username
// // // //   // Zero or one candidate is returned as-is, so the sign-in that follows is
// // // //   // identical to before. Only when several companies share the username do we
// // // //   // use the password to tell them apart: exactly one match signs in, several
// // // //   // matches ask for the company code, none behaves like a wrong password (and
// // // //   // is counted against every candidate, like any wrong password). Locked
// // // //   // accounts are never password-checked, so a lockout can't be used to probe
// // // //   // passwords.
// // // //   private async resolveLoginUser(
// // // //     username: string,
// // // //     password: string,
// // // //     opts: { tenant?: string; scope?: "platform" },
// // // //   ): Promise<User | null> {
// // // //     let candidates: User[];
// // // //     if (opts.scope === "platform") {
// // // //       const u = await userRepository.findByUsernameInScope(username, null);
// // // //       candidates = u ? [u] : [];
// // // //     } else if (opts.tenant) {
// // // //       const tenant = await Tenant.findOne({ where: { slug: opts.tenant } });
// // // //       let u = tenant
// // // //         ? await userRepository.findByUsernameInScope(username, tenant.id)
// // // //         : null;
// // // //       // "ravi@gameon" together with company code "gameon" is the same thing.
// // // //       if (!u && tenant) {
// // // //         const split = splitLoginId(username);
// // // //         if (split && split.company === tenant.slug.toLowerCase()) {
// // // //           u = await userRepository.findByUsernameInScope(
// // // //             split.local,
// // // //             tenant.id,
// // // //           );
// // // //         }
// // // //       }
// // // //       candidates = u ? [u] : [];
// // // //     } else {
// // // //       // One more than the limit, so "too many" can be told from "exactly the
// // // //       // limit".
// // // //       candidates = await userRepository.findAllByUsernameWithRole(
// // // //         username,
// // // //         MAX_SHARED_USERNAME_CHECK + 1,
// // // //       );
// // // //       // Nobody has exactly this username: read it as a Login ID
// // // //       // ("ravi@gameon" = user "ravi" of company "gameon"). A stored username
// // // //       // that really contains an @ (an email) is always tried first above.
// // // //       if (candidates.length === 0) {
// // // //         const split = splitLoginId(username);
// // // //         if (split) {
// // // //           const t = await Tenant.findOne({ where: { slug: split.company } });
// // // //           const u = t
// // // //             ? await userRepository.findByUsernameInScope(split.local, t.id)
// // // //             : null;
// // // //           if (u) candidates = [u];
// // // //         }
// // // //       }
// // // //     }

// // // //     if (candidates.length <= 1) return candidates[0] ?? null;
// // // //     // A very common username ("admin") shared by many companies: don't try
// // // //     // every password (slow, and a wrong guess would be counted against
// // // //     // strangers) - just ask for the company code.
// // // //     if (candidates.length > MAX_SHARED_USERNAME_CHECK) {
// // // //       throw new BadRequestError(
// // // //         "More than one account uses this username. Enter your company code to sign in.",
// // // //       );
// // // //     }

// // // //     const now = Date.now();
// // // //     const isLocked = (c: User) =>
// // // //       !!c.lockedUntil && c.lockedUntil.getTime() > now;
// // // //     const usable = candidates.filter((c) => c.isActive && !isLocked(c));

// // // //     const matches: User[] = [];
// // // //     for (const c of usable) {
// // // //       if (await bcrypt.compare(password, c.passwordHash)) matches.push(c);
// // // //     }
// // // //     if (matches.length === 1) return matches[0];
// // // //     if (matches.length > 1) {
// // // //       throw new BadRequestError(
// // // //         "More than one account uses this username. Enter your company code to sign in.",
// // // //       );
// // // //     }

// // // //     const locked = candidates.filter(isLocked);
// // // //     if (locked.length > 0) {
// // // //       const until = Math.max(...locked.map((c) => c.lockedUntil!.getTime()));
// // // //       const minutes = Math.max(1, Math.ceil((until - now) / 60_000));
// // // //       throw new TooManyRequestsError(
// // // //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// // // //       );
// // // //     }
// // // //     for (const c of usable) await this.registerFailedAttempt(c.id);
// // // //     return null;
// // // //   }

// // // //   // One wrong password: count it atomically, and lock the account once the
// // // //   // limit is reached.
// // // //   private async registerFailedAttempt(userId: string): Promise<void> {
// // // //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// // // //     const row = await User.findByPk(userId, {
// // // //       attributes: ["id", "failedLoginCount"],
// // // //     });
// // // //     if (row && row.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
// // // //       await User.update(
// // // //         {
// // // //           lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
// // // //           failedLoginCount: 0,
// // // //         },
// // // //         { where: { id: userId } },
// // // //       );
// // // //     }
// // // //   }

// // // //   // Single place that turns a user row into a JWT payload, used by login,
// // // //   // refresh and change-password so they can never drift apart.
// // // //   private async buildTokenPayload(
// // // //     user: User,
// // // //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// // // //   ): Promise<AuthTokenPayload> {
// // // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// // // //     return {
// // // //       sub: user.id,
// // // //       tenantId: user.tenantId,
// // // //       role: role.name,
// // // //       scopeLevel: role.scopeLevel,
// // // //       locationIds,
// // // //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// // // //       tv: user.tokenVersion ?? 0,
// // // //     };
// // // //   }

// // // //   private async resolveLocationIds(
// // // //     userId: string,
// // // //     scopeLevel: string,
// // // //   ): Promise<string[]> {
// // // //     if (scopeLevel === "location") {
// // // //       return userRepository.getLocationIds(userId);
// // // //     }
// // // //     return [];
// // // //   }
// // // // }

// // // // export default new AuthService();

// // // // // import bcrypt from "bcryptjs";
// // // // // import { userRepository } from "../repositories/user.repository";
// // // // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // // // import {
// // // // //   UnauthorizedError,
// // // // //   NotFoundError,
// // // // //   BadRequestError,
// // // // //   ForbiddenError,
// // // // // } from "../utils/errors/app.error";
// // // // // import Tenant from "../db/models/tenant";
// // // // // import Plan from "../db/models/plan";
// // // // // import loginLogService from "./loginLog.service";

// // // // // interface AuthResult {
// // // // //   token: string;
// // // // //   user: {
// // // // //     id: string;
// // // // //     name: string;
// // // // //     username: string;
// // // // //     role: string;
// // // // //     tenantId: string | null;
// // // // //     locationIds: string[];
// // // // //     is_internal: boolean;
// // // // //     plan_features: string[];
// // // // //     kioskLocked: boolean;
// // // // //   };
// // // // // }

// // // // // class AuthService {
// // // // //   async login(
// // // // //     username: string,
// // // // //     password: string,
// // // // //     ipAddress: string | null,
// // // // //     userAgent: string | null,
// // // // //   ): Promise<AuthResult> {
// // // // //     const user = await userRepository.findByUsernameWithRole(username);
// // // // //     if (!user || !user.isActive) {
// // // // //       // Same error for "no such user" and "wrong password" on purpose -
// // // // //       // never reveal which one it was, that leaks which usernames exist.
// // // // //       throw new UnauthorizedError("Invalid username or password");
// // // // //     }

// // // // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // // // //     if (!passwordMatches) {
// // // // //       throw new UnauthorizedError("Invalid username or password");
// // // // //     }

// // // // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // // // //     // logging in freely. platform_admin has tenantId: null and skips
// // // // //     // this entirely - there's no tenant to check for them.
// // // // //     let tenantFeatureInfo: {
// // // // //       isInternal: boolean;
// // // // //       planFeatures: string[];
// // // // //     } | null = null;
// // // // //     if (user.tenantId) {
// // // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // // //       if (!tenant || tenant.status !== "active") {
// // // // //         throw new ForbiddenError(
// // // // //           "Your company's account is currently suspended. Contact support to restore access.",
// // // // //         );
// // // // //       }
// // // // //       // NEW - resolved once here (reusing the same tenant row already
// // // // //       // fetched for the suspension check above) and returned to the
// // // // //       // frontend, so it knows which features this tenant's plan
// // // // //       // actually includes without a separate round-trip.
// // // // //       const plan = await Plan.findByPk(tenant.plan);
// // // // //       tenantFeatureInfo = {
// // // // //         isInternal: tenant.isInternal,
// // // // //         planFeatures: plan?.features ?? [],
// // // // //       };
// // // // //     }

// // // // //     const role = (user as any).Role;
// // // // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // // // //     const token = signAuthToken({
// // // // //       sub: user.id,
// // // // //       tenantId: user.tenantId,
// // // // //       role: role.name,
// // // // //       scopeLevel: role.scopeLevel,
// // // // //       locationIds,
// // // // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // // // //     });

// // // // //     // NEW - records this login for the audit trail (Login/Logout
// // // // //     // Activity Log). Placed here, after every validation above has
// // // // //     // already succeeded, so a failed attempt (wrong password,
// // // // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // // // //     // forget by design (loginLogService.record() never throws) - a
// // // // //     // logging hiccup must never block a real login.
// // // // //     loginLogService.record({
// // // // //       userId: user.id,
// // // // //       tenantId: user.tenantId,
// // // // //       roleName: role.name,
// // // // //       action: "login",
// // // // //       ipAddress,
// // // // //       userAgent,
// // // // //     });

// // // // //     return {
// // // // //       token,
// // // // //       user: {
// // // // //         id: user.id,
// // // // //         name: user.name,
// // // // //         username: user.username,
// // // // //         role: role.name,
// // // // //         tenantId: user.tenantId,
// // // // //         locationIds,
// // // // //         kioskLocked: user.kioskLocked, // NEW
// // // // //         // NEW - lets the frontend gate nav/UI without a separate
// // // // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // // // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // // // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // // // //       },
// // // // //     };
// // // // //   }

// // // // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // // // //   // logged-in user's current profile using only the token, no separate
// // // // //   // username/password needed.
// // // // //   async getCurrentUser(userId: string) {
// // // // //     const user = await userRepository.findByIdWithRole(userId);
// // // // //     if (!user || !user.isActive) {
// // // // //       throw new NotFoundError("User not found");
// // // // //     }

// // // // //     const role = (user as any).Role;

// // // // //     let isInternal = false;
// // // // //     let planFeatures: string[] = [];
// // // // //     if (user.tenantId) {
// // // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // // //       if (tenant) {
// // // // //         isInternal = tenant.isInternal;
// // // // //         const plan = await Plan.findByPk(tenant.plan);
// // // // //         planFeatures = plan?.features ?? [];
// // // // //       }
// // // // //     }

// // // // //     return {
// // // // //       id: user.id,
// // // // //       name: user.name,
// // // // //       username: user.username,
// // // // //       role: role.name,
// // // // //       tenantId: user.tenantId,
// // // // //       is_internal: isInternal,
// // // // //       plan_features: planFeatures,
// // // // //       kioskLocked: user.kioskLocked, // NEW
// // // // //     };
// // // // //   }

// // // // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // // // //   // that to actually change, rather than being a suggestion nobody acts on.
// // // // //   async changePassword(
// // // // //     userId: string,
// // // // //     oldPassword: string,
// // // // //     newPassword: string,
// // // // //   ): Promise<void> {
// // // // //     const user = await userRepository.findById(userId);
// // // // //     if (!user) {
// // // // //       throw new NotFoundError("User not found");
// // // // //     }

// // // // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // // // //     if (!matches) {
// // // // //       throw new BadRequestError("Current password is incorrect");
// // // // //     }

// // // // //     if (newPassword.length < 8) {
// // // // //       throw new BadRequestError("New password must be at least 8 characters");
// // // // //     }

// // // // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // // // //     await user.save();
// // // // //   }

// // // // //   // Issues a fresh token from a still-valid one, without re-asking for
// // // // //   // username/password - lets a frontend silently extend a session.
// // // // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // // // //     let payload: AuthTokenPayload;
// // // // //     try {
// // // // //       payload = verifyAuthToken(oldToken);
// // // // //     } catch {
// // // // //       throw new UnauthorizedError("Invalid or expired token");
// // // // //     }

// // // // //     const token = signAuthToken({
// // // // //       sub: payload.sub,
// // // // //       tenantId: payload.tenantId,
// // // // //       role: payload.role,
// // // // //       scopeLevel: payload.scopeLevel,
// // // // //       locationIds: payload.locationIds,
// // // // //     });

// // // // //     return { token };
// // // // //   }

// // // // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // // // //   // stateless (no server-side session to invalidate), so this doesn't
// // // // //   // technically "log the user out" - the frontend discards its own
// // // // //   // token regardless of what happens here. What this genuinely does
// // // // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // // // //   // Log shows a complete login+logout picture instead of logins only.
// // // // //   async logout(
// // // // //     userId: string,
// // // // //     tenantId: string | null,
// // // // //     roleName: string,
// // // // //     ipAddress: string | null,
// // // // //     userAgent: string | null,
// // // // //   ): Promise<void> {
// // // // //     await loginLogService.record({
// // // // //       userId,
// // // // //       tenantId,
// // // // //       roleName,
// // // // //       action: "logout",
// // // // //       ipAddress,
// // // // //       userAgent,
// // // // //     });
// // // // //   }

// // // // //   private async resolveLocationIds(
// // // // //     userId: string,
// // // // //     scopeLevel: string,
// // // // //   ): Promise<string[]> {
// // // // //     if (scopeLevel === "location") {
// // // // //       return userRepository.getLocationIds(userId);
// // // // //     }
// // // // //     return [];
// // // // //   }
// // // // // }

// // // // // export default new AuthService();

// // // // import bcrypt from "bcryptjs";
// // // // import { userRepository } from "../repositories/user.repository";
// // // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // // import {
// // // //   UnauthorizedError,
// // // //   NotFoundError,
// // // //   BadRequestError,
// // // //   ForbiddenError,
// // // //   TooManyRequestsError,
// // // // } from "../utils/errors/app.error";
// // // // import Tenant from "../db/models/tenant";
// // // // import Plan from "../db/models/plan";
// // // // import User from "../db/models/user";
// // // // import loginLogService from "./loginLog.service";
// // // // import userSessionService from "./userSession.service";
// // // // import {
// // // //   getRoleDefinition,
// // // //   isRoleAvailableForTenant,
// // // //   isRoleEnabled,
// // // // } from "../constants/roles.registry";

// // // // interface AuthResult {
// // // //   token: string;
// // // //   user: {
// // // //     id: string;
// // // //     name: string;
// // // //     username: string;
// // // //     role: string;
// // // //     tenantId: string | null;
// // // //     locationIds: string[];
// // // //     is_internal: boolean;
// // // //     plan_features: string[];
// // // //     kioskLocked: boolean;
// // // //   };
// // // // }

// // // // // Phase 1A - temporary lockout after repeated wrong passwords.
// // // // // 5 wrong passwords in a row -> that account cannot sign in for 15 minutes.
// // // // // A correct password resets the counter. Tunable without a code change.
// // // // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // // // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;

// // // // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // // // password" take about the same time and can't be told apart by timing.
// // // // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // // // const SUSPENDED_MESSAGE =
// // // //   "Your company's account is currently suspended. Contact support to restore access.";

// // // // class AuthService {
// // // //   async login(
// // // //     username: string,
// // // //     password: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<AuthResult> {
// // // //     const user = await userRepository.findByUsernameWithRole(username);
// // // //     if (!user) {
// // // //       // Same error for "no such user" and "wrong password" on purpose -
// // // //       // never reveal which one it was, that leaks which usernames exist.
// // // //       await bcrypt.compare(password, DUMMY_HASH);
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     const role = (user as any).Role;
// // // //     const logFail = (reason: string) =>
// // // //       loginLogService.record({
// // // //         userId: user.id,
// // // //         tenantId: user.tenantId,
// // // //         roleName: role.name,
// // // //         action: "login_failed",
// // // //         reason,
// // // //         ipAddress,
// // // //         userAgent,
// // // //       });

// // // //     // Locked: don't even look at the password while the lock is on, so a
// // // //     // guesser gets nothing from the lock window.
// // // //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// // // //       const minutes = Math.max(
// // // //         1,
// // // //         Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000),
// // // //       );
// // // //       logFail("locked");
// // // //       throw new TooManyRequestsError(
// // // //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// // // //       );
// // // //     }

// // // //     if (!user.isActive) {
// // // //       await bcrypt.compare(password, DUMMY_HASH);
// // // //       logFail("inactive");
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     const passwordMatches = await bcrypt.compare(password, user.passwordHash);
// // // //     if (!passwordMatches) {
// // // //       await this.registerFailedAttempt(user.id);
// // // //       logFail("wrong_password");
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     // Phase 1B - a role that is defined in the registry but not switched on
// // // //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// // // //     // for it was created by hand. Roles unknown to the registry keep the old
// // // //     // behaviour.
// // // //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// // // //       logFail("role_disabled");
// // // //       throw new ForbiddenError(
// // // //         "This account type is not enabled yet. Please contact support.",
// // // //       );
// // // //     }

// // // //     // The actual gap that let a suspended tenant's staff keep logging in
// // // //     // freely. platform_admin has tenantId: null and skips this entirely -
// // // //     // there's no tenant to check for them.
// // // //     let tenantFeatureInfo: {
// // // //       isInternal: boolean;
// // // //       planFeatures: string[];
// // // //     } | null = null;
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (!tenant || tenant.status !== "active") {
// // // //         logFail("tenant_suspended");
// // // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // // //       }
// // // //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// // // //         logFail("role_not_available");
// // // //         throw new ForbiddenError(
// // // //           "This account type is not available for your company. Please contact support.",
// // // //         );
// // // //       }
// // // //       // Resolved once here (reusing the same tenant row already fetched for
// // // //       // the suspension check above) and returned to the frontend, so it
// // // //       // knows which features this tenant's plan actually includes without a
// // // //       // separate round-trip.
// // // //       const plan = await Plan.findByPk(tenant.plan);
// // // //       tenantFeatureInfo = {
// // // //         isInternal: tenant.isInternal,
// // // //         planFeatures: plan?.features ?? [],
// // // //       };
// // // //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// // // //       // A tenant-only role row with no tenant attached: refuse.
// // // //       logFail("role_not_available");
// // // //       throw new ForbiddenError(
// // // //         "This account type is not available. Please contact support.",
// // // //       );
// // // //     }

// // // //     // Correct password: forget earlier wrong guesses.
// // // //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// // // //       await User.update(
// // // //         { failedLoginCount: 0, lockedUntil: null },
// // // //         { where: { id: user.id } },
// // // //       );
// // // //     }

// // // //     const payload = await this.buildTokenPayload(user, role);
// // // //     const token = signAuthToken(payload);

// // // //     // Records this login for the audit trail (Login/Logout Activity Log).
// // // //     // Placed here, after every validation above has already succeeded, so a
// // // //     // failed attempt is recorded as "login_failed", never as a "login".
// // // //     // Fire-and-forget by design (loginLogService.record() never throws) - a
// // // //     // logging hiccup must never block a real login.
// // // //     loginLogService.record({
// // // //       userId: user.id,
// // // //       tenantId: user.tenantId,
// // // //       roleName: role.name,
// // // //       action: "login",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });

// // // //     return {
// // // //       token,
// // // //       user: {
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: role.name,
// // // //         tenantId: user.tenantId,
// // // //         locationIds: payload.locationIds,
// // // //         kioskLocked: user.kioskLocked,
// // // //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// // // //         // null/empty for platform_admin (no tenant).
// // // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // // //       },
// // // //     };
// // // //   }

// // // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // // //   // logged-in user's current profile using only the token, no separate
// // // //   // username/password needed.
// // // //   async getCurrentUser(userId: string) {
// // // //     const user = await userRepository.findByIdWithRole(userId);
// // // //     if (!user || !user.isActive) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const role = (user as any).Role;

// // // //     let isInternal = false;
// // // //     let planFeatures: string[] = [];
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (tenant) {
// // // //         isInternal = tenant.isInternal;
// // // //         const plan = await Plan.findByPk(tenant.plan);
// // // //         planFeatures = plan?.features ?? [];
// // // //       }
// // // //     }

// // // //     return {
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: role.name,
// // // //       tenantId: user.tenantId,
// // // //       is_internal: isInternal,
// // // //       plan_features: planFeatures,
// // // //       kioskLocked: user.kioskLocked,
// // // //     };
// // // //   }

// // // //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// // // //   // actually change, rather than being a suggestion nobody acts on.
// // // //   //
// // // //   // Phase 1A - a new password ends every OLDER session of this user (their
// // // //   // token_version is bumped), so a stolen token stops working. The caller
// // // //   // gets a fresh token back so the screen they are on keeps working.
// // // //   async changePassword(
// // // //     userId: string,
// // // //     oldPassword: string,
// // // //     newPassword: string,
// // // //   ): Promise<{ token: string }> {
// // // //     const user = await userRepository.findByIdWithRole(userId);
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// // // //     if (!matches) {
// // // //       throw new BadRequestError("Current password is incorrect");
// // // //     }

// // // //     if (newPassword.length < 8) {
// // // //       throw new BadRequestError("New password must be at least 8 characters");
// // // //     }

// // // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // // //     await User.update(
// // // //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// // // //       { where: { id: userId } },
// // // //     );
// // // //     await userSessionService.revokeAllSessions(userId);

// // // //     const fresh = await userRepository.findByIdWithRole(userId);
// // // //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// // // //     return { token: signAuthToken(payload) };
// // // //   }

// // // //   // Issues a fresh token from a still-valid one, without re-asking for
// // // //   // username/password - lets a frontend silently extend a session.
// // // //   //
// // // //   // Phase 1A - the new token is built from the user's CURRENT database row,
// // // //   // not copied from the old token. So a refresh now (a) stops for a
// // // //   // deactivated user or a revoked session, (b) picks up a changed role or
// // // //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// // // //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// // // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // // //     let payload: AuthTokenPayload;
// // // //     try {
// // // //       payload = verifyAuthToken(oldToken);
// // // //     } catch {
// // // //       throw new UnauthorizedError("Invalid or expired token");
// // // //     }

// // // //     const user = await userRepository.findByIdWithRole(payload.sub);
// // // //     if (!user || !user.isActive) {
// // // //       throw new UnauthorizedError("Invalid or expired token");
// // // //     }
// // // //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// // // //       throw new UnauthorizedError(
// // // //         "Your session has ended. Please sign in again.",
// // // //       );
// // // //     }
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (!tenant || tenant.status !== "active") {
// // // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // // //       }
// // // //     }

// // // //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// // // //     return { token: signAuthToken(fresh) };
// // // //   }

// // // //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// // // //   // this doesn't technically "log the user out" - the frontend discards its
// // // //   // own token regardless of what happens here. What this genuinely does is
// // // //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// // // //   // complete login+logout picture instead of logins only.
// // // //   async logout(
// // // //     userId: string,
// // // //     tenantId: string | null,
// // // //     roleName: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<void> {
// // // //     await loginLogService.record({
// // // //       userId,
// // // //       tenantId,
// // // //       roleName,
// // // //       action: "logout",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });
// // // //   }

// // // //   // One wrong password: count it atomically, and lock the account once the
// // // //   // limit is reached.
// // // //   private async registerFailedAttempt(userId: string): Promise<void> {
// // // //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// // // //     const row = await User.findByPk(userId, {
// // // //       attributes: ["id", "failedLoginCount"],
// // // //     });
// // // //     if (row && row.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
// // // //       await User.update(
// // // //         {
// // // //           lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
// // // //           failedLoginCount: 0,
// // // //         },
// // // //         { where: { id: userId } },
// // // //       );
// // // //     }
// // // //   }

// // // //   // Single place that turns a user row into a JWT payload, used by login,
// // // //   // refresh and change-password so they can never drift apart.
// // // //   private async buildTokenPayload(
// // // //     user: User,
// // // //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// // // //   ): Promise<AuthTokenPayload> {
// // // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// // // //     return {
// // // //       sub: user.id,
// // // //       tenantId: user.tenantId,
// // // //       role: role.name,
// // // //       scopeLevel: role.scopeLevel,
// // // //       locationIds,
// // // //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// // // //       tv: user.tokenVersion ?? 0,
// // // //     };
// // // //   }

// // // //   private async resolveLocationIds(
// // // //     userId: string,
// // // //     scopeLevel: string,
// // // //   ): Promise<string[]> {
// // // //     if (scopeLevel === "location") {
// // // //       return userRepository.getLocationIds(userId);
// // // //     }
// // // //     return [];
// // // //   }
// // // // }

// // // // export default new AuthService();

// // // // import bcrypt from "bcryptjs";
// // // // import { userRepository } from "../repositories/user.repository";
// // // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // // import {
// // // //   UnauthorizedError,
// // // //   NotFoundError,
// // // //   BadRequestError,
// // // //   ForbiddenError,
// // // // } from "../utils/errors/app.error";
// // // // import Tenant from "../db/models/tenant";
// // // // import Plan from "../db/models/plan";
// // // // import loginLogService from "./loginLog.service";

// // // // interface AuthResult {
// // // //   token: string;
// // // //   user: {
// // // //     id: string;
// // // //     name: string;
// // // //     username: string;
// // // //     role: string;
// // // //     tenantId: string | null;
// // // //     locationIds: string[];
// // // //     is_internal: boolean;
// // // //     plan_features: string[];
// // // //     kioskLocked: boolean;
// // // //   };
// // // // }

// // // // class AuthService {
// // // //   async login(
// // // //     username: string,
// // // //     password: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<AuthResult> {
// // // //     const user = await userRepository.findByUsernameWithRole(username);
// // // //     if (!user || !user.isActive) {
// // // //       // Same error for "no such user" and "wrong password" on purpose -
// // // //       // never reveal which one it was, that leaks which usernames exist.
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // // //     if (!passwordMatches) {
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // // //     // logging in freely. platform_admin has tenantId: null and skips
// // // //     // this entirely - there's no tenant to check for them.
// // // //     let tenantFeatureInfo: {
// // // //       isInternal: boolean;
// // // //       planFeatures: string[];
// // // //     } | null = null;
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (!tenant || tenant.status !== "active") {
// // // //         throw new ForbiddenError(
// // // //           "Your company's account is currently suspended. Contact support to restore access.",
// // // //         );
// // // //       }
// // // //       // NEW - resolved once here (reusing the same tenant row already
// // // //       // fetched for the suspension check above) and returned to the
// // // //       // frontend, so it knows which features this tenant's plan
// // // //       // actually includes without a separate round-trip.
// // // //       const plan = await Plan.findByPk(tenant.plan);
// // // //       tenantFeatureInfo = {
// // // //         isInternal: tenant.isInternal,
// // // //         planFeatures: plan?.features ?? [],
// // // //       };
// // // //     }

// // // //     const role = (user as any).Role;
// // // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // // //     const token = signAuthToken({
// // // //       sub: user.id,
// // // //       tenantId: user.tenantId,
// // // //       role: role.name,
// // // //       scopeLevel: role.scopeLevel,
// // // //       locationIds,
// // // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // // //     });

// // // //     // NEW - records this login for the audit trail (Login/Logout
// // // //     // Activity Log). Placed here, after every validation above has
// // // //     // already succeeded, so a failed attempt (wrong password,
// // // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // // //     // forget by design (loginLogService.record() never throws) - a
// // // //     // logging hiccup must never block a real login.
// // // //     loginLogService.record({
// // // //       userId: user.id,
// // // //       tenantId: user.tenantId,
// // // //       roleName: role.name,
// // // //       action: "login",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });

// // // //     return {
// // // //       token,
// // // //       user: {
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: role.name,
// // // //         tenantId: user.tenantId,
// // // //         locationIds,
// // // //         kioskLocked: user.kioskLocked, // NEW
// // // //         // NEW - lets the frontend gate nav/UI without a separate
// // // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // // //       },
// // // //     };
// // // //   }

// // // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // // //   // logged-in user's current profile using only the token, no separate
// // // //   // username/password needed.
// // // //   async getCurrentUser(userId: string) {
// // // //     const user = await userRepository.findByIdWithRole(userId);
// // // //     if (!user || !user.isActive) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const role = (user as any).Role;

// // // //     let isInternal = false;
// // // //     let planFeatures: string[] = [];
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (tenant) {
// // // //         isInternal = tenant.isInternal;
// // // //         const plan = await Plan.findByPk(tenant.plan);
// // // //         planFeatures = plan?.features ?? [];
// // // //       }
// // // //     }

// // // //     return {
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: role.name,
// // // //       tenantId: user.tenantId,
// // // //       is_internal: isInternal,
// // // //       plan_features: planFeatures,
// // // //       kioskLocked: user.kioskLocked, // NEW
// // // //     };
// // // //   }

// // // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // // //   // that to actually change, rather than being a suggestion nobody acts on.
// // // //   async changePassword(
// // // //     userId: string,
// // // //     oldPassword: string,
// // // //     newPassword: string,
// // // //   ): Promise<void> {
// // // //     const user = await userRepository.findById(userId);
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // // //     if (!matches) {
// // // //       throw new BadRequestError("Current password is incorrect");
// // // //     }

// // // //     if (newPassword.length < 8) {
// // // //       throw new BadRequestError("New password must be at least 8 characters");
// // // //     }

// // // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // // //     await user.save();
// // // //   }

// // // //   // Issues a fresh token from a still-valid one, without re-asking for
// // // //   // username/password - lets a frontend silently extend a session.
// // // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // // //     let payload: AuthTokenPayload;
// // // //     try {
// // // //       payload = verifyAuthToken(oldToken);
// // // //     } catch {
// // // //       throw new UnauthorizedError("Invalid or expired token");
// // // //     }

// // // //     const token = signAuthToken({
// // // //       sub: payload.sub,
// // // //       tenantId: payload.tenantId,
// // // //       role: payload.role,
// // // //       scopeLevel: payload.scopeLevel,
// // // //       locationIds: payload.locationIds,
// // // //     });

// // // //     return { token };
// // // //   }

// // // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // // //   // stateless (no server-side session to invalidate), so this doesn't
// // // //   // technically "log the user out" - the frontend discards its own
// // // //   // token regardless of what happens here. What this genuinely does
// // // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // // //   // Log shows a complete login+logout picture instead of logins only.
// // // //   async logout(
// // // //     userId: string,
// // // //     tenantId: string | null,
// // // //     roleName: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<void> {
// // // //     await loginLogService.record({
// // // //       userId,
// // // //       tenantId,
// // // //       roleName,
// // // //       action: "logout",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });
// // // //   }

// // // //   private async resolveLocationIds(
// // // //     userId: string,
// // // //     scopeLevel: string,
// // // //   ): Promise<string[]> {
// // // //     if (scopeLevel === "location") {
// // // //       return userRepository.getLocationIds(userId);
// // // //     }
// // // //     return [];
// // // //   }
// // // // }

// // // // export default new AuthService();

// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // import {
// // //   UnauthorizedError,
// // //   NotFoundError,
// // //   BadRequestError,
// // //   ForbiddenError,
// // //   TooManyRequestsError,
// // // } from "../utils/errors/app.error";
// // // import Tenant from "../db/models/tenant";
// // // import Plan from "../db/models/plan";
// // // import User from "../db/models/user";
// // // import loginLogService from "./loginLog.service";
// // // import { splitLoginId } from "../utils/usernameRules";
// // // import userSessionService from "./userSession.service";
// // // import {
// // //   getRoleDefinition,
// // //   isRoleAvailableForTenant,
// // //   isRoleEnabled,
// // // } from "../constants/roles.registry";

// // // interface AuthResult {
// // //   token: string;
// // //   user: {
// // //     id: string;
// // //     name: string;
// // //     username: string;
// // //     role: string;
// // //     tenantId: string | null;
// // //     locationIds: string[];
// // //     is_internal: boolean;
// // //     plan_features: string[];
// // //     kioskLocked: boolean;
// // //     // NEW - the company's sign-in code (null for platform staff). The app can
// // //     // remember it so next time "ravi" is enough.
// // //     companyCode: string | null;
// // //   };
// // // }

// // // // Sign-in protection against password guessing (Phase 1A, strengthened).
// // // //
// // // // Wrong passwords are slowed down step by step instead of one hard lock, so a
// // // // person who just mistyped waits seconds, while a guessing script is pushed
// // // // down to a few guesses per hour:
// // // //   fewer than LOGIN_MAX_FAILED_ATTEMPTS (5) wrong passwords -> no wait
// // // //   the 5th wrong password   -> wait 30 seconds
// // // //   then every further wrong -> the wait doubles: 1, 2, 4, 8 minutes ...
// // // //   but never more than LOGIN_LOCK_MINUTES (15) minutes
// // // //   LOGIN_HARD_LOCK_ATTEMPTS (20) wrong in a row -> LOGIN_HARD_LOCK_MINUTES (60)
// // // // A correct password resets everything. The owner can still press Unlock.
// // // // All values can be tuned with environment variables, no code change.
// // // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;
// // // const HARD_LOCK_ATTEMPTS = Number(process.env.LOGIN_HARD_LOCK_ATTEMPTS) || 20;
// // // const HARD_LOCK_MINUTES = Number(process.env.LOGIN_HARD_LOCK_MINUTES) || 60;
// // // const FIRST_LOCK_SECONDS = 30;

// // // // How long to make the person wait after this many wrong passwords in a row.
// // // // 0 = no wait yet.
// // // function lockMsForFailures(failures: number): number {
// // //   if (failures < MAX_FAILED_ATTEMPTS) return 0;
// // //   if (failures >= HARD_LOCK_ATTEMPTS) return HARD_LOCK_MINUTES * 60_000;
// // //   const step = failures - MAX_FAILED_ATTEMPTS; // 0, 1, 2 ...
// // //   return Math.min(LOCK_MINUTES * 60_000, FIRST_LOCK_SECONDS * 1000 * 2 ** step);
// // // }

// // // function lockMessage(untilMs: number): string {
// // //   const minutes = Math.max(1, Math.ceil((untilMs - Date.now()) / 60_000));
// // //   return `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`;
// // // }

// // // // One answer for every kind of failure: unknown Login ID, wrong password,
// // // // unknown company code, inactive account, shared Login ID with a wrong
// // // // password. Same message, same status, about the same waiting time.
// // // const INVALID_LOGIN_MESSAGE = "Invalid Login ID or password";

// // // // Shown ONLY after the person typed a Login ID + password that are both
// // // // correct for two or more companies (so we cannot know which one they mean).
// // // // Anyone who sees it already knows a real password, so it tells a stranger
// // // // nothing about which Login IDs exist. The wording is neutral on purpose.
// // // const NEED_COMPANY_CODE_MESSAGE =
// // //   "For your security, please enter your company code to continue.";

// // // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // // password" take about the same time and can't be told apart by timing.
// // // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // // // Login IDs that match no account (or that are shared by several companies
// // // // and the password matched none of them) get the SAME wait-and-lock
// // // // behaviour as real accounts. Without this, "Too many attempts" would show
// // // // only for real accounts and give them away - and failures on a shared Login
// // // // ID can never lock another company's real staff. Kept in memory, bounded,
// // // // forgotten after an hour without a wrong attempt.
// // // const GHOST_TTL_MS = 60 * 60_000;
// // // const GHOST_MAX_ENTRIES = 5000;
// // // const ghostAttempts = new Map<
// // //   string,
// // //   { count: number; lockedUntil: number; last: number }
// // // >();

// // // function ghostKey(
// // //   username: string,
// // //   opts: { tenant?: string; scope?: "platform" },
// // // ): string {
// // //   return `${opts.scope ?? ""}|${(opts.tenant ?? "").toLowerCase()}|${username.trim().toLowerCase()}`;
// // // }
// // // function ghostLockedUntil(key: string): number {
// // //   const g = ghostAttempts.get(key);
// // //   if (!g) return 0;
// // //   if (Date.now() - g.last > GHOST_TTL_MS) {
// // //     ghostAttempts.delete(key);
// // //     return 0;
// // //   }
// // //   return g.lockedUntil > Date.now() ? g.lockedUntil : 0;
// // // }
// // // function ghostRegisterFailure(key: string): void {
// // //   const now = Date.now();
// // //   const g = ghostAttempts.get(key);
// // //   const count = (g && now - g.last <= GHOST_TTL_MS ? g.count : 0) + 1;
// // //   ghostAttempts.delete(key); // re-insert so the oldest entry is first
// // //   ghostAttempts.set(key, {
// // //     count,
// // //     lockedUntil: now + lockMsForFailures(count),
// // //     last: now,
// // //   });
// // //   while (ghostAttempts.size > GHOST_MAX_ENTRIES) {
// // //     const oldest = ghostAttempts.keys().next().value;
// // //     if (oldest === undefined) break;
// // //     ghostAttempts.delete(oldest);
// // //   }
// // // }

// // // // When several companies share a Login ID and no company code is given, the
// // // // password is checked against at most this many of them.
// // // const MAX_SHARED_USERNAME_CHECK = 10;

// // // const SUSPENDED_MESSAGE =
// // //   "Your company's account is currently suspended. Contact support to restore access.";

// // // class AuthService {
// // //   async login(
// // //     username: string,
// // //     password: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //     // NEW - both optional. Old clients send neither and behave exactly as
// // //     // before. `tenant` = company code (slug); `scope: "platform"` = platform
// // //     // staff sign-in.
// // //     // `hint` = the company code remembered on this device. It only breaks a
// // //     // tie when several companies share the Login ID; a wrong or stale hint is
// // //     // ignored, it never makes a sign-in fail.
// // //     opts: { tenant?: string; scope?: "platform"; hint?: string } = {},
// // //   ): Promise<AuthResult> {
// // //     const { user, passwordVerified, compareSpent } =
// // //       await this.resolveLoginUser(username, password, opts);
// // //     if (!user) {
// // //       // No account matches. Behave EXACTLY like a real account would: same
// // //       // wait/lock after repeated tries, same time spent, same message. Never
// // //       // reveal which of these it was.
// // //       const gKey = ghostKey(username, opts);
// // //       const gLock = ghostLockedUntil(gKey);
// // //       if (gLock) throw new TooManyRequestsError(lockMessage(gLock));
// // //       if (!compareSpent) await bcrypt.compare(password, DUMMY_HASH);
// // //       ghostRegisterFailure(gKey);
// // //       throw new UnauthorizedError(INVALID_LOGIN_MESSAGE);
// // //     }

// // //     const role = (user as any).Role;
// // //     const logFail = (reason: string) =>
// // //       loginLogService.record({
// // //         userId: user.id,
// // //         tenantId: user.tenantId,
// // //         roleName: role.name,
// // //         action: "login_failed",
// // //         reason,
// // //         ipAddress,
// // //         userAgent,
// // //       });

// // //     // Locked: don't even look at the password while the lock is on, so a
// // //     // guesser gets nothing from the lock window.
// // //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// // //       logFail("locked");
// // //       throw new TooManyRequestsError(lockMessage(user.lockedUntil.getTime()));
// // //     }

// // //     if (!user.isActive) {
// // //       await bcrypt.compare(password, DUMMY_HASH);
// // //       logFail("inactive");
// // //       throw new UnauthorizedError(INVALID_LOGIN_MESSAGE);
// // //     }

// // //     // When several companies shared the Login ID the password was already
// // //     // checked while finding the account - do not pay for bcrypt twice.
// // //     const passwordMatches =
// // //       passwordVerified || (await bcrypt.compare(password, user.passwordHash));
// // //     if (!passwordMatches) {
// // //       await this.registerFailedAttempt(user.id);
// // //       logFail("wrong_password");
// // //       throw new UnauthorizedError(INVALID_LOGIN_MESSAGE);
// // //     }

// // //     // Phase 1B - a role that is defined in the registry but not switched on
// // //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// // //     // for it was created by hand. Roles unknown to the registry keep the old
// // //     // behaviour.
// // //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// // //       logFail("role_disabled");
// // //       throw new ForbiddenError(
// // //         "This account type is not enabled yet. Please contact support.",
// // //       );
// // //     }

// // //     // The actual gap that let a suspended tenant's staff keep logging in
// // //     // freely. platform_admin has tenantId: null and skips this entirely -
// // //     // there's no tenant to check for them.
// // //     let tenantFeatureInfo: {
// // //       isInternal: boolean;
// // //       planFeatures: string[];
// // //       slug: string;
// // //     } | null = null;
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         logFail("tenant_suspended");
// // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // //       }
// // //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// // //         logFail("role_not_available");
// // //         throw new ForbiddenError(
// // //           "This account type is not available for your company. Please contact support.",
// // //         );
// // //       }
// // //       // Resolved once here (reusing the same tenant row already fetched for
// // //       // the suspension check above) and returned to the frontend, so it
// // //       // knows which features this tenant's plan actually includes without a
// // //       // separate round-trip.
// // //       const plan = await Plan.findByPk(tenant.plan);
// // //       tenantFeatureInfo = {
// // //         isInternal: tenant.isInternal,
// // //         planFeatures: plan?.features ?? [],
// // //         slug: tenant.slug,
// // //       };
// // //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// // //       // A tenant-only role row with no tenant attached: refuse.
// // //       logFail("role_not_available");
// // //       throw new ForbiddenError(
// // //         "This account type is not available. Please contact support.",
// // //       );
// // //     }

// // //     // Correct password: forget earlier wrong guesses.
// // //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// // //       await User.update(
// // //         { failedLoginCount: 0, lockedUntil: null },
// // //         { where: { id: user.id } },
// // //       );
// // //     }

// // //     const payload = await this.buildTokenPayload(user, role);
// // //     const token = signAuthToken(payload);

// // //     // Records this login for the audit trail (Login/Logout Activity Log).
// // //     // Placed here, after every validation above has already succeeded, so a
// // //     // failed attempt is recorded as "login_failed", never as a "login".
// // //     // Fire-and-forget by design (loginLogService.record() never throws) - a
// // //     // logging hiccup must never block a real login.
// // //     loginLogService.record({
// // //       userId: user.id,
// // //       tenantId: user.tenantId,
// // //       roleName: role.name,
// // //       action: "login",
// // //       ipAddress,
// // //       userAgent,
// // //     });

// // //     return {
// // //       token,
// // //       user: {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         tenantId: user.tenantId,
// // //         locationIds: payload.locationIds,
// // //         kioskLocked: user.kioskLocked,
// // //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// // //         // null/empty for platform_admin (no tenant).
// // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // //         companyCode: tenantFeatureInfo?.slug ?? null,
// // //       },
// // //     };
// // //   }

// // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // //   // logged-in user's current profile using only the token, no separate
// // //   // username/password needed.
// // //   async getCurrentUser(userId: string) {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user || !user.isActive) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const role = (user as any).Role;

// // //     let isInternal = false;
// // //     let planFeatures: string[] = [];
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (tenant) {
// // //         isInternal = tenant.isInternal;
// // //         const plan = await Plan.findByPk(tenant.plan);
// // //         planFeatures = plan?.features ?? [];
// // //       }
// // //     }

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       tenantId: user.tenantId,
// // //       is_internal: isInternal,
// // //       plan_features: planFeatures,
// // //       kioskLocked: user.kioskLocked,
// // //     };
// // //   }

// // //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// // //   // actually change, rather than being a suggestion nobody acts on.
// // //   //
// // //   // Phase 1A - a new password ends every OLDER session of this user (their
// // //   // token_version is bumped), so a stolen token stops working. The caller
// // //   // gets a fresh token back so the screen they are on keeps working.
// // //   async changePassword(
// // //     userId: string,
// // //     oldPassword: string,
// // //     newPassword: string,
// // //   ): Promise<{ token: string }> {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// // //     if (!matches) {
// // //       throw new BadRequestError("Current password is incorrect");
// // //     }

// // //     if (newPassword.length < 8) {
// // //       throw new BadRequestError("New password must be at least 8 characters");
// // //     }

// // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // //     await User.update(
// // //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// // //       { where: { id: userId } },
// // //     );
// // //     await userSessionService.revokeAllSessions(userId);

// // //     const fresh = await userRepository.findByIdWithRole(userId);
// // //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// // //     return { token: signAuthToken(payload) };
// // //   }

// // //   // Issues a fresh token from a still-valid one, without re-asking for
// // //   // username/password - lets a frontend silently extend a session.
// // //   //
// // //   // Phase 1A - the new token is built from the user's CURRENT database row,
// // //   // not copied from the old token. So a refresh now (a) stops for a
// // //   // deactivated user or a revoked session, (b) picks up a changed role or
// // //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// // //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // //     let payload: AuthTokenPayload;
// // //     try {
// // //       payload = verifyAuthToken(oldToken);
// // //     } catch {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }

// // //     const user = await userRepository.findByIdWithRole(payload.sub);
// // //     if (!user || !user.isActive) {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }
// // //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// // //       throw new UnauthorizedError(
// // //         "Your session has ended. Please sign in again.",
// // //       );
// // //     }
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // //       }
// // //     }

// // //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// // //     return { token: signAuthToken(fresh) };
// // //   }

// // //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// // //   // this doesn't technically "log the user out" - the frontend discards its
// // //   // own token regardless of what happens here. What this genuinely does is
// // //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// // //   // complete login+logout picture instead of logins only.
// // //   async logout(
// // //     userId: string,
// // //     tenantId: string | null,
// // //     roleName: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<void> {
// // //     await loginLogService.record({
// // //       userId,
// // //       tenantId,
// // //       roleName,
// // //       action: "logout",
// // //       ipAddress,
// // //       userAgent,
// // //     });
// // //   }

// // //   // NEW - picks WHICH account a sign-in is for.
// // //   //   * company code given   -> only that company's user
// // //   //   * scope "platform"     -> only platform staff
// // //   //   * neither              -> every account with this Login ID
// // //   // Zero or one candidate is returned as-is (the normal sign-in). When
// // //   // several companies share the Login ID:
// // //   //   1. the company code remembered on this device (`hint`) settles it, if
// // //   //      it matches one of them;
// // //   //   2. otherwise the PASSWORD decides: exactly one account matches -> that
// // //   //      person signs in; none match -> an ordinary wrong password (counted
// // //   //      against the Login ID, never against another company's staff);
// // //   //      two or more match (same Login ID AND same password in two
// // //   //      companies) -> only now is the company code asked for. That question
// // //   //      is therefore only ever shown after a correct password, so it cannot
// // //   //      be used to find out which Login IDs exist.
// // //   // Locked accounts are never password-checked, so a lock can't be used to
// // //   // probe passwords.
// // //   private async resolveLoginUser(
// // //     username: string,
// // //     password: string,
// // //     opts: { tenant?: string; scope?: "platform"; hint?: string },
// // //   ): Promise<{
// // //     user: User | null;
// // //     passwordVerified: boolean;
// // //     compareSpent: boolean;
// // //   }> {
// // //     const found = (user: User | null) => ({
// // //       user,
// // //       passwordVerified: false,
// // //       compareSpent: false,
// // //     });
// // //     let candidates: User[];
// // //     if (opts.scope === "platform") {
// // //       const u = await userRepository.findByUsernameInScope(username, null);
// // //       candidates = u ? [u] : [];
// // //     } else if (opts.tenant) {
// // //       const tenant = await Tenant.findOne({ where: { slug: opts.tenant } });
// // //       let u = tenant
// // //         ? await userRepository.findByUsernameInScope(username, tenant.id)
// // //         : null;
// // //       // "ravi@gameon" together with company code "gameon" is the same thing.
// // //       if (!u && tenant) {
// // //         const split = splitLoginId(username);
// // //         if (split && split.company === tenant.slug.toLowerCase()) {
// // //           u = await userRepository.findByUsernameInScope(
// // //             split.local,
// // //             tenant.id,
// // //           );
// // //         }
// // //       }
// // //       candidates = u ? [u] : [];
// // //     } else {
// // //       // One more than the limit, so "too many" can be told from "exactly the
// // //       // limit".
// // //       candidates = await userRepository.findAllByUsernameWithRole(
// // //         username,
// // //         MAX_SHARED_USERNAME_CHECK + 1,
// // //       );
// // //       // Nobody has exactly this username: read it as a Login ID
// // //       // ("ravi@gameon" = user "ravi" of company "gameon"). A stored username
// // //       // that really contains an @ (an email) is always tried first above.
// // //       if (candidates.length === 0) {
// // //         const split = splitLoginId(username);
// // //         if (split) {
// // //           const t = await Tenant.findOne({ where: { slug: split.company } });
// // //           const u = t
// // //             ? await userRepository.findByUsernameInScope(split.local, t.id)
// // //             : null;
// // //           if (u) candidates = [u];
// // //         }
// // //       }
// // //     }

// // //     if (candidates.length <= 1) return found(candidates[0] ?? null);

// // //     // Several accounts share this Login ID. Inactive ones are ignored here
// // //     // (the sign-in that follows treats an inactive account like a wrong
// // //     // password anyway).
// // //     const active = candidates.filter((c) => c.isActive);
// // //     if (active.length === 0) return found(candidates[0]);
// // //     if (active.length === 1) return found(active[0]);

// // //     // 1) The company code remembered on this device settles it, if it
// // //     //    matches one of them. A stale or wrong hint is simply ignored.
// // //     if (opts.hint) {
// // //       const hint = opts.hint.trim().toLowerCase();
// // //       const tenants = await Tenant.findAll({
// // //         where: {
// // //           id: active.map((c) => c.tenantId).filter(Boolean) as string[],
// // //         },
// // //         attributes: ["id", "slug"],
// // //       });
// // //       const hinted = tenants.find((t) => t.slug.toLowerCase() === hint);
// // //       const hit = hinted
// // //         ? active.find((c) => c.tenantId === hinted.id)
// // //         : undefined;
// // //       if (hit) return found(hit);
// // //     }

// // //     // 2) The password decides (accounts waiting out a lock are skipped).
// // //     const now = Date.now();
// // //     const matches: User[] = [];
// // //     for (const c of active.slice(0, MAX_SHARED_USERNAME_CHECK)) {
// // //       if (c.lockedUntil && c.lockedUntil.getTime() > now) continue;
// // //       if (await bcrypt.compare(password, c.passwordHash)) matches.push(c);
// // //     }
// // //     if (matches.length === 1) {
// // //       return { user: matches[0], passwordVerified: true, compareSpent: true };
// // //     }
// // //     if (matches.length > 1) {
// // //       throw new BadRequestError(NEED_COMPANY_CODE_MESSAGE);
// // //     }
// // //     return { user: null, passwordVerified: false, compareSpent: true };
// // //   }

// // //   // One wrong password: count it atomically, then make the person wait
// // //   // longer and longer (see lockMsForFailures). The counter is NOT reset when
// // //   // a wait starts, so repeated wrong tries keep growing the wait. It resets on
// // //   // a correct password or when an owner presses Unlock.
// // //   private async registerFailedAttempt(userId: string): Promise<void> {
// // //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// // //     const row = await User.findByPk(userId, {
// // //       attributes: ["id", "failedLoginCount"],
// // //     });
// // //     if (!row) return;
// // //     const waitMs = lockMsForFailures(row.failedLoginCount);
// // //     if (waitMs > 0) {
// // //       await User.update(
// // //         { lockedUntil: new Date(Date.now() + waitMs) },
// // //         { where: { id: userId } },
// // //       );
// // //     }
// // //   }

// // //   // Single place that turns a user row into a JWT payload, used by login,
// // //   // refresh and change-password so they can never drift apart.
// // //   private async buildTokenPayload(
// // //     user: User,
// // //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// // //   ): Promise<AuthTokenPayload> {
// // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// // //     return {
// // //       sub: user.id,
// // //       tenantId: user.tenantId,
// // //       role: role.name,
// // //       scopeLevel: role.scopeLevel,
// // //       locationIds,
// // //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// // //       tv: user.tokenVersion ?? 0,
// // //     };
// // //   }

// // //   private async resolveLocationIds(
// // //     userId: string,
// // //     scopeLevel: string,
// // //   ): Promise<string[]> {
// // //     if (scopeLevel === "location") {
// // //       return userRepository.getLocationIds(userId);
// // //     }
// // //     return [];
// // //   }
// // // }

// // // export default new AuthService();

// // // // // import bcrypt from "bcryptjs";
// // // // // import { userRepository } from "../repositories/user.repository";
// // // // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // // // import {
// // // // //   UnauthorizedError,
// // // // //   NotFoundError,
// // // // //   BadRequestError,
// // // // //   ForbiddenError,
// // // // // } from "../utils/errors/app.error";
// // // // // import Tenant from "../db/models/tenant";
// // // // // import Plan from "../db/models/plan";
// // // // // import loginLogService from "./loginLog.service";

// // // // // interface AuthResult {
// // // // //   token: string;
// // // // //   user: {
// // // // //     id: string;
// // // // //     name: string;
// // // // //     username: string;
// // // // //     role: string;
// // // // //     tenantId: string | null;
// // // // //     locationIds: string[];
// // // // //     is_internal: boolean;
// // // // //     plan_features: string[];
// // // // //     kioskLocked: boolean;
// // // // //   };
// // // // // }

// // // // // class AuthService {
// // // // //   async login(
// // // // //     username: string,
// // // // //     password: string,
// // // // //     ipAddress: string | null,
// // // // //     userAgent: string | null,
// // // // //   ): Promise<AuthResult> {
// // // // //     const user = await userRepository.findByUsernameWithRole(username);
// // // // //     if (!user || !user.isActive) {
// // // // //       // Same error for "no such user" and "wrong password" on purpose -
// // // // //       // never reveal which one it was, that leaks which usernames exist.
// // // // //       throw new UnauthorizedError("Invalid username or password");
// // // // //     }

// // // // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // // // //     if (!passwordMatches) {
// // // // //       throw new UnauthorizedError("Invalid username or password");
// // // // //     }

// // // // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // // // //     // logging in freely. platform_admin has tenantId: null and skips
// // // // //     // this entirely - there's no tenant to check for them.
// // // // //     let tenantFeatureInfo: {
// // // // //       isInternal: boolean;
// // // // //       planFeatures: string[];
// // // // //     } | null = null;
// // // // //     if (user.tenantId) {
// // // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // // //       if (!tenant || tenant.status !== "active") {
// // // // //         throw new ForbiddenError(
// // // // //           "Your company's account is currently suspended. Contact support to restore access.",
// // // // //         );
// // // // //       }
// // // // //       // NEW - resolved once here (reusing the same tenant row already
// // // // //       // fetched for the suspension check above) and returned to the
// // // // //       // frontend, so it knows which features this tenant's plan
// // // // //       // actually includes without a separate round-trip.
// // // // //       const plan = await Plan.findByPk(tenant.plan);
// // // // //       tenantFeatureInfo = {
// // // // //         isInternal: tenant.isInternal,
// // // // //         planFeatures: plan?.features ?? [],
// // // // //       };
// // // // //     }

// // // // //     const role = (user as any).Role;
// // // // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // // // //     const token = signAuthToken({
// // // // //       sub: user.id,
// // // // //       tenantId: user.tenantId,
// // // // //       role: role.name,
// // // // //       scopeLevel: role.scopeLevel,
// // // // //       locationIds,
// // // // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // // // //     });

// // // // //     // NEW - records this login for the audit trail (Login/Logout
// // // // //     // Activity Log). Placed here, after every validation above has
// // // // //     // already succeeded, so a failed attempt (wrong password,
// // // // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // // // //     // forget by design (loginLogService.record() never throws) - a
// // // // //     // logging hiccup must never block a real login.
// // // // //     loginLogService.record({
// // // // //       userId: user.id,
// // // // //       tenantId: user.tenantId,
// // // // //       roleName: role.name,
// // // // //       action: "login",
// // // // //       ipAddress,
// // // // //       userAgent,
// // // // //     });

// // // // //     return {
// // // // //       token,
// // // // //       user: {
// // // // //         id: user.id,
// // // // //         name: user.name,
// // // // //         username: user.username,
// // // // //         role: role.name,
// // // // //         tenantId: user.tenantId,
// // // // //         locationIds,
// // // // //         kioskLocked: user.kioskLocked, // NEW
// // // // //         // NEW - lets the frontend gate nav/UI without a separate
// // // // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // // // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // // // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // // // //       },
// // // // //     };
// // // // //   }

// // // // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // // // //   // logged-in user's current profile using only the token, no separate
// // // // //   // username/password needed.
// // // // //   async getCurrentUser(userId: string) {
// // // // //     const user = await userRepository.findByIdWithRole(userId);
// // // // //     if (!user || !user.isActive) {
// // // // //       throw new NotFoundError("User not found");
// // // // //     }

// // // // //     const role = (user as any).Role;

// // // // //     let isInternal = false;
// // // // //     let planFeatures: string[] = [];
// // // // //     if (user.tenantId) {
// // // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // // //       if (tenant) {
// // // // //         isInternal = tenant.isInternal;
// // // // //         const plan = await Plan.findByPk(tenant.plan);
// // // // //         planFeatures = plan?.features ?? [];
// // // // //       }
// // // // //     }

// // // // //     return {
// // // // //       id: user.id,
// // // // //       name: user.name,
// // // // //       username: user.username,
// // // // //       role: role.name,
// // // // //       tenantId: user.tenantId,
// // // // //       is_internal: isInternal,
// // // // //       plan_features: planFeatures,
// // // // //       kioskLocked: user.kioskLocked, // NEW
// // // // //     };
// // // // //   }

// // // // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // // // //   // that to actually change, rather than being a suggestion nobody acts on.
// // // // //   async changePassword(
// // // // //     userId: string,
// // // // //     oldPassword: string,
// // // // //     newPassword: string,
// // // // //   ): Promise<void> {
// // // // //     const user = await userRepository.findById(userId);
// // // // //     if (!user) {
// // // // //       throw new NotFoundError("User not found");
// // // // //     }

// // // // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // // // //     if (!matches) {
// // // // //       throw new BadRequestError("Current password is incorrect");
// // // // //     }

// // // // //     if (newPassword.length < 8) {
// // // // //       throw new BadRequestError("New password must be at least 8 characters");
// // // // //     }

// // // // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // // // //     await user.save();
// // // // //   }

// // // // //   // Issues a fresh token from a still-valid one, without re-asking for
// // // // //   // username/password - lets a frontend silently extend a session.
// // // // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // // // //     let payload: AuthTokenPayload;
// // // // //     try {
// // // // //       payload = verifyAuthToken(oldToken);
// // // // //     } catch {
// // // // //       throw new UnauthorizedError("Invalid or expired token");
// // // // //     }

// // // // //     const token = signAuthToken({
// // // // //       sub: payload.sub,
// // // // //       tenantId: payload.tenantId,
// // // // //       role: payload.role,
// // // // //       scopeLevel: payload.scopeLevel,
// // // // //       locationIds: payload.locationIds,
// // // // //     });

// // // // //     return { token };
// // // // //   }

// // // // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // // // //   // stateless (no server-side session to invalidate), so this doesn't
// // // // //   // technically "log the user out" - the frontend discards its own
// // // // //   // token regardless of what happens here. What this genuinely does
// // // // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // // // //   // Log shows a complete login+logout picture instead of logins only.
// // // // //   async logout(
// // // // //     userId: string,
// // // // //     tenantId: string | null,
// // // // //     roleName: string,
// // // // //     ipAddress: string | null,
// // // // //     userAgent: string | null,
// // // // //   ): Promise<void> {
// // // // //     await loginLogService.record({
// // // // //       userId,
// // // // //       tenantId,
// // // // //       roleName,
// // // // //       action: "logout",
// // // // //       ipAddress,
// // // // //       userAgent,
// // // // //     });
// // // // //   }

// // // // //   private async resolveLocationIds(
// // // // //     userId: string,
// // // // //     scopeLevel: string,
// // // // //   ): Promise<string[]> {
// // // // //     if (scopeLevel === "location") {
// // // // //       return userRepository.getLocationIds(userId);
// // // // //     }
// // // // //     return [];
// // // // //   }
// // // // // }

// // // // // export default new AuthService();

// // // // import bcrypt from "bcryptjs";
// // // // import { userRepository } from "../repositories/user.repository";
// // // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // // import {
// // // //   UnauthorizedError,
// // // //   NotFoundError,
// // // //   BadRequestError,
// // // //   ForbiddenError,
// // // //   TooManyRequestsError,
// // // // } from "../utils/errors/app.error";
// // // // import Tenant from "../db/models/tenant";
// // // // import Plan from "../db/models/plan";
// // // // import User from "../db/models/user";
// // // // import loginLogService from "./loginLog.service";
// // // // import userSessionService from "./userSession.service";
// // // // import {
// // // //   getRoleDefinition,
// // // //   isRoleAvailableForTenant,
// // // //   isRoleEnabled,
// // // // } from "../constants/roles.registry";

// // // // interface AuthResult {
// // // //   token: string;
// // // //   user: {
// // // //     id: string;
// // // //     name: string;
// // // //     username: string;
// // // //     role: string;
// // // //     tenantId: string | null;
// // // //     locationIds: string[];
// // // //     is_internal: boolean;
// // // //     plan_features: string[];
// // // //     kioskLocked: boolean;
// // // //   };
// // // // }

// // // // // Phase 1A - temporary lockout after repeated wrong passwords.
// // // // // 5 wrong passwords in a row -> that account cannot sign in for 15 minutes.
// // // // // A correct password resets the counter. Tunable without a code change.
// // // // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // // // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;

// // // // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // // // password" take about the same time and can't be told apart by timing.
// // // // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // // // const SUSPENDED_MESSAGE =
// // // //   "Your company's account is currently suspended. Contact support to restore access.";

// // // // class AuthService {
// // // //   async login(
// // // //     username: string,
// // // //     password: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<AuthResult> {
// // // //     const user = await userRepository.findByUsernameWithRole(username);
// // // //     if (!user) {
// // // //       // Same error for "no such user" and "wrong password" on purpose -
// // // //       // never reveal which one it was, that leaks which usernames exist.
// // // //       await bcrypt.compare(password, DUMMY_HASH);
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     const role = (user as any).Role;
// // // //     const logFail = (reason: string) =>
// // // //       loginLogService.record({
// // // //         userId: user.id,
// // // //         tenantId: user.tenantId,
// // // //         roleName: role.name,
// // // //         action: "login_failed",
// // // //         reason,
// // // //         ipAddress,
// // // //         userAgent,
// // // //       });

// // // //     // Locked: don't even look at the password while the lock is on, so a
// // // //     // guesser gets nothing from the lock window.
// // // //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// // // //       const minutes = Math.max(
// // // //         1,
// // // //         Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000),
// // // //       );
// // // //       logFail("locked");
// // // //       throw new TooManyRequestsError(
// // // //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// // // //       );
// // // //     }

// // // //     if (!user.isActive) {
// // // //       await bcrypt.compare(password, DUMMY_HASH);
// // // //       logFail("inactive");
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     const passwordMatches = await bcrypt.compare(password, user.passwordHash);
// // // //     if (!passwordMatches) {
// // // //       await this.registerFailedAttempt(user.id);
// // // //       logFail("wrong_password");
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     // Phase 1B - a role that is defined in the registry but not switched on
// // // //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// // // //     // for it was created by hand. Roles unknown to the registry keep the old
// // // //     // behaviour.
// // // //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// // // //       logFail("role_disabled");
// // // //       throw new ForbiddenError(
// // // //         "This account type is not enabled yet. Please contact support.",
// // // //       );
// // // //     }

// // // //     // The actual gap that let a suspended tenant's staff keep logging in
// // // //     // freely. platform_admin has tenantId: null and skips this entirely -
// // // //     // there's no tenant to check for them.
// // // //     let tenantFeatureInfo: {
// // // //       isInternal: boolean;
// // // //       planFeatures: string[];
// // // //     } | null = null;
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (!tenant || tenant.status !== "active") {
// // // //         logFail("tenant_suspended");
// // // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // // //       }
// // // //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// // // //         logFail("role_not_available");
// // // //         throw new ForbiddenError(
// // // //           "This account type is not available for your company. Please contact support.",
// // // //         );
// // // //       }
// // // //       // Resolved once here (reusing the same tenant row already fetched for
// // // //       // the suspension check above) and returned to the frontend, so it
// // // //       // knows which features this tenant's plan actually includes without a
// // // //       // separate round-trip.
// // // //       const plan = await Plan.findByPk(tenant.plan);
// // // //       tenantFeatureInfo = {
// // // //         isInternal: tenant.isInternal,
// // // //         planFeatures: plan?.features ?? [],
// // // //       };
// // // //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// // // //       // A tenant-only role row with no tenant attached: refuse.
// // // //       logFail("role_not_available");
// // // //       throw new ForbiddenError(
// // // //         "This account type is not available. Please contact support.",
// // // //       );
// // // //     }

// // // //     // Correct password: forget earlier wrong guesses.
// // // //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// // // //       await User.update(
// // // //         { failedLoginCount: 0, lockedUntil: null },
// // // //         { where: { id: user.id } },
// // // //       );
// // // //     }

// // // //     const payload = await this.buildTokenPayload(user, role);
// // // //     const token = signAuthToken(payload);

// // // //     // Records this login for the audit trail (Login/Logout Activity Log).
// // // //     // Placed here, after every validation above has already succeeded, so a
// // // //     // failed attempt is recorded as "login_failed", never as a "login".
// // // //     // Fire-and-forget by design (loginLogService.record() never throws) - a
// // // //     // logging hiccup must never block a real login.
// // // //     loginLogService.record({
// // // //       userId: user.id,
// // // //       tenantId: user.tenantId,
// // // //       roleName: role.name,
// // // //       action: "login",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });

// // // //     return {
// // // //       token,
// // // //       user: {
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: role.name,
// // // //         tenantId: user.tenantId,
// // // //         locationIds: payload.locationIds,
// // // //         kioskLocked: user.kioskLocked,
// // // //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// // // //         // null/empty for platform_admin (no tenant).
// // // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // // //       },
// // // //     };
// // // //   }

// // // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // // //   // logged-in user's current profile using only the token, no separate
// // // //   // username/password needed.
// // // //   async getCurrentUser(userId: string) {
// // // //     const user = await userRepository.findByIdWithRole(userId);
// // // //     if (!user || !user.isActive) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const role = (user as any).Role;

// // // //     let isInternal = false;
// // // //     let planFeatures: string[] = [];
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (tenant) {
// // // //         isInternal = tenant.isInternal;
// // // //         const plan = await Plan.findByPk(tenant.plan);
// // // //         planFeatures = plan?.features ?? [];
// // // //       }
// // // //     }

// // // //     return {
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: role.name,
// // // //       tenantId: user.tenantId,
// // // //       is_internal: isInternal,
// // // //       plan_features: planFeatures,
// // // //       kioskLocked: user.kioskLocked,
// // // //     };
// // // //   }

// // // //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// // // //   // actually change, rather than being a suggestion nobody acts on.
// // // //   //
// // // //   // Phase 1A - a new password ends every OLDER session of this user (their
// // // //   // token_version is bumped), so a stolen token stops working. The caller
// // // //   // gets a fresh token back so the screen they are on keeps working.
// // // //   async changePassword(
// // // //     userId: string,
// // // //     oldPassword: string,
// // // //     newPassword: string,
// // // //   ): Promise<{ token: string }> {
// // // //     const user = await userRepository.findByIdWithRole(userId);
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// // // //     if (!matches) {
// // // //       throw new BadRequestError("Current password is incorrect");
// // // //     }

// // // //     if (newPassword.length < 8) {
// // // //       throw new BadRequestError("New password must be at least 8 characters");
// // // //     }

// // // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // // //     await User.update(
// // // //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// // // //       { where: { id: userId } },
// // // //     );
// // // //     await userSessionService.revokeAllSessions(userId);

// // // //     const fresh = await userRepository.findByIdWithRole(userId);
// // // //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// // // //     return { token: signAuthToken(payload) };
// // // //   }

// // // //   // Issues a fresh token from a still-valid one, without re-asking for
// // // //   // username/password - lets a frontend silently extend a session.
// // // //   //
// // // //   // Phase 1A - the new token is built from the user's CURRENT database row,
// // // //   // not copied from the old token. So a refresh now (a) stops for a
// // // //   // deactivated user or a revoked session, (b) picks up a changed role or
// // // //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// // // //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// // // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // // //     let payload: AuthTokenPayload;
// // // //     try {
// // // //       payload = verifyAuthToken(oldToken);
// // // //     } catch {
// // // //       throw new UnauthorizedError("Invalid or expired token");
// // // //     }

// // // //     const user = await userRepository.findByIdWithRole(payload.sub);
// // // //     if (!user || !user.isActive) {
// // // //       throw new UnauthorizedError("Invalid or expired token");
// // // //     }
// // // //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// // // //       throw new UnauthorizedError(
// // // //         "Your session has ended. Please sign in again.",
// // // //       );
// // // //     }
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (!tenant || tenant.status !== "active") {
// // // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // // //       }
// // // //     }

// // // //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// // // //     return { token: signAuthToken(fresh) };
// // // //   }

// // // //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// // // //   // this doesn't technically "log the user out" - the frontend discards its
// // // //   // own token regardless of what happens here. What this genuinely does is
// // // //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// // // //   // complete login+logout picture instead of logins only.
// // // //   async logout(
// // // //     userId: string,
// // // //     tenantId: string | null,
// // // //     roleName: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<void> {
// // // //     await loginLogService.record({
// // // //       userId,
// // // //       tenantId,
// // // //       roleName,
// // // //       action: "logout",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });
// // // //   }

// // // //   // One wrong password: count it atomically, and lock the account once the
// // // //   // limit is reached.
// // // //   private async registerFailedAttempt(userId: string): Promise<void> {
// // // //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// // // //     const row = await User.findByPk(userId, {
// // // //       attributes: ["id", "failedLoginCount"],
// // // //     });
// // // //     if (row && row.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
// // // //       await User.update(
// // // //         {
// // // //           lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
// // // //           failedLoginCount: 0,
// // // //         },
// // // //         { where: { id: userId } },
// // // //       );
// // // //     }
// // // //   }

// // // //   // Single place that turns a user row into a JWT payload, used by login,
// // // //   // refresh and change-password so they can never drift apart.
// // // //   private async buildTokenPayload(
// // // //     user: User,
// // // //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// // // //   ): Promise<AuthTokenPayload> {
// // // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// // // //     return {
// // // //       sub: user.id,
// // // //       tenantId: user.tenantId,
// // // //       role: role.name,
// // // //       scopeLevel: role.scopeLevel,
// // // //       locationIds,
// // // //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// // // //       tv: user.tokenVersion ?? 0,
// // // //     };
// // // //   }

// // // //   private async resolveLocationIds(
// // // //     userId: string,
// // // //     scopeLevel: string,
// // // //   ): Promise<string[]> {
// // // //     if (scopeLevel === "location") {
// // // //       return userRepository.getLocationIds(userId);
// // // //     }
// // // //     return [];
// // // //   }
// // // // }

// // // // export default new AuthService();

// // // // import bcrypt from "bcryptjs";
// // // // import { userRepository } from "../repositories/user.repository";
// // // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // // import {
// // // //   UnauthorizedError,
// // // //   NotFoundError,
// // // //   BadRequestError,
// // // //   ForbiddenError,
// // // // } from "../utils/errors/app.error";
// // // // import Tenant from "../db/models/tenant";
// // // // import Plan from "../db/models/plan";
// // // // import loginLogService from "./loginLog.service";

// // // // interface AuthResult {
// // // //   token: string;
// // // //   user: {
// // // //     id: string;
// // // //     name: string;
// // // //     username: string;
// // // //     role: string;
// // // //     tenantId: string | null;
// // // //     locationIds: string[];
// // // //     is_internal: boolean;
// // // //     plan_features: string[];
// // // //     kioskLocked: boolean;
// // // //   };
// // // // }

// // // // class AuthService {
// // // //   async login(
// // // //     username: string,
// // // //     password: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<AuthResult> {
// // // //     const user = await userRepository.findByUsernameWithRole(username);
// // // //     if (!user || !user.isActive) {
// // // //       // Same error for "no such user" and "wrong password" on purpose -
// // // //       // never reveal which one it was, that leaks which usernames exist.
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // // //     if (!passwordMatches) {
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // // //     // logging in freely. platform_admin has tenantId: null and skips
// // // //     // this entirely - there's no tenant to check for them.
// // // //     let tenantFeatureInfo: {
// // // //       isInternal: boolean;
// // // //       planFeatures: string[];
// // // //     } | null = null;
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (!tenant || tenant.status !== "active") {
// // // //         throw new ForbiddenError(
// // // //           "Your company's account is currently suspended. Contact support to restore access.",
// // // //         );
// // // //       }
// // // //       // NEW - resolved once here (reusing the same tenant row already
// // // //       // fetched for the suspension check above) and returned to the
// // // //       // frontend, so it knows which features this tenant's plan
// // // //       // actually includes without a separate round-trip.
// // // //       const plan = await Plan.findByPk(tenant.plan);
// // // //       tenantFeatureInfo = {
// // // //         isInternal: tenant.isInternal,
// // // //         planFeatures: plan?.features ?? [],
// // // //       };
// // // //     }

// // // //     const role = (user as any).Role;
// // // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // // //     const token = signAuthToken({
// // // //       sub: user.id,
// // // //       tenantId: user.tenantId,
// // // //       role: role.name,
// // // //       scopeLevel: role.scopeLevel,
// // // //       locationIds,
// // // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // // //     });

// // // //     // NEW - records this login for the audit trail (Login/Logout
// // // //     // Activity Log). Placed here, after every validation above has
// // // //     // already succeeded, so a failed attempt (wrong password,
// // // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // // //     // forget by design (loginLogService.record() never throws) - a
// // // //     // logging hiccup must never block a real login.
// // // //     loginLogService.record({
// // // //       userId: user.id,
// // // //       tenantId: user.tenantId,
// // // //       roleName: role.name,
// // // //       action: "login",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });

// // // //     return {
// // // //       token,
// // // //       user: {
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: role.name,
// // // //         tenantId: user.tenantId,
// // // //         locationIds,
// // // //         kioskLocked: user.kioskLocked, // NEW
// // // //         // NEW - lets the frontend gate nav/UI without a separate
// // // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // // //       },
// // // //     };
// // // //   }

// // // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // // //   // logged-in user's current profile using only the token, no separate
// // // //   // username/password needed.
// // // //   async getCurrentUser(userId: string) {
// // // //     const user = await userRepository.findByIdWithRole(userId);
// // // //     if (!user || !user.isActive) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const role = (user as any).Role;

// // // //     let isInternal = false;
// // // //     let planFeatures: string[] = [];
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (tenant) {
// // // //         isInternal = tenant.isInternal;
// // // //         const plan = await Plan.findByPk(tenant.plan);
// // // //         planFeatures = plan?.features ?? [];
// // // //       }
// // // //     }

// // // //     return {
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: role.name,
// // // //       tenantId: user.tenantId,
// // // //       is_internal: isInternal,
// // // //       plan_features: planFeatures,
// // // //       kioskLocked: user.kioskLocked, // NEW
// // // //     };
// // // //   }

// // // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // // //   // that to actually change, rather than being a suggestion nobody acts on.
// // // //   async changePassword(
// // // //     userId: string,
// // // //     oldPassword: string,
// // // //     newPassword: string,
// // // //   ): Promise<void> {
// // // //     const user = await userRepository.findById(userId);
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // // //     if (!matches) {
// // // //       throw new BadRequestError("Current password is incorrect");
// // // //     }

// // // //     if (newPassword.length < 8) {
// // // //       throw new BadRequestError("New password must be at least 8 characters");
// // // //     }

// // // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // // //     await user.save();
// // // //   }

// // // //   // Issues a fresh token from a still-valid one, without re-asking for
// // // //   // username/password - lets a frontend silently extend a session.
// // // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // // //     let payload: AuthTokenPayload;
// // // //     try {
// // // //       payload = verifyAuthToken(oldToken);
// // // //     } catch {
// // // //       throw new UnauthorizedError("Invalid or expired token");
// // // //     }

// // // //     const token = signAuthToken({
// // // //       sub: payload.sub,
// // // //       tenantId: payload.tenantId,
// // // //       role: payload.role,
// // // //       scopeLevel: payload.scopeLevel,
// // // //       locationIds: payload.locationIds,
// // // //     });

// // // //     return { token };
// // // //   }

// // // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // // //   // stateless (no server-side session to invalidate), so this doesn't
// // // //   // technically "log the user out" - the frontend discards its own
// // // //   // token regardless of what happens here. What this genuinely does
// // // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // // //   // Log shows a complete login+logout picture instead of logins only.
// // // //   async logout(
// // // //     userId: string,
// // // //     tenantId: string | null,
// // // //     roleName: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<void> {
// // // //     await loginLogService.record({
// // // //       userId,
// // // //       tenantId,
// // // //       roleName,
// // // //       action: "logout",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });
// // // //   }

// // // //   private async resolveLocationIds(
// // // //     userId: string,
// // // //     scopeLevel: string,
// // // //   ): Promise<string[]> {
// // // //     if (scopeLevel === "location") {
// // // //       return userRepository.getLocationIds(userId);
// // // //     }
// // // //     return [];
// // // //   }
// // // // }

// // // // export default new AuthService();

// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // import {
// // //   UnauthorizedError,
// // //   NotFoundError,
// // //   BadRequestError,
// // //   ForbiddenError,
// // //   TooManyRequestsError,
// // // } from "../utils/errors/app.error";
// // // import Tenant from "../db/models/tenant";
// // // import Plan from "../db/models/plan";
// // // import User from "../db/models/user";
// // // import loginLogService from "./loginLog.service";
// // // import { splitLoginId } from "../utils/usernameRules";
// // // import userSessionService from "./userSession.service";
// // // import {
// // //   getRoleDefinition,
// // //   isRoleAvailableForTenant,
// // //   isRoleEnabled,
// // // } from "../constants/roles.registry";

// // // interface AuthResult {
// // //   token: string;
// // //   user: {
// // //     id: string;
// // //     name: string;
// // //     username: string;
// // //     role: string;
// // //     tenantId: string | null;
// // //     locationIds: string[];
// // //     is_internal: boolean;
// // //     plan_features: string[];
// // //     kioskLocked: boolean;
// // //     // NEW - the company's sign-in code (null for platform staff). The app can
// // //     // remember it so next time "ravi" is enough.
// // //     companyCode: string | null;
// // //   };
// // // }

// // // // Phase 1A - temporary lockout after repeated wrong passwords.
// // // // 5 wrong passwords in a row -> that account cannot sign in for 15 minutes.
// // // // A correct password resets the counter. Tunable without a code change.
// // // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;

// // // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // // password" take about the same time and can't be told apart by timing.
// // // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // // // When the sign-in has no company code and several companies share the
// // // // username, we tell them apart by password - but only up to this many
// // // // accounts. Above it the user is asked for the company code instead.
// // // const MAX_SHARED_USERNAME_CHECK = 5;

// // // const SUSPENDED_MESSAGE =
// // //   "Your company's account is currently suspended. Contact support to restore access.";

// // // class AuthService {
// // //   async login(
// // //     username: string,
// // //     password: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //     // NEW - both optional. Old clients send neither and behave exactly as
// // //     // before. `tenant` = company code (slug); `scope: "platform"` = platform
// // //     // staff sign-in.
// // //     opts: { tenant?: string; scope?: "platform" } = {},
// // //   ): Promise<AuthResult> {
// // //     const user = await this.resolveLoginUser(username, password, opts);
// // //     if (!user) {
// // //       // Same error for "no such user" and "wrong password" on purpose -
// // //       // never reveal which one it was, that leaks which usernames exist.
// // //       await bcrypt.compare(password, DUMMY_HASH);
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const role = (user as any).Role;
// // //     const logFail = (reason: string) =>
// // //       loginLogService.record({
// // //         userId: user.id,
// // //         tenantId: user.tenantId,
// // //         roleName: role.name,
// // //         action: "login_failed",
// // //         reason,
// // //         ipAddress,
// // //         userAgent,
// // //       });

// // //     // Locked: don't even look at the password while the lock is on, so a
// // //     // guesser gets nothing from the lock window.
// // //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// // //       const minutes = Math.max(
// // //         1,
// // //         Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000),
// // //       );
// // //       logFail("locked");
// // //       throw new TooManyRequestsError(
// // //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// // //       );
// // //     }

// // //     if (!user.isActive) {
// // //       await bcrypt.compare(password, DUMMY_HASH);
// // //       logFail("inactive");
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const passwordMatches = await bcrypt.compare(password, user.passwordHash);
// // //     if (!passwordMatches) {
// // //       await this.registerFailedAttempt(user.id);
// // //       logFail("wrong_password");
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     // Phase 1B - a role that is defined in the registry but not switched on
// // //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// // //     // for it was created by hand. Roles unknown to the registry keep the old
// // //     // behaviour.
// // //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// // //       logFail("role_disabled");
// // //       throw new ForbiddenError(
// // //         "This account type is not enabled yet. Please contact support.",
// // //       );
// // //     }

// // //     // The actual gap that let a suspended tenant's staff keep logging in
// // //     // freely. platform_admin has tenantId: null and skips this entirely -
// // //     // there's no tenant to check for them.
// // //     let tenantFeatureInfo: {
// // //       isInternal: boolean;
// // //       planFeatures: string[];
// // //       slug: string;
// // //     } | null = null;
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         logFail("tenant_suspended");
// // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // //       }
// // //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// // //         logFail("role_not_available");
// // //         throw new ForbiddenError(
// // //           "This account type is not available for your company. Please contact support.",
// // //         );
// // //       }
// // //       // Resolved once here (reusing the same tenant row already fetched for
// // //       // the suspension check above) and returned to the frontend, so it
// // //       // knows which features this tenant's plan actually includes without a
// // //       // separate round-trip.
// // //       const plan = await Plan.findByPk(tenant.plan);
// // //       tenantFeatureInfo = {
// // //         isInternal: tenant.isInternal,
// // //         planFeatures: plan?.features ?? [],
// // //         slug: tenant.slug,
// // //       };
// // //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// // //       // A tenant-only role row with no tenant attached: refuse.
// // //       logFail("role_not_available");
// // //       throw new ForbiddenError(
// // //         "This account type is not available. Please contact support.",
// // //       );
// // //     }

// // //     // Correct password: forget earlier wrong guesses.
// // //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// // //       await User.update(
// // //         { failedLoginCount: 0, lockedUntil: null },
// // //         { where: { id: user.id } },
// // //       );
// // //     }

// // //     const payload = await this.buildTokenPayload(user, role);
// // //     const token = signAuthToken(payload);

// // //     // Records this login for the audit trail (Login/Logout Activity Log).
// // //     // Placed here, after every validation above has already succeeded, so a
// // //     // failed attempt is recorded as "login_failed", never as a "login".
// // //     // Fire-and-forget by design (loginLogService.record() never throws) - a
// // //     // logging hiccup must never block a real login.
// // //     loginLogService.record({
// // //       userId: user.id,
// // //       tenantId: user.tenantId,
// // //       roleName: role.name,
// // //       action: "login",
// // //       ipAddress,
// // //       userAgent,
// // //     });

// // //     return {
// // //       token,
// // //       user: {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         tenantId: user.tenantId,
// // //         locationIds: payload.locationIds,
// // //         kioskLocked: user.kioskLocked,
// // //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// // //         // null/empty for platform_admin (no tenant).
// // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // //         companyCode: tenantFeatureInfo?.slug ?? null,
// // //       },
// // //     };
// // //   }

// // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // //   // logged-in user's current profile using only the token, no separate
// // //   // username/password needed.
// // //   async getCurrentUser(userId: string) {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user || !user.isActive) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const role = (user as any).Role;

// // //     let isInternal = false;
// // //     let planFeatures: string[] = [];
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (tenant) {
// // //         isInternal = tenant.isInternal;
// // //         const plan = await Plan.findByPk(tenant.plan);
// // //         planFeatures = plan?.features ?? [];
// // //       }
// // //     }

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       tenantId: user.tenantId,
// // //       is_internal: isInternal,
// // //       plan_features: planFeatures,
// // //       kioskLocked: user.kioskLocked,
// // //     };
// // //   }

// // //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// // //   // actually change, rather than being a suggestion nobody acts on.
// // //   //
// // //   // Phase 1A - a new password ends every OLDER session of this user (their
// // //   // token_version is bumped), so a stolen token stops working. The caller
// // //   // gets a fresh token back so the screen they are on keeps working.
// // //   async changePassword(
// // //     userId: string,
// // //     oldPassword: string,
// // //     newPassword: string,
// // //   ): Promise<{ token: string }> {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// // //     if (!matches) {
// // //       throw new BadRequestError("Current password is incorrect");
// // //     }

// // //     if (newPassword.length < 8) {
// // //       throw new BadRequestError("New password must be at least 8 characters");
// // //     }

// // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // //     await User.update(
// // //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// // //       { where: { id: userId } },
// // //     );
// // //     await userSessionService.revokeAllSessions(userId);

// // //     const fresh = await userRepository.findByIdWithRole(userId);
// // //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// // //     return { token: signAuthToken(payload) };
// // //   }

// // //   // Issues a fresh token from a still-valid one, without re-asking for
// // //   // username/password - lets a frontend silently extend a session.
// // //   //
// // //   // Phase 1A - the new token is built from the user's CURRENT database row,
// // //   // not copied from the old token. So a refresh now (a) stops for a
// // //   // deactivated user or a revoked session, (b) picks up a changed role or
// // //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// // //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // //     let payload: AuthTokenPayload;
// // //     try {
// // //       payload = verifyAuthToken(oldToken);
// // //     } catch {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }

// // //     const user = await userRepository.findByIdWithRole(payload.sub);
// // //     if (!user || !user.isActive) {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }
// // //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// // //       throw new UnauthorizedError(
// // //         "Your session has ended. Please sign in again.",
// // //       );
// // //     }
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // //       }
// // //     }

// // //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// // //     return { token: signAuthToken(fresh) };
// // //   }

// // //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// // //   // this doesn't technically "log the user out" - the frontend discards its
// // //   // own token regardless of what happens here. What this genuinely does is
// // //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// // //   // complete login+logout picture instead of logins only.
// // //   async logout(
// // //     userId: string,
// // //     tenantId: string | null,
// // //     roleName: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<void> {
// // //     await loginLogService.record({
// // //       userId,
// // //       tenantId,
// // //       roleName,
// // //       action: "logout",
// // //       ipAddress,
// // //       userAgent,
// // //     });
// // //   }

// // //   // NEW - picks WHICH account a sign-in is for.
// // //   //   * company code given   -> only that company's user
// // //   //   * scope "platform"     -> only platform staff
// // //   //   * neither (old clients)-> every account with this username
// // //   // Zero or one candidate is returned as-is, so the sign-in that follows is
// // //   // identical to before. Only when several companies share the username do we
// // //   // use the password to tell them apart: exactly one match signs in, several
// // //   // matches ask for the company code, none behaves like a wrong password (and
// // //   // is counted against every candidate, like any wrong password). Locked
// // //   // accounts are never password-checked, so a lockout can't be used to probe
// // //   // passwords.
// // //   private async resolveLoginUser(
// // //     username: string,
// // //     password: string,
// // //     opts: { tenant?: string; scope?: "platform" },
// // //   ): Promise<User | null> {
// // //     let candidates: User[];
// // //     if (opts.scope === "platform") {
// // //       const u = await userRepository.findByUsernameInScope(username, null);
// // //       candidates = u ? [u] : [];
// // //     } else if (opts.tenant) {
// // //       const tenant = await Tenant.findOne({ where: { slug: opts.tenant } });
// // //       let u = tenant
// // //         ? await userRepository.findByUsernameInScope(username, tenant.id)
// // //         : null;
// // //       // "ravi@gameon" together with company code "gameon" is the same thing.
// // //       if (!u && tenant) {
// // //         const split = splitLoginId(username);
// // //         if (split && split.company === tenant.slug.toLowerCase()) {
// // //           u = await userRepository.findByUsernameInScope(
// // //             split.local,
// // //             tenant.id,
// // //           );
// // //         }
// // //       }
// // //       candidates = u ? [u] : [];
// // //     } else {
// // //       // One more than the limit, so "too many" can be told from "exactly the
// // //       // limit".
// // //       candidates = await userRepository.findAllByUsernameWithRole(
// // //         username,
// // //         MAX_SHARED_USERNAME_CHECK + 1,
// // //       );
// // //       // Nobody has exactly this username: read it as a Login ID
// // //       // ("ravi@gameon" = user "ravi" of company "gameon"). A stored username
// // //       // that really contains an @ (an email) is always tried first above.
// // //       if (candidates.length === 0) {
// // //         const split = splitLoginId(username);
// // //         if (split) {
// // //           const t = await Tenant.findOne({ where: { slug: split.company } });
// // //           const u = t
// // //             ? await userRepository.findByUsernameInScope(split.local, t.id)
// // //             : null;
// // //           if (u) candidates = [u];
// // //         }
// // //       }
// // //     }

// // //     if (candidates.length <= 1) return candidates[0] ?? null;
// // //     // A very common username ("admin") shared by many companies: don't try
// // //     // every password (slow, and a wrong guess would be counted against
// // //     // strangers) - just ask for the company code.
// // //     if (candidates.length > MAX_SHARED_USERNAME_CHECK) {
// // //       throw new BadRequestError(
// // //         "More than one account uses this username. Enter your company code to sign in.",
// // //       );
// // //     }

// // //     const now = Date.now();
// // //     const isLocked = (c: User) =>
// // //       !!c.lockedUntil && c.lockedUntil.getTime() > now;
// // //     const usable = candidates.filter((c) => c.isActive && !isLocked(c));

// // //     const matches: User[] = [];
// // //     for (const c of usable) {
// // //       if (await bcrypt.compare(password, c.passwordHash)) matches.push(c);
// // //     }
// // //     if (matches.length === 1) return matches[0];
// // //     if (matches.length > 1) {
// // //       throw new BadRequestError(
// // //         "More than one account uses this username. Enter your company code to sign in.",
// // //       );
// // //     }

// // //     const locked = candidates.filter(isLocked);
// // //     if (locked.length > 0) {
// // //       const until = Math.max(...locked.map((c) => c.lockedUntil!.getTime()));
// // //       const minutes = Math.max(1, Math.ceil((until - now) / 60_000));
// // //       throw new TooManyRequestsError(
// // //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// // //       );
// // //     }
// // //     for (const c of usable) await this.registerFailedAttempt(c.id);
// // //     return null;
// // //   }

// // //   // One wrong password: count it atomically, and lock the account once the
// // //   // limit is reached.
// // //   private async registerFailedAttempt(userId: string): Promise<void> {
// // //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// // //     const row = await User.findByPk(userId, {
// // //       attributes: ["id", "failedLoginCount"],
// // //     });
// // //     if (row && row.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
// // //       await User.update(
// // //         {
// // //           lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
// // //           failedLoginCount: 0,
// // //         },
// // //         { where: { id: userId } },
// // //       );
// // //     }
// // //   }

// // //   // Single place that turns a user row into a JWT payload, used by login,
// // //   // refresh and change-password so they can never drift apart.
// // //   private async buildTokenPayload(
// // //     user: User,
// // //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// // //   ): Promise<AuthTokenPayload> {
// // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// // //     return {
// // //       sub: user.id,
// // //       tenantId: user.tenantId,
// // //       role: role.name,
// // //       scopeLevel: role.scopeLevel,
// // //       locationIds,
// // //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// // //       tv: user.tokenVersion ?? 0,
// // //     };
// // //   }

// // //   private async resolveLocationIds(
// // //     userId: string,
// // //     scopeLevel: string,
// // //   ): Promise<string[]> {
// // //     if (scopeLevel === "location") {
// // //       return userRepository.getLocationIds(userId);
// // //     }
// // //     return [];
// // //   }
// // // }

// // // export default new AuthService();

// // // // import bcrypt from "bcryptjs";
// // // // import { userRepository } from "../repositories/user.repository";
// // // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // // import {
// // // //   UnauthorizedError,
// // // //   NotFoundError,
// // // //   BadRequestError,
// // // //   ForbiddenError,
// // // // } from "../utils/errors/app.error";
// // // // import Tenant from "../db/models/tenant";
// // // // import Plan from "../db/models/plan";
// // // // import loginLogService from "./loginLog.service";

// // // // interface AuthResult {
// // // //   token: string;
// // // //   user: {
// // // //     id: string;
// // // //     name: string;
// // // //     username: string;
// // // //     role: string;
// // // //     tenantId: string | null;
// // // //     locationIds: string[];
// // // //     is_internal: boolean;
// // // //     plan_features: string[];
// // // //     kioskLocked: boolean;
// // // //   };
// // // // }

// // // // class AuthService {
// // // //   async login(
// // // //     username: string,
// // // //     password: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<AuthResult> {
// // // //     const user = await userRepository.findByUsernameWithRole(username);
// // // //     if (!user || !user.isActive) {
// // // //       // Same error for "no such user" and "wrong password" on purpose -
// // // //       // never reveal which one it was, that leaks which usernames exist.
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // // //     if (!passwordMatches) {
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // // //     // logging in freely. platform_admin has tenantId: null and skips
// // // //     // this entirely - there's no tenant to check for them.
// // // //     let tenantFeatureInfo: {
// // // //       isInternal: boolean;
// // // //       planFeatures: string[];
// // // //     } | null = null;
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (!tenant || tenant.status !== "active") {
// // // //         throw new ForbiddenError(
// // // //           "Your company's account is currently suspended. Contact support to restore access.",
// // // //         );
// // // //       }
// // // //       // NEW - resolved once here (reusing the same tenant row already
// // // //       // fetched for the suspension check above) and returned to the
// // // //       // frontend, so it knows which features this tenant's plan
// // // //       // actually includes without a separate round-trip.
// // // //       const plan = await Plan.findByPk(tenant.plan);
// // // //       tenantFeatureInfo = {
// // // //         isInternal: tenant.isInternal,
// // // //         planFeatures: plan?.features ?? [],
// // // //       };
// // // //     }

// // // //     const role = (user as any).Role;
// // // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // // //     const token = signAuthToken({
// // // //       sub: user.id,
// // // //       tenantId: user.tenantId,
// // // //       role: role.name,
// // // //       scopeLevel: role.scopeLevel,
// // // //       locationIds,
// // // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // // //     });

// // // //     // NEW - records this login for the audit trail (Login/Logout
// // // //     // Activity Log). Placed here, after every validation above has
// // // //     // already succeeded, so a failed attempt (wrong password,
// // // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // // //     // forget by design (loginLogService.record() never throws) - a
// // // //     // logging hiccup must never block a real login.
// // // //     loginLogService.record({
// // // //       userId: user.id,
// // // //       tenantId: user.tenantId,
// // // //       roleName: role.name,
// // // //       action: "login",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });

// // // //     return {
// // // //       token,
// // // //       user: {
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: role.name,
// // // //         tenantId: user.tenantId,
// // // //         locationIds,
// // // //         kioskLocked: user.kioskLocked, // NEW
// // // //         // NEW - lets the frontend gate nav/UI without a separate
// // // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // // //       },
// // // //     };
// // // //   }

// // // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // // //   // logged-in user's current profile using only the token, no separate
// // // //   // username/password needed.
// // // //   async getCurrentUser(userId: string) {
// // // //     const user = await userRepository.findByIdWithRole(userId);
// // // //     if (!user || !user.isActive) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const role = (user as any).Role;

// // // //     let isInternal = false;
// // // //     let planFeatures: string[] = [];
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (tenant) {
// // // //         isInternal = tenant.isInternal;
// // // //         const plan = await Plan.findByPk(tenant.plan);
// // // //         planFeatures = plan?.features ?? [];
// // // //       }
// // // //     }

// // // //     return {
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: role.name,
// // // //       tenantId: user.tenantId,
// // // //       is_internal: isInternal,
// // // //       plan_features: planFeatures,
// // // //       kioskLocked: user.kioskLocked, // NEW
// // // //     };
// // // //   }

// // // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // // //   // that to actually change, rather than being a suggestion nobody acts on.
// // // //   async changePassword(
// // // //     userId: string,
// // // //     oldPassword: string,
// // // //     newPassword: string,
// // // //   ): Promise<void> {
// // // //     const user = await userRepository.findById(userId);
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // // //     if (!matches) {
// // // //       throw new BadRequestError("Current password is incorrect");
// // // //     }

// // // //     if (newPassword.length < 8) {
// // // //       throw new BadRequestError("New password must be at least 8 characters");
// // // //     }

// // // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // // //     await user.save();
// // // //   }

// // // //   // Issues a fresh token from a still-valid one, without re-asking for
// // // //   // username/password - lets a frontend silently extend a session.
// // // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // // //     let payload: AuthTokenPayload;
// // // //     try {
// // // //       payload = verifyAuthToken(oldToken);
// // // //     } catch {
// // // //       throw new UnauthorizedError("Invalid or expired token");
// // // //     }

// // // //     const token = signAuthToken({
// // // //       sub: payload.sub,
// // // //       tenantId: payload.tenantId,
// // // //       role: payload.role,
// // // //       scopeLevel: payload.scopeLevel,
// // // //       locationIds: payload.locationIds,
// // // //     });

// // // //     return { token };
// // // //   }

// // // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // // //   // stateless (no server-side session to invalidate), so this doesn't
// // // //   // technically "log the user out" - the frontend discards its own
// // // //   // token regardless of what happens here. What this genuinely does
// // // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // // //   // Log shows a complete login+logout picture instead of logins only.
// // // //   async logout(
// // // //     userId: string,
// // // //     tenantId: string | null,
// // // //     roleName: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<void> {
// // // //     await loginLogService.record({
// // // //       userId,
// // // //       tenantId,
// // // //       roleName,
// // // //       action: "logout",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });
// // // //   }

// // // //   private async resolveLocationIds(
// // // //     userId: string,
// // // //     scopeLevel: string,
// // // //   ): Promise<string[]> {
// // // //     if (scopeLevel === "location") {
// // // //       return userRepository.getLocationIds(userId);
// // // //     }
// // // //     return [];
// // // //   }
// // // // }

// // // // export default new AuthService();

// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // import {
// // //   UnauthorizedError,
// // //   NotFoundError,
// // //   BadRequestError,
// // //   ForbiddenError,
// // //   TooManyRequestsError,
// // // } from "../utils/errors/app.error";
// // // import Tenant from "../db/models/tenant";
// // // import Plan from "../db/models/plan";
// // // import User from "../db/models/user";
// // // import loginLogService from "./loginLog.service";
// // // import userSessionService from "./userSession.service";
// // // import {
// // //   getRoleDefinition,
// // //   isRoleAvailableForTenant,
// // //   isRoleEnabled,
// // // } from "../constants/roles.registry";

// // // interface AuthResult {
// // //   token: string;
// // //   user: {
// // //     id: string;
// // //     name: string;
// // //     username: string;
// // //     role: string;
// // //     tenantId: string | null;
// // //     locationIds: string[];
// // //     is_internal: boolean;
// // //     plan_features: string[];
// // //     kioskLocked: boolean;
// // //   };
// // // }

// // // // Phase 1A - temporary lockout after repeated wrong passwords.
// // // // 5 wrong passwords in a row -> that account cannot sign in for 15 minutes.
// // // // A correct password resets the counter. Tunable without a code change.
// // // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;

// // // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // // password" take about the same time and can't be told apart by timing.
// // // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // // const SUSPENDED_MESSAGE =
// // //   "Your company's account is currently suspended. Contact support to restore access.";

// // // class AuthService {
// // //   async login(
// // //     username: string,
// // //     password: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<AuthResult> {
// // //     const user = await userRepository.findByUsernameWithRole(username);
// // //     if (!user) {
// // //       // Same error for "no such user" and "wrong password" on purpose -
// // //       // never reveal which one it was, that leaks which usernames exist.
// // //       await bcrypt.compare(password, DUMMY_HASH);
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const role = (user as any).Role;
// // //     const logFail = (reason: string) =>
// // //       loginLogService.record({
// // //         userId: user.id,
// // //         tenantId: user.tenantId,
// // //         roleName: role.name,
// // //         action: "login_failed",
// // //         reason,
// // //         ipAddress,
// // //         userAgent,
// // //       });

// // //     // Locked: don't even look at the password while the lock is on, so a
// // //     // guesser gets nothing from the lock window.
// // //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// // //       const minutes = Math.max(
// // //         1,
// // //         Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000),
// // //       );
// // //       logFail("locked");
// // //       throw new TooManyRequestsError(
// // //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// // //       );
// // //     }

// // //     if (!user.isActive) {
// // //       await bcrypt.compare(password, DUMMY_HASH);
// // //       logFail("inactive");
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const passwordMatches = await bcrypt.compare(password, user.passwordHash);
// // //     if (!passwordMatches) {
// // //       await this.registerFailedAttempt(user.id);
// // //       logFail("wrong_password");
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     // Phase 1B - a role that is defined in the registry but not switched on
// // //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// // //     // for it was created by hand. Roles unknown to the registry keep the old
// // //     // behaviour.
// // //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// // //       logFail("role_disabled");
// // //       throw new ForbiddenError(
// // //         "This account type is not enabled yet. Please contact support.",
// // //       );
// // //     }

// // //     // The actual gap that let a suspended tenant's staff keep logging in
// // //     // freely. platform_admin has tenantId: null and skips this entirely -
// // //     // there's no tenant to check for them.
// // //     let tenantFeatureInfo: {
// // //       isInternal: boolean;
// // //       planFeatures: string[];
// // //     } | null = null;
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         logFail("tenant_suspended");
// // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // //       }
// // //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// // //         logFail("role_not_available");
// // //         throw new ForbiddenError(
// // //           "This account type is not available for your company. Please contact support.",
// // //         );
// // //       }
// // //       // Resolved once here (reusing the same tenant row already fetched for
// // //       // the suspension check above) and returned to the frontend, so it
// // //       // knows which features this tenant's plan actually includes without a
// // //       // separate round-trip.
// // //       const plan = await Plan.findByPk(tenant.plan);
// // //       tenantFeatureInfo = {
// // //         isInternal: tenant.isInternal,
// // //         planFeatures: plan?.features ?? [],
// // //       };
// // //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// // //       // A tenant-only role row with no tenant attached: refuse.
// // //       logFail("role_not_available");
// // //       throw new ForbiddenError(
// // //         "This account type is not available. Please contact support.",
// // //       );
// // //     }

// // //     // Correct password: forget earlier wrong guesses.
// // //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// // //       await User.update(
// // //         { failedLoginCount: 0, lockedUntil: null },
// // //         { where: { id: user.id } },
// // //       );
// // //     }

// // //     const payload = await this.buildTokenPayload(user, role);
// // //     const token = signAuthToken(payload);

// // //     // Records this login for the audit trail (Login/Logout Activity Log).
// // //     // Placed here, after every validation above has already succeeded, so a
// // //     // failed attempt is recorded as "login_failed", never as a "login".
// // //     // Fire-and-forget by design (loginLogService.record() never throws) - a
// // //     // logging hiccup must never block a real login.
// // //     loginLogService.record({
// // //       userId: user.id,
// // //       tenantId: user.tenantId,
// // //       roleName: role.name,
// // //       action: "login",
// // //       ipAddress,
// // //       userAgent,
// // //     });

// // //     return {
// // //       token,
// // //       user: {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         tenantId: user.tenantId,
// // //         locationIds: payload.locationIds,
// // //         kioskLocked: user.kioskLocked,
// // //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// // //         // null/empty for platform_admin (no tenant).
// // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // //       },
// // //     };
// // //   }

// // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // //   // logged-in user's current profile using only the token, no separate
// // //   // username/password needed.
// // //   async getCurrentUser(userId: string) {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user || !user.isActive) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const role = (user as any).Role;

// // //     let isInternal = false;
// // //     let planFeatures: string[] = [];
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (tenant) {
// // //         isInternal = tenant.isInternal;
// // //         const plan = await Plan.findByPk(tenant.plan);
// // //         planFeatures = plan?.features ?? [];
// // //       }
// // //     }

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       tenantId: user.tenantId,
// // //       is_internal: isInternal,
// // //       plan_features: planFeatures,
// // //       kioskLocked: user.kioskLocked,
// // //     };
// // //   }

// // //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// // //   // actually change, rather than being a suggestion nobody acts on.
// // //   //
// // //   // Phase 1A - a new password ends every OLDER session of this user (their
// // //   // token_version is bumped), so a stolen token stops working. The caller
// // //   // gets a fresh token back so the screen they are on keeps working.
// // //   async changePassword(
// // //     userId: string,
// // //     oldPassword: string,
// // //     newPassword: string,
// // //   ): Promise<{ token: string }> {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// // //     if (!matches) {
// // //       throw new BadRequestError("Current password is incorrect");
// // //     }

// // //     if (newPassword.length < 8) {
// // //       throw new BadRequestError("New password must be at least 8 characters");
// // //     }

// // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // //     await User.update(
// // //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// // //       { where: { id: userId } },
// // //     );
// // //     await userSessionService.revokeAllSessions(userId);

// // //     const fresh = await userRepository.findByIdWithRole(userId);
// // //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// // //     return { token: signAuthToken(payload) };
// // //   }

// // //   // Issues a fresh token from a still-valid one, without re-asking for
// // //   // username/password - lets a frontend silently extend a session.
// // //   //
// // //   // Phase 1A - the new token is built from the user's CURRENT database row,
// // //   // not copied from the old token. So a refresh now (a) stops for a
// // //   // deactivated user or a revoked session, (b) picks up a changed role or
// // //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// // //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // //     let payload: AuthTokenPayload;
// // //     try {
// // //       payload = verifyAuthToken(oldToken);
// // //     } catch {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }

// // //     const user = await userRepository.findByIdWithRole(payload.sub);
// // //     if (!user || !user.isActive) {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }
// // //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// // //       throw new UnauthorizedError(
// // //         "Your session has ended. Please sign in again.",
// // //       );
// // //     }
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // //       }
// // //     }

// // //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// // //     return { token: signAuthToken(fresh) };
// // //   }

// // //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// // //   // this doesn't technically "log the user out" - the frontend discards its
// // //   // own token regardless of what happens here. What this genuinely does is
// // //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// // //   // complete login+logout picture instead of logins only.
// // //   async logout(
// // //     userId: string,
// // //     tenantId: string | null,
// // //     roleName: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<void> {
// // //     await loginLogService.record({
// // //       userId,
// // //       tenantId,
// // //       roleName,
// // //       action: "logout",
// // //       ipAddress,
// // //       userAgent,
// // //     });
// // //   }

// // //   // One wrong password: count it atomically, and lock the account once the
// // //   // limit is reached.
// // //   private async registerFailedAttempt(userId: string): Promise<void> {
// // //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// // //     const row = await User.findByPk(userId, {
// // //       attributes: ["id", "failedLoginCount"],
// // //     });
// // //     if (row && row.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
// // //       await User.update(
// // //         {
// // //           lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
// // //           failedLoginCount: 0,
// // //         },
// // //         { where: { id: userId } },
// // //       );
// // //     }
// // //   }

// // //   // Single place that turns a user row into a JWT payload, used by login,
// // //   // refresh and change-password so they can never drift apart.
// // //   private async buildTokenPayload(
// // //     user: User,
// // //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// // //   ): Promise<AuthTokenPayload> {
// // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// // //     return {
// // //       sub: user.id,
// // //       tenantId: user.tenantId,
// // //       role: role.name,
// // //       scopeLevel: role.scopeLevel,
// // //       locationIds,
// // //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// // //       tv: user.tokenVersion ?? 0,
// // //     };
// // //   }

// // //   private async resolveLocationIds(
// // //     userId: string,
// // //     scopeLevel: string,
// // //   ): Promise<string[]> {
// // //     if (scopeLevel === "location") {
// // //       return userRepository.getLocationIds(userId);
// // //     }
// // //     return [];
// // //   }
// // // }

// // // export default new AuthService();

// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // import {
// // //   UnauthorizedError,
// // //   NotFoundError,
// // //   BadRequestError,
// // //   ForbiddenError,
// // // } from "../utils/errors/app.error";
// // // import Tenant from "../db/models/tenant";
// // // import Plan from "../db/models/plan";
// // // import loginLogService from "./loginLog.service";

// // // interface AuthResult {
// // //   token: string;
// // //   user: {
// // //     id: string;
// // //     name: string;
// // //     username: string;
// // //     role: string;
// // //     tenantId: string | null;
// // //     locationIds: string[];
// // //     is_internal: boolean;
// // //     plan_features: string[];
// // //     kioskLocked: boolean;
// // //   };
// // // }

// // // class AuthService {
// // //   async login(
// // //     username: string,
// // //     password: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<AuthResult> {
// // //     const user = await userRepository.findByUsernameWithRole(username);
// // //     if (!user || !user.isActive) {
// // //       // Same error for "no such user" and "wrong password" on purpose -
// // //       // never reveal which one it was, that leaks which usernames exist.
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // //     if (!passwordMatches) {
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // //     // logging in freely. platform_admin has tenantId: null and skips
// // //     // this entirely - there's no tenant to check for them.
// // //     let tenantFeatureInfo: {
// // //       isInternal: boolean;
// // //       planFeatures: string[];
// // //     } | null = null;
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         throw new ForbiddenError(
// // //           "Your company's account is currently suspended. Contact support to restore access.",
// // //         );
// // //       }
// // //       // NEW - resolved once here (reusing the same tenant row already
// // //       // fetched for the suspension check above) and returned to the
// // //       // frontend, so it knows which features this tenant's plan
// // //       // actually includes without a separate round-trip.
// // //       const plan = await Plan.findByPk(tenant.plan);
// // //       tenantFeatureInfo = {
// // //         isInternal: tenant.isInternal,
// // //         planFeatures: plan?.features ?? [],
// // //       };
// // //     }

// // //     const role = (user as any).Role;
// // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // //     const token = signAuthToken({
// // //       sub: user.id,
// // //       tenantId: user.tenantId,
// // //       role: role.name,
// // //       scopeLevel: role.scopeLevel,
// // //       locationIds,
// // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // //     });

// // //     // NEW - records this login for the audit trail (Login/Logout
// // //     // Activity Log). Placed here, after every validation above has
// // //     // already succeeded, so a failed attempt (wrong password,
// // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // //     // forget by design (loginLogService.record() never throws) - a
// // //     // logging hiccup must never block a real login.
// // //     loginLogService.record({
// // //       userId: user.id,
// // //       tenantId: user.tenantId,
// // //       roleName: role.name,
// // //       action: "login",
// // //       ipAddress,
// // //       userAgent,
// // //     });

// // //     return {
// // //       token,
// // //       user: {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         tenantId: user.tenantId,
// // //         locationIds,
// // //         kioskLocked: user.kioskLocked, // NEW
// // //         // NEW - lets the frontend gate nav/UI without a separate
// // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // //       },
// // //     };
// // //   }

// // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // //   // logged-in user's current profile using only the token, no separate
// // //   // username/password needed.
// // //   async getCurrentUser(userId: string) {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user || !user.isActive) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const role = (user as any).Role;

// // //     let isInternal = false;
// // //     let planFeatures: string[] = [];
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (tenant) {
// // //         isInternal = tenant.isInternal;
// // //         const plan = await Plan.findByPk(tenant.plan);
// // //         planFeatures = plan?.features ?? [];
// // //       }
// // //     }

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       tenantId: user.tenantId,
// // //       is_internal: isInternal,
// // //       plan_features: planFeatures,
// // //       kioskLocked: user.kioskLocked, // NEW
// // //     };
// // //   }

// // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // //   // that to actually change, rather than being a suggestion nobody acts on.
// // //   async changePassword(
// // //     userId: string,
// // //     oldPassword: string,
// // //     newPassword: string,
// // //   ): Promise<void> {
// // //     const user = await userRepository.findById(userId);
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // //     if (!matches) {
// // //       throw new BadRequestError("Current password is incorrect");
// // //     }

// // //     if (newPassword.length < 8) {
// // //       throw new BadRequestError("New password must be at least 8 characters");
// // //     }

// // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // //     await user.save();
// // //   }

// // //   // Issues a fresh token from a still-valid one, without re-asking for
// // //   // username/password - lets a frontend silently extend a session.
// // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // //     let payload: AuthTokenPayload;
// // //     try {
// // //       payload = verifyAuthToken(oldToken);
// // //     } catch {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }

// // //     const token = signAuthToken({
// // //       sub: payload.sub,
// // //       tenantId: payload.tenantId,
// // //       role: payload.role,
// // //       scopeLevel: payload.scopeLevel,
// // //       locationIds: payload.locationIds,
// // //     });

// // //     return { token };
// // //   }

// // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // //   // stateless (no server-side session to invalidate), so this doesn't
// // //   // technically "log the user out" - the frontend discards its own
// // //   // token regardless of what happens here. What this genuinely does
// // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // //   // Log shows a complete login+logout picture instead of logins only.
// // //   async logout(
// // //     userId: string,
// // //     tenantId: string | null,
// // //     roleName: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<void> {
// // //     await loginLogService.record({
// // //       userId,
// // //       tenantId,
// // //       roleName,
// // //       action: "logout",
// // //       ipAddress,
// // //       userAgent,
// // //     });
// // //   }

// // //   private async resolveLocationIds(
// // //     userId: string,
// // //     scopeLevel: string,
// // //   ): Promise<string[]> {
// // //     if (scopeLevel === "location") {
// // //       return userRepository.getLocationIds(userId);
// // //     }
// // //     return [];
// // //   }
// // // }

// // // export default new AuthService();

// // import bcrypt from "bcryptjs";
// // import { userRepository } from "../repositories/user.repository";
// // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // import {
// //   UnauthorizedError,
// //   NotFoundError,
// //   BadRequestError,
// //   ForbiddenError,
// //   TooManyRequestsError,
// // } from "../utils/errors/app.error";
// // import Tenant from "../db/models/tenant";
// // import Plan from "../db/models/plan";
// // import User from "../db/models/user";
// // import loginLogService from "./loginLog.service";
// // import { splitLoginId } from "../utils/usernameRules";
// // import { passwordProblem } from "../utils/passwordRules";
// // import userSessionService from "./userSession.service";
// // import {
// //   getRoleDefinition,
// //   isRoleAvailableForTenant,
// //   isRoleEnabled,
// // } from "../constants/roles.registry";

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
// //     // NEW - the company's sign-in code (null for platform staff). The app can
// //     // remember it so next time "ravi" is enough.
// //     companyCode: string | null;
// //   };
// // }

// // // Sign-in protection against password guessing (Phase 1A, strengthened).
// // //
// // // Wrong passwords are slowed down step by step instead of one hard lock, so a
// // // person who just mistyped waits seconds, while a guessing script is pushed
// // // down to a few guesses per hour:
// // //   fewer than LOGIN_MAX_FAILED_ATTEMPTS (5) wrong passwords -> no wait
// // //   the 5th wrong password   -> wait 30 seconds
// // //   then every further wrong -> the wait doubles: 1, 2, 4, 8 minutes ...
// // //   but never more than LOGIN_LOCK_MINUTES (15) minutes
// // //   LOGIN_HARD_LOCK_ATTEMPTS (20) wrong in a row -> LOGIN_HARD_LOCK_MINUTES (60)
// // // A correct password resets everything. The owner can still press Unlock.
// // // All values can be tuned with environment variables, no code change.
// // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;
// // const HARD_LOCK_ATTEMPTS = Number(process.env.LOGIN_HARD_LOCK_ATTEMPTS) || 20;
// // const HARD_LOCK_MINUTES = Number(process.env.LOGIN_HARD_LOCK_MINUTES) || 60;
// // const FIRST_LOCK_SECONDS = 30;

// // // How long to make the person wait after this many wrong passwords in a row.
// // // 0 = no wait yet.
// // function lockMsForFailures(failures: number): number {
// //   if (failures < MAX_FAILED_ATTEMPTS) return 0;
// //   if (failures >= HARD_LOCK_ATTEMPTS) return HARD_LOCK_MINUTES * 60_000;
// //   const step = failures - MAX_FAILED_ATTEMPTS; // 0, 1, 2 ...
// //   return Math.min(LOCK_MINUTES * 60_000, FIRST_LOCK_SECONDS * 1000 * 2 ** step);
// // }

// // function lockMessage(untilMs: number): string {
// //   const minutes = Math.max(1, Math.ceil((untilMs - Date.now()) / 60_000));
// //   return `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`;
// // }

// // // One answer for every kind of failure: unknown Login ID, wrong password,
// // // unknown company code, inactive account, shared Login ID with a wrong
// // // password. Same message, same status, about the same waiting time.
// // const INVALID_LOGIN_MESSAGE = "Invalid Login ID or password";

// // // Shown ONLY after the person typed a Login ID + password that are both
// // // correct for two or more companies (so we cannot know which one they mean).
// // // Anyone who sees it already knows a real password, so it tells a stranger
// // // nothing about which Login IDs exist. The wording is neutral on purpose.
// // const NEED_COMPANY_CODE_MESSAGE =
// //   "For your security, please enter your company code to continue.";

// // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // password" take about the same time and can't be told apart by timing.
// // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // // Login IDs that match no account (or that are shared by several companies
// // // and the password matched none of them) get the SAME wait-and-lock
// // // behaviour as real accounts. Without this, "Too many attempts" would show
// // // only for real accounts and give them away - and failures on a shared Login
// // // ID can never lock another company's real staff. Kept in memory, bounded,
// // // forgotten after an hour without a wrong attempt.
// // const GHOST_TTL_MS = 60 * 60_000;
// // const GHOST_MAX_ENTRIES = 5000;
// // const ghostAttempts = new Map<
// //   string,
// //   { count: number; lockedUntil: number; last: number }
// // >();

// // function ghostKey(
// //   username: string,
// //   opts: { tenant?: string; scope?: "platform" },
// // ): string {
// //   return `${opts.scope ?? ""}|${(opts.tenant ?? "").toLowerCase()}|${username.trim().toLowerCase()}`;
// // }
// // function ghostLockedUntil(key: string): number {
// //   const g = ghostAttempts.get(key);
// //   if (!g) return 0;
// //   if (Date.now() - g.last > GHOST_TTL_MS) {
// //     ghostAttempts.delete(key);
// //     return 0;
// //   }
// //   return g.lockedUntil > Date.now() ? g.lockedUntil : 0;
// // }
// // function ghostRegisterFailure(key: string): void {
// //   const now = Date.now();
// //   const g = ghostAttempts.get(key);
// //   const count = (g && now - g.last <= GHOST_TTL_MS ? g.count : 0) + 1;
// //   ghostAttempts.delete(key); // re-insert so the oldest entry is first
// //   ghostAttempts.set(key, {
// //     count,
// //     lockedUntil: now + lockMsForFailures(count),
// //     last: now,
// //   });
// //   while (ghostAttempts.size > GHOST_MAX_ENTRIES) {
// //     const oldest = ghostAttempts.keys().next().value;
// //     if (oldest === undefined) break;
// //     ghostAttempts.delete(oldest);
// //   }
// // }

// // // When several companies share a Login ID and no company code is given, the
// // // password is checked against at most this many of them.
// // const MAX_SHARED_USERNAME_CHECK = 10;

// // const SUSPENDED_MESSAGE =
// //   "Your company's account is currently suspended. Contact support to restore access.";

// // class AuthService {
// //   async login(
// //     username: string,
// //     password: string,
// //     ipAddress: string | null,
// //     userAgent: string | null,
// //     // NEW - both optional. Old clients send neither and behave exactly as
// //     // before. `tenant` = company code (slug); `scope: "platform"` = platform
// //     // staff sign-in.
// //     // `hint` = the company code remembered on this device. It only breaks a
// //     // tie when several companies share the Login ID; a wrong or stale hint is
// //     // ignored, it never makes a sign-in fail.
// //     opts: { tenant?: string; scope?: "platform"; hint?: string } = {},
// //   ): Promise<AuthResult> {
// //     const { user, passwordVerified, compareSpent } =
// //       await this.resolveLoginUser(username, password, opts);
// //     if (!user) {
// //       // No account matches. Behave EXACTLY like a real account would: same
// //       // wait/lock after repeated tries, same time spent, same message. Never
// //       // reveal which of these it was.
// //       const gKey = ghostKey(username, opts);
// //       const gLock = ghostLockedUntil(gKey);
// //       if (gLock) throw new TooManyRequestsError(lockMessage(gLock));
// //       if (!compareSpent) await bcrypt.compare(password, DUMMY_HASH);
// //       ghostRegisterFailure(gKey);
// //       throw new UnauthorizedError(INVALID_LOGIN_MESSAGE);
// //     }

// //     const role = (user as any).Role;
// //     const logFail = (reason: string) =>
// //       loginLogService.record({
// //         userId: user.id,
// //         tenantId: user.tenantId,
// //         roleName: role.name,
// //         action: "login_failed",
// //         reason,
// //         ipAddress,
// //         userAgent,
// //       });

// //     // Locked: don't even look at the password while the lock is on, so a
// //     // guesser gets nothing from the lock window.
// //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// //       logFail("locked");
// //       throw new TooManyRequestsError(lockMessage(user.lockedUntil.getTime()));
// //     }

// //     if (!user.isActive) {
// //       await bcrypt.compare(password, DUMMY_HASH);
// //       logFail("inactive");
// //       throw new UnauthorizedError(INVALID_LOGIN_MESSAGE);
// //     }

// //     // When several companies shared the Login ID the password was already
// //     // checked while finding the account - do not pay for bcrypt twice.
// //     const passwordMatches =
// //       passwordVerified || (await bcrypt.compare(password, user.passwordHash));
// //     if (!passwordMatches) {
// //       await this.registerFailedAttempt(user.id);
// //       logFail("wrong_password");
// //       throw new UnauthorizedError(INVALID_LOGIN_MESSAGE);
// //     }

// //     // Phase 1B - a role that is defined in the registry but not switched on
// //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// //     // for it was created by hand. Roles unknown to the registry keep the old
// //     // behaviour.
// //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// //       logFail("role_disabled");
// //       throw new ForbiddenError(
// //         "This account type is not enabled yet. Please contact support.",
// //       );
// //     }

// //     // The actual gap that let a suspended tenant's staff keep logging in
// //     // freely. platform_admin has tenantId: null and skips this entirely -
// //     // there's no tenant to check for them.
// //     let tenantFeatureInfo: {
// //       isInternal: boolean;
// //       planFeatures: string[];
// //       slug: string;
// //     } | null = null;
// //     if (user.tenantId) {
// //       const tenant = await Tenant.findByPk(user.tenantId);
// //       if (!tenant || tenant.status !== "active") {
// //         logFail("tenant_suspended");
// //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// //       }
// //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// //         logFail("role_not_available");
// //         throw new ForbiddenError(
// //           "This account type is not available for your company. Please contact support.",
// //         );
// //       }
// //       // Resolved once here (reusing the same tenant row already fetched for
// //       // the suspension check above) and returned to the frontend, so it
// //       // knows which features this tenant's plan actually includes without a
// //       // separate round-trip.
// //       const plan = await Plan.findByPk(tenant.plan);
// //       tenantFeatureInfo = {
// //         isInternal: tenant.isInternal,
// //         planFeatures: plan?.features ?? [],
// //         slug: tenant.slug,
// //       };
// //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// //       // A tenant-only role row with no tenant attached: refuse.
// //       logFail("role_not_available");
// //       throw new ForbiddenError(
// //         "This account type is not available. Please contact support.",
// //       );
// //     }

// //     // Correct password: forget earlier wrong guesses.
// //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// //       await User.update(
// //         { failedLoginCount: 0, lockedUntil: null },
// //         { where: { id: user.id } },
// //       );
// //     }

// //     const payload = await this.buildTokenPayload(user, role);
// //     const token = signAuthToken(payload);

// //     // Records this login for the audit trail (Login/Logout Activity Log).
// //     // Placed here, after every validation above has already succeeded, so a
// //     // failed attempt is recorded as "login_failed", never as a "login".
// //     // Fire-and-forget by design (loginLogService.record() never throws) - a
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
// //         locationIds: payload.locationIds,
// //         kioskLocked: user.kioskLocked,
// //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// //         // null/empty for platform_admin (no tenant).
// //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// //         companyCode: tenantFeatureInfo?.slug ?? null,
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
// //       kioskLocked: user.kioskLocked,
// //     };
// //   }

// //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// //   // actually change, rather than being a suggestion nobody acts on.
// //   //
// //   // Phase 1A - a new password ends every OLDER session of this user (their
// //   // token_version is bumped), so a stolen token stops working. The caller
// //   // gets a fresh token back so the screen they are on keeps working.
// //   async changePassword(
// //     userId: string,
// //     oldPassword: string,
// //     newPassword: string,
// //   ): Promise<{ token: string }> {
// //     const user = await userRepository.findByIdWithRole(userId);
// //     if (!user) {
// //       throw new NotFoundError("User not found");
// //     }

// //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// //     if (!matches) {
// //       throw new BadRequestError("Current password is incorrect");
// //     }

// //     const ownTenant = user.tenantId
// //       ? await Tenant.findByPk(user.tenantId, { attributes: ["name", "slug"] })
// //       : null;
// //     const problem = passwordProblem(
// //       newPassword,
// //       {
// //         loginId: user.username,
// //         name: user.name,
// //         companyName: ownTenant?.name,
// //         companyCode: ownTenant?.slug,
// //       },
// //       (user as any).Role?.name,
// //     );
// //     if (problem) throw new BadRequestError(problem);
// //     if (await bcrypt.compare(newPassword, user.passwordHash)) {
// //       throw new BadRequestError(
// //         "New password must be different from the current one.",
// //       );
// //     }

// //     const passwordHash = await bcrypt.hash(newPassword, 10);
// //     await User.update(
// //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// //       { where: { id: userId } },
// //     );
// //     await userSessionService.revokeAllSessions(userId);

// //     const fresh = await userRepository.findByIdWithRole(userId);
// //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// //     return { token: signAuthToken(payload) };
// //   }

// //   // Issues a fresh token from a still-valid one, without re-asking for
// //   // username/password - lets a frontend silently extend a session.
// //   //
// //   // Phase 1A - the new token is built from the user's CURRENT database row,
// //   // not copied from the old token. So a refresh now (a) stops for a
// //   // deactivated user or a revoked session, (b) picks up a changed role or
// //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// //     let payload: AuthTokenPayload;
// //     try {
// //       payload = verifyAuthToken(oldToken);
// //     } catch {
// //       throw new UnauthorizedError("Invalid or expired token");
// //     }

// //     const user = await userRepository.findByIdWithRole(payload.sub);
// //     if (!user || !user.isActive) {
// //       throw new UnauthorizedError("Invalid or expired token");
// //     }
// //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// //       throw new UnauthorizedError(
// //         "Your session has ended. Please sign in again.",
// //       );
// //     }
// //     if (user.tenantId) {
// //       const tenant = await Tenant.findByPk(user.tenantId);
// //       if (!tenant || tenant.status !== "active") {
// //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// //       }
// //     }

// //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// //     return { token: signAuthToken(fresh) };
// //   }

// //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// //   // this doesn't technically "log the user out" - the frontend discards its
// //   // own token regardless of what happens here. What this genuinely does is
// //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// //   // complete login+logout picture instead of logins only.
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

// //   // NEW - picks WHICH account a sign-in is for.
// //   //   * company code given   -> only that company's user
// //   //   * scope "platform"     -> only platform staff
// //   //   * neither              -> every account with this Login ID
// //   // Zero or one candidate is returned as-is (the normal sign-in). When
// //   // several companies share the Login ID:
// //   //   1. the company code remembered on this device (`hint`) settles it, if
// //   //      it matches one of them;
// //   //   2. otherwise the PASSWORD decides: exactly one account matches -> that
// //   //      person signs in; none match -> an ordinary wrong password (counted
// //   //      against the Login ID, never against another company's staff);
// //   //      two or more match (same Login ID AND same password in two
// //   //      companies) -> only now is the company code asked for. That question
// //   //      is therefore only ever shown after a correct password, so it cannot
// //   //      be used to find out which Login IDs exist.
// //   // Locked accounts are never password-checked, so a lock can't be used to
// //   // probe passwords.
// //   private async resolveLoginUser(
// //     username: string,
// //     password: string,
// //     opts: { tenant?: string; scope?: "platform"; hint?: string },
// //   ): Promise<{
// //     user: User | null;
// //     passwordVerified: boolean;
// //     compareSpent: boolean;
// //   }> {
// //     const found = (user: User | null) => ({
// //       user,
// //       passwordVerified: false,
// //       compareSpent: false,
// //     });
// //     let candidates: User[];
// //     if (opts.scope === "platform") {
// //       const u = await userRepository.findByUsernameInScope(username, null);
// //       candidates = u ? [u] : [];
// //     } else if (opts.tenant) {
// //       const tenant = await Tenant.findOne({ where: { slug: opts.tenant } });
// //       let u = tenant
// //         ? await userRepository.findByUsernameInScope(username, tenant.id)
// //         : null;
// //       // "ravi@gameon" together with company code "gameon" is the same thing.
// //       if (!u && tenant) {
// //         const split = splitLoginId(username);
// //         if (split && split.company === tenant.slug.toLowerCase()) {
// //           u = await userRepository.findByUsernameInScope(
// //             split.local,
// //             tenant.id,
// //           );
// //         }
// //       }
// //       candidates = u ? [u] : [];
// //     } else {
// //       // One more than the limit, so "too many" can be told from "exactly the
// //       // limit".
// //       candidates = await userRepository.findAllByUsernameWithRole(
// //         username,
// //         MAX_SHARED_USERNAME_CHECK + 1,
// //       );
// //       // Nobody has exactly this username: read it as a Login ID
// //       // ("ravi@gameon" = user "ravi" of company "gameon"). A stored username
// //       // that really contains an @ (an email) is always tried first above.
// //       if (candidates.length === 0) {
// //         const split = splitLoginId(username);
// //         if (split) {
// //           const t = await Tenant.findOne({ where: { slug: split.company } });
// //           const u = t
// //             ? await userRepository.findByUsernameInScope(split.local, t.id)
// //             : null;
// //           if (u) candidates = [u];
// //         }
// //       }
// //     }

// //     if (candidates.length <= 1) return found(candidates[0] ?? null);

// //     // Several accounts share this Login ID. Inactive ones are ignored here
// //     // (the sign-in that follows treats an inactive account like a wrong
// //     // password anyway).
// //     const active = candidates.filter((c) => c.isActive);
// //     if (active.length === 0) return found(candidates[0]);
// //     if (active.length === 1) return found(active[0]);

// //     // 1) The company code remembered on this device settles it, if it
// //     //    matches one of them. A stale or wrong hint is simply ignored.
// //     if (opts.hint) {
// //       const hint = opts.hint.trim().toLowerCase();
// //       const tenants = await Tenant.findAll({
// //         where: {
// //           id: active.map((c) => c.tenantId).filter(Boolean) as string[],
// //         },
// //         attributes: ["id", "slug"],
// //       });
// //       const hinted = tenants.find((t) => t.slug.toLowerCase() === hint);
// //       const hit = hinted
// //         ? active.find((c) => c.tenantId === hinted.id)
// //         : undefined;
// //       if (hit) return found(hit);
// //     }

// //     // 2) The password decides (accounts waiting out a lock are skipped).
// //     const now = Date.now();
// //     const matches: User[] = [];
// //     for (const c of active.slice(0, MAX_SHARED_USERNAME_CHECK)) {
// //       if (c.lockedUntil && c.lockedUntil.getTime() > now) continue;
// //       if (await bcrypt.compare(password, c.passwordHash)) matches.push(c);
// //     }
// //     if (matches.length === 1) {
// //       return { user: matches[0], passwordVerified: true, compareSpent: true };
// //     }
// //     if (matches.length > 1) {
// //       throw new BadRequestError(NEED_COMPANY_CODE_MESSAGE);
// //     }
// //     return { user: null, passwordVerified: false, compareSpent: true };
// //   }

// //   // One wrong password: count it atomically, then make the person wait
// //   // longer and longer (see lockMsForFailures). The counter is NOT reset when
// //   // a wait starts, so repeated wrong tries keep growing the wait. It resets on
// //   // a correct password or when an owner presses Unlock.
// //   private async registerFailedAttempt(userId: string): Promise<void> {
// //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// //     const row = await User.findByPk(userId, {
// //       attributes: ["id", "failedLoginCount"],
// //     });
// //     if (!row) return;
// //     const waitMs = lockMsForFailures(row.failedLoginCount);
// //     if (waitMs > 0) {
// //       await User.update(
// //         { lockedUntil: new Date(Date.now() + waitMs) },
// //         { where: { id: userId } },
// //       );
// //     }
// //   }

// //   // Single place that turns a user row into a JWT payload, used by login,
// //   // refresh and change-password so they can never drift apart.
// //   private async buildTokenPayload(
// //     user: User,
// //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// //   ): Promise<AuthTokenPayload> {
// //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// //     return {
// //       sub: user.id,
// //       tenantId: user.tenantId,
// //       role: role.name,
// //       scopeLevel: role.scopeLevel,
// //       locationIds,
// //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// //       tv: user.tokenVersion ?? 0,
// //     };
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

// // // // // import bcrypt from "bcryptjs";
// // // // // import { userRepository } from "../repositories/user.repository";
// // // // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // // // import {
// // // // //   UnauthorizedError,
// // // // //   NotFoundError,
// // // // //   BadRequestError,
// // // // //   ForbiddenError,
// // // // // } from "../utils/errors/app.error";
// // // // // import Tenant from "../db/models/tenant";
// // // // // import Plan from "../db/models/plan";
// // // // // import loginLogService from "./loginLog.service";

// // // // // interface AuthResult {
// // // // //   token: string;
// // // // //   user: {
// // // // //     id: string;
// // // // //     name: string;
// // // // //     username: string;
// // // // //     role: string;
// // // // //     tenantId: string | null;
// // // // //     locationIds: string[];
// // // // //     is_internal: boolean;
// // // // //     plan_features: string[];
// // // // //     kioskLocked: boolean;
// // // // //   };
// // // // // }

// // // // // class AuthService {
// // // // //   async login(
// // // // //     username: string,
// // // // //     password: string,
// // // // //     ipAddress: string | null,
// // // // //     userAgent: string | null,
// // // // //   ): Promise<AuthResult> {
// // // // //     const user = await userRepository.findByUsernameWithRole(username);
// // // // //     if (!user || !user.isActive) {
// // // // //       // Same error for "no such user" and "wrong password" on purpose -
// // // // //       // never reveal which one it was, that leaks which usernames exist.
// // // // //       throw new UnauthorizedError("Invalid username or password");
// // // // //     }

// // // // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // // // //     if (!passwordMatches) {
// // // // //       throw new UnauthorizedError("Invalid username or password");
// // // // //     }

// // // // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // // // //     // logging in freely. platform_admin has tenantId: null and skips
// // // // //     // this entirely - there's no tenant to check for them.
// // // // //     let tenantFeatureInfo: {
// // // // //       isInternal: boolean;
// // // // //       planFeatures: string[];
// // // // //     } | null = null;
// // // // //     if (user.tenantId) {
// // // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // // //       if (!tenant || tenant.status !== "active") {
// // // // //         throw new ForbiddenError(
// // // // //           "Your company's account is currently suspended. Contact support to restore access.",
// // // // //         );
// // // // //       }
// // // // //       // NEW - resolved once here (reusing the same tenant row already
// // // // //       // fetched for the suspension check above) and returned to the
// // // // //       // frontend, so it knows which features this tenant's plan
// // // // //       // actually includes without a separate round-trip.
// // // // //       const plan = await Plan.findByPk(tenant.plan);
// // // // //       tenantFeatureInfo = {
// // // // //         isInternal: tenant.isInternal,
// // // // //         planFeatures: plan?.features ?? [],
// // // // //       };
// // // // //     }

// // // // //     const role = (user as any).Role;
// // // // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // // // //     const token = signAuthToken({
// // // // //       sub: user.id,
// // // // //       tenantId: user.tenantId,
// // // // //       role: role.name,
// // // // //       scopeLevel: role.scopeLevel,
// // // // //       locationIds,
// // // // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // // // //     });

// // // // //     // NEW - records this login for the audit trail (Login/Logout
// // // // //     // Activity Log). Placed here, after every validation above has
// // // // //     // already succeeded, so a failed attempt (wrong password,
// // // // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // // // //     // forget by design (loginLogService.record() never throws) - a
// // // // //     // logging hiccup must never block a real login.
// // // // //     loginLogService.record({
// // // // //       userId: user.id,
// // // // //       tenantId: user.tenantId,
// // // // //       roleName: role.name,
// // // // //       action: "login",
// // // // //       ipAddress,
// // // // //       userAgent,
// // // // //     });

// // // // //     return {
// // // // //       token,
// // // // //       user: {
// // // // //         id: user.id,
// // // // //         name: user.name,
// // // // //         username: user.username,
// // // // //         role: role.name,
// // // // //         tenantId: user.tenantId,
// // // // //         locationIds,
// // // // //         kioskLocked: user.kioskLocked, // NEW
// // // // //         // NEW - lets the frontend gate nav/UI without a separate
// // // // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // // // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // // // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // // // //       },
// // // // //     };
// // // // //   }

// // // // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // // // //   // logged-in user's current profile using only the token, no separate
// // // // //   // username/password needed.
// // // // //   async getCurrentUser(userId: string) {
// // // // //     const user = await userRepository.findByIdWithRole(userId);
// // // // //     if (!user || !user.isActive) {
// // // // //       throw new NotFoundError("User not found");
// // // // //     }

// // // // //     const role = (user as any).Role;

// // // // //     let isInternal = false;
// // // // //     let planFeatures: string[] = [];
// // // // //     if (user.tenantId) {
// // // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // // //       if (tenant) {
// // // // //         isInternal = tenant.isInternal;
// // // // //         const plan = await Plan.findByPk(tenant.plan);
// // // // //         planFeatures = plan?.features ?? [];
// // // // //       }
// // // // //     }

// // // // //     return {
// // // // //       id: user.id,
// // // // //       name: user.name,
// // // // //       username: user.username,
// // // // //       role: role.name,
// // // // //       tenantId: user.tenantId,
// // // // //       is_internal: isInternal,
// // // // //       plan_features: planFeatures,
// // // // //       kioskLocked: user.kioskLocked, // NEW
// // // // //     };
// // // // //   }

// // // // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // // // //   // that to actually change, rather than being a suggestion nobody acts on.
// // // // //   async changePassword(
// // // // //     userId: string,
// // // // //     oldPassword: string,
// // // // //     newPassword: string,
// // // // //   ): Promise<void> {
// // // // //     const user = await userRepository.findById(userId);
// // // // //     if (!user) {
// // // // //       throw new NotFoundError("User not found");
// // // // //     }

// // // // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // // // //     if (!matches) {
// // // // //       throw new BadRequestError("Current password is incorrect");
// // // // //     }

// // // // //     if (newPassword.length < 8) {
// // // // //       throw new BadRequestError("New password must be at least 8 characters");
// // // // //     }

// // // // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // // // //     await user.save();
// // // // //   }

// // // // //   // Issues a fresh token from a still-valid one, without re-asking for
// // // // //   // username/password - lets a frontend silently extend a session.
// // // // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // // // //     let payload: AuthTokenPayload;
// // // // //     try {
// // // // //       payload = verifyAuthToken(oldToken);
// // // // //     } catch {
// // // // //       throw new UnauthorizedError("Invalid or expired token");
// // // // //     }

// // // // //     const token = signAuthToken({
// // // // //       sub: payload.sub,
// // // // //       tenantId: payload.tenantId,
// // // // //       role: payload.role,
// // // // //       scopeLevel: payload.scopeLevel,
// // // // //       locationIds: payload.locationIds,
// // // // //     });

// // // // //     return { token };
// // // // //   }

// // // // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // // // //   // stateless (no server-side session to invalidate), so this doesn't
// // // // //   // technically "log the user out" - the frontend discards its own
// // // // //   // token regardless of what happens here. What this genuinely does
// // // // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // // // //   // Log shows a complete login+logout picture instead of logins only.
// // // // //   async logout(
// // // // //     userId: string,
// // // // //     tenantId: string | null,
// // // // //     roleName: string,
// // // // //     ipAddress: string | null,
// // // // //     userAgent: string | null,
// // // // //   ): Promise<void> {
// // // // //     await loginLogService.record({
// // // // //       userId,
// // // // //       tenantId,
// // // // //       roleName,
// // // // //       action: "logout",
// // // // //       ipAddress,
// // // // //       userAgent,
// // // // //     });
// // // // //   }

// // // // //   private async resolveLocationIds(
// // // // //     userId: string,
// // // // //     scopeLevel: string,
// // // // //   ): Promise<string[]> {
// // // // //     if (scopeLevel === "location") {
// // // // //       return userRepository.getLocationIds(userId);
// // // // //     }
// // // // //     return [];
// // // // //   }
// // // // // }

// // // // // export default new AuthService();

// // // // import bcrypt from "bcryptjs";
// // // // import { userRepository } from "../repositories/user.repository";
// // // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // // import {
// // // //   UnauthorizedError,
// // // //   NotFoundError,
// // // //   BadRequestError,
// // // //   ForbiddenError,
// // // //   TooManyRequestsError,
// // // // } from "../utils/errors/app.error";
// // // // import Tenant from "../db/models/tenant";
// // // // import Plan from "../db/models/plan";
// // // // import User from "../db/models/user";
// // // // import loginLogService from "./loginLog.service";
// // // // import userSessionService from "./userSession.service";
// // // // import {
// // // //   getRoleDefinition,
// // // //   isRoleAvailableForTenant,
// // // //   isRoleEnabled,
// // // // } from "../constants/roles.registry";

// // // // interface AuthResult {
// // // //   token: string;
// // // //   user: {
// // // //     id: string;
// // // //     name: string;
// // // //     username: string;
// // // //     role: string;
// // // //     tenantId: string | null;
// // // //     locationIds: string[];
// // // //     is_internal: boolean;
// // // //     plan_features: string[];
// // // //     kioskLocked: boolean;
// // // //   };
// // // // }

// // // // // Phase 1A - temporary lockout after repeated wrong passwords.
// // // // // 5 wrong passwords in a row -> that account cannot sign in for 15 minutes.
// // // // // A correct password resets the counter. Tunable without a code change.
// // // // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // // // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;

// // // // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // // // password" take about the same time and can't be told apart by timing.
// // // // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // // // const SUSPENDED_MESSAGE =
// // // //   "Your company's account is currently suspended. Contact support to restore access.";

// // // // class AuthService {
// // // //   async login(
// // // //     username: string,
// // // //     password: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<AuthResult> {
// // // //     const user = await userRepository.findByUsernameWithRole(username);
// // // //     if (!user) {
// // // //       // Same error for "no such user" and "wrong password" on purpose -
// // // //       // never reveal which one it was, that leaks which usernames exist.
// // // //       await bcrypt.compare(password, DUMMY_HASH);
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     const role = (user as any).Role;
// // // //     const logFail = (reason: string) =>
// // // //       loginLogService.record({
// // // //         userId: user.id,
// // // //         tenantId: user.tenantId,
// // // //         roleName: role.name,
// // // //         action: "login_failed",
// // // //         reason,
// // // //         ipAddress,
// // // //         userAgent,
// // // //       });

// // // //     // Locked: don't even look at the password while the lock is on, so a
// // // //     // guesser gets nothing from the lock window.
// // // //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// // // //       const minutes = Math.max(
// // // //         1,
// // // //         Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000),
// // // //       );
// // // //       logFail("locked");
// // // //       throw new TooManyRequestsError(
// // // //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// // // //       );
// // // //     }

// // // //     if (!user.isActive) {
// // // //       await bcrypt.compare(password, DUMMY_HASH);
// // // //       logFail("inactive");
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     const passwordMatches = await bcrypt.compare(password, user.passwordHash);
// // // //     if (!passwordMatches) {
// // // //       await this.registerFailedAttempt(user.id);
// // // //       logFail("wrong_password");
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     // Phase 1B - a role that is defined in the registry but not switched on
// // // //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// // // //     // for it was created by hand. Roles unknown to the registry keep the old
// // // //     // behaviour.
// // // //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// // // //       logFail("role_disabled");
// // // //       throw new ForbiddenError(
// // // //         "This account type is not enabled yet. Please contact support.",
// // // //       );
// // // //     }

// // // //     // The actual gap that let a suspended tenant's staff keep logging in
// // // //     // freely. platform_admin has tenantId: null and skips this entirely -
// // // //     // there's no tenant to check for them.
// // // //     let tenantFeatureInfo: {
// // // //       isInternal: boolean;
// // // //       planFeatures: string[];
// // // //     } | null = null;
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (!tenant || tenant.status !== "active") {
// // // //         logFail("tenant_suspended");
// // // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // // //       }
// // // //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// // // //         logFail("role_not_available");
// // // //         throw new ForbiddenError(
// // // //           "This account type is not available for your company. Please contact support.",
// // // //         );
// // // //       }
// // // //       // Resolved once here (reusing the same tenant row already fetched for
// // // //       // the suspension check above) and returned to the frontend, so it
// // // //       // knows which features this tenant's plan actually includes without a
// // // //       // separate round-trip.
// // // //       const plan = await Plan.findByPk(tenant.plan);
// // // //       tenantFeatureInfo = {
// // // //         isInternal: tenant.isInternal,
// // // //         planFeatures: plan?.features ?? [],
// // // //       };
// // // //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// // // //       // A tenant-only role row with no tenant attached: refuse.
// // // //       logFail("role_not_available");
// // // //       throw new ForbiddenError(
// // // //         "This account type is not available. Please contact support.",
// // // //       );
// // // //     }

// // // //     // Correct password: forget earlier wrong guesses.
// // // //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// // // //       await User.update(
// // // //         { failedLoginCount: 0, lockedUntil: null },
// // // //         { where: { id: user.id } },
// // // //       );
// // // //     }

// // // //     const payload = await this.buildTokenPayload(user, role);
// // // //     const token = signAuthToken(payload);

// // // //     // Records this login for the audit trail (Login/Logout Activity Log).
// // // //     // Placed here, after every validation above has already succeeded, so a
// // // //     // failed attempt is recorded as "login_failed", never as a "login".
// // // //     // Fire-and-forget by design (loginLogService.record() never throws) - a
// // // //     // logging hiccup must never block a real login.
// // // //     loginLogService.record({
// // // //       userId: user.id,
// // // //       tenantId: user.tenantId,
// // // //       roleName: role.name,
// // // //       action: "login",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });

// // // //     return {
// // // //       token,
// // // //       user: {
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: role.name,
// // // //         tenantId: user.tenantId,
// // // //         locationIds: payload.locationIds,
// // // //         kioskLocked: user.kioskLocked,
// // // //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// // // //         // null/empty for platform_admin (no tenant).
// // // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // // //       },
// // // //     };
// // // //   }

// // // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // // //   // logged-in user's current profile using only the token, no separate
// // // //   // username/password needed.
// // // //   async getCurrentUser(userId: string) {
// // // //     const user = await userRepository.findByIdWithRole(userId);
// // // //     if (!user || !user.isActive) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const role = (user as any).Role;

// // // //     let isInternal = false;
// // // //     let planFeatures: string[] = [];
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (tenant) {
// // // //         isInternal = tenant.isInternal;
// // // //         const plan = await Plan.findByPk(tenant.plan);
// // // //         planFeatures = plan?.features ?? [];
// // // //       }
// // // //     }

// // // //     return {
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: role.name,
// // // //       tenantId: user.tenantId,
// // // //       is_internal: isInternal,
// // // //       plan_features: planFeatures,
// // // //       kioskLocked: user.kioskLocked,
// // // //     };
// // // //   }

// // // //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// // // //   // actually change, rather than being a suggestion nobody acts on.
// // // //   //
// // // //   // Phase 1A - a new password ends every OLDER session of this user (their
// // // //   // token_version is bumped), so a stolen token stops working. The caller
// // // //   // gets a fresh token back so the screen they are on keeps working.
// // // //   async changePassword(
// // // //     userId: string,
// // // //     oldPassword: string,
// // // //     newPassword: string,
// // // //   ): Promise<{ token: string }> {
// // // //     const user = await userRepository.findByIdWithRole(userId);
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// // // //     if (!matches) {
// // // //       throw new BadRequestError("Current password is incorrect");
// // // //     }

// // // //     if (newPassword.length < 8) {
// // // //       throw new BadRequestError("New password must be at least 8 characters");
// // // //     }

// // // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // // //     await User.update(
// // // //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// // // //       { where: { id: userId } },
// // // //     );
// // // //     await userSessionService.revokeAllSessions(userId);

// // // //     const fresh = await userRepository.findByIdWithRole(userId);
// // // //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// // // //     return { token: signAuthToken(payload) };
// // // //   }

// // // //   // Issues a fresh token from a still-valid one, without re-asking for
// // // //   // username/password - lets a frontend silently extend a session.
// // // //   //
// // // //   // Phase 1A - the new token is built from the user's CURRENT database row,
// // // //   // not copied from the old token. So a refresh now (a) stops for a
// // // //   // deactivated user or a revoked session, (b) picks up a changed role or
// // // //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// // // //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// // // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // // //     let payload: AuthTokenPayload;
// // // //     try {
// // // //       payload = verifyAuthToken(oldToken);
// // // //     } catch {
// // // //       throw new UnauthorizedError("Invalid or expired token");
// // // //     }

// // // //     const user = await userRepository.findByIdWithRole(payload.sub);
// // // //     if (!user || !user.isActive) {
// // // //       throw new UnauthorizedError("Invalid or expired token");
// // // //     }
// // // //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// // // //       throw new UnauthorizedError(
// // // //         "Your session has ended. Please sign in again.",
// // // //       );
// // // //     }
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (!tenant || tenant.status !== "active") {
// // // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // // //       }
// // // //     }

// // // //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// // // //     return { token: signAuthToken(fresh) };
// // // //   }

// // // //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// // // //   // this doesn't technically "log the user out" - the frontend discards its
// // // //   // own token regardless of what happens here. What this genuinely does is
// // // //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// // // //   // complete login+logout picture instead of logins only.
// // // //   async logout(
// // // //     userId: string,
// // // //     tenantId: string | null,
// // // //     roleName: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<void> {
// // // //     await loginLogService.record({
// // // //       userId,
// // // //       tenantId,
// // // //       roleName,
// // // //       action: "logout",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });
// // // //   }

// // // //   // One wrong password: count it atomically, and lock the account once the
// // // //   // limit is reached.
// // // //   private async registerFailedAttempt(userId: string): Promise<void> {
// // // //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// // // //     const row = await User.findByPk(userId, {
// // // //       attributes: ["id", "failedLoginCount"],
// // // //     });
// // // //     if (row && row.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
// // // //       await User.update(
// // // //         {
// // // //           lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
// // // //           failedLoginCount: 0,
// // // //         },
// // // //         { where: { id: userId } },
// // // //       );
// // // //     }
// // // //   }

// // // //   // Single place that turns a user row into a JWT payload, used by login,
// // // //   // refresh and change-password so they can never drift apart.
// // // //   private async buildTokenPayload(
// // // //     user: User,
// // // //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// // // //   ): Promise<AuthTokenPayload> {
// // // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// // // //     return {
// // // //       sub: user.id,
// // // //       tenantId: user.tenantId,
// // // //       role: role.name,
// // // //       scopeLevel: role.scopeLevel,
// // // //       locationIds,
// // // //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// // // //       tv: user.tokenVersion ?? 0,
// // // //     };
// // // //   }

// // // //   private async resolveLocationIds(
// // // //     userId: string,
// // // //     scopeLevel: string,
// // // //   ): Promise<string[]> {
// // // //     if (scopeLevel === "location") {
// // // //       return userRepository.getLocationIds(userId);
// // // //     }
// // // //     return [];
// // // //   }
// // // // }

// // // // export default new AuthService();

// // // // import bcrypt from "bcryptjs";
// // // // import { userRepository } from "../repositories/user.repository";
// // // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // // import {
// // // //   UnauthorizedError,
// // // //   NotFoundError,
// // // //   BadRequestError,
// // // //   ForbiddenError,
// // // // } from "../utils/errors/app.error";
// // // // import Tenant from "../db/models/tenant";
// // // // import Plan from "../db/models/plan";
// // // // import loginLogService from "./loginLog.service";

// // // // interface AuthResult {
// // // //   token: string;
// // // //   user: {
// // // //     id: string;
// // // //     name: string;
// // // //     username: string;
// // // //     role: string;
// // // //     tenantId: string | null;
// // // //     locationIds: string[];
// // // //     is_internal: boolean;
// // // //     plan_features: string[];
// // // //     kioskLocked: boolean;
// // // //   };
// // // // }

// // // // class AuthService {
// // // //   async login(
// // // //     username: string,
// // // //     password: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<AuthResult> {
// // // //     const user = await userRepository.findByUsernameWithRole(username);
// // // //     if (!user || !user.isActive) {
// // // //       // Same error for "no such user" and "wrong password" on purpose -
// // // //       // never reveal which one it was, that leaks which usernames exist.
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // // //     if (!passwordMatches) {
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // // //     // logging in freely. platform_admin has tenantId: null and skips
// // // //     // this entirely - there's no tenant to check for them.
// // // //     let tenantFeatureInfo: {
// // // //       isInternal: boolean;
// // // //       planFeatures: string[];
// // // //     } | null = null;
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (!tenant || tenant.status !== "active") {
// // // //         throw new ForbiddenError(
// // // //           "Your company's account is currently suspended. Contact support to restore access.",
// // // //         );
// // // //       }
// // // //       // NEW - resolved once here (reusing the same tenant row already
// // // //       // fetched for the suspension check above) and returned to the
// // // //       // frontend, so it knows which features this tenant's plan
// // // //       // actually includes without a separate round-trip.
// // // //       const plan = await Plan.findByPk(tenant.plan);
// // // //       tenantFeatureInfo = {
// // // //         isInternal: tenant.isInternal,
// // // //         planFeatures: plan?.features ?? [],
// // // //       };
// // // //     }

// // // //     const role = (user as any).Role;
// // // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // // //     const token = signAuthToken({
// // // //       sub: user.id,
// // // //       tenantId: user.tenantId,
// // // //       role: role.name,
// // // //       scopeLevel: role.scopeLevel,
// // // //       locationIds,
// // // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // // //     });

// // // //     // NEW - records this login for the audit trail (Login/Logout
// // // //     // Activity Log). Placed here, after every validation above has
// // // //     // already succeeded, so a failed attempt (wrong password,
// // // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // // //     // forget by design (loginLogService.record() never throws) - a
// // // //     // logging hiccup must never block a real login.
// // // //     loginLogService.record({
// // // //       userId: user.id,
// // // //       tenantId: user.tenantId,
// // // //       roleName: role.name,
// // // //       action: "login",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });

// // // //     return {
// // // //       token,
// // // //       user: {
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: role.name,
// // // //         tenantId: user.tenantId,
// // // //         locationIds,
// // // //         kioskLocked: user.kioskLocked, // NEW
// // // //         // NEW - lets the frontend gate nav/UI without a separate
// // // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // // //       },
// // // //     };
// // // //   }

// // // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // // //   // logged-in user's current profile using only the token, no separate
// // // //   // username/password needed.
// // // //   async getCurrentUser(userId: string) {
// // // //     const user = await userRepository.findByIdWithRole(userId);
// // // //     if (!user || !user.isActive) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const role = (user as any).Role;

// // // //     let isInternal = false;
// // // //     let planFeatures: string[] = [];
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (tenant) {
// // // //         isInternal = tenant.isInternal;
// // // //         const plan = await Plan.findByPk(tenant.plan);
// // // //         planFeatures = plan?.features ?? [];
// // // //       }
// // // //     }

// // // //     return {
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: role.name,
// // // //       tenantId: user.tenantId,
// // // //       is_internal: isInternal,
// // // //       plan_features: planFeatures,
// // // //       kioskLocked: user.kioskLocked, // NEW
// // // //     };
// // // //   }

// // // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // // //   // that to actually change, rather than being a suggestion nobody acts on.
// // // //   async changePassword(
// // // //     userId: string,
// // // //     oldPassword: string,
// // // //     newPassword: string,
// // // //   ): Promise<void> {
// // // //     const user = await userRepository.findById(userId);
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // // //     if (!matches) {
// // // //       throw new BadRequestError("Current password is incorrect");
// // // //     }

// // // //     if (newPassword.length < 8) {
// // // //       throw new BadRequestError("New password must be at least 8 characters");
// // // //     }

// // // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // // //     await user.save();
// // // //   }

// // // //   // Issues a fresh token from a still-valid one, without re-asking for
// // // //   // username/password - lets a frontend silently extend a session.
// // // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // // //     let payload: AuthTokenPayload;
// // // //     try {
// // // //       payload = verifyAuthToken(oldToken);
// // // //     } catch {
// // // //       throw new UnauthorizedError("Invalid or expired token");
// // // //     }

// // // //     const token = signAuthToken({
// // // //       sub: payload.sub,
// // // //       tenantId: payload.tenantId,
// // // //       role: payload.role,
// // // //       scopeLevel: payload.scopeLevel,
// // // //       locationIds: payload.locationIds,
// // // //     });

// // // //     return { token };
// // // //   }

// // // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // // //   // stateless (no server-side session to invalidate), so this doesn't
// // // //   // technically "log the user out" - the frontend discards its own
// // // //   // token regardless of what happens here. What this genuinely does
// // // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // // //   // Log shows a complete login+logout picture instead of logins only.
// // // //   async logout(
// // // //     userId: string,
// // // //     tenantId: string | null,
// // // //     roleName: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<void> {
// // // //     await loginLogService.record({
// // // //       userId,
// // // //       tenantId,
// // // //       roleName,
// // // //       action: "logout",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });
// // // //   }

// // // //   private async resolveLocationIds(
// // // //     userId: string,
// // // //     scopeLevel: string,
// // // //   ): Promise<string[]> {
// // // //     if (scopeLevel === "location") {
// // // //       return userRepository.getLocationIds(userId);
// // // //     }
// // // //     return [];
// // // //   }
// // // // }

// // // // export default new AuthService();

// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // import {
// // //   UnauthorizedError,
// // //   NotFoundError,
// // //   BadRequestError,
// // //   ForbiddenError,
// // //   TooManyRequestsError,
// // // } from "../utils/errors/app.error";
// // // import Tenant from "../db/models/tenant";
// // // import Plan from "../db/models/plan";
// // // import User from "../db/models/user";
// // // import loginLogService from "./loginLog.service";
// // // import { splitLoginId } from "../utils/usernameRules";
// // // import userSessionService from "./userSession.service";
// // // import {
// // //   getRoleDefinition,
// // //   isRoleAvailableForTenant,
// // //   isRoleEnabled,
// // // } from "../constants/roles.registry";

// // // interface AuthResult {
// // //   token: string;
// // //   user: {
// // //     id: string;
// // //     name: string;
// // //     username: string;
// // //     role: string;
// // //     tenantId: string | null;
// // //     locationIds: string[];
// // //     is_internal: boolean;
// // //     plan_features: string[];
// // //     kioskLocked: boolean;
// // //     // NEW - the company's sign-in code (null for platform staff). The app can
// // //     // remember it so next time "ravi" is enough.
// // //     companyCode: string | null;
// // //   };
// // // }

// // // // Phase 1A - temporary lockout after repeated wrong passwords.
// // // // 5 wrong passwords in a row -> that account cannot sign in for 15 minutes.
// // // // A correct password resets the counter. Tunable without a code change.
// // // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;

// // // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // // password" take about the same time and can't be told apart by timing.
// // // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // // // When the sign-in has no company code and several companies share the
// // // // username, we tell them apart by password - but only up to this many
// // // // accounts. Above it the user is asked for the company code instead.
// // // const MAX_SHARED_USERNAME_CHECK = 5;

// // // const SUSPENDED_MESSAGE =
// // //   "Your company's account is currently suspended. Contact support to restore access.";

// // // class AuthService {
// // //   async login(
// // //     username: string,
// // //     password: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //     // NEW - both optional. Old clients send neither and behave exactly as
// // //     // before. `tenant` = company code (slug); `scope: "platform"` = platform
// // //     // staff sign-in.
// // //     opts: { tenant?: string; scope?: "platform" } = {},
// // //   ): Promise<AuthResult> {
// // //     const user = await this.resolveLoginUser(username, password, opts);
// // //     if (!user) {
// // //       // Same error for "no such user" and "wrong password" on purpose -
// // //       // never reveal which one it was, that leaks which usernames exist.
// // //       await bcrypt.compare(password, DUMMY_HASH);
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const role = (user as any).Role;
// // //     const logFail = (reason: string) =>
// // //       loginLogService.record({
// // //         userId: user.id,
// // //         tenantId: user.tenantId,
// // //         roleName: role.name,
// // //         action: "login_failed",
// // //         reason,
// // //         ipAddress,
// // //         userAgent,
// // //       });

// // //     // Locked: don't even look at the password while the lock is on, so a
// // //     // guesser gets nothing from the lock window.
// // //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// // //       const minutes = Math.max(
// // //         1,
// // //         Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000),
// // //       );
// // //       logFail("locked");
// // //       throw new TooManyRequestsError(
// // //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// // //       );
// // //     }

// // //     if (!user.isActive) {
// // //       await bcrypt.compare(password, DUMMY_HASH);
// // //       logFail("inactive");
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const passwordMatches = await bcrypt.compare(password, user.passwordHash);
// // //     if (!passwordMatches) {
// // //       await this.registerFailedAttempt(user.id);
// // //       logFail("wrong_password");
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     // Phase 1B - a role that is defined in the registry but not switched on
// // //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// // //     // for it was created by hand. Roles unknown to the registry keep the old
// // //     // behaviour.
// // //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// // //       logFail("role_disabled");
// // //       throw new ForbiddenError(
// // //         "This account type is not enabled yet. Please contact support.",
// // //       );
// // //     }

// // //     // The actual gap that let a suspended tenant's staff keep logging in
// // //     // freely. platform_admin has tenantId: null and skips this entirely -
// // //     // there's no tenant to check for them.
// // //     let tenantFeatureInfo: {
// // //       isInternal: boolean;
// // //       planFeatures: string[];
// // //       slug: string;
// // //     } | null = null;
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         logFail("tenant_suspended");
// // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // //       }
// // //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// // //         logFail("role_not_available");
// // //         throw new ForbiddenError(
// // //           "This account type is not available for your company. Please contact support.",
// // //         );
// // //       }
// // //       // Resolved once here (reusing the same tenant row already fetched for
// // //       // the suspension check above) and returned to the frontend, so it
// // //       // knows which features this tenant's plan actually includes without a
// // //       // separate round-trip.
// // //       const plan = await Plan.findByPk(tenant.plan);
// // //       tenantFeatureInfo = {
// // //         isInternal: tenant.isInternal,
// // //         planFeatures: plan?.features ?? [],
// // //         slug: tenant.slug,
// // //       };
// // //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// // //       // A tenant-only role row with no tenant attached: refuse.
// // //       logFail("role_not_available");
// // //       throw new ForbiddenError(
// // //         "This account type is not available. Please contact support.",
// // //       );
// // //     }

// // //     // Correct password: forget earlier wrong guesses.
// // //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// // //       await User.update(
// // //         { failedLoginCount: 0, lockedUntil: null },
// // //         { where: { id: user.id } },
// // //       );
// // //     }

// // //     const payload = await this.buildTokenPayload(user, role);
// // //     const token = signAuthToken(payload);

// // //     // Records this login for the audit trail (Login/Logout Activity Log).
// // //     // Placed here, after every validation above has already succeeded, so a
// // //     // failed attempt is recorded as "login_failed", never as a "login".
// // //     // Fire-and-forget by design (loginLogService.record() never throws) - a
// // //     // logging hiccup must never block a real login.
// // //     loginLogService.record({
// // //       userId: user.id,
// // //       tenantId: user.tenantId,
// // //       roleName: role.name,
// // //       action: "login",
// // //       ipAddress,
// // //       userAgent,
// // //     });

// // //     return {
// // //       token,
// // //       user: {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         tenantId: user.tenantId,
// // //         locationIds: payload.locationIds,
// // //         kioskLocked: user.kioskLocked,
// // //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// // //         // null/empty for platform_admin (no tenant).
// // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // //         companyCode: tenantFeatureInfo?.slug ?? null,
// // //       },
// // //     };
// // //   }

// // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // //   // logged-in user's current profile using only the token, no separate
// // //   // username/password needed.
// // //   async getCurrentUser(userId: string) {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user || !user.isActive) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const role = (user as any).Role;

// // //     let isInternal = false;
// // //     let planFeatures: string[] = [];
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (tenant) {
// // //         isInternal = tenant.isInternal;
// // //         const plan = await Plan.findByPk(tenant.plan);
// // //         planFeatures = plan?.features ?? [];
// // //       }
// // //     }

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       tenantId: user.tenantId,
// // //       is_internal: isInternal,
// // //       plan_features: planFeatures,
// // //       kioskLocked: user.kioskLocked,
// // //     };
// // //   }

// // //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// // //   // actually change, rather than being a suggestion nobody acts on.
// // //   //
// // //   // Phase 1A - a new password ends every OLDER session of this user (their
// // //   // token_version is bumped), so a stolen token stops working. The caller
// // //   // gets a fresh token back so the screen they are on keeps working.
// // //   async changePassword(
// // //     userId: string,
// // //     oldPassword: string,
// // //     newPassword: string,
// // //   ): Promise<{ token: string }> {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// // //     if (!matches) {
// // //       throw new BadRequestError("Current password is incorrect");
// // //     }

// // //     if (newPassword.length < 8) {
// // //       throw new BadRequestError("New password must be at least 8 characters");
// // //     }

// // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // //     await User.update(
// // //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// // //       { where: { id: userId } },
// // //     );
// // //     await userSessionService.revokeAllSessions(userId);

// // //     const fresh = await userRepository.findByIdWithRole(userId);
// // //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// // //     return { token: signAuthToken(payload) };
// // //   }

// // //   // Issues a fresh token from a still-valid one, without re-asking for
// // //   // username/password - lets a frontend silently extend a session.
// // //   //
// // //   // Phase 1A - the new token is built from the user's CURRENT database row,
// // //   // not copied from the old token. So a refresh now (a) stops for a
// // //   // deactivated user or a revoked session, (b) picks up a changed role or
// // //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// // //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // //     let payload: AuthTokenPayload;
// // //     try {
// // //       payload = verifyAuthToken(oldToken);
// // //     } catch {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }

// // //     const user = await userRepository.findByIdWithRole(payload.sub);
// // //     if (!user || !user.isActive) {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }
// // //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// // //       throw new UnauthorizedError(
// // //         "Your session has ended. Please sign in again.",
// // //       );
// // //     }
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // //       }
// // //     }

// // //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// // //     return { token: signAuthToken(fresh) };
// // //   }

// // //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// // //   // this doesn't technically "log the user out" - the frontend discards its
// // //   // own token regardless of what happens here. What this genuinely does is
// // //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// // //   // complete login+logout picture instead of logins only.
// // //   async logout(
// // //     userId: string,
// // //     tenantId: string | null,
// // //     roleName: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<void> {
// // //     await loginLogService.record({
// // //       userId,
// // //       tenantId,
// // //       roleName,
// // //       action: "logout",
// // //       ipAddress,
// // //       userAgent,
// // //     });
// // //   }

// // //   // NEW - picks WHICH account a sign-in is for.
// // //   //   * company code given   -> only that company's user
// // //   //   * scope "platform"     -> only platform staff
// // //   //   * neither (old clients)-> every account with this username
// // //   // Zero or one candidate is returned as-is, so the sign-in that follows is
// // //   // identical to before. Only when several companies share the username do we
// // //   // use the password to tell them apart: exactly one match signs in, several
// // //   // matches ask for the company code, none behaves like a wrong password (and
// // //   // is counted against every candidate, like any wrong password). Locked
// // //   // accounts are never password-checked, so a lockout can't be used to probe
// // //   // passwords.
// // //   private async resolveLoginUser(
// // //     username: string,
// // //     password: string,
// // //     opts: { tenant?: string; scope?: "platform" },
// // //   ): Promise<User | null> {
// // //     let candidates: User[];
// // //     if (opts.scope === "platform") {
// // //       const u = await userRepository.findByUsernameInScope(username, null);
// // //       candidates = u ? [u] : [];
// // //     } else if (opts.tenant) {
// // //       const tenant = await Tenant.findOne({ where: { slug: opts.tenant } });
// // //       let u = tenant
// // //         ? await userRepository.findByUsernameInScope(username, tenant.id)
// // //         : null;
// // //       // "ravi@gameon" together with company code "gameon" is the same thing.
// // //       if (!u && tenant) {
// // //         const split = splitLoginId(username);
// // //         if (split && split.company === tenant.slug.toLowerCase()) {
// // //           u = await userRepository.findByUsernameInScope(
// // //             split.local,
// // //             tenant.id,
// // //           );
// // //         }
// // //       }
// // //       candidates = u ? [u] : [];
// // //     } else {
// // //       // One more than the limit, so "too many" can be told from "exactly the
// // //       // limit".
// // //       candidates = await userRepository.findAllByUsernameWithRole(
// // //         username,
// // //         MAX_SHARED_USERNAME_CHECK + 1,
// // //       );
// // //       // Nobody has exactly this username: read it as a Login ID
// // //       // ("ravi@gameon" = user "ravi" of company "gameon"). A stored username
// // //       // that really contains an @ (an email) is always tried first above.
// // //       if (candidates.length === 0) {
// // //         const split = splitLoginId(username);
// // //         if (split) {
// // //           const t = await Tenant.findOne({ where: { slug: split.company } });
// // //           const u = t
// // //             ? await userRepository.findByUsernameInScope(split.local, t.id)
// // //             : null;
// // //           if (u) candidates = [u];
// // //         }
// // //       }
// // //     }

// // //     if (candidates.length <= 1) return candidates[0] ?? null;
// // //     // A very common username ("admin") shared by many companies: don't try
// // //     // every password (slow, and a wrong guess would be counted against
// // //     // strangers) - just ask for the company code.
// // //     if (candidates.length > MAX_SHARED_USERNAME_CHECK) {
// // //       throw new BadRequestError(
// // //         "More than one account uses this username. Enter your company code to sign in.",
// // //       );
// // //     }

// // //     const now = Date.now();
// // //     const isLocked = (c: User) =>
// // //       !!c.lockedUntil && c.lockedUntil.getTime() > now;
// // //     const usable = candidates.filter((c) => c.isActive && !isLocked(c));

// // //     const matches: User[] = [];
// // //     for (const c of usable) {
// // //       if (await bcrypt.compare(password, c.passwordHash)) matches.push(c);
// // //     }
// // //     if (matches.length === 1) return matches[0];
// // //     if (matches.length > 1) {
// // //       throw new BadRequestError(
// // //         "More than one account uses this username. Enter your company code to sign in.",
// // //       );
// // //     }

// // //     const locked = candidates.filter(isLocked);
// // //     if (locked.length > 0) {
// // //       const until = Math.max(...locked.map((c) => c.lockedUntil!.getTime()));
// // //       const minutes = Math.max(1, Math.ceil((until - now) / 60_000));
// // //       throw new TooManyRequestsError(
// // //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// // //       );
// // //     }
// // //     for (const c of usable) await this.registerFailedAttempt(c.id);
// // //     return null;
// // //   }

// // //   // One wrong password: count it atomically, and lock the account once the
// // //   // limit is reached.
// // //   private async registerFailedAttempt(userId: string): Promise<void> {
// // //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// // //     const row = await User.findByPk(userId, {
// // //       attributes: ["id", "failedLoginCount"],
// // //     });
// // //     if (row && row.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
// // //       await User.update(
// // //         {
// // //           lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
// // //           failedLoginCount: 0,
// // //         },
// // //         { where: { id: userId } },
// // //       );
// // //     }
// // //   }

// // //   // Single place that turns a user row into a JWT payload, used by login,
// // //   // refresh and change-password so they can never drift apart.
// // //   private async buildTokenPayload(
// // //     user: User,
// // //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// // //   ): Promise<AuthTokenPayload> {
// // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// // //     return {
// // //       sub: user.id,
// // //       tenantId: user.tenantId,
// // //       role: role.name,
// // //       scopeLevel: role.scopeLevel,
// // //       locationIds,
// // //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// // //       tv: user.tokenVersion ?? 0,
// // //     };
// // //   }

// // //   private async resolveLocationIds(
// // //     userId: string,
// // //     scopeLevel: string,
// // //   ): Promise<string[]> {
// // //     if (scopeLevel === "location") {
// // //       return userRepository.getLocationIds(userId);
// // //     }
// // //     return [];
// // //   }
// // // }

// // // export default new AuthService();

// // // // import bcrypt from "bcryptjs";
// // // // import { userRepository } from "../repositories/user.repository";
// // // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // // import {
// // // //   UnauthorizedError,
// // // //   NotFoundError,
// // // //   BadRequestError,
// // // //   ForbiddenError,
// // // // } from "../utils/errors/app.error";
// // // // import Tenant from "../db/models/tenant";
// // // // import Plan from "../db/models/plan";
// // // // import loginLogService from "./loginLog.service";

// // // // interface AuthResult {
// // // //   token: string;
// // // //   user: {
// // // //     id: string;
// // // //     name: string;
// // // //     username: string;
// // // //     role: string;
// // // //     tenantId: string | null;
// // // //     locationIds: string[];
// // // //     is_internal: boolean;
// // // //     plan_features: string[];
// // // //     kioskLocked: boolean;
// // // //   };
// // // // }

// // // // class AuthService {
// // // //   async login(
// // // //     username: string,
// // // //     password: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<AuthResult> {
// // // //     const user = await userRepository.findByUsernameWithRole(username);
// // // //     if (!user || !user.isActive) {
// // // //       // Same error for "no such user" and "wrong password" on purpose -
// // // //       // never reveal which one it was, that leaks which usernames exist.
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // // //     if (!passwordMatches) {
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // // //     // logging in freely. platform_admin has tenantId: null and skips
// // // //     // this entirely - there's no tenant to check for them.
// // // //     let tenantFeatureInfo: {
// // // //       isInternal: boolean;
// // // //       planFeatures: string[];
// // // //     } | null = null;
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (!tenant || tenant.status !== "active") {
// // // //         throw new ForbiddenError(
// // // //           "Your company's account is currently suspended. Contact support to restore access.",
// // // //         );
// // // //       }
// // // //       // NEW - resolved once here (reusing the same tenant row already
// // // //       // fetched for the suspension check above) and returned to the
// // // //       // frontend, so it knows which features this tenant's plan
// // // //       // actually includes without a separate round-trip.
// // // //       const plan = await Plan.findByPk(tenant.plan);
// // // //       tenantFeatureInfo = {
// // // //         isInternal: tenant.isInternal,
// // // //         planFeatures: plan?.features ?? [],
// // // //       };
// // // //     }

// // // //     const role = (user as any).Role;
// // // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // // //     const token = signAuthToken({
// // // //       sub: user.id,
// // // //       tenantId: user.tenantId,
// // // //       role: role.name,
// // // //       scopeLevel: role.scopeLevel,
// // // //       locationIds,
// // // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // // //     });

// // // //     // NEW - records this login for the audit trail (Login/Logout
// // // //     // Activity Log). Placed here, after every validation above has
// // // //     // already succeeded, so a failed attempt (wrong password,
// // // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // // //     // forget by design (loginLogService.record() never throws) - a
// // // //     // logging hiccup must never block a real login.
// // // //     loginLogService.record({
// // // //       userId: user.id,
// // // //       tenantId: user.tenantId,
// // // //       roleName: role.name,
// // // //       action: "login",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });

// // // //     return {
// // // //       token,
// // // //       user: {
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: role.name,
// // // //         tenantId: user.tenantId,
// // // //         locationIds,
// // // //         kioskLocked: user.kioskLocked, // NEW
// // // //         // NEW - lets the frontend gate nav/UI without a separate
// // // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // // //       },
// // // //     };
// // // //   }

// // // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // // //   // logged-in user's current profile using only the token, no separate
// // // //   // username/password needed.
// // // //   async getCurrentUser(userId: string) {
// // // //     const user = await userRepository.findByIdWithRole(userId);
// // // //     if (!user || !user.isActive) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const role = (user as any).Role;

// // // //     let isInternal = false;
// // // //     let planFeatures: string[] = [];
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (tenant) {
// // // //         isInternal = tenant.isInternal;
// // // //         const plan = await Plan.findByPk(tenant.plan);
// // // //         planFeatures = plan?.features ?? [];
// // // //       }
// // // //     }

// // // //     return {
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: role.name,
// // // //       tenantId: user.tenantId,
// // // //       is_internal: isInternal,
// // // //       plan_features: planFeatures,
// // // //       kioskLocked: user.kioskLocked, // NEW
// // // //     };
// // // //   }

// // // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // // //   // that to actually change, rather than being a suggestion nobody acts on.
// // // //   async changePassword(
// // // //     userId: string,
// // // //     oldPassword: string,
// // // //     newPassword: string,
// // // //   ): Promise<void> {
// // // //     const user = await userRepository.findById(userId);
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // // //     if (!matches) {
// // // //       throw new BadRequestError("Current password is incorrect");
// // // //     }

// // // //     if (newPassword.length < 8) {
// // // //       throw new BadRequestError("New password must be at least 8 characters");
// // // //     }

// // // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // // //     await user.save();
// // // //   }

// // // //   // Issues a fresh token from a still-valid one, without re-asking for
// // // //   // username/password - lets a frontend silently extend a session.
// // // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // // //     let payload: AuthTokenPayload;
// // // //     try {
// // // //       payload = verifyAuthToken(oldToken);
// // // //     } catch {
// // // //       throw new UnauthorizedError("Invalid or expired token");
// // // //     }

// // // //     const token = signAuthToken({
// // // //       sub: payload.sub,
// // // //       tenantId: payload.tenantId,
// // // //       role: payload.role,
// // // //       scopeLevel: payload.scopeLevel,
// // // //       locationIds: payload.locationIds,
// // // //     });

// // // //     return { token };
// // // //   }

// // // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // // //   // stateless (no server-side session to invalidate), so this doesn't
// // // //   // technically "log the user out" - the frontend discards its own
// // // //   // token regardless of what happens here. What this genuinely does
// // // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // // //   // Log shows a complete login+logout picture instead of logins only.
// // // //   async logout(
// // // //     userId: string,
// // // //     tenantId: string | null,
// // // //     roleName: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<void> {
// // // //     await loginLogService.record({
// // // //       userId,
// // // //       tenantId,
// // // //       roleName,
// // // //       action: "logout",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });
// // // //   }

// // // //   private async resolveLocationIds(
// // // //     userId: string,
// // // //     scopeLevel: string,
// // // //   ): Promise<string[]> {
// // // //     if (scopeLevel === "location") {
// // // //       return userRepository.getLocationIds(userId);
// // // //     }
// // // //     return [];
// // // //   }
// // // // }

// // // // export default new AuthService();

// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // import {
// // //   UnauthorizedError,
// // //   NotFoundError,
// // //   BadRequestError,
// // //   ForbiddenError,
// // //   TooManyRequestsError,
// // // } from "../utils/errors/app.error";
// // // import Tenant from "../db/models/tenant";
// // // import Plan from "../db/models/plan";
// // // import User from "../db/models/user";
// // // import loginLogService from "./loginLog.service";
// // // import userSessionService from "./userSession.service";
// // // import {
// // //   getRoleDefinition,
// // //   isRoleAvailableForTenant,
// // //   isRoleEnabled,
// // // } from "../constants/roles.registry";

// // // interface AuthResult {
// // //   token: string;
// // //   user: {
// // //     id: string;
// // //     name: string;
// // //     username: string;
// // //     role: string;
// // //     tenantId: string | null;
// // //     locationIds: string[];
// // //     is_internal: boolean;
// // //     plan_features: string[];
// // //     kioskLocked: boolean;
// // //   };
// // // }

// // // // Phase 1A - temporary lockout after repeated wrong passwords.
// // // // 5 wrong passwords in a row -> that account cannot sign in for 15 minutes.
// // // // A correct password resets the counter. Tunable without a code change.
// // // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;

// // // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // // password" take about the same time and can't be told apart by timing.
// // // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // // const SUSPENDED_MESSAGE =
// // //   "Your company's account is currently suspended. Contact support to restore access.";

// // // class AuthService {
// // //   async login(
// // //     username: string,
// // //     password: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<AuthResult> {
// // //     const user = await userRepository.findByUsernameWithRole(username);
// // //     if (!user) {
// // //       // Same error for "no such user" and "wrong password" on purpose -
// // //       // never reveal which one it was, that leaks which usernames exist.
// // //       await bcrypt.compare(password, DUMMY_HASH);
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const role = (user as any).Role;
// // //     const logFail = (reason: string) =>
// // //       loginLogService.record({
// // //         userId: user.id,
// // //         tenantId: user.tenantId,
// // //         roleName: role.name,
// // //         action: "login_failed",
// // //         reason,
// // //         ipAddress,
// // //         userAgent,
// // //       });

// // //     // Locked: don't even look at the password while the lock is on, so a
// // //     // guesser gets nothing from the lock window.
// // //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// // //       const minutes = Math.max(
// // //         1,
// // //         Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000),
// // //       );
// // //       logFail("locked");
// // //       throw new TooManyRequestsError(
// // //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// // //       );
// // //     }

// // //     if (!user.isActive) {
// // //       await bcrypt.compare(password, DUMMY_HASH);
// // //       logFail("inactive");
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const passwordMatches = await bcrypt.compare(password, user.passwordHash);
// // //     if (!passwordMatches) {
// // //       await this.registerFailedAttempt(user.id);
// // //       logFail("wrong_password");
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     // Phase 1B - a role that is defined in the registry but not switched on
// // //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// // //     // for it was created by hand. Roles unknown to the registry keep the old
// // //     // behaviour.
// // //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// // //       logFail("role_disabled");
// // //       throw new ForbiddenError(
// // //         "This account type is not enabled yet. Please contact support.",
// // //       );
// // //     }

// // //     // The actual gap that let a suspended tenant's staff keep logging in
// // //     // freely. platform_admin has tenantId: null and skips this entirely -
// // //     // there's no tenant to check for them.
// // //     let tenantFeatureInfo: {
// // //       isInternal: boolean;
// // //       planFeatures: string[];
// // //     } | null = null;
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         logFail("tenant_suspended");
// // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // //       }
// // //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// // //         logFail("role_not_available");
// // //         throw new ForbiddenError(
// // //           "This account type is not available for your company. Please contact support.",
// // //         );
// // //       }
// // //       // Resolved once here (reusing the same tenant row already fetched for
// // //       // the suspension check above) and returned to the frontend, so it
// // //       // knows which features this tenant's plan actually includes without a
// // //       // separate round-trip.
// // //       const plan = await Plan.findByPk(tenant.plan);
// // //       tenantFeatureInfo = {
// // //         isInternal: tenant.isInternal,
// // //         planFeatures: plan?.features ?? [],
// // //       };
// // //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// // //       // A tenant-only role row with no tenant attached: refuse.
// // //       logFail("role_not_available");
// // //       throw new ForbiddenError(
// // //         "This account type is not available. Please contact support.",
// // //       );
// // //     }

// // //     // Correct password: forget earlier wrong guesses.
// // //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// // //       await User.update(
// // //         { failedLoginCount: 0, lockedUntil: null },
// // //         { where: { id: user.id } },
// // //       );
// // //     }

// // //     const payload = await this.buildTokenPayload(user, role);
// // //     const token = signAuthToken(payload);

// // //     // Records this login for the audit trail (Login/Logout Activity Log).
// // //     // Placed here, after every validation above has already succeeded, so a
// // //     // failed attempt is recorded as "login_failed", never as a "login".
// // //     // Fire-and-forget by design (loginLogService.record() never throws) - a
// // //     // logging hiccup must never block a real login.
// // //     loginLogService.record({
// // //       userId: user.id,
// // //       tenantId: user.tenantId,
// // //       roleName: role.name,
// // //       action: "login",
// // //       ipAddress,
// // //       userAgent,
// // //     });

// // //     return {
// // //       token,
// // //       user: {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         tenantId: user.tenantId,
// // //         locationIds: payload.locationIds,
// // //         kioskLocked: user.kioskLocked,
// // //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// // //         // null/empty for platform_admin (no tenant).
// // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // //       },
// // //     };
// // //   }

// // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // //   // logged-in user's current profile using only the token, no separate
// // //   // username/password needed.
// // //   async getCurrentUser(userId: string) {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user || !user.isActive) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const role = (user as any).Role;

// // //     let isInternal = false;
// // //     let planFeatures: string[] = [];
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (tenant) {
// // //         isInternal = tenant.isInternal;
// // //         const plan = await Plan.findByPk(tenant.plan);
// // //         planFeatures = plan?.features ?? [];
// // //       }
// // //     }

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       tenantId: user.tenantId,
// // //       is_internal: isInternal,
// // //       plan_features: planFeatures,
// // //       kioskLocked: user.kioskLocked,
// // //     };
// // //   }

// // //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// // //   // actually change, rather than being a suggestion nobody acts on.
// // //   //
// // //   // Phase 1A - a new password ends every OLDER session of this user (their
// // //   // token_version is bumped), so a stolen token stops working. The caller
// // //   // gets a fresh token back so the screen they are on keeps working.
// // //   async changePassword(
// // //     userId: string,
// // //     oldPassword: string,
// // //     newPassword: string,
// // //   ): Promise<{ token: string }> {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// // //     if (!matches) {
// // //       throw new BadRequestError("Current password is incorrect");
// // //     }

// // //     if (newPassword.length < 8) {
// // //       throw new BadRequestError("New password must be at least 8 characters");
// // //     }

// // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // //     await User.update(
// // //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// // //       { where: { id: userId } },
// // //     );
// // //     await userSessionService.revokeAllSessions(userId);

// // //     const fresh = await userRepository.findByIdWithRole(userId);
// // //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// // //     return { token: signAuthToken(payload) };
// // //   }

// // //   // Issues a fresh token from a still-valid one, without re-asking for
// // //   // username/password - lets a frontend silently extend a session.
// // //   //
// // //   // Phase 1A - the new token is built from the user's CURRENT database row,
// // //   // not copied from the old token. So a refresh now (a) stops for a
// // //   // deactivated user or a revoked session, (b) picks up a changed role or
// // //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// // //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // //     let payload: AuthTokenPayload;
// // //     try {
// // //       payload = verifyAuthToken(oldToken);
// // //     } catch {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }

// // //     const user = await userRepository.findByIdWithRole(payload.sub);
// // //     if (!user || !user.isActive) {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }
// // //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// // //       throw new UnauthorizedError(
// // //         "Your session has ended. Please sign in again.",
// // //       );
// // //     }
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // //       }
// // //     }

// // //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// // //     return { token: signAuthToken(fresh) };
// // //   }

// // //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// // //   // this doesn't technically "log the user out" - the frontend discards its
// // //   // own token regardless of what happens here. What this genuinely does is
// // //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// // //   // complete login+logout picture instead of logins only.
// // //   async logout(
// // //     userId: string,
// // //     tenantId: string | null,
// // //     roleName: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<void> {
// // //     await loginLogService.record({
// // //       userId,
// // //       tenantId,
// // //       roleName,
// // //       action: "logout",
// // //       ipAddress,
// // //       userAgent,
// // //     });
// // //   }

// // //   // One wrong password: count it atomically, and lock the account once the
// // //   // limit is reached.
// // //   private async registerFailedAttempt(userId: string): Promise<void> {
// // //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// // //     const row = await User.findByPk(userId, {
// // //       attributes: ["id", "failedLoginCount"],
// // //     });
// // //     if (row && row.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
// // //       await User.update(
// // //         {
// // //           lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
// // //           failedLoginCount: 0,
// // //         },
// // //         { where: { id: userId } },
// // //       );
// // //     }
// // //   }

// // //   // Single place that turns a user row into a JWT payload, used by login,
// // //   // refresh and change-password so they can never drift apart.
// // //   private async buildTokenPayload(
// // //     user: User,
// // //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// // //   ): Promise<AuthTokenPayload> {
// // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// // //     return {
// // //       sub: user.id,
// // //       tenantId: user.tenantId,
// // //       role: role.name,
// // //       scopeLevel: role.scopeLevel,
// // //       locationIds,
// // //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// // //       tv: user.tokenVersion ?? 0,
// // //     };
// // //   }

// // //   private async resolveLocationIds(
// // //     userId: string,
// // //     scopeLevel: string,
// // //   ): Promise<string[]> {
// // //     if (scopeLevel === "location") {
// // //       return userRepository.getLocationIds(userId);
// // //     }
// // //     return [];
// // //   }
// // // }

// // // export default new AuthService();

// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // import {
// // //   UnauthorizedError,
// // //   NotFoundError,
// // //   BadRequestError,
// // //   ForbiddenError,
// // // } from "../utils/errors/app.error";
// // // import Tenant from "../db/models/tenant";
// // // import Plan from "../db/models/plan";
// // // import loginLogService from "./loginLog.service";

// // // interface AuthResult {
// // //   token: string;
// // //   user: {
// // //     id: string;
// // //     name: string;
// // //     username: string;
// // //     role: string;
// // //     tenantId: string | null;
// // //     locationIds: string[];
// // //     is_internal: boolean;
// // //     plan_features: string[];
// // //     kioskLocked: boolean;
// // //   };
// // // }

// // // class AuthService {
// // //   async login(
// // //     username: string,
// // //     password: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<AuthResult> {
// // //     const user = await userRepository.findByUsernameWithRole(username);
// // //     if (!user || !user.isActive) {
// // //       // Same error for "no such user" and "wrong password" on purpose -
// // //       // never reveal which one it was, that leaks which usernames exist.
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // //     if (!passwordMatches) {
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // //     // logging in freely. platform_admin has tenantId: null and skips
// // //     // this entirely - there's no tenant to check for them.
// // //     let tenantFeatureInfo: {
// // //       isInternal: boolean;
// // //       planFeatures: string[];
// // //     } | null = null;
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         throw new ForbiddenError(
// // //           "Your company's account is currently suspended. Contact support to restore access.",
// // //         );
// // //       }
// // //       // NEW - resolved once here (reusing the same tenant row already
// // //       // fetched for the suspension check above) and returned to the
// // //       // frontend, so it knows which features this tenant's plan
// // //       // actually includes without a separate round-trip.
// // //       const plan = await Plan.findByPk(tenant.plan);
// // //       tenantFeatureInfo = {
// // //         isInternal: tenant.isInternal,
// // //         planFeatures: plan?.features ?? [],
// // //       };
// // //     }

// // //     const role = (user as any).Role;
// // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // //     const token = signAuthToken({
// // //       sub: user.id,
// // //       tenantId: user.tenantId,
// // //       role: role.name,
// // //       scopeLevel: role.scopeLevel,
// // //       locationIds,
// // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // //     });

// // //     // NEW - records this login for the audit trail (Login/Logout
// // //     // Activity Log). Placed here, after every validation above has
// // //     // already succeeded, so a failed attempt (wrong password,
// // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // //     // forget by design (loginLogService.record() never throws) - a
// // //     // logging hiccup must never block a real login.
// // //     loginLogService.record({
// // //       userId: user.id,
// // //       tenantId: user.tenantId,
// // //       roleName: role.name,
// // //       action: "login",
// // //       ipAddress,
// // //       userAgent,
// // //     });

// // //     return {
// // //       token,
// // //       user: {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         tenantId: user.tenantId,
// // //         locationIds,
// // //         kioskLocked: user.kioskLocked, // NEW
// // //         // NEW - lets the frontend gate nav/UI without a separate
// // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // //       },
// // //     };
// // //   }

// // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // //   // logged-in user's current profile using only the token, no separate
// // //   // username/password needed.
// // //   async getCurrentUser(userId: string) {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user || !user.isActive) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const role = (user as any).Role;

// // //     let isInternal = false;
// // //     let planFeatures: string[] = [];
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (tenant) {
// // //         isInternal = tenant.isInternal;
// // //         const plan = await Plan.findByPk(tenant.plan);
// // //         planFeatures = plan?.features ?? [];
// // //       }
// // //     }

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       tenantId: user.tenantId,
// // //       is_internal: isInternal,
// // //       plan_features: planFeatures,
// // //       kioskLocked: user.kioskLocked, // NEW
// // //     };
// // //   }

// // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // //   // that to actually change, rather than being a suggestion nobody acts on.
// // //   async changePassword(
// // //     userId: string,
// // //     oldPassword: string,
// // //     newPassword: string,
// // //   ): Promise<void> {
// // //     const user = await userRepository.findById(userId);
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // //     if (!matches) {
// // //       throw new BadRequestError("Current password is incorrect");
// // //     }

// // //     if (newPassword.length < 8) {
// // //       throw new BadRequestError("New password must be at least 8 characters");
// // //     }

// // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // //     await user.save();
// // //   }

// // //   // Issues a fresh token from a still-valid one, without re-asking for
// // //   // username/password - lets a frontend silently extend a session.
// // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // //     let payload: AuthTokenPayload;
// // //     try {
// // //       payload = verifyAuthToken(oldToken);
// // //     } catch {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }

// // //     const token = signAuthToken({
// // //       sub: payload.sub,
// // //       tenantId: payload.tenantId,
// // //       role: payload.role,
// // //       scopeLevel: payload.scopeLevel,
// // //       locationIds: payload.locationIds,
// // //     });

// // //     return { token };
// // //   }

// // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // //   // stateless (no server-side session to invalidate), so this doesn't
// // //   // technically "log the user out" - the frontend discards its own
// // //   // token regardless of what happens here. What this genuinely does
// // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // //   // Log shows a complete login+logout picture instead of logins only.
// // //   async logout(
// // //     userId: string,
// // //     tenantId: string | null,
// // //     roleName: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<void> {
// // //     await loginLogService.record({
// // //       userId,
// // //       tenantId,
// // //       roleName,
// // //       action: "logout",
// // //       ipAddress,
// // //       userAgent,
// // //     });
// // //   }

// // //   private async resolveLocationIds(
// // //     userId: string,
// // //     scopeLevel: string,
// // //   ): Promise<string[]> {
// // //     if (scopeLevel === "location") {
// // //       return userRepository.getLocationIds(userId);
// // //     }
// // //     return [];
// // //   }
// // // }

// // // export default new AuthService();

// // import bcrypt from "bcryptjs";
// // import { userRepository } from "../repositories/user.repository";
// // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // import {
// //   UnauthorizedError,
// //   NotFoundError,
// //   BadRequestError,
// //   ForbiddenError,
// //   TooManyRequestsError,
// // } from "../utils/errors/app.error";
// // import Tenant from "../db/models/tenant";
// // import Plan from "../db/models/plan";
// // import User from "../db/models/user";
// // import loginLogService from "./loginLog.service";
// // import { splitLoginId } from "../utils/usernameRules";
// // import userSessionService from "./userSession.service";
// // import {
// //   getRoleDefinition,
// //   isRoleAvailableForTenant,
// //   isRoleEnabled,
// // } from "../constants/roles.registry";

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
// //     // NEW - the company's sign-in code (null for platform staff). The app can
// //     // remember it so next time "ravi" is enough.
// //     companyCode: string | null;
// //   };
// // }

// // // Sign-in protection against password guessing (Phase 1A, strengthened).
// // //
// // // Wrong passwords are slowed down step by step instead of one hard lock, so a
// // // person who just mistyped waits seconds, while a guessing script is pushed
// // // down to a few guesses per hour:
// // //   fewer than LOGIN_MAX_FAILED_ATTEMPTS (5) wrong passwords -> no wait
// // //   the 5th wrong password   -> wait 30 seconds
// // //   then every further wrong -> the wait doubles: 1, 2, 4, 8 minutes ...
// // //   but never more than LOGIN_LOCK_MINUTES (15) minutes
// // //   LOGIN_HARD_LOCK_ATTEMPTS (20) wrong in a row -> LOGIN_HARD_LOCK_MINUTES (60)
// // // A correct password resets everything. The owner can still press Unlock.
// // // All values can be tuned with environment variables, no code change.
// // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;
// // const HARD_LOCK_ATTEMPTS = Number(process.env.LOGIN_HARD_LOCK_ATTEMPTS) || 20;
// // const HARD_LOCK_MINUTES = Number(process.env.LOGIN_HARD_LOCK_MINUTES) || 60;
// // const FIRST_LOCK_SECONDS = 30;

// // // How long to make the person wait after this many wrong passwords in a row.
// // // 0 = no wait yet.
// // function lockMsForFailures(failures: number): number {
// //   if (failures < MAX_FAILED_ATTEMPTS) return 0;
// //   if (failures >= HARD_LOCK_ATTEMPTS) return HARD_LOCK_MINUTES * 60_000;
// //   const step = failures - MAX_FAILED_ATTEMPTS; // 0, 1, 2 ...
// //   return Math.min(LOCK_MINUTES * 60_000, FIRST_LOCK_SECONDS * 1000 * 2 ** step);
// // }

// // function lockMessage(untilMs: number): string {
// //   const minutes = Math.max(1, Math.ceil((untilMs - Date.now()) / 60_000));
// //   return `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`;
// // }

// // // One answer for every kind of failure: unknown Login ID, wrong password,
// // // unknown company code, inactive account, shared Login ID with a wrong
// // // password. Same message, same status, about the same waiting time.
// // const INVALID_LOGIN_MESSAGE = "Invalid Login ID or password";

// // // Shown ONLY after the person typed a Login ID + password that are both
// // // correct for two or more companies (so we cannot know which one they mean).
// // // Anyone who sees it already knows a real password, so it tells a stranger
// // // nothing about which Login IDs exist. The wording is neutral on purpose.
// // const NEED_COMPANY_CODE_MESSAGE =
// //   "For your security, please enter your company code to continue.";

// // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // password" take about the same time and can't be told apart by timing.
// // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // // Login IDs that match no account (or that are shared by several companies
// // // and the password matched none of them) get the SAME wait-and-lock
// // // behaviour as real accounts. Without this, "Too many attempts" would show
// // // only for real accounts and give them away - and failures on a shared Login
// // // ID can never lock another company's real staff. Kept in memory, bounded,
// // // forgotten after an hour without a wrong attempt.
// // const GHOST_TTL_MS = 60 * 60_000;
// // const GHOST_MAX_ENTRIES = 5000;
// // const ghostAttempts = new Map<
// //   string,
// //   { count: number; lockedUntil: number; last: number }
// // >();

// // function ghostKey(
// //   username: string,
// //   opts: { tenant?: string; scope?: "platform" },
// // ): string {
// //   return `${opts.scope ?? ""}|${(opts.tenant ?? "").toLowerCase()}|${username.trim().toLowerCase()}`;
// // }
// // function ghostLockedUntil(key: string): number {
// //   const g = ghostAttempts.get(key);
// //   if (!g) return 0;
// //   if (Date.now() - g.last > GHOST_TTL_MS) {
// //     ghostAttempts.delete(key);
// //     return 0;
// //   }
// //   return g.lockedUntil > Date.now() ? g.lockedUntil : 0;
// // }
// // function ghostRegisterFailure(key: string): void {
// //   const now = Date.now();
// //   const g = ghostAttempts.get(key);
// //   const count = (g && now - g.last <= GHOST_TTL_MS ? g.count : 0) + 1;
// //   ghostAttempts.delete(key); // re-insert so the oldest entry is first
// //   ghostAttempts.set(key, {
// //     count,
// //     lockedUntil: now + lockMsForFailures(count),
// //     last: now,
// //   });
// //   while (ghostAttempts.size > GHOST_MAX_ENTRIES) {
// //     const oldest = ghostAttempts.keys().next().value;
// //     if (oldest === undefined) break;
// //     ghostAttempts.delete(oldest);
// //   }
// // }

// // // When several companies share a Login ID and no company code is given, the
// // // password is checked against at most this many of them.
// // const MAX_SHARED_USERNAME_CHECK = 10;

// // const SUSPENDED_MESSAGE =
// //   "Your company's account is currently suspended. Contact support to restore access.";

// // class AuthService {
// //   async login(
// //     username: string,
// //     password: string,
// //     ipAddress: string | null,
// //     userAgent: string | null,
// //     // NEW - both optional. Old clients send neither and behave exactly as
// //     // before. `tenant` = company code (slug); `scope: "platform"` = platform
// //     // staff sign-in.
// //     // `hint` = the company code remembered on this device. It only breaks a
// //     // tie when several companies share the Login ID; a wrong or stale hint is
// //     // ignored, it never makes a sign-in fail.
// //     opts: { tenant?: string; scope?: "platform"; hint?: string } = {},
// //   ): Promise<AuthResult> {
// //     const { user, passwordVerified, compareSpent } =
// //       await this.resolveLoginUser(username, password, opts);
// //     if (!user) {
// //       // No account matches. Behave EXACTLY like a real account would: same
// //       // wait/lock after repeated tries, same time spent, same message. Never
// //       // reveal which of these it was.
// //       const gKey = ghostKey(username, opts);
// //       const gLock = ghostLockedUntil(gKey);
// //       if (gLock) throw new TooManyRequestsError(lockMessage(gLock));
// //       if (!compareSpent) await bcrypt.compare(password, DUMMY_HASH);
// //       ghostRegisterFailure(gKey);
// //       throw new UnauthorizedError(INVALID_LOGIN_MESSAGE);
// //     }

// //     const role = (user as any).Role;
// //     const logFail = (reason: string) =>
// //       loginLogService.record({
// //         userId: user.id,
// //         tenantId: user.tenantId,
// //         roleName: role.name,
// //         action: "login_failed",
// //         reason,
// //         ipAddress,
// //         userAgent,
// //       });

// //     // Locked: don't even look at the password while the lock is on, so a
// //     // guesser gets nothing from the lock window.
// //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// //       logFail("locked");
// //       throw new TooManyRequestsError(lockMessage(user.lockedUntil.getTime()));
// //     }

// //     if (!user.isActive) {
// //       await bcrypt.compare(password, DUMMY_HASH);
// //       logFail("inactive");
// //       throw new UnauthorizedError(INVALID_LOGIN_MESSAGE);
// //     }

// //     // When several companies shared the Login ID the password was already
// //     // checked while finding the account - do not pay for bcrypt twice.
// //     const passwordMatches =
// //       passwordVerified || (await bcrypt.compare(password, user.passwordHash));
// //     if (!passwordMatches) {
// //       await this.registerFailedAttempt(user.id);
// //       logFail("wrong_password");
// //       throw new UnauthorizedError(INVALID_LOGIN_MESSAGE);
// //     }

// //     // Phase 1B - a role that is defined in the registry but not switched on
// //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// //     // for it was created by hand. Roles unknown to the registry keep the old
// //     // behaviour.
// //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// //       logFail("role_disabled");
// //       throw new ForbiddenError(
// //         "This account type is not enabled yet. Please contact support.",
// //       );
// //     }

// //     // The actual gap that let a suspended tenant's staff keep logging in
// //     // freely. platform_admin has tenantId: null and skips this entirely -
// //     // there's no tenant to check for them.
// //     let tenantFeatureInfo: {
// //       isInternal: boolean;
// //       planFeatures: string[];
// //       slug: string;
// //     } | null = null;
// //     if (user.tenantId) {
// //       const tenant = await Tenant.findByPk(user.tenantId);
// //       if (!tenant || tenant.status !== "active") {
// //         logFail("tenant_suspended");
// //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// //       }
// //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// //         logFail("role_not_available");
// //         throw new ForbiddenError(
// //           "This account type is not available for your company. Please contact support.",
// //         );
// //       }
// //       // Resolved once here (reusing the same tenant row already fetched for
// //       // the suspension check above) and returned to the frontend, so it
// //       // knows which features this tenant's plan actually includes without a
// //       // separate round-trip.
// //       const plan = await Plan.findByPk(tenant.plan);
// //       tenantFeatureInfo = {
// //         isInternal: tenant.isInternal,
// //         planFeatures: plan?.features ?? [],
// //         slug: tenant.slug,
// //       };
// //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// //       // A tenant-only role row with no tenant attached: refuse.
// //       logFail("role_not_available");
// //       throw new ForbiddenError(
// //         "This account type is not available. Please contact support.",
// //       );
// //     }

// //     // Correct password: forget earlier wrong guesses.
// //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// //       await User.update(
// //         { failedLoginCount: 0, lockedUntil: null },
// //         { where: { id: user.id } },
// //       );
// //     }

// //     const payload = await this.buildTokenPayload(user, role);
// //     const token = signAuthToken(payload);

// //     // Records this login for the audit trail (Login/Logout Activity Log).
// //     // Placed here, after every validation above has already succeeded, so a
// //     // failed attempt is recorded as "login_failed", never as a "login".
// //     // Fire-and-forget by design (loginLogService.record() never throws) - a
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
// //         locationIds: payload.locationIds,
// //         kioskLocked: user.kioskLocked,
// //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// //         // null/empty for platform_admin (no tenant).
// //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// //         companyCode: tenantFeatureInfo?.slug ?? null,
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
// //       kioskLocked: user.kioskLocked,
// //     };
// //   }

// //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// //   // actually change, rather than being a suggestion nobody acts on.
// //   //
// //   // Phase 1A - a new password ends every OLDER session of this user (their
// //   // token_version is bumped), so a stolen token stops working. The caller
// //   // gets a fresh token back so the screen they are on keeps working.
// //   async changePassword(
// //     userId: string,
// //     oldPassword: string,
// //     newPassword: string,
// //   ): Promise<{ token: string }> {
// //     const user = await userRepository.findByIdWithRole(userId);
// //     if (!user) {
// //       throw new NotFoundError("User not found");
// //     }

// //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// //     if (!matches) {
// //       throw new BadRequestError("Current password is incorrect");
// //     }

// //     if (newPassword.length < 8) {
// //       throw new BadRequestError("New password must be at least 8 characters");
// //     }

// //     const passwordHash = await bcrypt.hash(newPassword, 10);
// //     await User.update(
// //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// //       { where: { id: userId } },
// //     );
// //     await userSessionService.revokeAllSessions(userId);

// //     const fresh = await userRepository.findByIdWithRole(userId);
// //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// //     return { token: signAuthToken(payload) };
// //   }

// //   // Issues a fresh token from a still-valid one, without re-asking for
// //   // username/password - lets a frontend silently extend a session.
// //   //
// //   // Phase 1A - the new token is built from the user's CURRENT database row,
// //   // not copied from the old token. So a refresh now (a) stops for a
// //   // deactivated user or a revoked session, (b) picks up a changed role or
// //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// //     let payload: AuthTokenPayload;
// //     try {
// //       payload = verifyAuthToken(oldToken);
// //     } catch {
// //       throw new UnauthorizedError("Invalid or expired token");
// //     }

// //     const user = await userRepository.findByIdWithRole(payload.sub);
// //     if (!user || !user.isActive) {
// //       throw new UnauthorizedError("Invalid or expired token");
// //     }
// //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// //       throw new UnauthorizedError(
// //         "Your session has ended. Please sign in again.",
// //       );
// //     }
// //     if (user.tenantId) {
// //       const tenant = await Tenant.findByPk(user.tenantId);
// //       if (!tenant || tenant.status !== "active") {
// //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// //       }
// //     }

// //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// //     return { token: signAuthToken(fresh) };
// //   }

// //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// //   // this doesn't technically "log the user out" - the frontend discards its
// //   // own token regardless of what happens here. What this genuinely does is
// //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// //   // complete login+logout picture instead of logins only.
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

// //   // NEW - picks WHICH account a sign-in is for.
// //   //   * company code given   -> only that company's user
// //   //   * scope "platform"     -> only platform staff
// //   //   * neither              -> every account with this Login ID
// //   // Zero or one candidate is returned as-is (the normal sign-in). When
// //   // several companies share the Login ID:
// //   //   1. the company code remembered on this device (`hint`) settles it, if
// //   //      it matches one of them;
// //   //   2. otherwise the PASSWORD decides: exactly one account matches -> that
// //   //      person signs in; none match -> an ordinary wrong password (counted
// //   //      against the Login ID, never against another company's staff);
// //   //      two or more match (same Login ID AND same password in two
// //   //      companies) -> only now is the company code asked for. That question
// //   //      is therefore only ever shown after a correct password, so it cannot
// //   //      be used to find out which Login IDs exist.
// //   // Locked accounts are never password-checked, so a lock can't be used to
// //   // probe passwords.
// //   private async resolveLoginUser(
// //     username: string,
// //     password: string,
// //     opts: { tenant?: string; scope?: "platform"; hint?: string },
// //   ): Promise<{
// //     user: User | null;
// //     passwordVerified: boolean;
// //     compareSpent: boolean;
// //   }> {
// //     const found = (user: User | null) => ({
// //       user,
// //       passwordVerified: false,
// //       compareSpent: false,
// //     });
// //     let candidates: User[];
// //     if (opts.scope === "platform") {
// //       const u = await userRepository.findByUsernameInScope(username, null);
// //       candidates = u ? [u] : [];
// //     } else if (opts.tenant) {
// //       const tenant = await Tenant.findOne({ where: { slug: opts.tenant } });
// //       let u = tenant
// //         ? await userRepository.findByUsernameInScope(username, tenant.id)
// //         : null;
// //       // "ravi@gameon" together with company code "gameon" is the same thing.
// //       if (!u && tenant) {
// //         const split = splitLoginId(username);
// //         if (split && split.company === tenant.slug.toLowerCase()) {
// //           u = await userRepository.findByUsernameInScope(
// //             split.local,
// //             tenant.id,
// //           );
// //         }
// //       }
// //       candidates = u ? [u] : [];
// //     } else {
// //       // One more than the limit, so "too many" can be told from "exactly the
// //       // limit".
// //       candidates = await userRepository.findAllByUsernameWithRole(
// //         username,
// //         MAX_SHARED_USERNAME_CHECK + 1,
// //       );
// //       // Nobody has exactly this username: read it as a Login ID
// //       // ("ravi@gameon" = user "ravi" of company "gameon"). A stored username
// //       // that really contains an @ (an email) is always tried first above.
// //       if (candidates.length === 0) {
// //         const split = splitLoginId(username);
// //         if (split) {
// //           const t = await Tenant.findOne({ where: { slug: split.company } });
// //           const u = t
// //             ? await userRepository.findByUsernameInScope(split.local, t.id)
// //             : null;
// //           if (u) candidates = [u];
// //         }
// //       }
// //     }

// //     if (candidates.length <= 1) return found(candidates[0] ?? null);

// //     // Several accounts share this Login ID. Inactive ones are ignored here
// //     // (the sign-in that follows treats an inactive account like a wrong
// //     // password anyway).
// //     const active = candidates.filter((c) => c.isActive);
// //     if (active.length === 0) return found(candidates[0]);
// //     if (active.length === 1) return found(active[0]);

// //     // 1) The company code remembered on this device settles it, if it
// //     //    matches one of them. A stale or wrong hint is simply ignored.
// //     if (opts.hint) {
// //       const hint = opts.hint.trim().toLowerCase();
// //       const tenants = await Tenant.findAll({
// //         where: {
// //           id: active.map((c) => c.tenantId).filter(Boolean) as string[],
// //         },
// //         attributes: ["id", "slug"],
// //       });
// //       const hinted = tenants.find((t) => t.slug.toLowerCase() === hint);
// //       const hit = hinted
// //         ? active.find((c) => c.tenantId === hinted.id)
// //         : undefined;
// //       if (hit) return found(hit);
// //     }

// //     // 2) The password decides (accounts waiting out a lock are skipped).
// //     const now = Date.now();
// //     const matches: User[] = [];
// //     for (const c of active.slice(0, MAX_SHARED_USERNAME_CHECK)) {
// //       if (c.lockedUntil && c.lockedUntil.getTime() > now) continue;
// //       if (await bcrypt.compare(password, c.passwordHash)) matches.push(c);
// //     }
// //     if (matches.length === 1) {
// //       return { user: matches[0], passwordVerified: true, compareSpent: true };
// //     }
// //     if (matches.length > 1) {
// //       throw new BadRequestError(NEED_COMPANY_CODE_MESSAGE);
// //     }
// //     return { user: null, passwordVerified: false, compareSpent: true };
// //   }

// //   // One wrong password: count it atomically, then make the person wait
// //   // longer and longer (see lockMsForFailures). The counter is NOT reset when
// //   // a wait starts, so repeated wrong tries keep growing the wait. It resets on
// //   // a correct password or when an owner presses Unlock.
// //   private async registerFailedAttempt(userId: string): Promise<void> {
// //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// //     const row = await User.findByPk(userId, {
// //       attributes: ["id", "failedLoginCount"],
// //     });
// //     if (!row) return;
// //     const waitMs = lockMsForFailures(row.failedLoginCount);
// //     if (waitMs > 0) {
// //       await User.update(
// //         { lockedUntil: new Date(Date.now() + waitMs) },
// //         { where: { id: userId } },
// //       );
// //     }
// //   }

// //   // Single place that turns a user row into a JWT payload, used by login,
// //   // refresh and change-password so they can never drift apart.
// //   private async buildTokenPayload(
// //     user: User,
// //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// //   ): Promise<AuthTokenPayload> {
// //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// //     return {
// //       sub: user.id,
// //       tenantId: user.tenantId,
// //       role: role.name,
// //       scopeLevel: role.scopeLevel,
// //       locationIds,
// //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// //       tv: user.tokenVersion ?? 0,
// //     };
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

// // // // import bcrypt from "bcryptjs";
// // // // import { userRepository } from "../repositories/user.repository";
// // // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // // import {
// // // //   UnauthorizedError,
// // // //   NotFoundError,
// // // //   BadRequestError,
// // // //   ForbiddenError,
// // // // } from "../utils/errors/app.error";
// // // // import Tenant from "../db/models/tenant";
// // // // import Plan from "../db/models/plan";
// // // // import loginLogService from "./loginLog.service";

// // // // interface AuthResult {
// // // //   token: string;
// // // //   user: {
// // // //     id: string;
// // // //     name: string;
// // // //     username: string;
// // // //     role: string;
// // // //     tenantId: string | null;
// // // //     locationIds: string[];
// // // //     is_internal: boolean;
// // // //     plan_features: string[];
// // // //     kioskLocked: boolean;
// // // //   };
// // // // }

// // // // class AuthService {
// // // //   async login(
// // // //     username: string,
// // // //     password: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<AuthResult> {
// // // //     const user = await userRepository.findByUsernameWithRole(username);
// // // //     if (!user || !user.isActive) {
// // // //       // Same error for "no such user" and "wrong password" on purpose -
// // // //       // never reveal which one it was, that leaks which usernames exist.
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // // //     if (!passwordMatches) {
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // // //     // logging in freely. platform_admin has tenantId: null and skips
// // // //     // this entirely - there's no tenant to check for them.
// // // //     let tenantFeatureInfo: {
// // // //       isInternal: boolean;
// // // //       planFeatures: string[];
// // // //     } | null = null;
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (!tenant || tenant.status !== "active") {
// // // //         throw new ForbiddenError(
// // // //           "Your company's account is currently suspended. Contact support to restore access.",
// // // //         );
// // // //       }
// // // //       // NEW - resolved once here (reusing the same tenant row already
// // // //       // fetched for the suspension check above) and returned to the
// // // //       // frontend, so it knows which features this tenant's plan
// // // //       // actually includes without a separate round-trip.
// // // //       const plan = await Plan.findByPk(tenant.plan);
// // // //       tenantFeatureInfo = {
// // // //         isInternal: tenant.isInternal,
// // // //         planFeatures: plan?.features ?? [],
// // // //       };
// // // //     }

// // // //     const role = (user as any).Role;
// // // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // // //     const token = signAuthToken({
// // // //       sub: user.id,
// // // //       tenantId: user.tenantId,
// // // //       role: role.name,
// // // //       scopeLevel: role.scopeLevel,
// // // //       locationIds,
// // // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // // //     });

// // // //     // NEW - records this login for the audit trail (Login/Logout
// // // //     // Activity Log). Placed here, after every validation above has
// // // //     // already succeeded, so a failed attempt (wrong password,
// // // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // // //     // forget by design (loginLogService.record() never throws) - a
// // // //     // logging hiccup must never block a real login.
// // // //     loginLogService.record({
// // // //       userId: user.id,
// // // //       tenantId: user.tenantId,
// // // //       roleName: role.name,
// // // //       action: "login",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });

// // // //     return {
// // // //       token,
// // // //       user: {
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: role.name,
// // // //         tenantId: user.tenantId,
// // // //         locationIds,
// // // //         kioskLocked: user.kioskLocked, // NEW
// // // //         // NEW - lets the frontend gate nav/UI without a separate
// // // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // // //       },
// // // //     };
// // // //   }

// // // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // // //   // logged-in user's current profile using only the token, no separate
// // // //   // username/password needed.
// // // //   async getCurrentUser(userId: string) {
// // // //     const user = await userRepository.findByIdWithRole(userId);
// // // //     if (!user || !user.isActive) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const role = (user as any).Role;

// // // //     let isInternal = false;
// // // //     let planFeatures: string[] = [];
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (tenant) {
// // // //         isInternal = tenant.isInternal;
// // // //         const plan = await Plan.findByPk(tenant.plan);
// // // //         planFeatures = plan?.features ?? [];
// // // //       }
// // // //     }

// // // //     return {
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: role.name,
// // // //       tenantId: user.tenantId,
// // // //       is_internal: isInternal,
// // // //       plan_features: planFeatures,
// // // //       kioskLocked: user.kioskLocked, // NEW
// // // //     };
// // // //   }

// // // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // // //   // that to actually change, rather than being a suggestion nobody acts on.
// // // //   async changePassword(
// // // //     userId: string,
// // // //     oldPassword: string,
// // // //     newPassword: string,
// // // //   ): Promise<void> {
// // // //     const user = await userRepository.findById(userId);
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // // //     if (!matches) {
// // // //       throw new BadRequestError("Current password is incorrect");
// // // //     }

// // // //     if (newPassword.length < 8) {
// // // //       throw new BadRequestError("New password must be at least 8 characters");
// // // //     }

// // // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // // //     await user.save();
// // // //   }

// // // //   // Issues a fresh token from a still-valid one, without re-asking for
// // // //   // username/password - lets a frontend silently extend a session.
// // // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // // //     let payload: AuthTokenPayload;
// // // //     try {
// // // //       payload = verifyAuthToken(oldToken);
// // // //     } catch {
// // // //       throw new UnauthorizedError("Invalid or expired token");
// // // //     }

// // // //     const token = signAuthToken({
// // // //       sub: payload.sub,
// // // //       tenantId: payload.tenantId,
// // // //       role: payload.role,
// // // //       scopeLevel: payload.scopeLevel,
// // // //       locationIds: payload.locationIds,
// // // //     });

// // // //     return { token };
// // // //   }

// // // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // // //   // stateless (no server-side session to invalidate), so this doesn't
// // // //   // technically "log the user out" - the frontend discards its own
// // // //   // token regardless of what happens here. What this genuinely does
// // // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // // //   // Log shows a complete login+logout picture instead of logins only.
// // // //   async logout(
// // // //     userId: string,
// // // //     tenantId: string | null,
// // // //     roleName: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<void> {
// // // //     await loginLogService.record({
// // // //       userId,
// // // //       tenantId,
// // // //       roleName,
// // // //       action: "logout",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });
// // // //   }

// // // //   private async resolveLocationIds(
// // // //     userId: string,
// // // //     scopeLevel: string,
// // // //   ): Promise<string[]> {
// // // //     if (scopeLevel === "location") {
// // // //       return userRepository.getLocationIds(userId);
// // // //     }
// // // //     return [];
// // // //   }
// // // // }

// // // // export default new AuthService();

// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // import {
// // //   UnauthorizedError,
// // //   NotFoundError,
// // //   BadRequestError,
// // //   ForbiddenError,
// // //   TooManyRequestsError,
// // // } from "../utils/errors/app.error";
// // // import Tenant from "../db/models/tenant";
// // // import Plan from "../db/models/plan";
// // // import User from "../db/models/user";
// // // import loginLogService from "./loginLog.service";
// // // import userSessionService from "./userSession.service";
// // // import {
// // //   getRoleDefinition,
// // //   isRoleAvailableForTenant,
// // //   isRoleEnabled,
// // // } from "../constants/roles.registry";

// // // interface AuthResult {
// // //   token: string;
// // //   user: {
// // //     id: string;
// // //     name: string;
// // //     username: string;
// // //     role: string;
// // //     tenantId: string | null;
// // //     locationIds: string[];
// // //     is_internal: boolean;
// // //     plan_features: string[];
// // //     kioskLocked: boolean;
// // //   };
// // // }

// // // // Phase 1A - temporary lockout after repeated wrong passwords.
// // // // 5 wrong passwords in a row -> that account cannot sign in for 15 minutes.
// // // // A correct password resets the counter. Tunable without a code change.
// // // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;

// // // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // // password" take about the same time and can't be told apart by timing.
// // // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // // const SUSPENDED_MESSAGE =
// // //   "Your company's account is currently suspended. Contact support to restore access.";

// // // class AuthService {
// // //   async login(
// // //     username: string,
// // //     password: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<AuthResult> {
// // //     const user = await userRepository.findByUsernameWithRole(username);
// // //     if (!user) {
// // //       // Same error for "no such user" and "wrong password" on purpose -
// // //       // never reveal which one it was, that leaks which usernames exist.
// // //       await bcrypt.compare(password, DUMMY_HASH);
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const role = (user as any).Role;
// // //     const logFail = (reason: string) =>
// // //       loginLogService.record({
// // //         userId: user.id,
// // //         tenantId: user.tenantId,
// // //         roleName: role.name,
// // //         action: "login_failed",
// // //         reason,
// // //         ipAddress,
// // //         userAgent,
// // //       });

// // //     // Locked: don't even look at the password while the lock is on, so a
// // //     // guesser gets nothing from the lock window.
// // //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// // //       const minutes = Math.max(
// // //         1,
// // //         Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000),
// // //       );
// // //       logFail("locked");
// // //       throw new TooManyRequestsError(
// // //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// // //       );
// // //     }

// // //     if (!user.isActive) {
// // //       await bcrypt.compare(password, DUMMY_HASH);
// // //       logFail("inactive");
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const passwordMatches = await bcrypt.compare(password, user.passwordHash);
// // //     if (!passwordMatches) {
// // //       await this.registerFailedAttempt(user.id);
// // //       logFail("wrong_password");
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     // Phase 1B - a role that is defined in the registry but not switched on
// // //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// // //     // for it was created by hand. Roles unknown to the registry keep the old
// // //     // behaviour.
// // //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// // //       logFail("role_disabled");
// // //       throw new ForbiddenError(
// // //         "This account type is not enabled yet. Please contact support.",
// // //       );
// // //     }

// // //     // The actual gap that let a suspended tenant's staff keep logging in
// // //     // freely. platform_admin has tenantId: null and skips this entirely -
// // //     // there's no tenant to check for them.
// // //     let tenantFeatureInfo: {
// // //       isInternal: boolean;
// // //       planFeatures: string[];
// // //     } | null = null;
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         logFail("tenant_suspended");
// // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // //       }
// // //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// // //         logFail("role_not_available");
// // //         throw new ForbiddenError(
// // //           "This account type is not available for your company. Please contact support.",
// // //         );
// // //       }
// // //       // Resolved once here (reusing the same tenant row already fetched for
// // //       // the suspension check above) and returned to the frontend, so it
// // //       // knows which features this tenant's plan actually includes without a
// // //       // separate round-trip.
// // //       const plan = await Plan.findByPk(tenant.plan);
// // //       tenantFeatureInfo = {
// // //         isInternal: tenant.isInternal,
// // //         planFeatures: plan?.features ?? [],
// // //       };
// // //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// // //       // A tenant-only role row with no tenant attached: refuse.
// // //       logFail("role_not_available");
// // //       throw new ForbiddenError(
// // //         "This account type is not available. Please contact support.",
// // //       );
// // //     }

// // //     // Correct password: forget earlier wrong guesses.
// // //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// // //       await User.update(
// // //         { failedLoginCount: 0, lockedUntil: null },
// // //         { where: { id: user.id } },
// // //       );
// // //     }

// // //     const payload = await this.buildTokenPayload(user, role);
// // //     const token = signAuthToken(payload);

// // //     // Records this login for the audit trail (Login/Logout Activity Log).
// // //     // Placed here, after every validation above has already succeeded, so a
// // //     // failed attempt is recorded as "login_failed", never as a "login".
// // //     // Fire-and-forget by design (loginLogService.record() never throws) - a
// // //     // logging hiccup must never block a real login.
// // //     loginLogService.record({
// // //       userId: user.id,
// // //       tenantId: user.tenantId,
// // //       roleName: role.name,
// // //       action: "login",
// // //       ipAddress,
// // //       userAgent,
// // //     });

// // //     return {
// // //       token,
// // //       user: {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         tenantId: user.tenantId,
// // //         locationIds: payload.locationIds,
// // //         kioskLocked: user.kioskLocked,
// // //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// // //         // null/empty for platform_admin (no tenant).
// // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // //       },
// // //     };
// // //   }

// // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // //   // logged-in user's current profile using only the token, no separate
// // //   // username/password needed.
// // //   async getCurrentUser(userId: string) {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user || !user.isActive) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const role = (user as any).Role;

// // //     let isInternal = false;
// // //     let planFeatures: string[] = [];
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (tenant) {
// // //         isInternal = tenant.isInternal;
// // //         const plan = await Plan.findByPk(tenant.plan);
// // //         planFeatures = plan?.features ?? [];
// // //       }
// // //     }

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       tenantId: user.tenantId,
// // //       is_internal: isInternal,
// // //       plan_features: planFeatures,
// // //       kioskLocked: user.kioskLocked,
// // //     };
// // //   }

// // //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// // //   // actually change, rather than being a suggestion nobody acts on.
// // //   //
// // //   // Phase 1A - a new password ends every OLDER session of this user (their
// // //   // token_version is bumped), so a stolen token stops working. The caller
// // //   // gets a fresh token back so the screen they are on keeps working.
// // //   async changePassword(
// // //     userId: string,
// // //     oldPassword: string,
// // //     newPassword: string,
// // //   ): Promise<{ token: string }> {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// // //     if (!matches) {
// // //       throw new BadRequestError("Current password is incorrect");
// // //     }

// // //     if (newPassword.length < 8) {
// // //       throw new BadRequestError("New password must be at least 8 characters");
// // //     }

// // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // //     await User.update(
// // //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// // //       { where: { id: userId } },
// // //     );
// // //     await userSessionService.revokeAllSessions(userId);

// // //     const fresh = await userRepository.findByIdWithRole(userId);
// // //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// // //     return { token: signAuthToken(payload) };
// // //   }

// // //   // Issues a fresh token from a still-valid one, without re-asking for
// // //   // username/password - lets a frontend silently extend a session.
// // //   //
// // //   // Phase 1A - the new token is built from the user's CURRENT database row,
// // //   // not copied from the old token. So a refresh now (a) stops for a
// // //   // deactivated user or a revoked session, (b) picks up a changed role or
// // //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// // //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // //     let payload: AuthTokenPayload;
// // //     try {
// // //       payload = verifyAuthToken(oldToken);
// // //     } catch {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }

// // //     const user = await userRepository.findByIdWithRole(payload.sub);
// // //     if (!user || !user.isActive) {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }
// // //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// // //       throw new UnauthorizedError(
// // //         "Your session has ended. Please sign in again.",
// // //       );
// // //     }
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // //       }
// // //     }

// // //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// // //     return { token: signAuthToken(fresh) };
// // //   }

// // //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// // //   // this doesn't technically "log the user out" - the frontend discards its
// // //   // own token regardless of what happens here. What this genuinely does is
// // //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// // //   // complete login+logout picture instead of logins only.
// // //   async logout(
// // //     userId: string,
// // //     tenantId: string | null,
// // //     roleName: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<void> {
// // //     await loginLogService.record({
// // //       userId,
// // //       tenantId,
// // //       roleName,
// // //       action: "logout",
// // //       ipAddress,
// // //       userAgent,
// // //     });
// // //   }

// // //   // One wrong password: count it atomically, and lock the account once the
// // //   // limit is reached.
// // //   private async registerFailedAttempt(userId: string): Promise<void> {
// // //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// // //     const row = await User.findByPk(userId, {
// // //       attributes: ["id", "failedLoginCount"],
// // //     });
// // //     if (row && row.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
// // //       await User.update(
// // //         {
// // //           lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
// // //           failedLoginCount: 0,
// // //         },
// // //         { where: { id: userId } },
// // //       );
// // //     }
// // //   }

// // //   // Single place that turns a user row into a JWT payload, used by login,
// // //   // refresh and change-password so they can never drift apart.
// // //   private async buildTokenPayload(
// // //     user: User,
// // //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// // //   ): Promise<AuthTokenPayload> {
// // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// // //     return {
// // //       sub: user.id,
// // //       tenantId: user.tenantId,
// // //       role: role.name,
// // //       scopeLevel: role.scopeLevel,
// // //       locationIds,
// // //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// // //       tv: user.tokenVersion ?? 0,
// // //     };
// // //   }

// // //   private async resolveLocationIds(
// // //     userId: string,
// // //     scopeLevel: string,
// // //   ): Promise<string[]> {
// // //     if (scopeLevel === "location") {
// // //       return userRepository.getLocationIds(userId);
// // //     }
// // //     return [];
// // //   }
// // // }

// // // export default new AuthService();

// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // import {
// // //   UnauthorizedError,
// // //   NotFoundError,
// // //   BadRequestError,
// // //   ForbiddenError,
// // // } from "../utils/errors/app.error";
// // // import Tenant from "../db/models/tenant";
// // // import Plan from "../db/models/plan";
// // // import loginLogService from "./loginLog.service";

// // // interface AuthResult {
// // //   token: string;
// // //   user: {
// // //     id: string;
// // //     name: string;
// // //     username: string;
// // //     role: string;
// // //     tenantId: string | null;
// // //     locationIds: string[];
// // //     is_internal: boolean;
// // //     plan_features: string[];
// // //     kioskLocked: boolean;
// // //   };
// // // }

// // // class AuthService {
// // //   async login(
// // //     username: string,
// // //     password: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<AuthResult> {
// // //     const user = await userRepository.findByUsernameWithRole(username);
// // //     if (!user || !user.isActive) {
// // //       // Same error for "no such user" and "wrong password" on purpose -
// // //       // never reveal which one it was, that leaks which usernames exist.
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // //     if (!passwordMatches) {
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // //     // logging in freely. platform_admin has tenantId: null and skips
// // //     // this entirely - there's no tenant to check for them.
// // //     let tenantFeatureInfo: {
// // //       isInternal: boolean;
// // //       planFeatures: string[];
// // //     } | null = null;
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         throw new ForbiddenError(
// // //           "Your company's account is currently suspended. Contact support to restore access.",
// // //         );
// // //       }
// // //       // NEW - resolved once here (reusing the same tenant row already
// // //       // fetched for the suspension check above) and returned to the
// // //       // frontend, so it knows which features this tenant's plan
// // //       // actually includes without a separate round-trip.
// // //       const plan = await Plan.findByPk(tenant.plan);
// // //       tenantFeatureInfo = {
// // //         isInternal: tenant.isInternal,
// // //         planFeatures: plan?.features ?? [],
// // //       };
// // //     }

// // //     const role = (user as any).Role;
// // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // //     const token = signAuthToken({
// // //       sub: user.id,
// // //       tenantId: user.tenantId,
// // //       role: role.name,
// // //       scopeLevel: role.scopeLevel,
// // //       locationIds,
// // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // //     });

// // //     // NEW - records this login for the audit trail (Login/Logout
// // //     // Activity Log). Placed here, after every validation above has
// // //     // already succeeded, so a failed attempt (wrong password,
// // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // //     // forget by design (loginLogService.record() never throws) - a
// // //     // logging hiccup must never block a real login.
// // //     loginLogService.record({
// // //       userId: user.id,
// // //       tenantId: user.tenantId,
// // //       roleName: role.name,
// // //       action: "login",
// // //       ipAddress,
// // //       userAgent,
// // //     });

// // //     return {
// // //       token,
// // //       user: {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         tenantId: user.tenantId,
// // //         locationIds,
// // //         kioskLocked: user.kioskLocked, // NEW
// // //         // NEW - lets the frontend gate nav/UI without a separate
// // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // //       },
// // //     };
// // //   }

// // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // //   // logged-in user's current profile using only the token, no separate
// // //   // username/password needed.
// // //   async getCurrentUser(userId: string) {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user || !user.isActive) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const role = (user as any).Role;

// // //     let isInternal = false;
// // //     let planFeatures: string[] = [];
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (tenant) {
// // //         isInternal = tenant.isInternal;
// // //         const plan = await Plan.findByPk(tenant.plan);
// // //         planFeatures = plan?.features ?? [];
// // //       }
// // //     }

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       tenantId: user.tenantId,
// // //       is_internal: isInternal,
// // //       plan_features: planFeatures,
// // //       kioskLocked: user.kioskLocked, // NEW
// // //     };
// // //   }

// // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // //   // that to actually change, rather than being a suggestion nobody acts on.
// // //   async changePassword(
// // //     userId: string,
// // //     oldPassword: string,
// // //     newPassword: string,
// // //   ): Promise<void> {
// // //     const user = await userRepository.findById(userId);
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // //     if (!matches) {
// // //       throw new BadRequestError("Current password is incorrect");
// // //     }

// // //     if (newPassword.length < 8) {
// // //       throw new BadRequestError("New password must be at least 8 characters");
// // //     }

// // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // //     await user.save();
// // //   }

// // //   // Issues a fresh token from a still-valid one, without re-asking for
// // //   // username/password - lets a frontend silently extend a session.
// // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // //     let payload: AuthTokenPayload;
// // //     try {
// // //       payload = verifyAuthToken(oldToken);
// // //     } catch {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }

// // //     const token = signAuthToken({
// // //       sub: payload.sub,
// // //       tenantId: payload.tenantId,
// // //       role: payload.role,
// // //       scopeLevel: payload.scopeLevel,
// // //       locationIds: payload.locationIds,
// // //     });

// // //     return { token };
// // //   }

// // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // //   // stateless (no server-side session to invalidate), so this doesn't
// // //   // technically "log the user out" - the frontend discards its own
// // //   // token regardless of what happens here. What this genuinely does
// // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // //   // Log shows a complete login+logout picture instead of logins only.
// // //   async logout(
// // //     userId: string,
// // //     tenantId: string | null,
// // //     roleName: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<void> {
// // //     await loginLogService.record({
// // //       userId,
// // //       tenantId,
// // //       roleName,
// // //       action: "logout",
// // //       ipAddress,
// // //       userAgent,
// // //     });
// // //   }

// // //   private async resolveLocationIds(
// // //     userId: string,
// // //     scopeLevel: string,
// // //   ): Promise<string[]> {
// // //     if (scopeLevel === "location") {
// // //       return userRepository.getLocationIds(userId);
// // //     }
// // //     return [];
// // //   }
// // // }

// // // export default new AuthService();

// // import bcrypt from "bcryptjs";
// // import { userRepository } from "../repositories/user.repository";
// // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // import {
// //   UnauthorizedError,
// //   NotFoundError,
// //   BadRequestError,
// //   ForbiddenError,
// //   TooManyRequestsError,
// // } from "../utils/errors/app.error";
// // import Tenant from "../db/models/tenant";
// // import Plan from "../db/models/plan";
// // import User from "../db/models/user";
// // import loginLogService from "./loginLog.service";
// // import { splitLoginId } from "../utils/usernameRules";
// // import userSessionService from "./userSession.service";
// // import {
// //   getRoleDefinition,
// //   isRoleAvailableForTenant,
// //   isRoleEnabled,
// // } from "../constants/roles.registry";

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
// //     // NEW - the company's sign-in code (null for platform staff). The app can
// //     // remember it so next time "ravi" is enough.
// //     companyCode: string | null;
// //   };
// // }

// // // Phase 1A - temporary lockout after repeated wrong passwords.
// // // 5 wrong passwords in a row -> that account cannot sign in for 15 minutes.
// // // A correct password resets the counter. Tunable without a code change.
// // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;

// // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // password" take about the same time and can't be told apart by timing.
// // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // // When the sign-in has no company code and several companies share the
// // // username, we tell them apart by password - but only up to this many
// // // accounts. Above it the user is asked for the company code instead.
// // const MAX_SHARED_USERNAME_CHECK = 5;

// // const SUSPENDED_MESSAGE =
// //   "Your company's account is currently suspended. Contact support to restore access.";

// // class AuthService {
// //   async login(
// //     username: string,
// //     password: string,
// //     ipAddress: string | null,
// //     userAgent: string | null,
// //     // NEW - both optional. Old clients send neither and behave exactly as
// //     // before. `tenant` = company code (slug); `scope: "platform"` = platform
// //     // staff sign-in.
// //     opts: { tenant?: string; scope?: "platform" } = {},
// //   ): Promise<AuthResult> {
// //     const user = await this.resolveLoginUser(username, password, opts);
// //     if (!user) {
// //       // Same error for "no such user" and "wrong password" on purpose -
// //       // never reveal which one it was, that leaks which usernames exist.
// //       await bcrypt.compare(password, DUMMY_HASH);
// //       throw new UnauthorizedError("Invalid username or password");
// //     }

// //     const role = (user as any).Role;
// //     const logFail = (reason: string) =>
// //       loginLogService.record({
// //         userId: user.id,
// //         tenantId: user.tenantId,
// //         roleName: role.name,
// //         action: "login_failed",
// //         reason,
// //         ipAddress,
// //         userAgent,
// //       });

// //     // Locked: don't even look at the password while the lock is on, so a
// //     // guesser gets nothing from the lock window.
// //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// //       const minutes = Math.max(
// //         1,
// //         Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000),
// //       );
// //       logFail("locked");
// //       throw new TooManyRequestsError(
// //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// //       );
// //     }

// //     if (!user.isActive) {
// //       await bcrypt.compare(password, DUMMY_HASH);
// //       logFail("inactive");
// //       throw new UnauthorizedError("Invalid username or password");
// //     }

// //     const passwordMatches = await bcrypt.compare(password, user.passwordHash);
// //     if (!passwordMatches) {
// //       await this.registerFailedAttempt(user.id);
// //       logFail("wrong_password");
// //       throw new UnauthorizedError("Invalid username or password");
// //     }

// //     // Phase 1B - a role that is defined in the registry but not switched on
// //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// //     // for it was created by hand. Roles unknown to the registry keep the old
// //     // behaviour.
// //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// //       logFail("role_disabled");
// //       throw new ForbiddenError(
// //         "This account type is not enabled yet. Please contact support.",
// //       );
// //     }

// //     // The actual gap that let a suspended tenant's staff keep logging in
// //     // freely. platform_admin has tenantId: null and skips this entirely -
// //     // there's no tenant to check for them.
// //     let tenantFeatureInfo: {
// //       isInternal: boolean;
// //       planFeatures: string[];
// //       slug: string;
// //     } | null = null;
// //     if (user.tenantId) {
// //       const tenant = await Tenant.findByPk(user.tenantId);
// //       if (!tenant || tenant.status !== "active") {
// //         logFail("tenant_suspended");
// //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// //       }
// //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// //         logFail("role_not_available");
// //         throw new ForbiddenError(
// //           "This account type is not available for your company. Please contact support.",
// //         );
// //       }
// //       // Resolved once here (reusing the same tenant row already fetched for
// //       // the suspension check above) and returned to the frontend, so it
// //       // knows which features this tenant's plan actually includes without a
// //       // separate round-trip.
// //       const plan = await Plan.findByPk(tenant.plan);
// //       tenantFeatureInfo = {
// //         isInternal: tenant.isInternal,
// //         planFeatures: plan?.features ?? [],
// //         slug: tenant.slug,
// //       };
// //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// //       // A tenant-only role row with no tenant attached: refuse.
// //       logFail("role_not_available");
// //       throw new ForbiddenError(
// //         "This account type is not available. Please contact support.",
// //       );
// //     }

// //     // Correct password: forget earlier wrong guesses.
// //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// //       await User.update(
// //         { failedLoginCount: 0, lockedUntil: null },
// //         { where: { id: user.id } },
// //       );
// //     }

// //     const payload = await this.buildTokenPayload(user, role);
// //     const token = signAuthToken(payload);

// //     // Records this login for the audit trail (Login/Logout Activity Log).
// //     // Placed here, after every validation above has already succeeded, so a
// //     // failed attempt is recorded as "login_failed", never as a "login".
// //     // Fire-and-forget by design (loginLogService.record() never throws) - a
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
// //         locationIds: payload.locationIds,
// //         kioskLocked: user.kioskLocked,
// //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// //         // null/empty for platform_admin (no tenant).
// //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// //         companyCode: tenantFeatureInfo?.slug ?? null,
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
// //       kioskLocked: user.kioskLocked,
// //     };
// //   }

// //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// //   // actually change, rather than being a suggestion nobody acts on.
// //   //
// //   // Phase 1A - a new password ends every OLDER session of this user (their
// //   // token_version is bumped), so a stolen token stops working. The caller
// //   // gets a fresh token back so the screen they are on keeps working.
// //   async changePassword(
// //     userId: string,
// //     oldPassword: string,
// //     newPassword: string,
// //   ): Promise<{ token: string }> {
// //     const user = await userRepository.findByIdWithRole(userId);
// //     if (!user) {
// //       throw new NotFoundError("User not found");
// //     }

// //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// //     if (!matches) {
// //       throw new BadRequestError("Current password is incorrect");
// //     }

// //     if (newPassword.length < 8) {
// //       throw new BadRequestError("New password must be at least 8 characters");
// //     }

// //     const passwordHash = await bcrypt.hash(newPassword, 10);
// //     await User.update(
// //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// //       { where: { id: userId } },
// //     );
// //     await userSessionService.revokeAllSessions(userId);

// //     const fresh = await userRepository.findByIdWithRole(userId);
// //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// //     return { token: signAuthToken(payload) };
// //   }

// //   // Issues a fresh token from a still-valid one, without re-asking for
// //   // username/password - lets a frontend silently extend a session.
// //   //
// //   // Phase 1A - the new token is built from the user's CURRENT database row,
// //   // not copied from the old token. So a refresh now (a) stops for a
// //   // deactivated user or a revoked session, (b) picks up a changed role or
// //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// //     let payload: AuthTokenPayload;
// //     try {
// //       payload = verifyAuthToken(oldToken);
// //     } catch {
// //       throw new UnauthorizedError("Invalid or expired token");
// //     }

// //     const user = await userRepository.findByIdWithRole(payload.sub);
// //     if (!user || !user.isActive) {
// //       throw new UnauthorizedError("Invalid or expired token");
// //     }
// //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// //       throw new UnauthorizedError(
// //         "Your session has ended. Please sign in again.",
// //       );
// //     }
// //     if (user.tenantId) {
// //       const tenant = await Tenant.findByPk(user.tenantId);
// //       if (!tenant || tenant.status !== "active") {
// //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// //       }
// //     }

// //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// //     return { token: signAuthToken(fresh) };
// //   }

// //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// //   // this doesn't technically "log the user out" - the frontend discards its
// //   // own token regardless of what happens here. What this genuinely does is
// //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// //   // complete login+logout picture instead of logins only.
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

// //   // NEW - picks WHICH account a sign-in is for.
// //   //   * company code given   -> only that company's user
// //   //   * scope "platform"     -> only platform staff
// //   //   * neither (old clients)-> every account with this username
// //   // Zero or one candidate is returned as-is, so the sign-in that follows is
// //   // identical to before. Only when several companies share the username do we
// //   // use the password to tell them apart: exactly one match signs in, several
// //   // matches ask for the company code, none behaves like a wrong password (and
// //   // is counted against every candidate, like any wrong password). Locked
// //   // accounts are never password-checked, so a lockout can't be used to probe
// //   // passwords.
// //   private async resolveLoginUser(
// //     username: string,
// //     password: string,
// //     opts: { tenant?: string; scope?: "platform" },
// //   ): Promise<User | null> {
// //     let candidates: User[];
// //     if (opts.scope === "platform") {
// //       const u = await userRepository.findByUsernameInScope(username, null);
// //       candidates = u ? [u] : [];
// //     } else if (opts.tenant) {
// //       const tenant = await Tenant.findOne({ where: { slug: opts.tenant } });
// //       let u = tenant
// //         ? await userRepository.findByUsernameInScope(username, tenant.id)
// //         : null;
// //       // "ravi@gameon" together with company code "gameon" is the same thing.
// //       if (!u && tenant) {
// //         const split = splitLoginId(username);
// //         if (split && split.company === tenant.slug.toLowerCase()) {
// //           u = await userRepository.findByUsernameInScope(
// //             split.local,
// //             tenant.id,
// //           );
// //         }
// //       }
// //       candidates = u ? [u] : [];
// //     } else {
// //       // One more than the limit, so "too many" can be told from "exactly the
// //       // limit".
// //       candidates = await userRepository.findAllByUsernameWithRole(
// //         username,
// //         MAX_SHARED_USERNAME_CHECK + 1,
// //       );
// //       // Nobody has exactly this username: read it as a Login ID
// //       // ("ravi@gameon" = user "ravi" of company "gameon"). A stored username
// //       // that really contains an @ (an email) is always tried first above.
// //       if (candidates.length === 0) {
// //         const split = splitLoginId(username);
// //         if (split) {
// //           const t = await Tenant.findOne({ where: { slug: split.company } });
// //           const u = t
// //             ? await userRepository.findByUsernameInScope(split.local, t.id)
// //             : null;
// //           if (u) candidates = [u];
// //         }
// //       }
// //     }

// //     if (candidates.length <= 1) return candidates[0] ?? null;
// //     // A very common username ("admin") shared by many companies: don't try
// //     // every password (slow, and a wrong guess would be counted against
// //     // strangers) - just ask for the company code.
// //     if (candidates.length > MAX_SHARED_USERNAME_CHECK) {
// //       throw new BadRequestError(
// //         "More than one account uses this username. Enter your company code to sign in.",
// //       );
// //     }

// //     const now = Date.now();
// //     const isLocked = (c: User) =>
// //       !!c.lockedUntil && c.lockedUntil.getTime() > now;
// //     const usable = candidates.filter((c) => c.isActive && !isLocked(c));

// //     const matches: User[] = [];
// //     for (const c of usable) {
// //       if (await bcrypt.compare(password, c.passwordHash)) matches.push(c);
// //     }
// //     if (matches.length === 1) return matches[0];
// //     if (matches.length > 1) {
// //       throw new BadRequestError(
// //         "More than one account uses this username. Enter your company code to sign in.",
// //       );
// //     }

// //     const locked = candidates.filter(isLocked);
// //     if (locked.length > 0) {
// //       const until = Math.max(...locked.map((c) => c.lockedUntil!.getTime()));
// //       const minutes = Math.max(1, Math.ceil((until - now) / 60_000));
// //       throw new TooManyRequestsError(
// //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// //       );
// //     }
// //     for (const c of usable) await this.registerFailedAttempt(c.id);
// //     return null;
// //   }

// //   // One wrong password: count it atomically, and lock the account once the
// //   // limit is reached.
// //   private async registerFailedAttempt(userId: string): Promise<void> {
// //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// //     const row = await User.findByPk(userId, {
// //       attributes: ["id", "failedLoginCount"],
// //     });
// //     if (row && row.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
// //       await User.update(
// //         {
// //           lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
// //           failedLoginCount: 0,
// //         },
// //         { where: { id: userId } },
// //       );
// //     }
// //   }

// //   // Single place that turns a user row into a JWT payload, used by login,
// //   // refresh and change-password so they can never drift apart.
// //   private async buildTokenPayload(
// //     user: User,
// //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// //   ): Promise<AuthTokenPayload> {
// //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// //     return {
// //       sub: user.id,
// //       tenantId: user.tenantId,
// //       role: role.name,
// //       scopeLevel: role.scopeLevel,
// //       locationIds,
// //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// //       tv: user.tokenVersion ?? 0,
// //     };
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

// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // import {
// // //   UnauthorizedError,
// // //   NotFoundError,
// // //   BadRequestError,
// // //   ForbiddenError,
// // // } from "../utils/errors/app.error";
// // // import Tenant from "../db/models/tenant";
// // // import Plan from "../db/models/plan";
// // // import loginLogService from "./loginLog.service";

// // // interface AuthResult {
// // //   token: string;
// // //   user: {
// // //     id: string;
// // //     name: string;
// // //     username: string;
// // //     role: string;
// // //     tenantId: string | null;
// // //     locationIds: string[];
// // //     is_internal: boolean;
// // //     plan_features: string[];
// // //     kioskLocked: boolean;
// // //   };
// // // }

// // // class AuthService {
// // //   async login(
// // //     username: string,
// // //     password: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<AuthResult> {
// // //     const user = await userRepository.findByUsernameWithRole(username);
// // //     if (!user || !user.isActive) {
// // //       // Same error for "no such user" and "wrong password" on purpose -
// // //       // never reveal which one it was, that leaks which usernames exist.
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // //     if (!passwordMatches) {
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // //     // logging in freely. platform_admin has tenantId: null and skips
// // //     // this entirely - there's no tenant to check for them.
// // //     let tenantFeatureInfo: {
// // //       isInternal: boolean;
// // //       planFeatures: string[];
// // //     } | null = null;
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         throw new ForbiddenError(
// // //           "Your company's account is currently suspended. Contact support to restore access.",
// // //         );
// // //       }
// // //       // NEW - resolved once here (reusing the same tenant row already
// // //       // fetched for the suspension check above) and returned to the
// // //       // frontend, so it knows which features this tenant's plan
// // //       // actually includes without a separate round-trip.
// // //       const plan = await Plan.findByPk(tenant.plan);
// // //       tenantFeatureInfo = {
// // //         isInternal: tenant.isInternal,
// // //         planFeatures: plan?.features ?? [],
// // //       };
// // //     }

// // //     const role = (user as any).Role;
// // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // //     const token = signAuthToken({
// // //       sub: user.id,
// // //       tenantId: user.tenantId,
// // //       role: role.name,
// // //       scopeLevel: role.scopeLevel,
// // //       locationIds,
// // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // //     });

// // //     // NEW - records this login for the audit trail (Login/Logout
// // //     // Activity Log). Placed here, after every validation above has
// // //     // already succeeded, so a failed attempt (wrong password,
// // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // //     // forget by design (loginLogService.record() never throws) - a
// // //     // logging hiccup must never block a real login.
// // //     loginLogService.record({
// // //       userId: user.id,
// // //       tenantId: user.tenantId,
// // //       roleName: role.name,
// // //       action: "login",
// // //       ipAddress,
// // //       userAgent,
// // //     });

// // //     return {
// // //       token,
// // //       user: {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         tenantId: user.tenantId,
// // //         locationIds,
// // //         kioskLocked: user.kioskLocked, // NEW
// // //         // NEW - lets the frontend gate nav/UI without a separate
// // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // //       },
// // //     };
// // //   }

// // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // //   // logged-in user's current profile using only the token, no separate
// // //   // username/password needed.
// // //   async getCurrentUser(userId: string) {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user || !user.isActive) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const role = (user as any).Role;

// // //     let isInternal = false;
// // //     let planFeatures: string[] = [];
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (tenant) {
// // //         isInternal = tenant.isInternal;
// // //         const plan = await Plan.findByPk(tenant.plan);
// // //         planFeatures = plan?.features ?? [];
// // //       }
// // //     }

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       tenantId: user.tenantId,
// // //       is_internal: isInternal,
// // //       plan_features: planFeatures,
// // //       kioskLocked: user.kioskLocked, // NEW
// // //     };
// // //   }

// // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // //   // that to actually change, rather than being a suggestion nobody acts on.
// // //   async changePassword(
// // //     userId: string,
// // //     oldPassword: string,
// // //     newPassword: string,
// // //   ): Promise<void> {
// // //     const user = await userRepository.findById(userId);
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // //     if (!matches) {
// // //       throw new BadRequestError("Current password is incorrect");
// // //     }

// // //     if (newPassword.length < 8) {
// // //       throw new BadRequestError("New password must be at least 8 characters");
// // //     }

// // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // //     await user.save();
// // //   }

// // //   // Issues a fresh token from a still-valid one, without re-asking for
// // //   // username/password - lets a frontend silently extend a session.
// // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // //     let payload: AuthTokenPayload;
// // //     try {
// // //       payload = verifyAuthToken(oldToken);
// // //     } catch {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }

// // //     const token = signAuthToken({
// // //       sub: payload.sub,
// // //       tenantId: payload.tenantId,
// // //       role: payload.role,
// // //       scopeLevel: payload.scopeLevel,
// // //       locationIds: payload.locationIds,
// // //     });

// // //     return { token };
// // //   }

// // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // //   // stateless (no server-side session to invalidate), so this doesn't
// // //   // technically "log the user out" - the frontend discards its own
// // //   // token regardless of what happens here. What this genuinely does
// // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // //   // Log shows a complete login+logout picture instead of logins only.
// // //   async logout(
// // //     userId: string,
// // //     tenantId: string | null,
// // //     roleName: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<void> {
// // //     await loginLogService.record({
// // //       userId,
// // //       tenantId,
// // //       roleName,
// // //       action: "logout",
// // //       ipAddress,
// // //       userAgent,
// // //     });
// // //   }

// // //   private async resolveLocationIds(
// // //     userId: string,
// // //     scopeLevel: string,
// // //   ): Promise<string[]> {
// // //     if (scopeLevel === "location") {
// // //       return userRepository.getLocationIds(userId);
// // //     }
// // //     return [];
// // //   }
// // // }

// // // export default new AuthService();

// // import bcrypt from "bcryptjs";
// // import { userRepository } from "../repositories/user.repository";
// // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // import {
// //   UnauthorizedError,
// //   NotFoundError,
// //   BadRequestError,
// //   ForbiddenError,
// //   TooManyRequestsError,
// // } from "../utils/errors/app.error";
// // import Tenant from "../db/models/tenant";
// // import Plan from "../db/models/plan";
// // import User from "../db/models/user";
// // import loginLogService from "./loginLog.service";
// // import userSessionService from "./userSession.service";
// // import {
// //   getRoleDefinition,
// //   isRoleAvailableForTenant,
// //   isRoleEnabled,
// // } from "../constants/roles.registry";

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

// // // Phase 1A - temporary lockout after repeated wrong passwords.
// // // 5 wrong passwords in a row -> that account cannot sign in for 15 minutes.
// // // A correct password resets the counter. Tunable without a code change.
// // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;

// // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // password" take about the same time and can't be told apart by timing.
// // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // const SUSPENDED_MESSAGE =
// //   "Your company's account is currently suspended. Contact support to restore access.";

// // class AuthService {
// //   async login(
// //     username: string,
// //     password: string,
// //     ipAddress: string | null,
// //     userAgent: string | null,
// //   ): Promise<AuthResult> {
// //     const user = await userRepository.findByUsernameWithRole(username);
// //     if (!user) {
// //       // Same error for "no such user" and "wrong password" on purpose -
// //       // never reveal which one it was, that leaks which usernames exist.
// //       await bcrypt.compare(password, DUMMY_HASH);
// //       throw new UnauthorizedError("Invalid username or password");
// //     }

// //     const role = (user as any).Role;
// //     const logFail = (reason: string) =>
// //       loginLogService.record({
// //         userId: user.id,
// //         tenantId: user.tenantId,
// //         roleName: role.name,
// //         action: "login_failed",
// //         reason,
// //         ipAddress,
// //         userAgent,
// //       });

// //     // Locked: don't even look at the password while the lock is on, so a
// //     // guesser gets nothing from the lock window.
// //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// //       const minutes = Math.max(
// //         1,
// //         Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000),
// //       );
// //       logFail("locked");
// //       throw new TooManyRequestsError(
// //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// //       );
// //     }

// //     if (!user.isActive) {
// //       await bcrypt.compare(password, DUMMY_HASH);
// //       logFail("inactive");
// //       throw new UnauthorizedError("Invalid username or password");
// //     }

// //     const passwordMatches = await bcrypt.compare(password, user.passwordHash);
// //     if (!passwordMatches) {
// //       await this.registerFailedAttempt(user.id);
// //       logFail("wrong_password");
// //       throw new UnauthorizedError("Invalid username or password");
// //     }

// //     // Phase 1B - a role that is defined in the registry but not switched on
// //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// //     // for it was created by hand. Roles unknown to the registry keep the old
// //     // behaviour.
// //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// //       logFail("role_disabled");
// //       throw new ForbiddenError(
// //         "This account type is not enabled yet. Please contact support.",
// //       );
// //     }

// //     // The actual gap that let a suspended tenant's staff keep logging in
// //     // freely. platform_admin has tenantId: null and skips this entirely -
// //     // there's no tenant to check for them.
// //     let tenantFeatureInfo: {
// //       isInternal: boolean;
// //       planFeatures: string[];
// //     } | null = null;
// //     if (user.tenantId) {
// //       const tenant = await Tenant.findByPk(user.tenantId);
// //       if (!tenant || tenant.status !== "active") {
// //         logFail("tenant_suspended");
// //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// //       }
// //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// //         logFail("role_not_available");
// //         throw new ForbiddenError(
// //           "This account type is not available for your company. Please contact support.",
// //         );
// //       }
// //       // Resolved once here (reusing the same tenant row already fetched for
// //       // the suspension check above) and returned to the frontend, so it
// //       // knows which features this tenant's plan actually includes without a
// //       // separate round-trip.
// //       const plan = await Plan.findByPk(tenant.plan);
// //       tenantFeatureInfo = {
// //         isInternal: tenant.isInternal,
// //         planFeatures: plan?.features ?? [],
// //       };
// //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// //       // A tenant-only role row with no tenant attached: refuse.
// //       logFail("role_not_available");
// //       throw new ForbiddenError(
// //         "This account type is not available. Please contact support.",
// //       );
// //     }

// //     // Correct password: forget earlier wrong guesses.
// //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// //       await User.update(
// //         { failedLoginCount: 0, lockedUntil: null },
// //         { where: { id: user.id } },
// //       );
// //     }

// //     const payload = await this.buildTokenPayload(user, role);
// //     const token = signAuthToken(payload);

// //     // Records this login for the audit trail (Login/Logout Activity Log).
// //     // Placed here, after every validation above has already succeeded, so a
// //     // failed attempt is recorded as "login_failed", never as a "login".
// //     // Fire-and-forget by design (loginLogService.record() never throws) - a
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
// //         locationIds: payload.locationIds,
// //         kioskLocked: user.kioskLocked,
// //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// //         // null/empty for platform_admin (no tenant).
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
// //       kioskLocked: user.kioskLocked,
// //     };
// //   }

// //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// //   // actually change, rather than being a suggestion nobody acts on.
// //   //
// //   // Phase 1A - a new password ends every OLDER session of this user (their
// //   // token_version is bumped), so a stolen token stops working. The caller
// //   // gets a fresh token back so the screen they are on keeps working.
// //   async changePassword(
// //     userId: string,
// //     oldPassword: string,
// //     newPassword: string,
// //   ): Promise<{ token: string }> {
// //     const user = await userRepository.findByIdWithRole(userId);
// //     if (!user) {
// //       throw new NotFoundError("User not found");
// //     }

// //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// //     if (!matches) {
// //       throw new BadRequestError("Current password is incorrect");
// //     }

// //     if (newPassword.length < 8) {
// //       throw new BadRequestError("New password must be at least 8 characters");
// //     }

// //     const passwordHash = await bcrypt.hash(newPassword, 10);
// //     await User.update(
// //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// //       { where: { id: userId } },
// //     );
// //     await userSessionService.revokeAllSessions(userId);

// //     const fresh = await userRepository.findByIdWithRole(userId);
// //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// //     return { token: signAuthToken(payload) };
// //   }

// //   // Issues a fresh token from a still-valid one, without re-asking for
// //   // username/password - lets a frontend silently extend a session.
// //   //
// //   // Phase 1A - the new token is built from the user's CURRENT database row,
// //   // not copied from the old token. So a refresh now (a) stops for a
// //   // deactivated user or a revoked session, (b) picks up a changed role or
// //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// //     let payload: AuthTokenPayload;
// //     try {
// //       payload = verifyAuthToken(oldToken);
// //     } catch {
// //       throw new UnauthorizedError("Invalid or expired token");
// //     }

// //     const user = await userRepository.findByIdWithRole(payload.sub);
// //     if (!user || !user.isActive) {
// //       throw new UnauthorizedError("Invalid or expired token");
// //     }
// //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// //       throw new UnauthorizedError(
// //         "Your session has ended. Please sign in again.",
// //       );
// //     }
// //     if (user.tenantId) {
// //       const tenant = await Tenant.findByPk(user.tenantId);
// //       if (!tenant || tenant.status !== "active") {
// //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// //       }
// //     }

// //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// //     return { token: signAuthToken(fresh) };
// //   }

// //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// //   // this doesn't technically "log the user out" - the frontend discards its
// //   // own token regardless of what happens here. What this genuinely does is
// //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// //   // complete login+logout picture instead of logins only.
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

// //   // One wrong password: count it atomically, and lock the account once the
// //   // limit is reached.
// //   private async registerFailedAttempt(userId: string): Promise<void> {
// //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// //     const row = await User.findByPk(userId, {
// //       attributes: ["id", "failedLoginCount"],
// //     });
// //     if (row && row.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
// //       await User.update(
// //         {
// //           lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
// //           failedLoginCount: 0,
// //         },
// //         { where: { id: userId } },
// //       );
// //     }
// //   }

// //   // Single place that turns a user row into a JWT payload, used by login,
// //   // refresh and change-password so they can never drift apart.
// //   private async buildTokenPayload(
// //     user: User,
// //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// //   ): Promise<AuthTokenPayload> {
// //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// //     return {
// //       sub: user.id,
// //       tenantId: user.tenantId,
// //       role: role.name,
// //       scopeLevel: role.scopeLevel,
// //       locationIds,
// //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// //       tv: user.tokenVersion ?? 0,
// //     };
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
//   describeDevice,
//   idleMinutesFor,
//   tokenTtlFor,
// } from "../utils/sessionPolicy";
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
// import { splitLoginId } from "../utils/usernameRules";
// import { passwordProblem } from "../utils/passwordRules";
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
//     // NEW - the company's sign-in code (null for platform staff). The app can
//     // remember it so next time "ravi" is enough.
//     companyCode: string | null;
//     idleMinutes: number; // NEW (sessions)
//   };
// }

// // Sign-in protection against password guessing (Phase 1A, strengthened).
// //
// // Wrong passwords are slowed down step by step instead of one hard lock, so a
// // person who just mistyped waits seconds, while a guessing script is pushed
// // down to a few guesses per hour:
// //   fewer than LOGIN_MAX_FAILED_ATTEMPTS (5) wrong passwords -> no wait
// //   the 5th wrong password   -> wait 30 seconds
// //   then every further wrong -> the wait doubles: 1, 2, 4, 8 minutes ...
// //   but never more than LOGIN_LOCK_MINUTES (15) minutes
// //   LOGIN_HARD_LOCK_ATTEMPTS (20) wrong in a row -> LOGIN_HARD_LOCK_MINUTES (60)
// // A correct password resets everything. The owner can still press Unlock.
// // All values can be tuned with environment variables, no code change.
// const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;
// const HARD_LOCK_ATTEMPTS = Number(process.env.LOGIN_HARD_LOCK_ATTEMPTS) || 20;
// const HARD_LOCK_MINUTES = Number(process.env.LOGIN_HARD_LOCK_MINUTES) || 60;
// const FIRST_LOCK_SECONDS = 30;

// // How long to make the person wait after this many wrong passwords in a row.
// // 0 = no wait yet.
// function lockMsForFailures(failures: number): number {
//   if (failures < MAX_FAILED_ATTEMPTS) return 0;
//   if (failures >= HARD_LOCK_ATTEMPTS) return HARD_LOCK_MINUTES * 60_000;
//   const step = failures - MAX_FAILED_ATTEMPTS; // 0, 1, 2 ...
//   return Math.min(LOCK_MINUTES * 60_000, FIRST_LOCK_SECONDS * 1000 * 2 ** step);
// }

// function lockMessage(untilMs: number): string {
//   const minutes = Math.max(1, Math.ceil((untilMs - Date.now()) / 60_000));
//   return `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`;
// }

// // One answer for every kind of failure: unknown Login ID, wrong password,
// // unknown company code, inactive account, shared Login ID with a wrong
// // password. Same message, same status, about the same waiting time.
// const INVALID_LOGIN_MESSAGE = "Invalid Login ID or password";

// // Shown ONLY after the person typed a Login ID + password that are both
// // correct for two or more companies (so we cannot know which one they mean).
// // Anyone who sees it already knows a real password, so it tells a stranger
// // nothing about which Login IDs exist. The wording is neutral on purpose.
// const NEED_COMPANY_CODE_MESSAGE =
//   "For your security, please enter your company code to continue.";

// // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // we still run one bcrypt compare against it, so "no such user" and "wrong
// // password" take about the same time and can't be told apart by timing.
// const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // Login IDs that match no account (or that are shared by several companies
// // and the password matched none of them) get the SAME wait-and-lock
// // behaviour as real accounts. Without this, "Too many attempts" would show
// // only for real accounts and give them away - and failures on a shared Login
// // ID can never lock another company's real staff. Kept in memory, bounded,
// // forgotten after an hour without a wrong attempt.
// const GHOST_TTL_MS = 60 * 60_000;
// const GHOST_MAX_ENTRIES = 5000;
// const ghostAttempts = new Map<
//   string,
//   { count: number; lockedUntil: number; last: number }
// >();

// function ghostKey(
//   username: string,
//   opts: { tenant?: string; scope?: "platform" },
// ): string {
//   return `${opts.scope ?? ""}|${(opts.tenant ?? "").toLowerCase()}|${username.trim().toLowerCase()}`;
// }
// function ghostLockedUntil(key: string): number {
//   const g = ghostAttempts.get(key);
//   if (!g) return 0;
//   if (Date.now() - g.last > GHOST_TTL_MS) {
//     ghostAttempts.delete(key);
//     return 0;
//   }
//   return g.lockedUntil > Date.now() ? g.lockedUntil : 0;
// }
// function ghostRegisterFailure(key: string): void {
//   const now = Date.now();
//   const g = ghostAttempts.get(key);
//   const count = (g && now - g.last <= GHOST_TTL_MS ? g.count : 0) + 1;
//   ghostAttempts.delete(key); // re-insert so the oldest entry is first
//   ghostAttempts.set(key, {
//     count,
//     lockedUntil: now + lockMsForFailures(count),
//     last: now,
//   });
//   while (ghostAttempts.size > GHOST_MAX_ENTRIES) {
//     const oldest = ghostAttempts.keys().next().value;
//     if (oldest === undefined) break;
//     ghostAttempts.delete(oldest);
//   }
// }

// // When several companies share a Login ID and no company code is given, the
// // password is checked against at most this many of them.
// const MAX_SHARED_USERNAME_CHECK = 10;

// const SUSPENDED_MESSAGE =
//   "Your company's account is currently suspended. Contact support to restore access.";

// class AuthService {
//   async login(
//     username: string,
//     password: string,
//     ipAddress: string | null,
//     userAgent: string | null,
//     // NEW - both optional. Old clients send neither and behave exactly as
//     // before. `tenant` = company code (slug); `scope: "platform"` = platform
//     // staff sign-in.
//     // `hint` = the company code remembered on this device. It only breaks a
//     // tie when several companies share the Login ID; a wrong or stale hint is
//     // ignored, it never makes a sign-in fail.
//     opts: { tenant?: string; scope?: "platform"; hint?: string } = {},
//   ): Promise<AuthResult> {
//     const { user, passwordVerified, compareSpent } =
//       await this.resolveLoginUser(username, password, opts);
//     if (!user) {
//       // No account matches. Behave EXACTLY like a real account would: same
//       // wait/lock after repeated tries, same time spent, same message. Never
//       // reveal which of these it was.
//       const gKey = ghostKey(username, opts);
//       const gLock = ghostLockedUntil(gKey);
//       if (gLock) throw new TooManyRequestsError(lockMessage(gLock));
//       if (!compareSpent) await bcrypt.compare(password, DUMMY_HASH);
//       ghostRegisterFailure(gKey);
//       throw new UnauthorizedError(INVALID_LOGIN_MESSAGE);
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
//       logFail("locked");
//       throw new TooManyRequestsError(lockMessage(user.lockedUntil.getTime()));
//     }

//     if (!user.isActive) {
//       await bcrypt.compare(password, DUMMY_HASH);
//       logFail("inactive");
//       throw new UnauthorizedError(INVALID_LOGIN_MESSAGE);
//     }

//     // When several companies shared the Login ID the password was already
//     // checked while finding the account - do not pay for bcrypt twice.
//     const passwordMatches =
//       passwordVerified || (await bcrypt.compare(password, user.passwordHash));
//     if (!passwordMatches) {
//       await this.registerFailedAttempt(user.id);
//       logFail("wrong_password");
//       throw new UnauthorizedError(INVALID_LOGIN_MESSAGE);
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
//       slug: string;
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
//         slug: tenant.slug,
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
//     // NEW (sessions) - every sign-in is one row in user_sessions, and its id
//     // travels inside the token. That is what lets "Sign out" really end the
//     // session, and lets an owner end someone else's. If the row cannot be
//     // written, the person still signs in (token without a session id).
//     const sid = userSessionService.enabled()
//       ? userSessionService.newSessionId()
//       : null;
//     if (sid) payload.sid = sid;
//     let token = signAuthToken(payload, tokenTtlFor(role.name));
//     if (sid) {
//       const opened = await userSessionService.open({
//         sid,
//         userId: user.id,
//         tenantId: user.tenantId,
//         roleName: role.name,
//         token,
//         ipAddress,
//         userAgent,
//       });
//       if (!opened) {
//         delete payload.sid;
//         token = signAuthToken(payload, tokenTtlFor(role.name));
//       }
//     }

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
//         companyCode: tenantFeatureInfo?.slug ?? null,
//         // NEW - minutes of inactivity after which this session ends (0 =
//         // never). The app signs the person out on its own at the same time.
//         idleMinutes: idleMinutesFor(role.name, {
//           kioskLocked: user.kioskLocked,
//           client: describeDevice(userAgent).client,
//         }),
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

//     const ownTenant = user.tenantId
//       ? await Tenant.findByPk(user.tenantId, { attributes: ["name", "slug"] })
//       : null;
//     const problem = passwordProblem(
//       newPassword,
//       {
//         loginId: user.username,
//         name: user.name,
//         companyName: ownTenant?.name,
//         companyCode: ownTenant?.slug,
//       },
//       (user as any).Role?.name,
//     );
//     if (problem) throw new BadRequestError(problem);
//     if (await bcrypt.compare(newPassword, user.passwordHash)) {
//       throw new BadRequestError(
//         "New password must be different from the current one.",
//       );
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
//     const roleName = (user as any).Role?.name as string;
//     // NEW (sessions) - a refresh keeps the SAME session (and fails if that
//     // session was ended). A token from before sessions existed starts one.
//     if (userSessionService.enabled()) {
//       if (payload.sid) {
//         const s = await userSessionService.check(payload.sid, {
//           userId: user.id,
//           role: roleName,
//           kioskLocked: user.kioskLocked,
//         });
//         if (!s.ok) {
//           throw new UnauthorizedError(
//             "Your session has ended. Please sign in again.",
//           );
//         }
//         fresh.sid = payload.sid;
//         const token = signAuthToken(fresh, tokenTtlFor(roleName));
//         await userSessionService.extend(payload.sid, token);
//         return { token };
//       }
//       const sid = userSessionService.newSessionId();
//       fresh.sid = sid;
//       let token = signAuthToken(fresh, tokenTtlFor(roleName));
//       const opened = await userSessionService.open({
//         sid,
//         userId: user.id,
//         tenantId: user.tenantId,
//         roleName,
//         token,
//         ipAddress: null,
//         userAgent: null,
//       });
//       if (!opened) {
//         delete fresh.sid;
//         token = signAuthToken(fresh, tokenTtlFor(roleName));
//       }
//       return { token };
//     }
//     return { token: signAuthToken(fresh, tokenTtlFor(roleName)) };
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
//     sessionId?: string,
//   ): Promise<void> {
//     await loginLogService.record({
//       userId,
//       tenantId,
//       roleName,
//       action: "logout",
//       ipAddress,
//       userAgent,
//     });
//     // NEW (sessions) - the logout is REAL now: this session ends on the
//     // server, so a copied token stops working immediately. Never blocks the
//     // logout if the write fails.
//     if (sessionId) {
//       try {
//         await userSessionService.revoke(sessionId, userId, "logout");
//       } catch (err) {
//         console.error("[sessions] could not end the session on logout:", err);
//       }
//     }
//   }

//   // NEW - picks WHICH account a sign-in is for.
//   //   * company code given   -> only that company's user
//   //   * scope "platform"     -> only platform staff
//   //   * neither              -> every account with this Login ID
//   // Zero or one candidate is returned as-is (the normal sign-in). When
//   // several companies share the Login ID:
//   //   1. the company code remembered on this device (`hint`) settles it, if
//   //      it matches one of them;
//   //   2. otherwise the PASSWORD decides: exactly one account matches -> that
//   //      person signs in; none match -> an ordinary wrong password (counted
//   //      against the Login ID, never against another company's staff);
//   //      two or more match (same Login ID AND same password in two
//   //      companies) -> only now is the company code asked for. That question
//   //      is therefore only ever shown after a correct password, so it cannot
//   //      be used to find out which Login IDs exist.
//   // Locked accounts are never password-checked, so a lock can't be used to
//   // probe passwords.
//   private async resolveLoginUser(
//     username: string,
//     password: string,
//     opts: { tenant?: string; scope?: "platform"; hint?: string },
//   ): Promise<{
//     user: User | null;
//     passwordVerified: boolean;
//     compareSpent: boolean;
//   }> {
//     const found = (user: User | null) => ({
//       user,
//       passwordVerified: false,
//       compareSpent: false,
//     });
//     let candidates: User[];
//     if (opts.scope === "platform") {
//       const u = await userRepository.findByUsernameInScope(username, null);
//       candidates = u ? [u] : [];
//     } else if (opts.tenant) {
//       const tenant = await Tenant.findOne({ where: { slug: opts.tenant } });
//       let u = tenant
//         ? await userRepository.findByUsernameInScope(username, tenant.id)
//         : null;
//       // "ravi@gameon" together with company code "gameon" is the same thing.
//       if (!u && tenant) {
//         const split = splitLoginId(username);
//         if (split && split.company === tenant.slug.toLowerCase()) {
//           u = await userRepository.findByUsernameInScope(
//             split.local,
//             tenant.id,
//           );
//         }
//       }
//       candidates = u ? [u] : [];
//     } else {
//       // One more than the limit, so "too many" can be told from "exactly the
//       // limit".
//       candidates = await userRepository.findAllByUsernameWithRole(
//         username,
//         MAX_SHARED_USERNAME_CHECK + 1,
//       );
//       // Nobody has exactly this username: read it as a Login ID
//       // ("ravi@gameon" = user "ravi" of company "gameon"). A stored username
//       // that really contains an @ (an email) is always tried first above.
//       if (candidates.length === 0) {
//         const split = splitLoginId(username);
//         if (split) {
//           const t = await Tenant.findOne({ where: { slug: split.company } });
//           const u = t
//             ? await userRepository.findByUsernameInScope(split.local, t.id)
//             : null;
//           if (u) candidates = [u];
//         }
//       }
//     }

//     if (candidates.length <= 1) return found(candidates[0] ?? null);

//     // Several accounts share this Login ID. Inactive ones are ignored here
//     // (the sign-in that follows treats an inactive account like a wrong
//     // password anyway).
//     const active = candidates.filter((c) => c.isActive);
//     if (active.length === 0) return found(candidates[0]);
//     if (active.length === 1) return found(active[0]);

//     // 1) The company code remembered on this device settles it, if it
//     //    matches one of them. A stale or wrong hint is simply ignored.
//     if (opts.hint) {
//       const hint = opts.hint.trim().toLowerCase();
//       const tenants = await Tenant.findAll({
//         where: {
//           id: active.map((c) => c.tenantId).filter(Boolean) as string[],
//         },
//         attributes: ["id", "slug"],
//       });
//       const hinted = tenants.find((t) => t.slug.toLowerCase() === hint);
//       const hit = hinted
//         ? active.find((c) => c.tenantId === hinted.id)
//         : undefined;
//       if (hit) return found(hit);
//     }

//     // 2) The password decides (accounts waiting out a lock are skipped).
//     const now = Date.now();
//     const matches: User[] = [];
//     for (const c of active.slice(0, MAX_SHARED_USERNAME_CHECK)) {
//       if (c.lockedUntil && c.lockedUntil.getTime() > now) continue;
//       if (await bcrypt.compare(password, c.passwordHash)) matches.push(c);
//     }
//     if (matches.length === 1) {
//       return { user: matches[0], passwordVerified: true, compareSpent: true };
//     }
//     if (matches.length > 1) {
//       throw new BadRequestError(NEED_COMPANY_CODE_MESSAGE);
//     }
//     return { user: null, passwordVerified: false, compareSpent: true };
//   }

//   // One wrong password: count it atomically, then make the person wait
//   // longer and longer (see lockMsForFailures). The counter is NOT reset when
//   // a wait starts, so repeated wrong tries keep growing the wait. It resets on
//   // a correct password or when an owner presses Unlock.
//   private async registerFailedAttempt(userId: string): Promise<void> {
//     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
//     const row = await User.findByPk(userId, {
//       attributes: ["id", "failedLoginCount"],
//     });
//     if (!row) return;
//     const waitMs = lockMsForFailures(row.failedLoginCount);
//     if (waitMs > 0) {
//       await User.update(
//         { lockedUntil: new Date(Date.now() + waitMs) },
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

// // // // // import bcrypt from "bcryptjs";
// // // // // import { userRepository } from "../repositories/user.repository";
// // // // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // // // import {
// // // // //   UnauthorizedError,
// // // // //   NotFoundError,
// // // // //   BadRequestError,
// // // // //   ForbiddenError,
// // // // // } from "../utils/errors/app.error";
// // // // // import Tenant from "../db/models/tenant";
// // // // // import Plan from "../db/models/plan";
// // // // // import loginLogService from "./loginLog.service";

// // // // // interface AuthResult {
// // // // //   token: string;
// // // // //   user: {
// // // // //     id: string;
// // // // //     name: string;
// // // // //     username: string;
// // // // //     role: string;
// // // // //     tenantId: string | null;
// // // // //     locationIds: string[];
// // // // //     is_internal: boolean;
// // // // //     plan_features: string[];
// // // // //     kioskLocked: boolean;
// // // // //   };
// // // // // }

// // // // // class AuthService {
// // // // //   async login(
// // // // //     username: string,
// // // // //     password: string,
// // // // //     ipAddress: string | null,
// // // // //     userAgent: string | null,
// // // // //   ): Promise<AuthResult> {
// // // // //     const user = await userRepository.findByUsernameWithRole(username);
// // // // //     if (!user || !user.isActive) {
// // // // //       // Same error for "no such user" and "wrong password" on purpose -
// // // // //       // never reveal which one it was, that leaks which usernames exist.
// // // // //       throw new UnauthorizedError("Invalid username or password");
// // // // //     }

// // // // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // // // //     if (!passwordMatches) {
// // // // //       throw new UnauthorizedError("Invalid username or password");
// // // // //     }

// // // // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // // // //     // logging in freely. platform_admin has tenantId: null and skips
// // // // //     // this entirely - there's no tenant to check for them.
// // // // //     let tenantFeatureInfo: {
// // // // //       isInternal: boolean;
// // // // //       planFeatures: string[];
// // // // //     } | null = null;
// // // // //     if (user.tenantId) {
// // // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // // //       if (!tenant || tenant.status !== "active") {
// // // // //         throw new ForbiddenError(
// // // // //           "Your company's account is currently suspended. Contact support to restore access.",
// // // // //         );
// // // // //       }
// // // // //       // NEW - resolved once here (reusing the same tenant row already
// // // // //       // fetched for the suspension check above) and returned to the
// // // // //       // frontend, so it knows which features this tenant's plan
// // // // //       // actually includes without a separate round-trip.
// // // // //       const plan = await Plan.findByPk(tenant.plan);
// // // // //       tenantFeatureInfo = {
// // // // //         isInternal: tenant.isInternal,
// // // // //         planFeatures: plan?.features ?? [],
// // // // //       };
// // // // //     }

// // // // //     const role = (user as any).Role;
// // // // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // // // //     const token = signAuthToken({
// // // // //       sub: user.id,
// // // // //       tenantId: user.tenantId,
// // // // //       role: role.name,
// // // // //       scopeLevel: role.scopeLevel,
// // // // //       locationIds,
// // // // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // // // //     });

// // // // //     // NEW - records this login for the audit trail (Login/Logout
// // // // //     // Activity Log). Placed here, after every validation above has
// // // // //     // already succeeded, so a failed attempt (wrong password,
// // // // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // // // //     // forget by design (loginLogService.record() never throws) - a
// // // // //     // logging hiccup must never block a real login.
// // // // //     loginLogService.record({
// // // // //       userId: user.id,
// // // // //       tenantId: user.tenantId,
// // // // //       roleName: role.name,
// // // // //       action: "login",
// // // // //       ipAddress,
// // // // //       userAgent,
// // // // //     });

// // // // //     return {
// // // // //       token,
// // // // //       user: {
// // // // //         id: user.id,
// // // // //         name: user.name,
// // // // //         username: user.username,
// // // // //         role: role.name,
// // // // //         tenantId: user.tenantId,
// // // // //         locationIds,
// // // // //         kioskLocked: user.kioskLocked, // NEW
// // // // //         // NEW - lets the frontend gate nav/UI without a separate
// // // // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // // // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // // // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // // // //       },
// // // // //     };
// // // // //   }

// // // // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // // // //   // logged-in user's current profile using only the token, no separate
// // // // //   // username/password needed.
// // // // //   async getCurrentUser(userId: string) {
// // // // //     const user = await userRepository.findByIdWithRole(userId);
// // // // //     if (!user || !user.isActive) {
// // // // //       throw new NotFoundError("User not found");
// // // // //     }

// // // // //     const role = (user as any).Role;

// // // // //     let isInternal = false;
// // // // //     let planFeatures: string[] = [];
// // // // //     if (user.tenantId) {
// // // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // // //       if (tenant) {
// // // // //         isInternal = tenant.isInternal;
// // // // //         const plan = await Plan.findByPk(tenant.plan);
// // // // //         planFeatures = plan?.features ?? [];
// // // // //       }
// // // // //     }

// // // // //     return {
// // // // //       id: user.id,
// // // // //       name: user.name,
// // // // //       username: user.username,
// // // // //       role: role.name,
// // // // //       tenantId: user.tenantId,
// // // // //       is_internal: isInternal,
// // // // //       plan_features: planFeatures,
// // // // //       kioskLocked: user.kioskLocked, // NEW
// // // // //     };
// // // // //   }

// // // // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // // // //   // that to actually change, rather than being a suggestion nobody acts on.
// // // // //   async changePassword(
// // // // //     userId: string,
// // // // //     oldPassword: string,
// // // // //     newPassword: string,
// // // // //   ): Promise<void> {
// // // // //     const user = await userRepository.findById(userId);
// // // // //     if (!user) {
// // // // //       throw new NotFoundError("User not found");
// // // // //     }

// // // // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // // // //     if (!matches) {
// // // // //       throw new BadRequestError("Current password is incorrect");
// // // // //     }

// // // // //     if (newPassword.length < 8) {
// // // // //       throw new BadRequestError("New password must be at least 8 characters");
// // // // //     }

// // // // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // // // //     await user.save();
// // // // //   }

// // // // //   // Issues a fresh token from a still-valid one, without re-asking for
// // // // //   // username/password - lets a frontend silently extend a session.
// // // // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // // // //     let payload: AuthTokenPayload;
// // // // //     try {
// // // // //       payload = verifyAuthToken(oldToken);
// // // // //     } catch {
// // // // //       throw new UnauthorizedError("Invalid or expired token");
// // // // //     }

// // // // //     const token = signAuthToken({
// // // // //       sub: payload.sub,
// // // // //       tenantId: payload.tenantId,
// // // // //       role: payload.role,
// // // // //       scopeLevel: payload.scopeLevel,
// // // // //       locationIds: payload.locationIds,
// // // // //     });

// // // // //     return { token };
// // // // //   }

// // // // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // // // //   // stateless (no server-side session to invalidate), so this doesn't
// // // // //   // technically "log the user out" - the frontend discards its own
// // // // //   // token regardless of what happens here. What this genuinely does
// // // // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // // // //   // Log shows a complete login+logout picture instead of logins only.
// // // // //   async logout(
// // // // //     userId: string,
// // // // //     tenantId: string | null,
// // // // //     roleName: string,
// // // // //     ipAddress: string | null,
// // // // //     userAgent: string | null,
// // // // //   ): Promise<void> {
// // // // //     await loginLogService.record({
// // // // //       userId,
// // // // //       tenantId,
// // // // //       roleName,
// // // // //       action: "logout",
// // // // //       ipAddress,
// // // // //       userAgent,
// // // // //     });
// // // // //   }

// // // // //   private async resolveLocationIds(
// // // // //     userId: string,
// // // // //     scopeLevel: string,
// // // // //   ): Promise<string[]> {
// // // // //     if (scopeLevel === "location") {
// // // // //       return userRepository.getLocationIds(userId);
// // // // //     }
// // // // //     return [];
// // // // //   }
// // // // // }

// // // // // export default new AuthService();

// // // // import bcrypt from "bcryptjs";
// // // // import { userRepository } from "../repositories/user.repository";
// // // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // // import {
// // // //   UnauthorizedError,
// // // //   NotFoundError,
// // // //   BadRequestError,
// // // //   ForbiddenError,
// // // //   TooManyRequestsError,
// // // // } from "../utils/errors/app.error";
// // // // import Tenant from "../db/models/tenant";
// // // // import Plan from "../db/models/plan";
// // // // import User from "../db/models/user";
// // // // import loginLogService from "./loginLog.service";
// // // // import userSessionService from "./userSession.service";
// // // // import {
// // // //   getRoleDefinition,
// // // //   isRoleAvailableForTenant,
// // // //   isRoleEnabled,
// // // // } from "../constants/roles.registry";

// // // // interface AuthResult {
// // // //   token: string;
// // // //   user: {
// // // //     id: string;
// // // //     name: string;
// // // //     username: string;
// // // //     role: string;
// // // //     tenantId: string | null;
// // // //     locationIds: string[];
// // // //     is_internal: boolean;
// // // //     plan_features: string[];
// // // //     kioskLocked: boolean;
// // // //   };
// // // // }

// // // // // Phase 1A - temporary lockout after repeated wrong passwords.
// // // // // 5 wrong passwords in a row -> that account cannot sign in for 15 minutes.
// // // // // A correct password resets the counter. Tunable without a code change.
// // // // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // // // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;

// // // // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // // // password" take about the same time and can't be told apart by timing.
// // // // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // // // const SUSPENDED_MESSAGE =
// // // //   "Your company's account is currently suspended. Contact support to restore access.";

// // // // class AuthService {
// // // //   async login(
// // // //     username: string,
// // // //     password: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<AuthResult> {
// // // //     const user = await userRepository.findByUsernameWithRole(username);
// // // //     if (!user) {
// // // //       // Same error for "no such user" and "wrong password" on purpose -
// // // //       // never reveal which one it was, that leaks which usernames exist.
// // // //       await bcrypt.compare(password, DUMMY_HASH);
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     const role = (user as any).Role;
// // // //     const logFail = (reason: string) =>
// // // //       loginLogService.record({
// // // //         userId: user.id,
// // // //         tenantId: user.tenantId,
// // // //         roleName: role.name,
// // // //         action: "login_failed",
// // // //         reason,
// // // //         ipAddress,
// // // //         userAgent,
// // // //       });

// // // //     // Locked: don't even look at the password while the lock is on, so a
// // // //     // guesser gets nothing from the lock window.
// // // //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// // // //       const minutes = Math.max(
// // // //         1,
// // // //         Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000),
// // // //       );
// // // //       logFail("locked");
// // // //       throw new TooManyRequestsError(
// // // //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// // // //       );
// // // //     }

// // // //     if (!user.isActive) {
// // // //       await bcrypt.compare(password, DUMMY_HASH);
// // // //       logFail("inactive");
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     const passwordMatches = await bcrypt.compare(password, user.passwordHash);
// // // //     if (!passwordMatches) {
// // // //       await this.registerFailedAttempt(user.id);
// // // //       logFail("wrong_password");
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     // Phase 1B - a role that is defined in the registry but not switched on
// // // //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// // // //     // for it was created by hand. Roles unknown to the registry keep the old
// // // //     // behaviour.
// // // //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// // // //       logFail("role_disabled");
// // // //       throw new ForbiddenError(
// // // //         "This account type is not enabled yet. Please contact support.",
// // // //       );
// // // //     }

// // // //     // The actual gap that let a suspended tenant's staff keep logging in
// // // //     // freely. platform_admin has tenantId: null and skips this entirely -
// // // //     // there's no tenant to check for them.
// // // //     let tenantFeatureInfo: {
// // // //       isInternal: boolean;
// // // //       planFeatures: string[];
// // // //     } | null = null;
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (!tenant || tenant.status !== "active") {
// // // //         logFail("tenant_suspended");
// // // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // // //       }
// // // //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// // // //         logFail("role_not_available");
// // // //         throw new ForbiddenError(
// // // //           "This account type is not available for your company. Please contact support.",
// // // //         );
// // // //       }
// // // //       // Resolved once here (reusing the same tenant row already fetched for
// // // //       // the suspension check above) and returned to the frontend, so it
// // // //       // knows which features this tenant's plan actually includes without a
// // // //       // separate round-trip.
// // // //       const plan = await Plan.findByPk(tenant.plan);
// // // //       tenantFeatureInfo = {
// // // //         isInternal: tenant.isInternal,
// // // //         planFeatures: plan?.features ?? [],
// // // //       };
// // // //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// // // //       // A tenant-only role row with no tenant attached: refuse.
// // // //       logFail("role_not_available");
// // // //       throw new ForbiddenError(
// // // //         "This account type is not available. Please contact support.",
// // // //       );
// // // //     }

// // // //     // Correct password: forget earlier wrong guesses.
// // // //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// // // //       await User.update(
// // // //         { failedLoginCount: 0, lockedUntil: null },
// // // //         { where: { id: user.id } },
// // // //       );
// // // //     }

// // // //     const payload = await this.buildTokenPayload(user, role);
// // // //     const token = signAuthToken(payload);

// // // //     // Records this login for the audit trail (Login/Logout Activity Log).
// // // //     // Placed here, after every validation above has already succeeded, so a
// // // //     // failed attempt is recorded as "login_failed", never as a "login".
// // // //     // Fire-and-forget by design (loginLogService.record() never throws) - a
// // // //     // logging hiccup must never block a real login.
// // // //     loginLogService.record({
// // // //       userId: user.id,
// // // //       tenantId: user.tenantId,
// // // //       roleName: role.name,
// // // //       action: "login",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });

// // // //     return {
// // // //       token,
// // // //       user: {
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: role.name,
// // // //         tenantId: user.tenantId,
// // // //         locationIds: payload.locationIds,
// // // //         kioskLocked: user.kioskLocked,
// // // //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// // // //         // null/empty for platform_admin (no tenant).
// // // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // // //       },
// // // //     };
// // // //   }

// // // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // // //   // logged-in user's current profile using only the token, no separate
// // // //   // username/password needed.
// // // //   async getCurrentUser(userId: string) {
// // // //     const user = await userRepository.findByIdWithRole(userId);
// // // //     if (!user || !user.isActive) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const role = (user as any).Role;

// // // //     let isInternal = false;
// // // //     let planFeatures: string[] = [];
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (tenant) {
// // // //         isInternal = tenant.isInternal;
// // // //         const plan = await Plan.findByPk(tenant.plan);
// // // //         planFeatures = plan?.features ?? [];
// // // //       }
// // // //     }

// // // //     return {
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: role.name,
// // // //       tenantId: user.tenantId,
// // // //       is_internal: isInternal,
// // // //       plan_features: planFeatures,
// // // //       kioskLocked: user.kioskLocked,
// // // //     };
// // // //   }

// // // //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// // // //   // actually change, rather than being a suggestion nobody acts on.
// // // //   //
// // // //   // Phase 1A - a new password ends every OLDER session of this user (their
// // // //   // token_version is bumped), so a stolen token stops working. The caller
// // // //   // gets a fresh token back so the screen they are on keeps working.
// // // //   async changePassword(
// // // //     userId: string,
// // // //     oldPassword: string,
// // // //     newPassword: string,
// // // //   ): Promise<{ token: string }> {
// // // //     const user = await userRepository.findByIdWithRole(userId);
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// // // //     if (!matches) {
// // // //       throw new BadRequestError("Current password is incorrect");
// // // //     }

// // // //     if (newPassword.length < 8) {
// // // //       throw new BadRequestError("New password must be at least 8 characters");
// // // //     }

// // // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // // //     await User.update(
// // // //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// // // //       { where: { id: userId } },
// // // //     );
// // // //     await userSessionService.revokeAllSessions(userId);

// // // //     const fresh = await userRepository.findByIdWithRole(userId);
// // // //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// // // //     return { token: signAuthToken(payload) };
// // // //   }

// // // //   // Issues a fresh token from a still-valid one, without re-asking for
// // // //   // username/password - lets a frontend silently extend a session.
// // // //   //
// // // //   // Phase 1A - the new token is built from the user's CURRENT database row,
// // // //   // not copied from the old token. So a refresh now (a) stops for a
// // // //   // deactivated user or a revoked session, (b) picks up a changed role or
// // // //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// // // //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// // // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // // //     let payload: AuthTokenPayload;
// // // //     try {
// // // //       payload = verifyAuthToken(oldToken);
// // // //     } catch {
// // // //       throw new UnauthorizedError("Invalid or expired token");
// // // //     }

// // // //     const user = await userRepository.findByIdWithRole(payload.sub);
// // // //     if (!user || !user.isActive) {
// // // //       throw new UnauthorizedError("Invalid or expired token");
// // // //     }
// // // //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// // // //       throw new UnauthorizedError(
// // // //         "Your session has ended. Please sign in again.",
// // // //       );
// // // //     }
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (!tenant || tenant.status !== "active") {
// // // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // // //       }
// // // //     }

// // // //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// // // //     return { token: signAuthToken(fresh) };
// // // //   }

// // // //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// // // //   // this doesn't technically "log the user out" - the frontend discards its
// // // //   // own token regardless of what happens here. What this genuinely does is
// // // //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// // // //   // complete login+logout picture instead of logins only.
// // // //   async logout(
// // // //     userId: string,
// // // //     tenantId: string | null,
// // // //     roleName: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<void> {
// // // //     await loginLogService.record({
// // // //       userId,
// // // //       tenantId,
// // // //       roleName,
// // // //       action: "logout",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });
// // // //   }

// // // //   // One wrong password: count it atomically, and lock the account once the
// // // //   // limit is reached.
// // // //   private async registerFailedAttempt(userId: string): Promise<void> {
// // // //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// // // //     const row = await User.findByPk(userId, {
// // // //       attributes: ["id", "failedLoginCount"],
// // // //     });
// // // //     if (row && row.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
// // // //       await User.update(
// // // //         {
// // // //           lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
// // // //           failedLoginCount: 0,
// // // //         },
// // // //         { where: { id: userId } },
// // // //       );
// // // //     }
// // // //   }

// // // //   // Single place that turns a user row into a JWT payload, used by login,
// // // //   // refresh and change-password so they can never drift apart.
// // // //   private async buildTokenPayload(
// // // //     user: User,
// // // //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// // // //   ): Promise<AuthTokenPayload> {
// // // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// // // //     return {
// // // //       sub: user.id,
// // // //       tenantId: user.tenantId,
// // // //       role: role.name,
// // // //       scopeLevel: role.scopeLevel,
// // // //       locationIds,
// // // //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// // // //       tv: user.tokenVersion ?? 0,
// // // //     };
// // // //   }

// // // //   private async resolveLocationIds(
// // // //     userId: string,
// // // //     scopeLevel: string,
// // // //   ): Promise<string[]> {
// // // //     if (scopeLevel === "location") {
// // // //       return userRepository.getLocationIds(userId);
// // // //     }
// // // //     return [];
// // // //   }
// // // // }

// // // // export default new AuthService();

// // // // import bcrypt from "bcryptjs";
// // // // import { userRepository } from "../repositories/user.repository";
// // // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // // import {
// // // //   UnauthorizedError,
// // // //   NotFoundError,
// // // //   BadRequestError,
// // // //   ForbiddenError,
// // // // } from "../utils/errors/app.error";
// // // // import Tenant from "../db/models/tenant";
// // // // import Plan from "../db/models/plan";
// // // // import loginLogService from "./loginLog.service";

// // // // interface AuthResult {
// // // //   token: string;
// // // //   user: {
// // // //     id: string;
// // // //     name: string;
// // // //     username: string;
// // // //     role: string;
// // // //     tenantId: string | null;
// // // //     locationIds: string[];
// // // //     is_internal: boolean;
// // // //     plan_features: string[];
// // // //     kioskLocked: boolean;
// // // //   };
// // // // }

// // // // class AuthService {
// // // //   async login(
// // // //     username: string,
// // // //     password: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<AuthResult> {
// // // //     const user = await userRepository.findByUsernameWithRole(username);
// // // //     if (!user || !user.isActive) {
// // // //       // Same error for "no such user" and "wrong password" on purpose -
// // // //       // never reveal which one it was, that leaks which usernames exist.
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // // //     if (!passwordMatches) {
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // // //     // logging in freely. platform_admin has tenantId: null and skips
// // // //     // this entirely - there's no tenant to check for them.
// // // //     let tenantFeatureInfo: {
// // // //       isInternal: boolean;
// // // //       planFeatures: string[];
// // // //     } | null = null;
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (!tenant || tenant.status !== "active") {
// // // //         throw new ForbiddenError(
// // // //           "Your company's account is currently suspended. Contact support to restore access.",
// // // //         );
// // // //       }
// // // //       // NEW - resolved once here (reusing the same tenant row already
// // // //       // fetched for the suspension check above) and returned to the
// // // //       // frontend, so it knows which features this tenant's plan
// // // //       // actually includes without a separate round-trip.
// // // //       const plan = await Plan.findByPk(tenant.plan);
// // // //       tenantFeatureInfo = {
// // // //         isInternal: tenant.isInternal,
// // // //         planFeatures: plan?.features ?? [],
// // // //       };
// // // //     }

// // // //     const role = (user as any).Role;
// // // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // // //     const token = signAuthToken({
// // // //       sub: user.id,
// // // //       tenantId: user.tenantId,
// // // //       role: role.name,
// // // //       scopeLevel: role.scopeLevel,
// // // //       locationIds,
// // // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // // //     });

// // // //     // NEW - records this login for the audit trail (Login/Logout
// // // //     // Activity Log). Placed here, after every validation above has
// // // //     // already succeeded, so a failed attempt (wrong password,
// // // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // // //     // forget by design (loginLogService.record() never throws) - a
// // // //     // logging hiccup must never block a real login.
// // // //     loginLogService.record({
// // // //       userId: user.id,
// // // //       tenantId: user.tenantId,
// // // //       roleName: role.name,
// // // //       action: "login",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });

// // // //     return {
// // // //       token,
// // // //       user: {
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: role.name,
// // // //         tenantId: user.tenantId,
// // // //         locationIds,
// // // //         kioskLocked: user.kioskLocked, // NEW
// // // //         // NEW - lets the frontend gate nav/UI without a separate
// // // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // // //       },
// // // //     };
// // // //   }

// // // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // // //   // logged-in user's current profile using only the token, no separate
// // // //   // username/password needed.
// // // //   async getCurrentUser(userId: string) {
// // // //     const user = await userRepository.findByIdWithRole(userId);
// // // //     if (!user || !user.isActive) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const role = (user as any).Role;

// // // //     let isInternal = false;
// // // //     let planFeatures: string[] = [];
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (tenant) {
// // // //         isInternal = tenant.isInternal;
// // // //         const plan = await Plan.findByPk(tenant.plan);
// // // //         planFeatures = plan?.features ?? [];
// // // //       }
// // // //     }

// // // //     return {
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: role.name,
// // // //       tenantId: user.tenantId,
// // // //       is_internal: isInternal,
// // // //       plan_features: planFeatures,
// // // //       kioskLocked: user.kioskLocked, // NEW
// // // //     };
// // // //   }

// // // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // // //   // that to actually change, rather than being a suggestion nobody acts on.
// // // //   async changePassword(
// // // //     userId: string,
// // // //     oldPassword: string,
// // // //     newPassword: string,
// // // //   ): Promise<void> {
// // // //     const user = await userRepository.findById(userId);
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // // //     if (!matches) {
// // // //       throw new BadRequestError("Current password is incorrect");
// // // //     }

// // // //     if (newPassword.length < 8) {
// // // //       throw new BadRequestError("New password must be at least 8 characters");
// // // //     }

// // // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // // //     await user.save();
// // // //   }

// // // //   // Issues a fresh token from a still-valid one, without re-asking for
// // // //   // username/password - lets a frontend silently extend a session.
// // // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // // //     let payload: AuthTokenPayload;
// // // //     try {
// // // //       payload = verifyAuthToken(oldToken);
// // // //     } catch {
// // // //       throw new UnauthorizedError("Invalid or expired token");
// // // //     }

// // // //     const token = signAuthToken({
// // // //       sub: payload.sub,
// // // //       tenantId: payload.tenantId,
// // // //       role: payload.role,
// // // //       scopeLevel: payload.scopeLevel,
// // // //       locationIds: payload.locationIds,
// // // //     });

// // // //     return { token };
// // // //   }

// // // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // // //   // stateless (no server-side session to invalidate), so this doesn't
// // // //   // technically "log the user out" - the frontend discards its own
// // // //   // token regardless of what happens here. What this genuinely does
// // // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // // //   // Log shows a complete login+logout picture instead of logins only.
// // // //   async logout(
// // // //     userId: string,
// // // //     tenantId: string | null,
// // // //     roleName: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<void> {
// // // //     await loginLogService.record({
// // // //       userId,
// // // //       tenantId,
// // // //       roleName,
// // // //       action: "logout",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });
// // // //   }

// // // //   private async resolveLocationIds(
// // // //     userId: string,
// // // //     scopeLevel: string,
// // // //   ): Promise<string[]> {
// // // //     if (scopeLevel === "location") {
// // // //       return userRepository.getLocationIds(userId);
// // // //     }
// // // //     return [];
// // // //   }
// // // // }

// // // // export default new AuthService();

// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // import {
// // //   UnauthorizedError,
// // //   NotFoundError,
// // //   BadRequestError,
// // //   ForbiddenError,
// // //   TooManyRequestsError,
// // // } from "../utils/errors/app.error";
// // // import Tenant from "../db/models/tenant";
// // // import Plan from "../db/models/plan";
// // // import User from "../db/models/user";
// // // import loginLogService from "./loginLog.service";
// // // import { splitLoginId } from "../utils/usernameRules";
// // // import userSessionService from "./userSession.service";
// // // import {
// // //   getRoleDefinition,
// // //   isRoleAvailableForTenant,
// // //   isRoleEnabled,
// // // } from "../constants/roles.registry";

// // // interface AuthResult {
// // //   token: string;
// // //   user: {
// // //     id: string;
// // //     name: string;
// // //     username: string;
// // //     role: string;
// // //     tenantId: string | null;
// // //     locationIds: string[];
// // //     is_internal: boolean;
// // //     plan_features: string[];
// // //     kioskLocked: boolean;
// // //     // NEW - the company's sign-in code (null for platform staff). The app can
// // //     // remember it so next time "ravi" is enough.
// // //     companyCode: string | null;
// // //   };
// // // }

// // // // Phase 1A - temporary lockout after repeated wrong passwords.
// // // // 5 wrong passwords in a row -> that account cannot sign in for 15 minutes.
// // // // A correct password resets the counter. Tunable without a code change.
// // // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;

// // // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // // password" take about the same time and can't be told apart by timing.
// // // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // // // When the sign-in has no company code and several companies share the
// // // // username, we tell them apart by password - but only up to this many
// // // // accounts. Above it the user is asked for the company code instead.
// // // const MAX_SHARED_USERNAME_CHECK = 5;

// // // const SUSPENDED_MESSAGE =
// // //   "Your company's account is currently suspended. Contact support to restore access.";

// // // class AuthService {
// // //   async login(
// // //     username: string,
// // //     password: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //     // NEW - both optional. Old clients send neither and behave exactly as
// // //     // before. `tenant` = company code (slug); `scope: "platform"` = platform
// // //     // staff sign-in.
// // //     opts: { tenant?: string; scope?: "platform" } = {},
// // //   ): Promise<AuthResult> {
// // //     const user = await this.resolveLoginUser(username, password, opts);
// // //     if (!user) {
// // //       // Same error for "no such user" and "wrong password" on purpose -
// // //       // never reveal which one it was, that leaks which usernames exist.
// // //       await bcrypt.compare(password, DUMMY_HASH);
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const role = (user as any).Role;
// // //     const logFail = (reason: string) =>
// // //       loginLogService.record({
// // //         userId: user.id,
// // //         tenantId: user.tenantId,
// // //         roleName: role.name,
// // //         action: "login_failed",
// // //         reason,
// // //         ipAddress,
// // //         userAgent,
// // //       });

// // //     // Locked: don't even look at the password while the lock is on, so a
// // //     // guesser gets nothing from the lock window.
// // //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// // //       const minutes = Math.max(
// // //         1,
// // //         Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000),
// // //       );
// // //       logFail("locked");
// // //       throw new TooManyRequestsError(
// // //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// // //       );
// // //     }

// // //     if (!user.isActive) {
// // //       await bcrypt.compare(password, DUMMY_HASH);
// // //       logFail("inactive");
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const passwordMatches = await bcrypt.compare(password, user.passwordHash);
// // //     if (!passwordMatches) {
// // //       await this.registerFailedAttempt(user.id);
// // //       logFail("wrong_password");
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     // Phase 1B - a role that is defined in the registry but not switched on
// // //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// // //     // for it was created by hand. Roles unknown to the registry keep the old
// // //     // behaviour.
// // //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// // //       logFail("role_disabled");
// // //       throw new ForbiddenError(
// // //         "This account type is not enabled yet. Please contact support.",
// // //       );
// // //     }

// // //     // The actual gap that let a suspended tenant's staff keep logging in
// // //     // freely. platform_admin has tenantId: null and skips this entirely -
// // //     // there's no tenant to check for them.
// // //     let tenantFeatureInfo: {
// // //       isInternal: boolean;
// // //       planFeatures: string[];
// // //       slug: string;
// // //     } | null = null;
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         logFail("tenant_suspended");
// // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // //       }
// // //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// // //         logFail("role_not_available");
// // //         throw new ForbiddenError(
// // //           "This account type is not available for your company. Please contact support.",
// // //         );
// // //       }
// // //       // Resolved once here (reusing the same tenant row already fetched for
// // //       // the suspension check above) and returned to the frontend, so it
// // //       // knows which features this tenant's plan actually includes without a
// // //       // separate round-trip.
// // //       const plan = await Plan.findByPk(tenant.plan);
// // //       tenantFeatureInfo = {
// // //         isInternal: tenant.isInternal,
// // //         planFeatures: plan?.features ?? [],
// // //         slug: tenant.slug,
// // //       };
// // //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// // //       // A tenant-only role row with no tenant attached: refuse.
// // //       logFail("role_not_available");
// // //       throw new ForbiddenError(
// // //         "This account type is not available. Please contact support.",
// // //       );
// // //     }

// // //     // Correct password: forget earlier wrong guesses.
// // //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// // //       await User.update(
// // //         { failedLoginCount: 0, lockedUntil: null },
// // //         { where: { id: user.id } },
// // //       );
// // //     }

// // //     const payload = await this.buildTokenPayload(user, role);
// // //     const token = signAuthToken(payload);

// // //     // Records this login for the audit trail (Login/Logout Activity Log).
// // //     // Placed here, after every validation above has already succeeded, so a
// // //     // failed attempt is recorded as "login_failed", never as a "login".
// // //     // Fire-and-forget by design (loginLogService.record() never throws) - a
// // //     // logging hiccup must never block a real login.
// // //     loginLogService.record({
// // //       userId: user.id,
// // //       tenantId: user.tenantId,
// // //       roleName: role.name,
// // //       action: "login",
// // //       ipAddress,
// // //       userAgent,
// // //     });

// // //     return {
// // //       token,
// // //       user: {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         tenantId: user.tenantId,
// // //         locationIds: payload.locationIds,
// // //         kioskLocked: user.kioskLocked,
// // //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// // //         // null/empty for platform_admin (no tenant).
// // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // //         companyCode: tenantFeatureInfo?.slug ?? null,
// // //       },
// // //     };
// // //   }

// // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // //   // logged-in user's current profile using only the token, no separate
// // //   // username/password needed.
// // //   async getCurrentUser(userId: string) {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user || !user.isActive) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const role = (user as any).Role;

// // //     let isInternal = false;
// // //     let planFeatures: string[] = [];
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (tenant) {
// // //         isInternal = tenant.isInternal;
// // //         const plan = await Plan.findByPk(tenant.plan);
// // //         planFeatures = plan?.features ?? [];
// // //       }
// // //     }

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       tenantId: user.tenantId,
// // //       is_internal: isInternal,
// // //       plan_features: planFeatures,
// // //       kioskLocked: user.kioskLocked,
// // //     };
// // //   }

// // //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// // //   // actually change, rather than being a suggestion nobody acts on.
// // //   //
// // //   // Phase 1A - a new password ends every OLDER session of this user (their
// // //   // token_version is bumped), so a stolen token stops working. The caller
// // //   // gets a fresh token back so the screen they are on keeps working.
// // //   async changePassword(
// // //     userId: string,
// // //     oldPassword: string,
// // //     newPassword: string,
// // //   ): Promise<{ token: string }> {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// // //     if (!matches) {
// // //       throw new BadRequestError("Current password is incorrect");
// // //     }

// // //     if (newPassword.length < 8) {
// // //       throw new BadRequestError("New password must be at least 8 characters");
// // //     }

// // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // //     await User.update(
// // //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// // //       { where: { id: userId } },
// // //     );
// // //     await userSessionService.revokeAllSessions(userId);

// // //     const fresh = await userRepository.findByIdWithRole(userId);
// // //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// // //     return { token: signAuthToken(payload) };
// // //   }

// // //   // Issues a fresh token from a still-valid one, without re-asking for
// // //   // username/password - lets a frontend silently extend a session.
// // //   //
// // //   // Phase 1A - the new token is built from the user's CURRENT database row,
// // //   // not copied from the old token. So a refresh now (a) stops for a
// // //   // deactivated user or a revoked session, (b) picks up a changed role or
// // //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// // //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // //     let payload: AuthTokenPayload;
// // //     try {
// // //       payload = verifyAuthToken(oldToken);
// // //     } catch {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }

// // //     const user = await userRepository.findByIdWithRole(payload.sub);
// // //     if (!user || !user.isActive) {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }
// // //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// // //       throw new UnauthorizedError(
// // //         "Your session has ended. Please sign in again.",
// // //       );
// // //     }
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // //       }
// // //     }

// // //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// // //     return { token: signAuthToken(fresh) };
// // //   }

// // //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// // //   // this doesn't technically "log the user out" - the frontend discards its
// // //   // own token regardless of what happens here. What this genuinely does is
// // //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// // //   // complete login+logout picture instead of logins only.
// // //   async logout(
// // //     userId: string,
// // //     tenantId: string | null,
// // //     roleName: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<void> {
// // //     await loginLogService.record({
// // //       userId,
// // //       tenantId,
// // //       roleName,
// // //       action: "logout",
// // //       ipAddress,
// // //       userAgent,
// // //     });
// // //   }

// // //   // NEW - picks WHICH account a sign-in is for.
// // //   //   * company code given   -> only that company's user
// // //   //   * scope "platform"     -> only platform staff
// // //   //   * neither (old clients)-> every account with this username
// // //   // Zero or one candidate is returned as-is, so the sign-in that follows is
// // //   // identical to before. Only when several companies share the username do we
// // //   // use the password to tell them apart: exactly one match signs in, several
// // //   // matches ask for the company code, none behaves like a wrong password (and
// // //   // is counted against every candidate, like any wrong password). Locked
// // //   // accounts are never password-checked, so a lockout can't be used to probe
// // //   // passwords.
// // //   private async resolveLoginUser(
// // //     username: string,
// // //     password: string,
// // //     opts: { tenant?: string; scope?: "platform" },
// // //   ): Promise<User | null> {
// // //     let candidates: User[];
// // //     if (opts.scope === "platform") {
// // //       const u = await userRepository.findByUsernameInScope(username, null);
// // //       candidates = u ? [u] : [];
// // //     } else if (opts.tenant) {
// // //       const tenant = await Tenant.findOne({ where: { slug: opts.tenant } });
// // //       let u = tenant
// // //         ? await userRepository.findByUsernameInScope(username, tenant.id)
// // //         : null;
// // //       // "ravi@gameon" together with company code "gameon" is the same thing.
// // //       if (!u && tenant) {
// // //         const split = splitLoginId(username);
// // //         if (split && split.company === tenant.slug.toLowerCase()) {
// // //           u = await userRepository.findByUsernameInScope(
// // //             split.local,
// // //             tenant.id,
// // //           );
// // //         }
// // //       }
// // //       candidates = u ? [u] : [];
// // //     } else {
// // //       // One more than the limit, so "too many" can be told from "exactly the
// // //       // limit".
// // //       candidates = await userRepository.findAllByUsernameWithRole(
// // //         username,
// // //         MAX_SHARED_USERNAME_CHECK + 1,
// // //       );
// // //       // Nobody has exactly this username: read it as a Login ID
// // //       // ("ravi@gameon" = user "ravi" of company "gameon"). A stored username
// // //       // that really contains an @ (an email) is always tried first above.
// // //       if (candidates.length === 0) {
// // //         const split = splitLoginId(username);
// // //         if (split) {
// // //           const t = await Tenant.findOne({ where: { slug: split.company } });
// // //           const u = t
// // //             ? await userRepository.findByUsernameInScope(split.local, t.id)
// // //             : null;
// // //           if (u) candidates = [u];
// // //         }
// // //       }
// // //     }

// // //     if (candidates.length <= 1) return candidates[0] ?? null;
// // //     // A very common username ("admin") shared by many companies: don't try
// // //     // every password (slow, and a wrong guess would be counted against
// // //     // strangers) - just ask for the company code.
// // //     if (candidates.length > MAX_SHARED_USERNAME_CHECK) {
// // //       throw new BadRequestError(
// // //         "More than one account uses this username. Enter your company code to sign in.",
// // //       );
// // //     }

// // //     const now = Date.now();
// // //     const isLocked = (c: User) =>
// // //       !!c.lockedUntil && c.lockedUntil.getTime() > now;
// // //     const usable = candidates.filter((c) => c.isActive && !isLocked(c));

// // //     const matches: User[] = [];
// // //     for (const c of usable) {
// // //       if (await bcrypt.compare(password, c.passwordHash)) matches.push(c);
// // //     }
// // //     if (matches.length === 1) return matches[0];
// // //     if (matches.length > 1) {
// // //       throw new BadRequestError(
// // //         "More than one account uses this username. Enter your company code to sign in.",
// // //       );
// // //     }

// // //     const locked = candidates.filter(isLocked);
// // //     if (locked.length > 0) {
// // //       const until = Math.max(...locked.map((c) => c.lockedUntil!.getTime()));
// // //       const minutes = Math.max(1, Math.ceil((until - now) / 60_000));
// // //       throw new TooManyRequestsError(
// // //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// // //       );
// // //     }
// // //     for (const c of usable) await this.registerFailedAttempt(c.id);
// // //     return null;
// // //   }

// // //   // One wrong password: count it atomically, and lock the account once the
// // //   // limit is reached.
// // //   private async registerFailedAttempt(userId: string): Promise<void> {
// // //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// // //     const row = await User.findByPk(userId, {
// // //       attributes: ["id", "failedLoginCount"],
// // //     });
// // //     if (row && row.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
// // //       await User.update(
// // //         {
// // //           lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
// // //           failedLoginCount: 0,
// // //         },
// // //         { where: { id: userId } },
// // //       );
// // //     }
// // //   }

// // //   // Single place that turns a user row into a JWT payload, used by login,
// // //   // refresh and change-password so they can never drift apart.
// // //   private async buildTokenPayload(
// // //     user: User,
// // //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// // //   ): Promise<AuthTokenPayload> {
// // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// // //     return {
// // //       sub: user.id,
// // //       tenantId: user.tenantId,
// // //       role: role.name,
// // //       scopeLevel: role.scopeLevel,
// // //       locationIds,
// // //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// // //       tv: user.tokenVersion ?? 0,
// // //     };
// // //   }

// // //   private async resolveLocationIds(
// // //     userId: string,
// // //     scopeLevel: string,
// // //   ): Promise<string[]> {
// // //     if (scopeLevel === "location") {
// // //       return userRepository.getLocationIds(userId);
// // //     }
// // //     return [];
// // //   }
// // // }

// // // export default new AuthService();

// // // // import bcrypt from "bcryptjs";
// // // // import { userRepository } from "../repositories/user.repository";
// // // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // // import {
// // // //   UnauthorizedError,
// // // //   NotFoundError,
// // // //   BadRequestError,
// // // //   ForbiddenError,
// // // // } from "../utils/errors/app.error";
// // // // import Tenant from "../db/models/tenant";
// // // // import Plan from "../db/models/plan";
// // // // import loginLogService from "./loginLog.service";

// // // // interface AuthResult {
// // // //   token: string;
// // // //   user: {
// // // //     id: string;
// // // //     name: string;
// // // //     username: string;
// // // //     role: string;
// // // //     tenantId: string | null;
// // // //     locationIds: string[];
// // // //     is_internal: boolean;
// // // //     plan_features: string[];
// // // //     kioskLocked: boolean;
// // // //   };
// // // // }

// // // // class AuthService {
// // // //   async login(
// // // //     username: string,
// // // //     password: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<AuthResult> {
// // // //     const user = await userRepository.findByUsernameWithRole(username);
// // // //     if (!user || !user.isActive) {
// // // //       // Same error for "no such user" and "wrong password" on purpose -
// // // //       // never reveal which one it was, that leaks which usernames exist.
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // // //     if (!passwordMatches) {
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // // //     // logging in freely. platform_admin has tenantId: null and skips
// // // //     // this entirely - there's no tenant to check for them.
// // // //     let tenantFeatureInfo: {
// // // //       isInternal: boolean;
// // // //       planFeatures: string[];
// // // //     } | null = null;
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (!tenant || tenant.status !== "active") {
// // // //         throw new ForbiddenError(
// // // //           "Your company's account is currently suspended. Contact support to restore access.",
// // // //         );
// // // //       }
// // // //       // NEW - resolved once here (reusing the same tenant row already
// // // //       // fetched for the suspension check above) and returned to the
// // // //       // frontend, so it knows which features this tenant's plan
// // // //       // actually includes without a separate round-trip.
// // // //       const plan = await Plan.findByPk(tenant.plan);
// // // //       tenantFeatureInfo = {
// // // //         isInternal: tenant.isInternal,
// // // //         planFeatures: plan?.features ?? [],
// // // //       };
// // // //     }

// // // //     const role = (user as any).Role;
// // // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // // //     const token = signAuthToken({
// // // //       sub: user.id,
// // // //       tenantId: user.tenantId,
// // // //       role: role.name,
// // // //       scopeLevel: role.scopeLevel,
// // // //       locationIds,
// // // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // // //     });

// // // //     // NEW - records this login for the audit trail (Login/Logout
// // // //     // Activity Log). Placed here, after every validation above has
// // // //     // already succeeded, so a failed attempt (wrong password,
// // // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // // //     // forget by design (loginLogService.record() never throws) - a
// // // //     // logging hiccup must never block a real login.
// // // //     loginLogService.record({
// // // //       userId: user.id,
// // // //       tenantId: user.tenantId,
// // // //       roleName: role.name,
// // // //       action: "login",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });

// // // //     return {
// // // //       token,
// // // //       user: {
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: role.name,
// // // //         tenantId: user.tenantId,
// // // //         locationIds,
// // // //         kioskLocked: user.kioskLocked, // NEW
// // // //         // NEW - lets the frontend gate nav/UI without a separate
// // // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // // //       },
// // // //     };
// // // //   }

// // // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // // //   // logged-in user's current profile using only the token, no separate
// // // //   // username/password needed.
// // // //   async getCurrentUser(userId: string) {
// // // //     const user = await userRepository.findByIdWithRole(userId);
// // // //     if (!user || !user.isActive) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const role = (user as any).Role;

// // // //     let isInternal = false;
// // // //     let planFeatures: string[] = [];
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (tenant) {
// // // //         isInternal = tenant.isInternal;
// // // //         const plan = await Plan.findByPk(tenant.plan);
// // // //         planFeatures = plan?.features ?? [];
// // // //       }
// // // //     }

// // // //     return {
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: role.name,
// // // //       tenantId: user.tenantId,
// // // //       is_internal: isInternal,
// // // //       plan_features: planFeatures,
// // // //       kioskLocked: user.kioskLocked, // NEW
// // // //     };
// // // //   }

// // // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // // //   // that to actually change, rather than being a suggestion nobody acts on.
// // // //   async changePassword(
// // // //     userId: string,
// // // //     oldPassword: string,
// // // //     newPassword: string,
// // // //   ): Promise<void> {
// // // //     const user = await userRepository.findById(userId);
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // // //     if (!matches) {
// // // //       throw new BadRequestError("Current password is incorrect");
// // // //     }

// // // //     if (newPassword.length < 8) {
// // // //       throw new BadRequestError("New password must be at least 8 characters");
// // // //     }

// // // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // // //     await user.save();
// // // //   }

// // // //   // Issues a fresh token from a still-valid one, without re-asking for
// // // //   // username/password - lets a frontend silently extend a session.
// // // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // // //     let payload: AuthTokenPayload;
// // // //     try {
// // // //       payload = verifyAuthToken(oldToken);
// // // //     } catch {
// // // //       throw new UnauthorizedError("Invalid or expired token");
// // // //     }

// // // //     const token = signAuthToken({
// // // //       sub: payload.sub,
// // // //       tenantId: payload.tenantId,
// // // //       role: payload.role,
// // // //       scopeLevel: payload.scopeLevel,
// // // //       locationIds: payload.locationIds,
// // // //     });

// // // //     return { token };
// // // //   }

// // // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // // //   // stateless (no server-side session to invalidate), so this doesn't
// // // //   // technically "log the user out" - the frontend discards its own
// // // //   // token regardless of what happens here. What this genuinely does
// // // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // // //   // Log shows a complete login+logout picture instead of logins only.
// // // //   async logout(
// // // //     userId: string,
// // // //     tenantId: string | null,
// // // //     roleName: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<void> {
// // // //     await loginLogService.record({
// // // //       userId,
// // // //       tenantId,
// // // //       roleName,
// // // //       action: "logout",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });
// // // //   }

// // // //   private async resolveLocationIds(
// // // //     userId: string,
// // // //     scopeLevel: string,
// // // //   ): Promise<string[]> {
// // // //     if (scopeLevel === "location") {
// // // //       return userRepository.getLocationIds(userId);
// // // //     }
// // // //     return [];
// // // //   }
// // // // }

// // // // export default new AuthService();

// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // import {
// // //   UnauthorizedError,
// // //   NotFoundError,
// // //   BadRequestError,
// // //   ForbiddenError,
// // //   TooManyRequestsError,
// // // } from "../utils/errors/app.error";
// // // import Tenant from "../db/models/tenant";
// // // import Plan from "../db/models/plan";
// // // import User from "../db/models/user";
// // // import loginLogService from "./loginLog.service";
// // // import userSessionService from "./userSession.service";
// // // import {
// // //   getRoleDefinition,
// // //   isRoleAvailableForTenant,
// // //   isRoleEnabled,
// // // } from "../constants/roles.registry";

// // // interface AuthResult {
// // //   token: string;
// // //   user: {
// // //     id: string;
// // //     name: string;
// // //     username: string;
// // //     role: string;
// // //     tenantId: string | null;
// // //     locationIds: string[];
// // //     is_internal: boolean;
// // //     plan_features: string[];
// // //     kioskLocked: boolean;
// // //   };
// // // }

// // // // Phase 1A - temporary lockout after repeated wrong passwords.
// // // // 5 wrong passwords in a row -> that account cannot sign in for 15 minutes.
// // // // A correct password resets the counter. Tunable without a code change.
// // // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;

// // // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // // password" take about the same time and can't be told apart by timing.
// // // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // // const SUSPENDED_MESSAGE =
// // //   "Your company's account is currently suspended. Contact support to restore access.";

// // // class AuthService {
// // //   async login(
// // //     username: string,
// // //     password: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<AuthResult> {
// // //     const user = await userRepository.findByUsernameWithRole(username);
// // //     if (!user) {
// // //       // Same error for "no such user" and "wrong password" on purpose -
// // //       // never reveal which one it was, that leaks which usernames exist.
// // //       await bcrypt.compare(password, DUMMY_HASH);
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const role = (user as any).Role;
// // //     const logFail = (reason: string) =>
// // //       loginLogService.record({
// // //         userId: user.id,
// // //         tenantId: user.tenantId,
// // //         roleName: role.name,
// // //         action: "login_failed",
// // //         reason,
// // //         ipAddress,
// // //         userAgent,
// // //       });

// // //     // Locked: don't even look at the password while the lock is on, so a
// // //     // guesser gets nothing from the lock window.
// // //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// // //       const minutes = Math.max(
// // //         1,
// // //         Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000),
// // //       );
// // //       logFail("locked");
// // //       throw new TooManyRequestsError(
// // //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// // //       );
// // //     }

// // //     if (!user.isActive) {
// // //       await bcrypt.compare(password, DUMMY_HASH);
// // //       logFail("inactive");
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const passwordMatches = await bcrypt.compare(password, user.passwordHash);
// // //     if (!passwordMatches) {
// // //       await this.registerFailedAttempt(user.id);
// // //       logFail("wrong_password");
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     // Phase 1B - a role that is defined in the registry but not switched on
// // //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// // //     // for it was created by hand. Roles unknown to the registry keep the old
// // //     // behaviour.
// // //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// // //       logFail("role_disabled");
// // //       throw new ForbiddenError(
// // //         "This account type is not enabled yet. Please contact support.",
// // //       );
// // //     }

// // //     // The actual gap that let a suspended tenant's staff keep logging in
// // //     // freely. platform_admin has tenantId: null and skips this entirely -
// // //     // there's no tenant to check for them.
// // //     let tenantFeatureInfo: {
// // //       isInternal: boolean;
// // //       planFeatures: string[];
// // //     } | null = null;
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         logFail("tenant_suspended");
// // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // //       }
// // //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// // //         logFail("role_not_available");
// // //         throw new ForbiddenError(
// // //           "This account type is not available for your company. Please contact support.",
// // //         );
// // //       }
// // //       // Resolved once here (reusing the same tenant row already fetched for
// // //       // the suspension check above) and returned to the frontend, so it
// // //       // knows which features this tenant's plan actually includes without a
// // //       // separate round-trip.
// // //       const plan = await Plan.findByPk(tenant.plan);
// // //       tenantFeatureInfo = {
// // //         isInternal: tenant.isInternal,
// // //         planFeatures: plan?.features ?? [],
// // //       };
// // //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// // //       // A tenant-only role row with no tenant attached: refuse.
// // //       logFail("role_not_available");
// // //       throw new ForbiddenError(
// // //         "This account type is not available. Please contact support.",
// // //       );
// // //     }

// // //     // Correct password: forget earlier wrong guesses.
// // //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// // //       await User.update(
// // //         { failedLoginCount: 0, lockedUntil: null },
// // //         { where: { id: user.id } },
// // //       );
// // //     }

// // //     const payload = await this.buildTokenPayload(user, role);
// // //     const token = signAuthToken(payload);

// // //     // Records this login for the audit trail (Login/Logout Activity Log).
// // //     // Placed here, after every validation above has already succeeded, so a
// // //     // failed attempt is recorded as "login_failed", never as a "login".
// // //     // Fire-and-forget by design (loginLogService.record() never throws) - a
// // //     // logging hiccup must never block a real login.
// // //     loginLogService.record({
// // //       userId: user.id,
// // //       tenantId: user.tenantId,
// // //       roleName: role.name,
// // //       action: "login",
// // //       ipAddress,
// // //       userAgent,
// // //     });

// // //     return {
// // //       token,
// // //       user: {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         tenantId: user.tenantId,
// // //         locationIds: payload.locationIds,
// // //         kioskLocked: user.kioskLocked,
// // //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// // //         // null/empty for platform_admin (no tenant).
// // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // //       },
// // //     };
// // //   }

// // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // //   // logged-in user's current profile using only the token, no separate
// // //   // username/password needed.
// // //   async getCurrentUser(userId: string) {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user || !user.isActive) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const role = (user as any).Role;

// // //     let isInternal = false;
// // //     let planFeatures: string[] = [];
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (tenant) {
// // //         isInternal = tenant.isInternal;
// // //         const plan = await Plan.findByPk(tenant.plan);
// // //         planFeatures = plan?.features ?? [];
// // //       }
// // //     }

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       tenantId: user.tenantId,
// // //       is_internal: isInternal,
// // //       plan_features: planFeatures,
// // //       kioskLocked: user.kioskLocked,
// // //     };
// // //   }

// // //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// // //   // actually change, rather than being a suggestion nobody acts on.
// // //   //
// // //   // Phase 1A - a new password ends every OLDER session of this user (their
// // //   // token_version is bumped), so a stolen token stops working. The caller
// // //   // gets a fresh token back so the screen they are on keeps working.
// // //   async changePassword(
// // //     userId: string,
// // //     oldPassword: string,
// // //     newPassword: string,
// // //   ): Promise<{ token: string }> {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// // //     if (!matches) {
// // //       throw new BadRequestError("Current password is incorrect");
// // //     }

// // //     if (newPassword.length < 8) {
// // //       throw new BadRequestError("New password must be at least 8 characters");
// // //     }

// // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // //     await User.update(
// // //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// // //       { where: { id: userId } },
// // //     );
// // //     await userSessionService.revokeAllSessions(userId);

// // //     const fresh = await userRepository.findByIdWithRole(userId);
// // //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// // //     return { token: signAuthToken(payload) };
// // //   }

// // //   // Issues a fresh token from a still-valid one, without re-asking for
// // //   // username/password - lets a frontend silently extend a session.
// // //   //
// // //   // Phase 1A - the new token is built from the user's CURRENT database row,
// // //   // not copied from the old token. So a refresh now (a) stops for a
// // //   // deactivated user or a revoked session, (b) picks up a changed role or
// // //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// // //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // //     let payload: AuthTokenPayload;
// // //     try {
// // //       payload = verifyAuthToken(oldToken);
// // //     } catch {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }

// // //     const user = await userRepository.findByIdWithRole(payload.sub);
// // //     if (!user || !user.isActive) {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }
// // //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// // //       throw new UnauthorizedError(
// // //         "Your session has ended. Please sign in again.",
// // //       );
// // //     }
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // //       }
// // //     }

// // //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// // //     return { token: signAuthToken(fresh) };
// // //   }

// // //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// // //   // this doesn't technically "log the user out" - the frontend discards its
// // //   // own token regardless of what happens here. What this genuinely does is
// // //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// // //   // complete login+logout picture instead of logins only.
// // //   async logout(
// // //     userId: string,
// // //     tenantId: string | null,
// // //     roleName: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<void> {
// // //     await loginLogService.record({
// // //       userId,
// // //       tenantId,
// // //       roleName,
// // //       action: "logout",
// // //       ipAddress,
// // //       userAgent,
// // //     });
// // //   }

// // //   // One wrong password: count it atomically, and lock the account once the
// // //   // limit is reached.
// // //   private async registerFailedAttempt(userId: string): Promise<void> {
// // //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// // //     const row = await User.findByPk(userId, {
// // //       attributes: ["id", "failedLoginCount"],
// // //     });
// // //     if (row && row.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
// // //       await User.update(
// // //         {
// // //           lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
// // //           failedLoginCount: 0,
// // //         },
// // //         { where: { id: userId } },
// // //       );
// // //     }
// // //   }

// // //   // Single place that turns a user row into a JWT payload, used by login,
// // //   // refresh and change-password so they can never drift apart.
// // //   private async buildTokenPayload(
// // //     user: User,
// // //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// // //   ): Promise<AuthTokenPayload> {
// // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// // //     return {
// // //       sub: user.id,
// // //       tenantId: user.tenantId,
// // //       role: role.name,
// // //       scopeLevel: role.scopeLevel,
// // //       locationIds,
// // //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// // //       tv: user.tokenVersion ?? 0,
// // //     };
// // //   }

// // //   private async resolveLocationIds(
// // //     userId: string,
// // //     scopeLevel: string,
// // //   ): Promise<string[]> {
// // //     if (scopeLevel === "location") {
// // //       return userRepository.getLocationIds(userId);
// // //     }
// // //     return [];
// // //   }
// // // }

// // // export default new AuthService();

// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // import {
// // //   UnauthorizedError,
// // //   NotFoundError,
// // //   BadRequestError,
// // //   ForbiddenError,
// // // } from "../utils/errors/app.error";
// // // import Tenant from "../db/models/tenant";
// // // import Plan from "../db/models/plan";
// // // import loginLogService from "./loginLog.service";

// // // interface AuthResult {
// // //   token: string;
// // //   user: {
// // //     id: string;
// // //     name: string;
// // //     username: string;
// // //     role: string;
// // //     tenantId: string | null;
// // //     locationIds: string[];
// // //     is_internal: boolean;
// // //     plan_features: string[];
// // //     kioskLocked: boolean;
// // //   };
// // // }

// // // class AuthService {
// // //   async login(
// // //     username: string,
// // //     password: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<AuthResult> {
// // //     const user = await userRepository.findByUsernameWithRole(username);
// // //     if (!user || !user.isActive) {
// // //       // Same error for "no such user" and "wrong password" on purpose -
// // //       // never reveal which one it was, that leaks which usernames exist.
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // //     if (!passwordMatches) {
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // //     // logging in freely. platform_admin has tenantId: null and skips
// // //     // this entirely - there's no tenant to check for them.
// // //     let tenantFeatureInfo: {
// // //       isInternal: boolean;
// // //       planFeatures: string[];
// // //     } | null = null;
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         throw new ForbiddenError(
// // //           "Your company's account is currently suspended. Contact support to restore access.",
// // //         );
// // //       }
// // //       // NEW - resolved once here (reusing the same tenant row already
// // //       // fetched for the suspension check above) and returned to the
// // //       // frontend, so it knows which features this tenant's plan
// // //       // actually includes without a separate round-trip.
// // //       const plan = await Plan.findByPk(tenant.plan);
// // //       tenantFeatureInfo = {
// // //         isInternal: tenant.isInternal,
// // //         planFeatures: plan?.features ?? [],
// // //       };
// // //     }

// // //     const role = (user as any).Role;
// // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // //     const token = signAuthToken({
// // //       sub: user.id,
// // //       tenantId: user.tenantId,
// // //       role: role.name,
// // //       scopeLevel: role.scopeLevel,
// // //       locationIds,
// // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // //     });

// // //     // NEW - records this login for the audit trail (Login/Logout
// // //     // Activity Log). Placed here, after every validation above has
// // //     // already succeeded, so a failed attempt (wrong password,
// // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // //     // forget by design (loginLogService.record() never throws) - a
// // //     // logging hiccup must never block a real login.
// // //     loginLogService.record({
// // //       userId: user.id,
// // //       tenantId: user.tenantId,
// // //       roleName: role.name,
// // //       action: "login",
// // //       ipAddress,
// // //       userAgent,
// // //     });

// // //     return {
// // //       token,
// // //       user: {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         tenantId: user.tenantId,
// // //         locationIds,
// // //         kioskLocked: user.kioskLocked, // NEW
// // //         // NEW - lets the frontend gate nav/UI without a separate
// // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // //       },
// // //     };
// // //   }

// // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // //   // logged-in user's current profile using only the token, no separate
// // //   // username/password needed.
// // //   async getCurrentUser(userId: string) {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user || !user.isActive) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const role = (user as any).Role;

// // //     let isInternal = false;
// // //     let planFeatures: string[] = [];
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (tenant) {
// // //         isInternal = tenant.isInternal;
// // //         const plan = await Plan.findByPk(tenant.plan);
// // //         planFeatures = plan?.features ?? [];
// // //       }
// // //     }

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       tenantId: user.tenantId,
// // //       is_internal: isInternal,
// // //       plan_features: planFeatures,
// // //       kioskLocked: user.kioskLocked, // NEW
// // //     };
// // //   }

// // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // //   // that to actually change, rather than being a suggestion nobody acts on.
// // //   async changePassword(
// // //     userId: string,
// // //     oldPassword: string,
// // //     newPassword: string,
// // //   ): Promise<void> {
// // //     const user = await userRepository.findById(userId);
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // //     if (!matches) {
// // //       throw new BadRequestError("Current password is incorrect");
// // //     }

// // //     if (newPassword.length < 8) {
// // //       throw new BadRequestError("New password must be at least 8 characters");
// // //     }

// // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // //     await user.save();
// // //   }

// // //   // Issues a fresh token from a still-valid one, without re-asking for
// // //   // username/password - lets a frontend silently extend a session.
// // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // //     let payload: AuthTokenPayload;
// // //     try {
// // //       payload = verifyAuthToken(oldToken);
// // //     } catch {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }

// // //     const token = signAuthToken({
// // //       sub: payload.sub,
// // //       tenantId: payload.tenantId,
// // //       role: payload.role,
// // //       scopeLevel: payload.scopeLevel,
// // //       locationIds: payload.locationIds,
// // //     });

// // //     return { token };
// // //   }

// // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // //   // stateless (no server-side session to invalidate), so this doesn't
// // //   // technically "log the user out" - the frontend discards its own
// // //   // token regardless of what happens here. What this genuinely does
// // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // //   // Log shows a complete login+logout picture instead of logins only.
// // //   async logout(
// // //     userId: string,
// // //     tenantId: string | null,
// // //     roleName: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<void> {
// // //     await loginLogService.record({
// // //       userId,
// // //       tenantId,
// // //       roleName,
// // //       action: "logout",
// // //       ipAddress,
// // //       userAgent,
// // //     });
// // //   }

// // //   private async resolveLocationIds(
// // //     userId: string,
// // //     scopeLevel: string,
// // //   ): Promise<string[]> {
// // //     if (scopeLevel === "location") {
// // //       return userRepository.getLocationIds(userId);
// // //     }
// // //     return [];
// // //   }
// // // }

// // // export default new AuthService();

// // import bcrypt from "bcryptjs";
// // import { userRepository } from "../repositories/user.repository";
// // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // import {
// //   UnauthorizedError,
// //   NotFoundError,
// //   BadRequestError,
// //   ForbiddenError,
// //   TooManyRequestsError,
// // } from "../utils/errors/app.error";
// // import Tenant from "../db/models/tenant";
// // import Plan from "../db/models/plan";
// // import User from "../db/models/user";
// // import loginLogService from "./loginLog.service";
// // import { splitLoginId } from "../utils/usernameRules";
// // import userSessionService from "./userSession.service";
// // import {
// //   getRoleDefinition,
// //   isRoleAvailableForTenant,
// //   isRoleEnabled,
// // } from "../constants/roles.registry";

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
// //     // NEW - the company's sign-in code (null for platform staff). The app can
// //     // remember it so next time "ravi" is enough.
// //     companyCode: string | null;
// //   };
// // }

// // // Sign-in protection against password guessing (Phase 1A, strengthened).
// // //
// // // Wrong passwords are slowed down step by step instead of one hard lock, so a
// // // person who just mistyped waits seconds, while a guessing script is pushed
// // // down to a few guesses per hour:
// // //   fewer than LOGIN_MAX_FAILED_ATTEMPTS (5) wrong passwords -> no wait
// // //   the 5th wrong password   -> wait 30 seconds
// // //   then every further wrong -> the wait doubles: 1, 2, 4, 8 minutes ...
// // //   but never more than LOGIN_LOCK_MINUTES (15) minutes
// // //   LOGIN_HARD_LOCK_ATTEMPTS (20) wrong in a row -> LOGIN_HARD_LOCK_MINUTES (60)
// // // A correct password resets everything. The owner can still press Unlock.
// // // All values can be tuned with environment variables, no code change.
// // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;
// // const HARD_LOCK_ATTEMPTS = Number(process.env.LOGIN_HARD_LOCK_ATTEMPTS) || 20;
// // const HARD_LOCK_MINUTES = Number(process.env.LOGIN_HARD_LOCK_MINUTES) || 60;
// // const FIRST_LOCK_SECONDS = 30;

// // // How long to make the person wait after this many wrong passwords in a row.
// // // 0 = no wait yet.
// // function lockMsForFailures(failures: number): number {
// //   if (failures < MAX_FAILED_ATTEMPTS) return 0;
// //   if (failures >= HARD_LOCK_ATTEMPTS) return HARD_LOCK_MINUTES * 60_000;
// //   const step = failures - MAX_FAILED_ATTEMPTS; // 0, 1, 2 ...
// //   return Math.min(LOCK_MINUTES * 60_000, FIRST_LOCK_SECONDS * 1000 * 2 ** step);
// // }

// // function lockMessage(untilMs: number): string {
// //   const minutes = Math.max(1, Math.ceil((untilMs - Date.now()) / 60_000));
// //   return `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`;
// // }

// // // One answer for every kind of failure: unknown Login ID, wrong password,
// // // unknown company code, inactive account, shared Login ID with a wrong
// // // password. Same message, same status, about the same waiting time.
// // const INVALID_LOGIN_MESSAGE = "Invalid Login ID or password";

// // // Shown ONLY after the person typed a Login ID + password that are both
// // // correct for two or more companies (so we cannot know which one they mean).
// // // Anyone who sees it already knows a real password, so it tells a stranger
// // // nothing about which Login IDs exist. The wording is neutral on purpose.
// // const NEED_COMPANY_CODE_MESSAGE =
// //   "For your security, please enter your company code to continue.";

// // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // password" take about the same time and can't be told apart by timing.
// // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // // Login IDs that match no account (or that are shared by several companies
// // // and the password matched none of them) get the SAME wait-and-lock
// // // behaviour as real accounts. Without this, "Too many attempts" would show
// // // only for real accounts and give them away - and failures on a shared Login
// // // ID can never lock another company's real staff. Kept in memory, bounded,
// // // forgotten after an hour without a wrong attempt.
// // const GHOST_TTL_MS = 60 * 60_000;
// // const GHOST_MAX_ENTRIES = 5000;
// // const ghostAttempts = new Map<
// //   string,
// //   { count: number; lockedUntil: number; last: number }
// // >();

// // function ghostKey(
// //   username: string,
// //   opts: { tenant?: string; scope?: "platform" },
// // ): string {
// //   return `${opts.scope ?? ""}|${(opts.tenant ?? "").toLowerCase()}|${username.trim().toLowerCase()}`;
// // }
// // function ghostLockedUntil(key: string): number {
// //   const g = ghostAttempts.get(key);
// //   if (!g) return 0;
// //   if (Date.now() - g.last > GHOST_TTL_MS) {
// //     ghostAttempts.delete(key);
// //     return 0;
// //   }
// //   return g.lockedUntil > Date.now() ? g.lockedUntil : 0;
// // }
// // function ghostRegisterFailure(key: string): void {
// //   const now = Date.now();
// //   const g = ghostAttempts.get(key);
// //   const count = (g && now - g.last <= GHOST_TTL_MS ? g.count : 0) + 1;
// //   ghostAttempts.delete(key); // re-insert so the oldest entry is first
// //   ghostAttempts.set(key, {
// //     count,
// //     lockedUntil: now + lockMsForFailures(count),
// //     last: now,
// //   });
// //   while (ghostAttempts.size > GHOST_MAX_ENTRIES) {
// //     const oldest = ghostAttempts.keys().next().value;
// //     if (oldest === undefined) break;
// //     ghostAttempts.delete(oldest);
// //   }
// // }

// // // When several companies share a Login ID and no company code is given, the
// // // password is checked against at most this many of them.
// // const MAX_SHARED_USERNAME_CHECK = 10;

// // const SUSPENDED_MESSAGE =
// //   "Your company's account is currently suspended. Contact support to restore access.";

// // class AuthService {
// //   async login(
// //     username: string,
// //     password: string,
// //     ipAddress: string | null,
// //     userAgent: string | null,
// //     // NEW - both optional. Old clients send neither and behave exactly as
// //     // before. `tenant` = company code (slug); `scope: "platform"` = platform
// //     // staff sign-in.
// //     // `hint` = the company code remembered on this device. It only breaks a
// //     // tie when several companies share the Login ID; a wrong or stale hint is
// //     // ignored, it never makes a sign-in fail.
// //     opts: { tenant?: string; scope?: "platform"; hint?: string } = {},
// //   ): Promise<AuthResult> {
// //     const { user, passwordVerified, compareSpent } =
// //       await this.resolveLoginUser(username, password, opts);
// //     if (!user) {
// //       // No account matches. Behave EXACTLY like a real account would: same
// //       // wait/lock after repeated tries, same time spent, same message. Never
// //       // reveal which of these it was.
// //       const gKey = ghostKey(username, opts);
// //       const gLock = ghostLockedUntil(gKey);
// //       if (gLock) throw new TooManyRequestsError(lockMessage(gLock));
// //       if (!compareSpent) await bcrypt.compare(password, DUMMY_HASH);
// //       ghostRegisterFailure(gKey);
// //       throw new UnauthorizedError(INVALID_LOGIN_MESSAGE);
// //     }

// //     const role = (user as any).Role;
// //     const logFail = (reason: string) =>
// //       loginLogService.record({
// //         userId: user.id,
// //         tenantId: user.tenantId,
// //         roleName: role.name,
// //         action: "login_failed",
// //         reason,
// //         ipAddress,
// //         userAgent,
// //       });

// //     // Locked: don't even look at the password while the lock is on, so a
// //     // guesser gets nothing from the lock window.
// //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// //       logFail("locked");
// //       throw new TooManyRequestsError(lockMessage(user.lockedUntil.getTime()));
// //     }

// //     if (!user.isActive) {
// //       await bcrypt.compare(password, DUMMY_HASH);
// //       logFail("inactive");
// //       throw new UnauthorizedError(INVALID_LOGIN_MESSAGE);
// //     }

// //     // When several companies shared the Login ID the password was already
// //     // checked while finding the account - do not pay for bcrypt twice.
// //     const passwordMatches =
// //       passwordVerified || (await bcrypt.compare(password, user.passwordHash));
// //     if (!passwordMatches) {
// //       await this.registerFailedAttempt(user.id);
// //       logFail("wrong_password");
// //       throw new UnauthorizedError(INVALID_LOGIN_MESSAGE);
// //     }

// //     // Phase 1B - a role that is defined in the registry but not switched on
// //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// //     // for it was created by hand. Roles unknown to the registry keep the old
// //     // behaviour.
// //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// //       logFail("role_disabled");
// //       throw new ForbiddenError(
// //         "This account type is not enabled yet. Please contact support.",
// //       );
// //     }

// //     // The actual gap that let a suspended tenant's staff keep logging in
// //     // freely. platform_admin has tenantId: null and skips this entirely -
// //     // there's no tenant to check for them.
// //     let tenantFeatureInfo: {
// //       isInternal: boolean;
// //       planFeatures: string[];
// //       slug: string;
// //     } | null = null;
// //     if (user.tenantId) {
// //       const tenant = await Tenant.findByPk(user.tenantId);
// //       if (!tenant || tenant.status !== "active") {
// //         logFail("tenant_suspended");
// //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// //       }
// //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// //         logFail("role_not_available");
// //         throw new ForbiddenError(
// //           "This account type is not available for your company. Please contact support.",
// //         );
// //       }
// //       // Resolved once here (reusing the same tenant row already fetched for
// //       // the suspension check above) and returned to the frontend, so it
// //       // knows which features this tenant's plan actually includes without a
// //       // separate round-trip.
// //       const plan = await Plan.findByPk(tenant.plan);
// //       tenantFeatureInfo = {
// //         isInternal: tenant.isInternal,
// //         planFeatures: plan?.features ?? [],
// //         slug: tenant.slug,
// //       };
// //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// //       // A tenant-only role row with no tenant attached: refuse.
// //       logFail("role_not_available");
// //       throw new ForbiddenError(
// //         "This account type is not available. Please contact support.",
// //       );
// //     }

// //     // Correct password: forget earlier wrong guesses.
// //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// //       await User.update(
// //         { failedLoginCount: 0, lockedUntil: null },
// //         { where: { id: user.id } },
// //       );
// //     }

// //     const payload = await this.buildTokenPayload(user, role);
// //     const token = signAuthToken(payload);

// //     // Records this login for the audit trail (Login/Logout Activity Log).
// //     // Placed here, after every validation above has already succeeded, so a
// //     // failed attempt is recorded as "login_failed", never as a "login".
// //     // Fire-and-forget by design (loginLogService.record() never throws) - a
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
// //         locationIds: payload.locationIds,
// //         kioskLocked: user.kioskLocked,
// //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// //         // null/empty for platform_admin (no tenant).
// //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// //         companyCode: tenantFeatureInfo?.slug ?? null,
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
// //       kioskLocked: user.kioskLocked,
// //     };
// //   }

// //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// //   // actually change, rather than being a suggestion nobody acts on.
// //   //
// //   // Phase 1A - a new password ends every OLDER session of this user (their
// //   // token_version is bumped), so a stolen token stops working. The caller
// //   // gets a fresh token back so the screen they are on keeps working.
// //   async changePassword(
// //     userId: string,
// //     oldPassword: string,
// //     newPassword: string,
// //   ): Promise<{ token: string }> {
// //     const user = await userRepository.findByIdWithRole(userId);
// //     if (!user) {
// //       throw new NotFoundError("User not found");
// //     }

// //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// //     if (!matches) {
// //       throw new BadRequestError("Current password is incorrect");
// //     }

// //     if (newPassword.length < 8) {
// //       throw new BadRequestError("New password must be at least 8 characters");
// //     }

// //     const passwordHash = await bcrypt.hash(newPassword, 10);
// //     await User.update(
// //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// //       { where: { id: userId } },
// //     );
// //     await userSessionService.revokeAllSessions(userId);

// //     const fresh = await userRepository.findByIdWithRole(userId);
// //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// //     return { token: signAuthToken(payload) };
// //   }

// //   // Issues a fresh token from a still-valid one, without re-asking for
// //   // username/password - lets a frontend silently extend a session.
// //   //
// //   // Phase 1A - the new token is built from the user's CURRENT database row,
// //   // not copied from the old token. So a refresh now (a) stops for a
// //   // deactivated user or a revoked session, (b) picks up a changed role or
// //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// //     let payload: AuthTokenPayload;
// //     try {
// //       payload = verifyAuthToken(oldToken);
// //     } catch {
// //       throw new UnauthorizedError("Invalid or expired token");
// //     }

// //     const user = await userRepository.findByIdWithRole(payload.sub);
// //     if (!user || !user.isActive) {
// //       throw new UnauthorizedError("Invalid or expired token");
// //     }
// //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// //       throw new UnauthorizedError(
// //         "Your session has ended. Please sign in again.",
// //       );
// //     }
// //     if (user.tenantId) {
// //       const tenant = await Tenant.findByPk(user.tenantId);
// //       if (!tenant || tenant.status !== "active") {
// //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// //       }
// //     }

// //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// //     return { token: signAuthToken(fresh) };
// //   }

// //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// //   // this doesn't technically "log the user out" - the frontend discards its
// //   // own token regardless of what happens here. What this genuinely does is
// //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// //   // complete login+logout picture instead of logins only.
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

// //   // NEW - picks WHICH account a sign-in is for.
// //   //   * company code given   -> only that company's user
// //   //   * scope "platform"     -> only platform staff
// //   //   * neither              -> every account with this Login ID
// //   // Zero or one candidate is returned as-is (the normal sign-in). When
// //   // several companies share the Login ID:
// //   //   1. the company code remembered on this device (`hint`) settles it, if
// //   //      it matches one of them;
// //   //   2. otherwise the PASSWORD decides: exactly one account matches -> that
// //   //      person signs in; none match -> an ordinary wrong password (counted
// //   //      against the Login ID, never against another company's staff);
// //   //      two or more match (same Login ID AND same password in two
// //   //      companies) -> only now is the company code asked for. That question
// //   //      is therefore only ever shown after a correct password, so it cannot
// //   //      be used to find out which Login IDs exist.
// //   // Locked accounts are never password-checked, so a lock can't be used to
// //   // probe passwords.
// //   private async resolveLoginUser(
// //     username: string,
// //     password: string,
// //     opts: { tenant?: string; scope?: "platform"; hint?: string },
// //   ): Promise<{
// //     user: User | null;
// //     passwordVerified: boolean;
// //     compareSpent: boolean;
// //   }> {
// //     const found = (user: User | null) => ({
// //       user,
// //       passwordVerified: false,
// //       compareSpent: false,
// //     });
// //     let candidates: User[];
// //     if (opts.scope === "platform") {
// //       const u = await userRepository.findByUsernameInScope(username, null);
// //       candidates = u ? [u] : [];
// //     } else if (opts.tenant) {
// //       const tenant = await Tenant.findOne({ where: { slug: opts.tenant } });
// //       let u = tenant
// //         ? await userRepository.findByUsernameInScope(username, tenant.id)
// //         : null;
// //       // "ravi@gameon" together with company code "gameon" is the same thing.
// //       if (!u && tenant) {
// //         const split = splitLoginId(username);
// //         if (split && split.company === tenant.slug.toLowerCase()) {
// //           u = await userRepository.findByUsernameInScope(
// //             split.local,
// //             tenant.id,
// //           );
// //         }
// //       }
// //       candidates = u ? [u] : [];
// //     } else {
// //       // One more than the limit, so "too many" can be told from "exactly the
// //       // limit".
// //       candidates = await userRepository.findAllByUsernameWithRole(
// //         username,
// //         MAX_SHARED_USERNAME_CHECK + 1,
// //       );
// //       // Nobody has exactly this username: read it as a Login ID
// //       // ("ravi@gameon" = user "ravi" of company "gameon"). A stored username
// //       // that really contains an @ (an email) is always tried first above.
// //       if (candidates.length === 0) {
// //         const split = splitLoginId(username);
// //         if (split) {
// //           const t = await Tenant.findOne({ where: { slug: split.company } });
// //           const u = t
// //             ? await userRepository.findByUsernameInScope(split.local, t.id)
// //             : null;
// //           if (u) candidates = [u];
// //         }
// //       }
// //     }

// //     if (candidates.length <= 1) return found(candidates[0] ?? null);

// //     // Several accounts share this Login ID. Inactive ones are ignored here
// //     // (the sign-in that follows treats an inactive account like a wrong
// //     // password anyway).
// //     const active = candidates.filter((c) => c.isActive);
// //     if (active.length === 0) return found(candidates[0]);
// //     if (active.length === 1) return found(active[0]);

// //     // 1) The company code remembered on this device settles it, if it
// //     //    matches one of them. A stale or wrong hint is simply ignored.
// //     if (opts.hint) {
// //       const hint = opts.hint.trim().toLowerCase();
// //       const tenants = await Tenant.findAll({
// //         where: {
// //           id: active.map((c) => c.tenantId).filter(Boolean) as string[],
// //         },
// //         attributes: ["id", "slug"],
// //       });
// //       const hinted = tenants.find((t) => t.slug.toLowerCase() === hint);
// //       const hit = hinted
// //         ? active.find((c) => c.tenantId === hinted.id)
// //         : undefined;
// //       if (hit) return found(hit);
// //     }

// //     // 2) The password decides (accounts waiting out a lock are skipped).
// //     const now = Date.now();
// //     const matches: User[] = [];
// //     for (const c of active.slice(0, MAX_SHARED_USERNAME_CHECK)) {
// //       if (c.lockedUntil && c.lockedUntil.getTime() > now) continue;
// //       if (await bcrypt.compare(password, c.passwordHash)) matches.push(c);
// //     }
// //     if (matches.length === 1) {
// //       return { user: matches[0], passwordVerified: true, compareSpent: true };
// //     }
// //     if (matches.length > 1) {
// //       throw new BadRequestError(NEED_COMPANY_CODE_MESSAGE);
// //     }
// //     return { user: null, passwordVerified: false, compareSpent: true };
// //   }

// //   // One wrong password: count it atomically, then make the person wait
// //   // longer and longer (see lockMsForFailures). The counter is NOT reset when
// //   // a wait starts, so repeated wrong tries keep growing the wait. It resets on
// //   // a correct password or when an owner presses Unlock.
// //   private async registerFailedAttempt(userId: string): Promise<void> {
// //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// //     const row = await User.findByPk(userId, {
// //       attributes: ["id", "failedLoginCount"],
// //     });
// //     if (!row) return;
// //     const waitMs = lockMsForFailures(row.failedLoginCount);
// //     if (waitMs > 0) {
// //       await User.update(
// //         { lockedUntil: new Date(Date.now() + waitMs) },
// //         { where: { id: userId } },
// //       );
// //     }
// //   }

// //   // Single place that turns a user row into a JWT payload, used by login,
// //   // refresh and change-password so they can never drift apart.
// //   private async buildTokenPayload(
// //     user: User,
// //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// //   ): Promise<AuthTokenPayload> {
// //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// //     return {
// //       sub: user.id,
// //       tenantId: user.tenantId,
// //       role: role.name,
// //       scopeLevel: role.scopeLevel,
// //       locationIds,
// //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// //       tv: user.tokenVersion ?? 0,
// //     };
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

// // // // import bcrypt from "bcryptjs";
// // // // import { userRepository } from "../repositories/user.repository";
// // // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // // import {
// // // //   UnauthorizedError,
// // // //   NotFoundError,
// // // //   BadRequestError,
// // // //   ForbiddenError,
// // // // } from "../utils/errors/app.error";
// // // // import Tenant from "../db/models/tenant";
// // // // import Plan from "../db/models/plan";
// // // // import loginLogService from "./loginLog.service";

// // // // interface AuthResult {
// // // //   token: string;
// // // //   user: {
// // // //     id: string;
// // // //     name: string;
// // // //     username: string;
// // // //     role: string;
// // // //     tenantId: string | null;
// // // //     locationIds: string[];
// // // //     is_internal: boolean;
// // // //     plan_features: string[];
// // // //     kioskLocked: boolean;
// // // //   };
// // // // }

// // // // class AuthService {
// // // //   async login(
// // // //     username: string,
// // // //     password: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<AuthResult> {
// // // //     const user = await userRepository.findByUsernameWithRole(username);
// // // //     if (!user || !user.isActive) {
// // // //       // Same error for "no such user" and "wrong password" on purpose -
// // // //       // never reveal which one it was, that leaks which usernames exist.
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // // //     if (!passwordMatches) {
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // // //     // logging in freely. platform_admin has tenantId: null and skips
// // // //     // this entirely - there's no tenant to check for them.
// // // //     let tenantFeatureInfo: {
// // // //       isInternal: boolean;
// // // //       planFeatures: string[];
// // // //     } | null = null;
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (!tenant || tenant.status !== "active") {
// // // //         throw new ForbiddenError(
// // // //           "Your company's account is currently suspended. Contact support to restore access.",
// // // //         );
// // // //       }
// // // //       // NEW - resolved once here (reusing the same tenant row already
// // // //       // fetched for the suspension check above) and returned to the
// // // //       // frontend, so it knows which features this tenant's plan
// // // //       // actually includes without a separate round-trip.
// // // //       const plan = await Plan.findByPk(tenant.plan);
// // // //       tenantFeatureInfo = {
// // // //         isInternal: tenant.isInternal,
// // // //         planFeatures: plan?.features ?? [],
// // // //       };
// // // //     }

// // // //     const role = (user as any).Role;
// // // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // // //     const token = signAuthToken({
// // // //       sub: user.id,
// // // //       tenantId: user.tenantId,
// // // //       role: role.name,
// // // //       scopeLevel: role.scopeLevel,
// // // //       locationIds,
// // // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // // //     });

// // // //     // NEW - records this login for the audit trail (Login/Logout
// // // //     // Activity Log). Placed here, after every validation above has
// // // //     // already succeeded, so a failed attempt (wrong password,
// // // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // // //     // forget by design (loginLogService.record() never throws) - a
// // // //     // logging hiccup must never block a real login.
// // // //     loginLogService.record({
// // // //       userId: user.id,
// // // //       tenantId: user.tenantId,
// // // //       roleName: role.name,
// // // //       action: "login",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });

// // // //     return {
// // // //       token,
// // // //       user: {
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: role.name,
// // // //         tenantId: user.tenantId,
// // // //         locationIds,
// // // //         kioskLocked: user.kioskLocked, // NEW
// // // //         // NEW - lets the frontend gate nav/UI without a separate
// // // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // // //       },
// // // //     };
// // // //   }

// // // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // // //   // logged-in user's current profile using only the token, no separate
// // // //   // username/password needed.
// // // //   async getCurrentUser(userId: string) {
// // // //     const user = await userRepository.findByIdWithRole(userId);
// // // //     if (!user || !user.isActive) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const role = (user as any).Role;

// // // //     let isInternal = false;
// // // //     let planFeatures: string[] = [];
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (tenant) {
// // // //         isInternal = tenant.isInternal;
// // // //         const plan = await Plan.findByPk(tenant.plan);
// // // //         planFeatures = plan?.features ?? [];
// // // //       }
// // // //     }

// // // //     return {
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: role.name,
// // // //       tenantId: user.tenantId,
// // // //       is_internal: isInternal,
// // // //       plan_features: planFeatures,
// // // //       kioskLocked: user.kioskLocked, // NEW
// // // //     };
// // // //   }

// // // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // // //   // that to actually change, rather than being a suggestion nobody acts on.
// // // //   async changePassword(
// // // //     userId: string,
// // // //     oldPassword: string,
// // // //     newPassword: string,
// // // //   ): Promise<void> {
// // // //     const user = await userRepository.findById(userId);
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // // //     if (!matches) {
// // // //       throw new BadRequestError("Current password is incorrect");
// // // //     }

// // // //     if (newPassword.length < 8) {
// // // //       throw new BadRequestError("New password must be at least 8 characters");
// // // //     }

// // // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // // //     await user.save();
// // // //   }

// // // //   // Issues a fresh token from a still-valid one, without re-asking for
// // // //   // username/password - lets a frontend silently extend a session.
// // // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // // //     let payload: AuthTokenPayload;
// // // //     try {
// // // //       payload = verifyAuthToken(oldToken);
// // // //     } catch {
// // // //       throw new UnauthorizedError("Invalid or expired token");
// // // //     }

// // // //     const token = signAuthToken({
// // // //       sub: payload.sub,
// // // //       tenantId: payload.tenantId,
// // // //       role: payload.role,
// // // //       scopeLevel: payload.scopeLevel,
// // // //       locationIds: payload.locationIds,
// // // //     });

// // // //     return { token };
// // // //   }

// // // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // // //   // stateless (no server-side session to invalidate), so this doesn't
// // // //   // technically "log the user out" - the frontend discards its own
// // // //   // token regardless of what happens here. What this genuinely does
// // // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // // //   // Log shows a complete login+logout picture instead of logins only.
// // // //   async logout(
// // // //     userId: string,
// // // //     tenantId: string | null,
// // // //     roleName: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<void> {
// // // //     await loginLogService.record({
// // // //       userId,
// // // //       tenantId,
// // // //       roleName,
// // // //       action: "logout",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });
// // // //   }

// // // //   private async resolveLocationIds(
// // // //     userId: string,
// // // //     scopeLevel: string,
// // // //   ): Promise<string[]> {
// // // //     if (scopeLevel === "location") {
// // // //       return userRepository.getLocationIds(userId);
// // // //     }
// // // //     return [];
// // // //   }
// // // // }

// // // // export default new AuthService();

// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // import {
// // //   UnauthorizedError,
// // //   NotFoundError,
// // //   BadRequestError,
// // //   ForbiddenError,
// // //   TooManyRequestsError,
// // // } from "../utils/errors/app.error";
// // // import Tenant from "../db/models/tenant";
// // // import Plan from "../db/models/plan";
// // // import User from "../db/models/user";
// // // import loginLogService from "./loginLog.service";
// // // import userSessionService from "./userSession.service";
// // // import {
// // //   getRoleDefinition,
// // //   isRoleAvailableForTenant,
// // //   isRoleEnabled,
// // // } from "../constants/roles.registry";

// // // interface AuthResult {
// // //   token: string;
// // //   user: {
// // //     id: string;
// // //     name: string;
// // //     username: string;
// // //     role: string;
// // //     tenantId: string | null;
// // //     locationIds: string[];
// // //     is_internal: boolean;
// // //     plan_features: string[];
// // //     kioskLocked: boolean;
// // //   };
// // // }

// // // // Phase 1A - temporary lockout after repeated wrong passwords.
// // // // 5 wrong passwords in a row -> that account cannot sign in for 15 minutes.
// // // // A correct password resets the counter. Tunable without a code change.
// // // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;

// // // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // // password" take about the same time and can't be told apart by timing.
// // // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // // const SUSPENDED_MESSAGE =
// // //   "Your company's account is currently suspended. Contact support to restore access.";

// // // class AuthService {
// // //   async login(
// // //     username: string,
// // //     password: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<AuthResult> {
// // //     const user = await userRepository.findByUsernameWithRole(username);
// // //     if (!user) {
// // //       // Same error for "no such user" and "wrong password" on purpose -
// // //       // never reveal which one it was, that leaks which usernames exist.
// // //       await bcrypt.compare(password, DUMMY_HASH);
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const role = (user as any).Role;
// // //     const logFail = (reason: string) =>
// // //       loginLogService.record({
// // //         userId: user.id,
// // //         tenantId: user.tenantId,
// // //         roleName: role.name,
// // //         action: "login_failed",
// // //         reason,
// // //         ipAddress,
// // //         userAgent,
// // //       });

// // //     // Locked: don't even look at the password while the lock is on, so a
// // //     // guesser gets nothing from the lock window.
// // //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// // //       const minutes = Math.max(
// // //         1,
// // //         Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000),
// // //       );
// // //       logFail("locked");
// // //       throw new TooManyRequestsError(
// // //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// // //       );
// // //     }

// // //     if (!user.isActive) {
// // //       await bcrypt.compare(password, DUMMY_HASH);
// // //       logFail("inactive");
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const passwordMatches = await bcrypt.compare(password, user.passwordHash);
// // //     if (!passwordMatches) {
// // //       await this.registerFailedAttempt(user.id);
// // //       logFail("wrong_password");
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     // Phase 1B - a role that is defined in the registry but not switched on
// // //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// // //     // for it was created by hand. Roles unknown to the registry keep the old
// // //     // behaviour.
// // //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// // //       logFail("role_disabled");
// // //       throw new ForbiddenError(
// // //         "This account type is not enabled yet. Please contact support.",
// // //       );
// // //     }

// // //     // The actual gap that let a suspended tenant's staff keep logging in
// // //     // freely. platform_admin has tenantId: null and skips this entirely -
// // //     // there's no tenant to check for them.
// // //     let tenantFeatureInfo: {
// // //       isInternal: boolean;
// // //       planFeatures: string[];
// // //     } | null = null;
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         logFail("tenant_suspended");
// // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // //       }
// // //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// // //         logFail("role_not_available");
// // //         throw new ForbiddenError(
// // //           "This account type is not available for your company. Please contact support.",
// // //         );
// // //       }
// // //       // Resolved once here (reusing the same tenant row already fetched for
// // //       // the suspension check above) and returned to the frontend, so it
// // //       // knows which features this tenant's plan actually includes without a
// // //       // separate round-trip.
// // //       const plan = await Plan.findByPk(tenant.plan);
// // //       tenantFeatureInfo = {
// // //         isInternal: tenant.isInternal,
// // //         planFeatures: plan?.features ?? [],
// // //       };
// // //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// // //       // A tenant-only role row with no tenant attached: refuse.
// // //       logFail("role_not_available");
// // //       throw new ForbiddenError(
// // //         "This account type is not available. Please contact support.",
// // //       );
// // //     }

// // //     // Correct password: forget earlier wrong guesses.
// // //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// // //       await User.update(
// // //         { failedLoginCount: 0, lockedUntil: null },
// // //         { where: { id: user.id } },
// // //       );
// // //     }

// // //     const payload = await this.buildTokenPayload(user, role);
// // //     const token = signAuthToken(payload);

// // //     // Records this login for the audit trail (Login/Logout Activity Log).
// // //     // Placed here, after every validation above has already succeeded, so a
// // //     // failed attempt is recorded as "login_failed", never as a "login".
// // //     // Fire-and-forget by design (loginLogService.record() never throws) - a
// // //     // logging hiccup must never block a real login.
// // //     loginLogService.record({
// // //       userId: user.id,
// // //       tenantId: user.tenantId,
// // //       roleName: role.name,
// // //       action: "login",
// // //       ipAddress,
// // //       userAgent,
// // //     });

// // //     return {
// // //       token,
// // //       user: {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         tenantId: user.tenantId,
// // //         locationIds: payload.locationIds,
// // //         kioskLocked: user.kioskLocked,
// // //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// // //         // null/empty for platform_admin (no tenant).
// // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // //       },
// // //     };
// // //   }

// // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // //   // logged-in user's current profile using only the token, no separate
// // //   // username/password needed.
// // //   async getCurrentUser(userId: string) {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user || !user.isActive) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const role = (user as any).Role;

// // //     let isInternal = false;
// // //     let planFeatures: string[] = [];
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (tenant) {
// // //         isInternal = tenant.isInternal;
// // //         const plan = await Plan.findByPk(tenant.plan);
// // //         planFeatures = plan?.features ?? [];
// // //       }
// // //     }

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       tenantId: user.tenantId,
// // //       is_internal: isInternal,
// // //       plan_features: planFeatures,
// // //       kioskLocked: user.kioskLocked,
// // //     };
// // //   }

// // //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// // //   // actually change, rather than being a suggestion nobody acts on.
// // //   //
// // //   // Phase 1A - a new password ends every OLDER session of this user (their
// // //   // token_version is bumped), so a stolen token stops working. The caller
// // //   // gets a fresh token back so the screen they are on keeps working.
// // //   async changePassword(
// // //     userId: string,
// // //     oldPassword: string,
// // //     newPassword: string,
// // //   ): Promise<{ token: string }> {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// // //     if (!matches) {
// // //       throw new BadRequestError("Current password is incorrect");
// // //     }

// // //     if (newPassword.length < 8) {
// // //       throw new BadRequestError("New password must be at least 8 characters");
// // //     }

// // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // //     await User.update(
// // //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// // //       { where: { id: userId } },
// // //     );
// // //     await userSessionService.revokeAllSessions(userId);

// // //     const fresh = await userRepository.findByIdWithRole(userId);
// // //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// // //     return { token: signAuthToken(payload) };
// // //   }

// // //   // Issues a fresh token from a still-valid one, without re-asking for
// // //   // username/password - lets a frontend silently extend a session.
// // //   //
// // //   // Phase 1A - the new token is built from the user's CURRENT database row,
// // //   // not copied from the old token. So a refresh now (a) stops for a
// // //   // deactivated user or a revoked session, (b) picks up a changed role or
// // //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// // //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // //     let payload: AuthTokenPayload;
// // //     try {
// // //       payload = verifyAuthToken(oldToken);
// // //     } catch {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }

// // //     const user = await userRepository.findByIdWithRole(payload.sub);
// // //     if (!user || !user.isActive) {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }
// // //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// // //       throw new UnauthorizedError(
// // //         "Your session has ended. Please sign in again.",
// // //       );
// // //     }
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // //       }
// // //     }

// // //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// // //     return { token: signAuthToken(fresh) };
// // //   }

// // //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// // //   // this doesn't technically "log the user out" - the frontend discards its
// // //   // own token regardless of what happens here. What this genuinely does is
// // //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// // //   // complete login+logout picture instead of logins only.
// // //   async logout(
// // //     userId: string,
// // //     tenantId: string | null,
// // //     roleName: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<void> {
// // //     await loginLogService.record({
// // //       userId,
// // //       tenantId,
// // //       roleName,
// // //       action: "logout",
// // //       ipAddress,
// // //       userAgent,
// // //     });
// // //   }

// // //   // One wrong password: count it atomically, and lock the account once the
// // //   // limit is reached.
// // //   private async registerFailedAttempt(userId: string): Promise<void> {
// // //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// // //     const row = await User.findByPk(userId, {
// // //       attributes: ["id", "failedLoginCount"],
// // //     });
// // //     if (row && row.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
// // //       await User.update(
// // //         {
// // //           lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
// // //           failedLoginCount: 0,
// // //         },
// // //         { where: { id: userId } },
// // //       );
// // //     }
// // //   }

// // //   // Single place that turns a user row into a JWT payload, used by login,
// // //   // refresh and change-password so they can never drift apart.
// // //   private async buildTokenPayload(
// // //     user: User,
// // //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// // //   ): Promise<AuthTokenPayload> {
// // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// // //     return {
// // //       sub: user.id,
// // //       tenantId: user.tenantId,
// // //       role: role.name,
// // //       scopeLevel: role.scopeLevel,
// // //       locationIds,
// // //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// // //       tv: user.tokenVersion ?? 0,
// // //     };
// // //   }

// // //   private async resolveLocationIds(
// // //     userId: string,
// // //     scopeLevel: string,
// // //   ): Promise<string[]> {
// // //     if (scopeLevel === "location") {
// // //       return userRepository.getLocationIds(userId);
// // //     }
// // //     return [];
// // //   }
// // // }

// // // export default new AuthService();

// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // import {
// // //   UnauthorizedError,
// // //   NotFoundError,
// // //   BadRequestError,
// // //   ForbiddenError,
// // // } from "../utils/errors/app.error";
// // // import Tenant from "../db/models/tenant";
// // // import Plan from "../db/models/plan";
// // // import loginLogService from "./loginLog.service";

// // // interface AuthResult {
// // //   token: string;
// // //   user: {
// // //     id: string;
// // //     name: string;
// // //     username: string;
// // //     role: string;
// // //     tenantId: string | null;
// // //     locationIds: string[];
// // //     is_internal: boolean;
// // //     plan_features: string[];
// // //     kioskLocked: boolean;
// // //   };
// // // }

// // // class AuthService {
// // //   async login(
// // //     username: string,
// // //     password: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<AuthResult> {
// // //     const user = await userRepository.findByUsernameWithRole(username);
// // //     if (!user || !user.isActive) {
// // //       // Same error for "no such user" and "wrong password" on purpose -
// // //       // never reveal which one it was, that leaks which usernames exist.
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // //     if (!passwordMatches) {
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // //     // logging in freely. platform_admin has tenantId: null and skips
// // //     // this entirely - there's no tenant to check for them.
// // //     let tenantFeatureInfo: {
// // //       isInternal: boolean;
// // //       planFeatures: string[];
// // //     } | null = null;
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         throw new ForbiddenError(
// // //           "Your company's account is currently suspended. Contact support to restore access.",
// // //         );
// // //       }
// // //       // NEW - resolved once here (reusing the same tenant row already
// // //       // fetched for the suspension check above) and returned to the
// // //       // frontend, so it knows which features this tenant's plan
// // //       // actually includes without a separate round-trip.
// // //       const plan = await Plan.findByPk(tenant.plan);
// // //       tenantFeatureInfo = {
// // //         isInternal: tenant.isInternal,
// // //         planFeatures: plan?.features ?? [],
// // //       };
// // //     }

// // //     const role = (user as any).Role;
// // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // //     const token = signAuthToken({
// // //       sub: user.id,
// // //       tenantId: user.tenantId,
// // //       role: role.name,
// // //       scopeLevel: role.scopeLevel,
// // //       locationIds,
// // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // //     });

// // //     // NEW - records this login for the audit trail (Login/Logout
// // //     // Activity Log). Placed here, after every validation above has
// // //     // already succeeded, so a failed attempt (wrong password,
// // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // //     // forget by design (loginLogService.record() never throws) - a
// // //     // logging hiccup must never block a real login.
// // //     loginLogService.record({
// // //       userId: user.id,
// // //       tenantId: user.tenantId,
// // //       roleName: role.name,
// // //       action: "login",
// // //       ipAddress,
// // //       userAgent,
// // //     });

// // //     return {
// // //       token,
// // //       user: {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         tenantId: user.tenantId,
// // //         locationIds,
// // //         kioskLocked: user.kioskLocked, // NEW
// // //         // NEW - lets the frontend gate nav/UI without a separate
// // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // //       },
// // //     };
// // //   }

// // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // //   // logged-in user's current profile using only the token, no separate
// // //   // username/password needed.
// // //   async getCurrentUser(userId: string) {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user || !user.isActive) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const role = (user as any).Role;

// // //     let isInternal = false;
// // //     let planFeatures: string[] = [];
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (tenant) {
// // //         isInternal = tenant.isInternal;
// // //         const plan = await Plan.findByPk(tenant.plan);
// // //         planFeatures = plan?.features ?? [];
// // //       }
// // //     }

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       tenantId: user.tenantId,
// // //       is_internal: isInternal,
// // //       plan_features: planFeatures,
// // //       kioskLocked: user.kioskLocked, // NEW
// // //     };
// // //   }

// // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // //   // that to actually change, rather than being a suggestion nobody acts on.
// // //   async changePassword(
// // //     userId: string,
// // //     oldPassword: string,
// // //     newPassword: string,
// // //   ): Promise<void> {
// // //     const user = await userRepository.findById(userId);
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // //     if (!matches) {
// // //       throw new BadRequestError("Current password is incorrect");
// // //     }

// // //     if (newPassword.length < 8) {
// // //       throw new BadRequestError("New password must be at least 8 characters");
// // //     }

// // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // //     await user.save();
// // //   }

// // //   // Issues a fresh token from a still-valid one, without re-asking for
// // //   // username/password - lets a frontend silently extend a session.
// // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // //     let payload: AuthTokenPayload;
// // //     try {
// // //       payload = verifyAuthToken(oldToken);
// // //     } catch {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }

// // //     const token = signAuthToken({
// // //       sub: payload.sub,
// // //       tenantId: payload.tenantId,
// // //       role: payload.role,
// // //       scopeLevel: payload.scopeLevel,
// // //       locationIds: payload.locationIds,
// // //     });

// // //     return { token };
// // //   }

// // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // //   // stateless (no server-side session to invalidate), so this doesn't
// // //   // technically "log the user out" - the frontend discards its own
// // //   // token regardless of what happens here. What this genuinely does
// // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // //   // Log shows a complete login+logout picture instead of logins only.
// // //   async logout(
// // //     userId: string,
// // //     tenantId: string | null,
// // //     roleName: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<void> {
// // //     await loginLogService.record({
// // //       userId,
// // //       tenantId,
// // //       roleName,
// // //       action: "logout",
// // //       ipAddress,
// // //       userAgent,
// // //     });
// // //   }

// // //   private async resolveLocationIds(
// // //     userId: string,
// // //     scopeLevel: string,
// // //   ): Promise<string[]> {
// // //     if (scopeLevel === "location") {
// // //       return userRepository.getLocationIds(userId);
// // //     }
// // //     return [];
// // //   }
// // // }

// // // export default new AuthService();

// // import bcrypt from "bcryptjs";
// // import { userRepository } from "../repositories/user.repository";
// // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // import {
// //   UnauthorizedError,
// //   NotFoundError,
// //   BadRequestError,
// //   ForbiddenError,
// //   TooManyRequestsError,
// // } from "../utils/errors/app.error";
// // import Tenant from "../db/models/tenant";
// // import Plan from "../db/models/plan";
// // import User from "../db/models/user";
// // import loginLogService from "./loginLog.service";
// // import { splitLoginId } from "../utils/usernameRules";
// // import userSessionService from "./userSession.service";
// // import {
// //   getRoleDefinition,
// //   isRoleAvailableForTenant,
// //   isRoleEnabled,
// // } from "../constants/roles.registry";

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
// //     // NEW - the company's sign-in code (null for platform staff). The app can
// //     // remember it so next time "ravi" is enough.
// //     companyCode: string | null;
// //   };
// // }

// // // Phase 1A - temporary lockout after repeated wrong passwords.
// // // 5 wrong passwords in a row -> that account cannot sign in for 15 minutes.
// // // A correct password resets the counter. Tunable without a code change.
// // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;

// // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // password" take about the same time and can't be told apart by timing.
// // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // // When the sign-in has no company code and several companies share the
// // // username, we tell them apart by password - but only up to this many
// // // accounts. Above it the user is asked for the company code instead.
// // const MAX_SHARED_USERNAME_CHECK = 5;

// // const SUSPENDED_MESSAGE =
// //   "Your company's account is currently suspended. Contact support to restore access.";

// // class AuthService {
// //   async login(
// //     username: string,
// //     password: string,
// //     ipAddress: string | null,
// //     userAgent: string | null,
// //     // NEW - both optional. Old clients send neither and behave exactly as
// //     // before. `tenant` = company code (slug); `scope: "platform"` = platform
// //     // staff sign-in.
// //     opts: { tenant?: string; scope?: "platform" } = {},
// //   ): Promise<AuthResult> {
// //     const user = await this.resolveLoginUser(username, password, opts);
// //     if (!user) {
// //       // Same error for "no such user" and "wrong password" on purpose -
// //       // never reveal which one it was, that leaks which usernames exist.
// //       await bcrypt.compare(password, DUMMY_HASH);
// //       throw new UnauthorizedError("Invalid username or password");
// //     }

// //     const role = (user as any).Role;
// //     const logFail = (reason: string) =>
// //       loginLogService.record({
// //         userId: user.id,
// //         tenantId: user.tenantId,
// //         roleName: role.name,
// //         action: "login_failed",
// //         reason,
// //         ipAddress,
// //         userAgent,
// //       });

// //     // Locked: don't even look at the password while the lock is on, so a
// //     // guesser gets nothing from the lock window.
// //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// //       const minutes = Math.max(
// //         1,
// //         Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000),
// //       );
// //       logFail("locked");
// //       throw new TooManyRequestsError(
// //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// //       );
// //     }

// //     if (!user.isActive) {
// //       await bcrypt.compare(password, DUMMY_HASH);
// //       logFail("inactive");
// //       throw new UnauthorizedError("Invalid username or password");
// //     }

// //     const passwordMatches = await bcrypt.compare(password, user.passwordHash);
// //     if (!passwordMatches) {
// //       await this.registerFailedAttempt(user.id);
// //       logFail("wrong_password");
// //       throw new UnauthorizedError("Invalid username or password");
// //     }

// //     // Phase 1B - a role that is defined in the registry but not switched on
// //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// //     // for it was created by hand. Roles unknown to the registry keep the old
// //     // behaviour.
// //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// //       logFail("role_disabled");
// //       throw new ForbiddenError(
// //         "This account type is not enabled yet. Please contact support.",
// //       );
// //     }

// //     // The actual gap that let a suspended tenant's staff keep logging in
// //     // freely. platform_admin has tenantId: null and skips this entirely -
// //     // there's no tenant to check for them.
// //     let tenantFeatureInfo: {
// //       isInternal: boolean;
// //       planFeatures: string[];
// //       slug: string;
// //     } | null = null;
// //     if (user.tenantId) {
// //       const tenant = await Tenant.findByPk(user.tenantId);
// //       if (!tenant || tenant.status !== "active") {
// //         logFail("tenant_suspended");
// //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// //       }
// //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// //         logFail("role_not_available");
// //         throw new ForbiddenError(
// //           "This account type is not available for your company. Please contact support.",
// //         );
// //       }
// //       // Resolved once here (reusing the same tenant row already fetched for
// //       // the suspension check above) and returned to the frontend, so it
// //       // knows which features this tenant's plan actually includes without a
// //       // separate round-trip.
// //       const plan = await Plan.findByPk(tenant.plan);
// //       tenantFeatureInfo = {
// //         isInternal: tenant.isInternal,
// //         planFeatures: plan?.features ?? [],
// //         slug: tenant.slug,
// //       };
// //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// //       // A tenant-only role row with no tenant attached: refuse.
// //       logFail("role_not_available");
// //       throw new ForbiddenError(
// //         "This account type is not available. Please contact support.",
// //       );
// //     }

// //     // Correct password: forget earlier wrong guesses.
// //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// //       await User.update(
// //         { failedLoginCount: 0, lockedUntil: null },
// //         { where: { id: user.id } },
// //       );
// //     }

// //     const payload = await this.buildTokenPayload(user, role);
// //     const token = signAuthToken(payload);

// //     // Records this login for the audit trail (Login/Logout Activity Log).
// //     // Placed here, after every validation above has already succeeded, so a
// //     // failed attempt is recorded as "login_failed", never as a "login".
// //     // Fire-and-forget by design (loginLogService.record() never throws) - a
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
// //         locationIds: payload.locationIds,
// //         kioskLocked: user.kioskLocked,
// //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// //         // null/empty for platform_admin (no tenant).
// //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// //         companyCode: tenantFeatureInfo?.slug ?? null,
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
// //       kioskLocked: user.kioskLocked,
// //     };
// //   }

// //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// //   // actually change, rather than being a suggestion nobody acts on.
// //   //
// //   // Phase 1A - a new password ends every OLDER session of this user (their
// //   // token_version is bumped), so a stolen token stops working. The caller
// //   // gets a fresh token back so the screen they are on keeps working.
// //   async changePassword(
// //     userId: string,
// //     oldPassword: string,
// //     newPassword: string,
// //   ): Promise<{ token: string }> {
// //     const user = await userRepository.findByIdWithRole(userId);
// //     if (!user) {
// //       throw new NotFoundError("User not found");
// //     }

// //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// //     if (!matches) {
// //       throw new BadRequestError("Current password is incorrect");
// //     }

// //     if (newPassword.length < 8) {
// //       throw new BadRequestError("New password must be at least 8 characters");
// //     }

// //     const passwordHash = await bcrypt.hash(newPassword, 10);
// //     await User.update(
// //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// //       { where: { id: userId } },
// //     );
// //     await userSessionService.revokeAllSessions(userId);

// //     const fresh = await userRepository.findByIdWithRole(userId);
// //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// //     return { token: signAuthToken(payload) };
// //   }

// //   // Issues a fresh token from a still-valid one, without re-asking for
// //   // username/password - lets a frontend silently extend a session.
// //   //
// //   // Phase 1A - the new token is built from the user's CURRENT database row,
// //   // not copied from the old token. So a refresh now (a) stops for a
// //   // deactivated user or a revoked session, (b) picks up a changed role or
// //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// //     let payload: AuthTokenPayload;
// //     try {
// //       payload = verifyAuthToken(oldToken);
// //     } catch {
// //       throw new UnauthorizedError("Invalid or expired token");
// //     }

// //     const user = await userRepository.findByIdWithRole(payload.sub);
// //     if (!user || !user.isActive) {
// //       throw new UnauthorizedError("Invalid or expired token");
// //     }
// //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// //       throw new UnauthorizedError(
// //         "Your session has ended. Please sign in again.",
// //       );
// //     }
// //     if (user.tenantId) {
// //       const tenant = await Tenant.findByPk(user.tenantId);
// //       if (!tenant || tenant.status !== "active") {
// //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// //       }
// //     }

// //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// //     return { token: signAuthToken(fresh) };
// //   }

// //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// //   // this doesn't technically "log the user out" - the frontend discards its
// //   // own token regardless of what happens here. What this genuinely does is
// //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// //   // complete login+logout picture instead of logins only.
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

// //   // NEW - picks WHICH account a sign-in is for.
// //   //   * company code given   -> only that company's user
// //   //   * scope "platform"     -> only platform staff
// //   //   * neither (old clients)-> every account with this username
// //   // Zero or one candidate is returned as-is, so the sign-in that follows is
// //   // identical to before. Only when several companies share the username do we
// //   // use the password to tell them apart: exactly one match signs in, several
// //   // matches ask for the company code, none behaves like a wrong password (and
// //   // is counted against every candidate, like any wrong password). Locked
// //   // accounts are never password-checked, so a lockout can't be used to probe
// //   // passwords.
// //   private async resolveLoginUser(
// //     username: string,
// //     password: string,
// //     opts: { tenant?: string; scope?: "platform" },
// //   ): Promise<User | null> {
// //     let candidates: User[];
// //     if (opts.scope === "platform") {
// //       const u = await userRepository.findByUsernameInScope(username, null);
// //       candidates = u ? [u] : [];
// //     } else if (opts.tenant) {
// //       const tenant = await Tenant.findOne({ where: { slug: opts.tenant } });
// //       let u = tenant
// //         ? await userRepository.findByUsernameInScope(username, tenant.id)
// //         : null;
// //       // "ravi@gameon" together with company code "gameon" is the same thing.
// //       if (!u && tenant) {
// //         const split = splitLoginId(username);
// //         if (split && split.company === tenant.slug.toLowerCase()) {
// //           u = await userRepository.findByUsernameInScope(
// //             split.local,
// //             tenant.id,
// //           );
// //         }
// //       }
// //       candidates = u ? [u] : [];
// //     } else {
// //       // One more than the limit, so "too many" can be told from "exactly the
// //       // limit".
// //       candidates = await userRepository.findAllByUsernameWithRole(
// //         username,
// //         MAX_SHARED_USERNAME_CHECK + 1,
// //       );
// //       // Nobody has exactly this username: read it as a Login ID
// //       // ("ravi@gameon" = user "ravi" of company "gameon"). A stored username
// //       // that really contains an @ (an email) is always tried first above.
// //       if (candidates.length === 0) {
// //         const split = splitLoginId(username);
// //         if (split) {
// //           const t = await Tenant.findOne({ where: { slug: split.company } });
// //           const u = t
// //             ? await userRepository.findByUsernameInScope(split.local, t.id)
// //             : null;
// //           if (u) candidates = [u];
// //         }
// //       }
// //     }

// //     if (candidates.length <= 1) return candidates[0] ?? null;
// //     // A very common username ("admin") shared by many companies: don't try
// //     // every password (slow, and a wrong guess would be counted against
// //     // strangers) - just ask for the company code.
// //     if (candidates.length > MAX_SHARED_USERNAME_CHECK) {
// //       throw new BadRequestError(
// //         "More than one account uses this username. Enter your company code to sign in.",
// //       );
// //     }

// //     const now = Date.now();
// //     const isLocked = (c: User) =>
// //       !!c.lockedUntil && c.lockedUntil.getTime() > now;
// //     const usable = candidates.filter((c) => c.isActive && !isLocked(c));

// //     const matches: User[] = [];
// //     for (const c of usable) {
// //       if (await bcrypt.compare(password, c.passwordHash)) matches.push(c);
// //     }
// //     if (matches.length === 1) return matches[0];
// //     if (matches.length > 1) {
// //       throw new BadRequestError(
// //         "More than one account uses this username. Enter your company code to sign in.",
// //       );
// //     }

// //     const locked = candidates.filter(isLocked);
// //     if (locked.length > 0) {
// //       const until = Math.max(...locked.map((c) => c.lockedUntil!.getTime()));
// //       const minutes = Math.max(1, Math.ceil((until - now) / 60_000));
// //       throw new TooManyRequestsError(
// //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// //       );
// //     }
// //     for (const c of usable) await this.registerFailedAttempt(c.id);
// //     return null;
// //   }

// //   // One wrong password: count it atomically, and lock the account once the
// //   // limit is reached.
// //   private async registerFailedAttempt(userId: string): Promise<void> {
// //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// //     const row = await User.findByPk(userId, {
// //       attributes: ["id", "failedLoginCount"],
// //     });
// //     if (row && row.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
// //       await User.update(
// //         {
// //           lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
// //           failedLoginCount: 0,
// //         },
// //         { where: { id: userId } },
// //       );
// //     }
// //   }

// //   // Single place that turns a user row into a JWT payload, used by login,
// //   // refresh and change-password so they can never drift apart.
// //   private async buildTokenPayload(
// //     user: User,
// //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// //   ): Promise<AuthTokenPayload> {
// //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// //     return {
// //       sub: user.id,
// //       tenantId: user.tenantId,
// //       role: role.name,
// //       scopeLevel: role.scopeLevel,
// //       locationIds,
// //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// //       tv: user.tokenVersion ?? 0,
// //     };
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

// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // import {
// // //   UnauthorizedError,
// // //   NotFoundError,
// // //   BadRequestError,
// // //   ForbiddenError,
// // // } from "../utils/errors/app.error";
// // // import Tenant from "../db/models/tenant";
// // // import Plan from "../db/models/plan";
// // // import loginLogService from "./loginLog.service";

// // // interface AuthResult {
// // //   token: string;
// // //   user: {
// // //     id: string;
// // //     name: string;
// // //     username: string;
// // //     role: string;
// // //     tenantId: string | null;
// // //     locationIds: string[];
// // //     is_internal: boolean;
// // //     plan_features: string[];
// // //     kioskLocked: boolean;
// // //   };
// // // }

// // // class AuthService {
// // //   async login(
// // //     username: string,
// // //     password: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<AuthResult> {
// // //     const user = await userRepository.findByUsernameWithRole(username);
// // //     if (!user || !user.isActive) {
// // //       // Same error for "no such user" and "wrong password" on purpose -
// // //       // never reveal which one it was, that leaks which usernames exist.
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // //     if (!passwordMatches) {
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // //     // logging in freely. platform_admin has tenantId: null and skips
// // //     // this entirely - there's no tenant to check for them.
// // //     let tenantFeatureInfo: {
// // //       isInternal: boolean;
// // //       planFeatures: string[];
// // //     } | null = null;
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         throw new ForbiddenError(
// // //           "Your company's account is currently suspended. Contact support to restore access.",
// // //         );
// // //       }
// // //       // NEW - resolved once here (reusing the same tenant row already
// // //       // fetched for the suspension check above) and returned to the
// // //       // frontend, so it knows which features this tenant's plan
// // //       // actually includes without a separate round-trip.
// // //       const plan = await Plan.findByPk(tenant.plan);
// // //       tenantFeatureInfo = {
// // //         isInternal: tenant.isInternal,
// // //         planFeatures: plan?.features ?? [],
// // //       };
// // //     }

// // //     const role = (user as any).Role;
// // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // //     const token = signAuthToken({
// // //       sub: user.id,
// // //       tenantId: user.tenantId,
// // //       role: role.name,
// // //       scopeLevel: role.scopeLevel,
// // //       locationIds,
// // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // //     });

// // //     // NEW - records this login for the audit trail (Login/Logout
// // //     // Activity Log). Placed here, after every validation above has
// // //     // already succeeded, so a failed attempt (wrong password,
// // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // //     // forget by design (loginLogService.record() never throws) - a
// // //     // logging hiccup must never block a real login.
// // //     loginLogService.record({
// // //       userId: user.id,
// // //       tenantId: user.tenantId,
// // //       roleName: role.name,
// // //       action: "login",
// // //       ipAddress,
// // //       userAgent,
// // //     });

// // //     return {
// // //       token,
// // //       user: {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         tenantId: user.tenantId,
// // //         locationIds,
// // //         kioskLocked: user.kioskLocked, // NEW
// // //         // NEW - lets the frontend gate nav/UI without a separate
// // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // //       },
// // //     };
// // //   }

// // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // //   // logged-in user's current profile using only the token, no separate
// // //   // username/password needed.
// // //   async getCurrentUser(userId: string) {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user || !user.isActive) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const role = (user as any).Role;

// // //     let isInternal = false;
// // //     let planFeatures: string[] = [];
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (tenant) {
// // //         isInternal = tenant.isInternal;
// // //         const plan = await Plan.findByPk(tenant.plan);
// // //         planFeatures = plan?.features ?? [];
// // //       }
// // //     }

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       tenantId: user.tenantId,
// // //       is_internal: isInternal,
// // //       plan_features: planFeatures,
// // //       kioskLocked: user.kioskLocked, // NEW
// // //     };
// // //   }

// // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // //   // that to actually change, rather than being a suggestion nobody acts on.
// // //   async changePassword(
// // //     userId: string,
// // //     oldPassword: string,
// // //     newPassword: string,
// // //   ): Promise<void> {
// // //     const user = await userRepository.findById(userId);
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // //     if (!matches) {
// // //       throw new BadRequestError("Current password is incorrect");
// // //     }

// // //     if (newPassword.length < 8) {
// // //       throw new BadRequestError("New password must be at least 8 characters");
// // //     }

// // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // //     await user.save();
// // //   }

// // //   // Issues a fresh token from a still-valid one, without re-asking for
// // //   // username/password - lets a frontend silently extend a session.
// // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // //     let payload: AuthTokenPayload;
// // //     try {
// // //       payload = verifyAuthToken(oldToken);
// // //     } catch {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }

// // //     const token = signAuthToken({
// // //       sub: payload.sub,
// // //       tenantId: payload.tenantId,
// // //       role: payload.role,
// // //       scopeLevel: payload.scopeLevel,
// // //       locationIds: payload.locationIds,
// // //     });

// // //     return { token };
// // //   }

// // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // //   // stateless (no server-side session to invalidate), so this doesn't
// // //   // technically "log the user out" - the frontend discards its own
// // //   // token regardless of what happens here. What this genuinely does
// // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // //   // Log shows a complete login+logout picture instead of logins only.
// // //   async logout(
// // //     userId: string,
// // //     tenantId: string | null,
// // //     roleName: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<void> {
// // //     await loginLogService.record({
// // //       userId,
// // //       tenantId,
// // //       roleName,
// // //       action: "logout",
// // //       ipAddress,
// // //       userAgent,
// // //     });
// // //   }

// // //   private async resolveLocationIds(
// // //     userId: string,
// // //     scopeLevel: string,
// // //   ): Promise<string[]> {
// // //     if (scopeLevel === "location") {
// // //       return userRepository.getLocationIds(userId);
// // //     }
// // //     return [];
// // //   }
// // // }

// // // export default new AuthService();

// // import bcrypt from "bcryptjs";
// // import { userRepository } from "../repositories/user.repository";
// // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // import {
// //   UnauthorizedError,
// //   NotFoundError,
// //   BadRequestError,
// //   ForbiddenError,
// //   TooManyRequestsError,
// // } from "../utils/errors/app.error";
// // import Tenant from "../db/models/tenant";
// // import Plan from "../db/models/plan";
// // import User from "../db/models/user";
// // import loginLogService from "./loginLog.service";
// // import userSessionService from "./userSession.service";
// // import {
// //   getRoleDefinition,
// //   isRoleAvailableForTenant,
// //   isRoleEnabled,
// // } from "../constants/roles.registry";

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

// // // Phase 1A - temporary lockout after repeated wrong passwords.
// // // 5 wrong passwords in a row -> that account cannot sign in for 15 minutes.
// // // A correct password resets the counter. Tunable without a code change.
// // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;

// // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // password" take about the same time and can't be told apart by timing.
// // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // const SUSPENDED_MESSAGE =
// //   "Your company's account is currently suspended. Contact support to restore access.";

// // class AuthService {
// //   async login(
// //     username: string,
// //     password: string,
// //     ipAddress: string | null,
// //     userAgent: string | null,
// //   ): Promise<AuthResult> {
// //     const user = await userRepository.findByUsernameWithRole(username);
// //     if (!user) {
// //       // Same error for "no such user" and "wrong password" on purpose -
// //       // never reveal which one it was, that leaks which usernames exist.
// //       await bcrypt.compare(password, DUMMY_HASH);
// //       throw new UnauthorizedError("Invalid username or password");
// //     }

// //     const role = (user as any).Role;
// //     const logFail = (reason: string) =>
// //       loginLogService.record({
// //         userId: user.id,
// //         tenantId: user.tenantId,
// //         roleName: role.name,
// //         action: "login_failed",
// //         reason,
// //         ipAddress,
// //         userAgent,
// //       });

// //     // Locked: don't even look at the password while the lock is on, so a
// //     // guesser gets nothing from the lock window.
// //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// //       const minutes = Math.max(
// //         1,
// //         Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000),
// //       );
// //       logFail("locked");
// //       throw new TooManyRequestsError(
// //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// //       );
// //     }

// //     if (!user.isActive) {
// //       await bcrypt.compare(password, DUMMY_HASH);
// //       logFail("inactive");
// //       throw new UnauthorizedError("Invalid username or password");
// //     }

// //     const passwordMatches = await bcrypt.compare(password, user.passwordHash);
// //     if (!passwordMatches) {
// //       await this.registerFailedAttempt(user.id);
// //       logFail("wrong_password");
// //       throw new UnauthorizedError("Invalid username or password");
// //     }

// //     // Phase 1B - a role that is defined in the registry but not switched on
// //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// //     // for it was created by hand. Roles unknown to the registry keep the old
// //     // behaviour.
// //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// //       logFail("role_disabled");
// //       throw new ForbiddenError(
// //         "This account type is not enabled yet. Please contact support.",
// //       );
// //     }

// //     // The actual gap that let a suspended tenant's staff keep logging in
// //     // freely. platform_admin has tenantId: null and skips this entirely -
// //     // there's no tenant to check for them.
// //     let tenantFeatureInfo: {
// //       isInternal: boolean;
// //       planFeatures: string[];
// //     } | null = null;
// //     if (user.tenantId) {
// //       const tenant = await Tenant.findByPk(user.tenantId);
// //       if (!tenant || tenant.status !== "active") {
// //         logFail("tenant_suspended");
// //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// //       }
// //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// //         logFail("role_not_available");
// //         throw new ForbiddenError(
// //           "This account type is not available for your company. Please contact support.",
// //         );
// //       }
// //       // Resolved once here (reusing the same tenant row already fetched for
// //       // the suspension check above) and returned to the frontend, so it
// //       // knows which features this tenant's plan actually includes without a
// //       // separate round-trip.
// //       const plan = await Plan.findByPk(tenant.plan);
// //       tenantFeatureInfo = {
// //         isInternal: tenant.isInternal,
// //         planFeatures: plan?.features ?? [],
// //       };
// //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// //       // A tenant-only role row with no tenant attached: refuse.
// //       logFail("role_not_available");
// //       throw new ForbiddenError(
// //         "This account type is not available. Please contact support.",
// //       );
// //     }

// //     // Correct password: forget earlier wrong guesses.
// //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// //       await User.update(
// //         { failedLoginCount: 0, lockedUntil: null },
// //         { where: { id: user.id } },
// //       );
// //     }

// //     const payload = await this.buildTokenPayload(user, role);
// //     const token = signAuthToken(payload);

// //     // Records this login for the audit trail (Login/Logout Activity Log).
// //     // Placed here, after every validation above has already succeeded, so a
// //     // failed attempt is recorded as "login_failed", never as a "login".
// //     // Fire-and-forget by design (loginLogService.record() never throws) - a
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
// //         locationIds: payload.locationIds,
// //         kioskLocked: user.kioskLocked,
// //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// //         // null/empty for platform_admin (no tenant).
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
// //       kioskLocked: user.kioskLocked,
// //     };
// //   }

// //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// //   // actually change, rather than being a suggestion nobody acts on.
// //   //
// //   // Phase 1A - a new password ends every OLDER session of this user (their
// //   // token_version is bumped), so a stolen token stops working. The caller
// //   // gets a fresh token back so the screen they are on keeps working.
// //   async changePassword(
// //     userId: string,
// //     oldPassword: string,
// //     newPassword: string,
// //   ): Promise<{ token: string }> {
// //     const user = await userRepository.findByIdWithRole(userId);
// //     if (!user) {
// //       throw new NotFoundError("User not found");
// //     }

// //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// //     if (!matches) {
// //       throw new BadRequestError("Current password is incorrect");
// //     }

// //     if (newPassword.length < 8) {
// //       throw new BadRequestError("New password must be at least 8 characters");
// //     }

// //     const passwordHash = await bcrypt.hash(newPassword, 10);
// //     await User.update(
// //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// //       { where: { id: userId } },
// //     );
// //     await userSessionService.revokeAllSessions(userId);

// //     const fresh = await userRepository.findByIdWithRole(userId);
// //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// //     return { token: signAuthToken(payload) };
// //   }

// //   // Issues a fresh token from a still-valid one, without re-asking for
// //   // username/password - lets a frontend silently extend a session.
// //   //
// //   // Phase 1A - the new token is built from the user's CURRENT database row,
// //   // not copied from the old token. So a refresh now (a) stops for a
// //   // deactivated user or a revoked session, (b) picks up a changed role or
// //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// //     let payload: AuthTokenPayload;
// //     try {
// //       payload = verifyAuthToken(oldToken);
// //     } catch {
// //       throw new UnauthorizedError("Invalid or expired token");
// //     }

// //     const user = await userRepository.findByIdWithRole(payload.sub);
// //     if (!user || !user.isActive) {
// //       throw new UnauthorizedError("Invalid or expired token");
// //     }
// //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// //       throw new UnauthorizedError(
// //         "Your session has ended. Please sign in again.",
// //       );
// //     }
// //     if (user.tenantId) {
// //       const tenant = await Tenant.findByPk(user.tenantId);
// //       if (!tenant || tenant.status !== "active") {
// //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// //       }
// //     }

// //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// //     return { token: signAuthToken(fresh) };
// //   }

// //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// //   // this doesn't technically "log the user out" - the frontend discards its
// //   // own token regardless of what happens here. What this genuinely does is
// //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// //   // complete login+logout picture instead of logins only.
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

// //   // One wrong password: count it atomically, and lock the account once the
// //   // limit is reached.
// //   private async registerFailedAttempt(userId: string): Promise<void> {
// //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// //     const row = await User.findByPk(userId, {
// //       attributes: ["id", "failedLoginCount"],
// //     });
// //     if (row && row.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
// //       await User.update(
// //         {
// //           lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
// //           failedLoginCount: 0,
// //         },
// //         { where: { id: userId } },
// //       );
// //     }
// //   }

// //   // Single place that turns a user row into a JWT payload, used by login,
// //   // refresh and change-password so they can never drift apart.
// //   private async buildTokenPayload(
// //     user: User,
// //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// //   ): Promise<AuthTokenPayload> {
// //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// //     return {
// //       sub: user.id,
// //       tenantId: user.tenantId,
// //       role: role.name,
// //       scopeLevel: role.scopeLevel,
// //       locationIds,
// //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// //       tv: user.tokenVersion ?? 0,
// //     };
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
// import { splitLoginId } from "../utils/usernameRules";
// import { passwordProblem } from "../utils/passwordRules";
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
//     // NEW - the company's sign-in code (null for platform staff). The app can
//     // remember it so next time "ravi" is enough.
//     companyCode: string | null;
//   };
// }

// // Sign-in protection against password guessing (Phase 1A, strengthened).
// //
// // Wrong passwords are slowed down step by step instead of one hard lock, so a
// // person who just mistyped waits seconds, while a guessing script is pushed
// // down to a few guesses per hour:
// //   fewer than LOGIN_MAX_FAILED_ATTEMPTS (5) wrong passwords -> no wait
// //   the 5th wrong password   -> wait 30 seconds
// //   then every further wrong -> the wait doubles: 1, 2, 4, 8 minutes ...
// //   but never more than LOGIN_LOCK_MINUTES (15) minutes
// //   LOGIN_HARD_LOCK_ATTEMPTS (20) wrong in a row -> LOGIN_HARD_LOCK_MINUTES (60)
// // A correct password resets everything. The owner can still press Unlock.
// // All values can be tuned with environment variables, no code change.
// const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;
// const HARD_LOCK_ATTEMPTS = Number(process.env.LOGIN_HARD_LOCK_ATTEMPTS) || 20;
// const HARD_LOCK_MINUTES = Number(process.env.LOGIN_HARD_LOCK_MINUTES) || 60;
// const FIRST_LOCK_SECONDS = 30;

// // How long to make the person wait after this many wrong passwords in a row.
// // 0 = no wait yet.
// function lockMsForFailures(failures: number): number {
//   if (failures < MAX_FAILED_ATTEMPTS) return 0;
//   if (failures >= HARD_LOCK_ATTEMPTS) return HARD_LOCK_MINUTES * 60_000;
//   const step = failures - MAX_FAILED_ATTEMPTS; // 0, 1, 2 ...
//   return Math.min(LOCK_MINUTES * 60_000, FIRST_LOCK_SECONDS * 1000 * 2 ** step);
// }

// function lockMessage(untilMs: number): string {
//   const minutes = Math.max(1, Math.ceil((untilMs - Date.now()) / 60_000));
//   return `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`;
// }

// // One answer for every kind of failure: unknown Login ID, wrong password,
// // unknown company code, inactive account, shared Login ID with a wrong
// // password. Same message, same status, about the same waiting time.
// const INVALID_LOGIN_MESSAGE = "Invalid Login ID or password";

// // Shown ONLY after the person typed a Login ID + password that are both
// // correct for two or more companies (so we cannot know which one they mean).
// // Anyone who sees it already knows a real password, so it tells a stranger
// // nothing about which Login IDs exist. The wording is neutral on purpose.
// const NEED_COMPANY_CODE_MESSAGE =
//   "For your security, please enter your company code to continue.";

// // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // we still run one bcrypt compare against it, so "no such user" and "wrong
// // password" take about the same time and can't be told apart by timing.
// const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // Login IDs that match no account (or that are shared by several companies
// // and the password matched none of them) get the SAME wait-and-lock
// // behaviour as real accounts. Without this, "Too many attempts" would show
// // only for real accounts and give them away - and failures on a shared Login
// // ID can never lock another company's real staff. Kept in memory, bounded,
// // forgotten after an hour without a wrong attempt.
// const GHOST_TTL_MS = 60 * 60_000;
// const GHOST_MAX_ENTRIES = 5000;
// const ghostAttempts = new Map<
//   string,
//   { count: number; lockedUntil: number; last: number }
// >();

// function ghostKey(
//   username: string,
//   opts: { tenant?: string; scope?: "platform" },
// ): string {
//   return `${opts.scope ?? ""}|${(opts.tenant ?? "").toLowerCase()}|${username.trim().toLowerCase()}`;
// }
// function ghostLockedUntil(key: string): number {
//   const g = ghostAttempts.get(key);
//   if (!g) return 0;
//   if (Date.now() - g.last > GHOST_TTL_MS) {
//     ghostAttempts.delete(key);
//     return 0;
//   }
//   return g.lockedUntil > Date.now() ? g.lockedUntil : 0;
// }
// function ghostRegisterFailure(key: string): void {
//   const now = Date.now();
//   const g = ghostAttempts.get(key);
//   const count = (g && now - g.last <= GHOST_TTL_MS ? g.count : 0) + 1;
//   ghostAttempts.delete(key); // re-insert so the oldest entry is first
//   ghostAttempts.set(key, {
//     count,
//     lockedUntil: now + lockMsForFailures(count),
//     last: now,
//   });
//   while (ghostAttempts.size > GHOST_MAX_ENTRIES) {
//     const oldest = ghostAttempts.keys().next().value;
//     if (oldest === undefined) break;
//     ghostAttempts.delete(oldest);
//   }
// }

// // When several companies share a Login ID and no company code is given, the
// // password is checked against at most this many of them.
// const MAX_SHARED_USERNAME_CHECK = 10;

// const SUSPENDED_MESSAGE =
//   "Your company's account is currently suspended. Contact support to restore access.";

// class AuthService {
//   async login(
//     username: string,
//     password: string,
//     ipAddress: string | null,
//     userAgent: string | null,
//     // NEW - both optional. Old clients send neither and behave exactly as
//     // before. `tenant` = company code (slug); `scope: "platform"` = platform
//     // staff sign-in.
//     // `hint` = the company code remembered on this device. It only breaks a
//     // tie when several companies share the Login ID; a wrong or stale hint is
//     // ignored, it never makes a sign-in fail.
//     opts: { tenant?: string; scope?: "platform"; hint?: string } = {},
//   ): Promise<AuthResult> {
//     const { user, passwordVerified, compareSpent } =
//       await this.resolveLoginUser(username, password, opts);
//     if (!user) {
//       // No account matches. Behave EXACTLY like a real account would: same
//       // wait/lock after repeated tries, same time spent, same message. Never
//       // reveal which of these it was.
//       const gKey = ghostKey(username, opts);
//       const gLock = ghostLockedUntil(gKey);
//       if (gLock) throw new TooManyRequestsError(lockMessage(gLock));
//       if (!compareSpent) await bcrypt.compare(password, DUMMY_HASH);
//       ghostRegisterFailure(gKey);
//       throw new UnauthorizedError(INVALID_LOGIN_MESSAGE);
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
//       logFail("locked");
//       throw new TooManyRequestsError(lockMessage(user.lockedUntil.getTime()));
//     }

//     if (!user.isActive) {
//       await bcrypt.compare(password, DUMMY_HASH);
//       logFail("inactive");
//       throw new UnauthorizedError(INVALID_LOGIN_MESSAGE);
//     }

//     // When several companies shared the Login ID the password was already
//     // checked while finding the account - do not pay for bcrypt twice.
//     const passwordMatches =
//       passwordVerified || (await bcrypt.compare(password, user.passwordHash));
//     if (!passwordMatches) {
//       await this.registerFailedAttempt(user.id);
//       logFail("wrong_password");
//       throw new UnauthorizedError(INVALID_LOGIN_MESSAGE);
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
//       slug: string;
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
//         slug: tenant.slug,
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
//         companyCode: tenantFeatureInfo?.slug ?? null,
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

//     const ownTenant = user.tenantId
//       ? await Tenant.findByPk(user.tenantId, { attributes: ["name", "slug"] })
//       : null;
//     const problem = passwordProblem(
//       newPassword,
//       {
//         loginId: user.username,
//         name: user.name,
//         companyName: ownTenant?.name,
//         companyCode: ownTenant?.slug,
//       },
//       (user as any).Role?.name,
//     );
//     if (problem) throw new BadRequestError(problem);
//     if (await bcrypt.compare(newPassword, user.passwordHash)) {
//       throw new BadRequestError(
//         "New password must be different from the current one.",
//       );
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

//   // NEW - picks WHICH account a sign-in is for.
//   //   * company code given   -> only that company's user
//   //   * scope "platform"     -> only platform staff
//   //   * neither              -> every account with this Login ID
//   // Zero or one candidate is returned as-is (the normal sign-in). When
//   // several companies share the Login ID:
//   //   1. the company code remembered on this device (`hint`) settles it, if
//   //      it matches one of them;
//   //   2. otherwise the PASSWORD decides: exactly one account matches -> that
//   //      person signs in; none match -> an ordinary wrong password (counted
//   //      against the Login ID, never against another company's staff);
//   //      two or more match (same Login ID AND same password in two
//   //      companies) -> only now is the company code asked for. That question
//   //      is therefore only ever shown after a correct password, so it cannot
//   //      be used to find out which Login IDs exist.
//   // Locked accounts are never password-checked, so a lock can't be used to
//   // probe passwords.
//   private async resolveLoginUser(
//     username: string,
//     password: string,
//     opts: { tenant?: string; scope?: "platform"; hint?: string },
//   ): Promise<{
//     user: User | null;
//     passwordVerified: boolean;
//     compareSpent: boolean;
//   }> {
//     const found = (user: User | null) => ({
//       user,
//       passwordVerified: false,
//       compareSpent: false,
//     });
//     let candidates: User[];
//     if (opts.scope === "platform") {
//       const u = await userRepository.findByUsernameInScope(username, null);
//       candidates = u ? [u] : [];
//     } else if (opts.tenant) {
//       const tenant = await Tenant.findOne({ where: { slug: opts.tenant } });
//       let u = tenant
//         ? await userRepository.findByUsernameInScope(username, tenant.id)
//         : null;
//       // "ravi@gameon" together with company code "gameon" is the same thing.
//       if (!u && tenant) {
//         const split = splitLoginId(username);
//         if (split && split.company === tenant.slug.toLowerCase()) {
//           u = await userRepository.findByUsernameInScope(
//             split.local,
//             tenant.id,
//           );
//         }
//       }
//       candidates = u ? [u] : [];
//     } else {
//       // One more than the limit, so "too many" can be told from "exactly the
//       // limit".
//       candidates = await userRepository.findAllByUsernameWithRole(
//         username,
//         MAX_SHARED_USERNAME_CHECK + 1,
//       );
//       // Nobody has exactly this username: read it as a Login ID
//       // ("ravi@gameon" = user "ravi" of company "gameon"). A stored username
//       // that really contains an @ (an email) is always tried first above.
//       if (candidates.length === 0) {
//         const split = splitLoginId(username);
//         if (split) {
//           const t = await Tenant.findOne({ where: { slug: split.company } });
//           const u = t
//             ? await userRepository.findByUsernameInScope(split.local, t.id)
//             : null;
//           if (u) candidates = [u];
//         }
//       }
//     }

//     if (candidates.length <= 1) return found(candidates[0] ?? null);

//     // Several accounts share this Login ID. Inactive ones are ignored here
//     // (the sign-in that follows treats an inactive account like a wrong
//     // password anyway).
//     const active = candidates.filter((c) => c.isActive);
//     if (active.length === 0) return found(candidates[0]);
//     if (active.length === 1) return found(active[0]);

//     // 1) The company code remembered on this device settles it, if it
//     //    matches one of them. A stale or wrong hint is simply ignored.
//     if (opts.hint) {
//       const hint = opts.hint.trim().toLowerCase();
//       const tenants = await Tenant.findAll({
//         where: {
//           id: active.map((c) => c.tenantId).filter(Boolean) as string[],
//         },
//         attributes: ["id", "slug"],
//       });
//       const hinted = tenants.find((t) => t.slug.toLowerCase() === hint);
//       const hit = hinted
//         ? active.find((c) => c.tenantId === hinted.id)
//         : undefined;
//       if (hit) return found(hit);
//     }

//     // 2) The password decides (accounts waiting out a lock are skipped).
//     const now = Date.now();
//     const matches: User[] = [];
//     for (const c of active.slice(0, MAX_SHARED_USERNAME_CHECK)) {
//       if (c.lockedUntil && c.lockedUntil.getTime() > now) continue;
//       if (await bcrypt.compare(password, c.passwordHash)) matches.push(c);
//     }
//     if (matches.length === 1) {
//       return { user: matches[0], passwordVerified: true, compareSpent: true };
//     }
//     if (matches.length > 1) {
//       throw new BadRequestError(NEED_COMPANY_CODE_MESSAGE);
//     }
//     return { user: null, passwordVerified: false, compareSpent: true };
//   }

//   // One wrong password: count it atomically, then make the person wait
//   // longer and longer (see lockMsForFailures). The counter is NOT reset when
//   // a wait starts, so repeated wrong tries keep growing the wait. It resets on
//   // a correct password or when an owner presses Unlock.
//   private async registerFailedAttempt(userId: string): Promise<void> {
//     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
//     const row = await User.findByPk(userId, {
//       attributes: ["id", "failedLoginCount"],
//     });
//     if (!row) return;
//     const waitMs = lockMsForFailures(row.failedLoginCount);
//     if (waitMs > 0) {
//       await User.update(
//         { lockedUntil: new Date(Date.now() + waitMs) },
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

// // // // import bcrypt from "bcryptjs";
// // // // import { userRepository } from "../repositories/user.repository";
// // // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // // import {
// // // //   UnauthorizedError,
// // // //   NotFoundError,
// // // //   BadRequestError,
// // // //   ForbiddenError,
// // // // } from "../utils/errors/app.error";
// // // // import Tenant from "../db/models/tenant";
// // // // import Plan from "../db/models/plan";
// // // // import loginLogService from "./loginLog.service";

// // // // interface AuthResult {
// // // //   token: string;
// // // //   user: {
// // // //     id: string;
// // // //     name: string;
// // // //     username: string;
// // // //     role: string;
// // // //     tenantId: string | null;
// // // //     locationIds: string[];
// // // //     is_internal: boolean;
// // // //     plan_features: string[];
// // // //     kioskLocked: boolean;
// // // //   };
// // // // }

// // // // class AuthService {
// // // //   async login(
// // // //     username: string,
// // // //     password: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<AuthResult> {
// // // //     const user = await userRepository.findByUsernameWithRole(username);
// // // //     if (!user || !user.isActive) {
// // // //       // Same error for "no such user" and "wrong password" on purpose -
// // // //       // never reveal which one it was, that leaks which usernames exist.
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // // //     if (!passwordMatches) {
// // // //       throw new UnauthorizedError("Invalid username or password");
// // // //     }

// // // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // // //     // logging in freely. platform_admin has tenantId: null and skips
// // // //     // this entirely - there's no tenant to check for them.
// // // //     let tenantFeatureInfo: {
// // // //       isInternal: boolean;
// // // //       planFeatures: string[];
// // // //     } | null = null;
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (!tenant || tenant.status !== "active") {
// // // //         throw new ForbiddenError(
// // // //           "Your company's account is currently suspended. Contact support to restore access.",
// // // //         );
// // // //       }
// // // //       // NEW - resolved once here (reusing the same tenant row already
// // // //       // fetched for the suspension check above) and returned to the
// // // //       // frontend, so it knows which features this tenant's plan
// // // //       // actually includes without a separate round-trip.
// // // //       const plan = await Plan.findByPk(tenant.plan);
// // // //       tenantFeatureInfo = {
// // // //         isInternal: tenant.isInternal,
// // // //         planFeatures: plan?.features ?? [],
// // // //       };
// // // //     }

// // // //     const role = (user as any).Role;
// // // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // // //     const token = signAuthToken({
// // // //       sub: user.id,
// // // //       tenantId: user.tenantId,
// // // //       role: role.name,
// // // //       scopeLevel: role.scopeLevel,
// // // //       locationIds,
// // // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // // //     });

// // // //     // NEW - records this login for the audit trail (Login/Logout
// // // //     // Activity Log). Placed here, after every validation above has
// // // //     // already succeeded, so a failed attempt (wrong password,
// // // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // // //     // forget by design (loginLogService.record() never throws) - a
// // // //     // logging hiccup must never block a real login.
// // // //     loginLogService.record({
// // // //       userId: user.id,
// // // //       tenantId: user.tenantId,
// // // //       roleName: role.name,
// // // //       action: "login",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });

// // // //     return {
// // // //       token,
// // // //       user: {
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: role.name,
// // // //         tenantId: user.tenantId,
// // // //         locationIds,
// // // //         kioskLocked: user.kioskLocked, // NEW
// // // //         // NEW - lets the frontend gate nav/UI without a separate
// // // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // // //       },
// // // //     };
// // // //   }

// // // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // // //   // logged-in user's current profile using only the token, no separate
// // // //   // username/password needed.
// // // //   async getCurrentUser(userId: string) {
// // // //     const user = await userRepository.findByIdWithRole(userId);
// // // //     if (!user || !user.isActive) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const role = (user as any).Role;

// // // //     let isInternal = false;
// // // //     let planFeatures: string[] = [];
// // // //     if (user.tenantId) {
// // // //       const tenant = await Tenant.findByPk(user.tenantId);
// // // //       if (tenant) {
// // // //         isInternal = tenant.isInternal;
// // // //         const plan = await Plan.findByPk(tenant.plan);
// // // //         planFeatures = plan?.features ?? [];
// // // //       }
// // // //     }

// // // //     return {
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: role.name,
// // // //       tenantId: user.tenantId,
// // // //       is_internal: isInternal,
// // // //       plan_features: planFeatures,
// // // //       kioskLocked: user.kioskLocked, // NEW
// // // //     };
// // // //   }

// // // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // // //   // that to actually change, rather than being a suggestion nobody acts on.
// // // //   async changePassword(
// // // //     userId: string,
// // // //     oldPassword: string,
// // // //     newPassword: string,
// // // //   ): Promise<void> {
// // // //     const user = await userRepository.findById(userId);
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // // //     if (!matches) {
// // // //       throw new BadRequestError("Current password is incorrect");
// // // //     }

// // // //     if (newPassword.length < 8) {
// // // //       throw new BadRequestError("New password must be at least 8 characters");
// // // //     }

// // // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // // //     await user.save();
// // // //   }

// // // //   // Issues a fresh token from a still-valid one, without re-asking for
// // // //   // username/password - lets a frontend silently extend a session.
// // // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // // //     let payload: AuthTokenPayload;
// // // //     try {
// // // //       payload = verifyAuthToken(oldToken);
// // // //     } catch {
// // // //       throw new UnauthorizedError("Invalid or expired token");
// // // //     }

// // // //     const token = signAuthToken({
// // // //       sub: payload.sub,
// // // //       tenantId: payload.tenantId,
// // // //       role: payload.role,
// // // //       scopeLevel: payload.scopeLevel,
// // // //       locationIds: payload.locationIds,
// // // //     });

// // // //     return { token };
// // // //   }

// // // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // // //   // stateless (no server-side session to invalidate), so this doesn't
// // // //   // technically "log the user out" - the frontend discards its own
// // // //   // token regardless of what happens here. What this genuinely does
// // // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // // //   // Log shows a complete login+logout picture instead of logins only.
// // // //   async logout(
// // // //     userId: string,
// // // //     tenantId: string | null,
// // // //     roleName: string,
// // // //     ipAddress: string | null,
// // // //     userAgent: string | null,
// // // //   ): Promise<void> {
// // // //     await loginLogService.record({
// // // //       userId,
// // // //       tenantId,
// // // //       roleName,
// // // //       action: "logout",
// // // //       ipAddress,
// // // //       userAgent,
// // // //     });
// // // //   }

// // // //   private async resolveLocationIds(
// // // //     userId: string,
// // // //     scopeLevel: string,
// // // //   ): Promise<string[]> {
// // // //     if (scopeLevel === "location") {
// // // //       return userRepository.getLocationIds(userId);
// // // //     }
// // // //     return [];
// // // //   }
// // // // }

// // // // export default new AuthService();

// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // import {
// // //   UnauthorizedError,
// // //   NotFoundError,
// // //   BadRequestError,
// // //   ForbiddenError,
// // //   TooManyRequestsError,
// // // } from "../utils/errors/app.error";
// // // import Tenant from "../db/models/tenant";
// // // import Plan from "../db/models/plan";
// // // import User from "../db/models/user";
// // // import loginLogService from "./loginLog.service";
// // // import userSessionService from "./userSession.service";
// // // import {
// // //   getRoleDefinition,
// // //   isRoleAvailableForTenant,
// // //   isRoleEnabled,
// // // } from "../constants/roles.registry";

// // // interface AuthResult {
// // //   token: string;
// // //   user: {
// // //     id: string;
// // //     name: string;
// // //     username: string;
// // //     role: string;
// // //     tenantId: string | null;
// // //     locationIds: string[];
// // //     is_internal: boolean;
// // //     plan_features: string[];
// // //     kioskLocked: boolean;
// // //   };
// // // }

// // // // Phase 1A - temporary lockout after repeated wrong passwords.
// // // // 5 wrong passwords in a row -> that account cannot sign in for 15 minutes.
// // // // A correct password resets the counter. Tunable without a code change.
// // // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;

// // // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // // password" take about the same time and can't be told apart by timing.
// // // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // // const SUSPENDED_MESSAGE =
// // //   "Your company's account is currently suspended. Contact support to restore access.";

// // // class AuthService {
// // //   async login(
// // //     username: string,
// // //     password: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<AuthResult> {
// // //     const user = await userRepository.findByUsernameWithRole(username);
// // //     if (!user) {
// // //       // Same error for "no such user" and "wrong password" on purpose -
// // //       // never reveal which one it was, that leaks which usernames exist.
// // //       await bcrypt.compare(password, DUMMY_HASH);
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const role = (user as any).Role;
// // //     const logFail = (reason: string) =>
// // //       loginLogService.record({
// // //         userId: user.id,
// // //         tenantId: user.tenantId,
// // //         roleName: role.name,
// // //         action: "login_failed",
// // //         reason,
// // //         ipAddress,
// // //         userAgent,
// // //       });

// // //     // Locked: don't even look at the password while the lock is on, so a
// // //     // guesser gets nothing from the lock window.
// // //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// // //       const minutes = Math.max(
// // //         1,
// // //         Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000),
// // //       );
// // //       logFail("locked");
// // //       throw new TooManyRequestsError(
// // //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// // //       );
// // //     }

// // //     if (!user.isActive) {
// // //       await bcrypt.compare(password, DUMMY_HASH);
// // //       logFail("inactive");
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const passwordMatches = await bcrypt.compare(password, user.passwordHash);
// // //     if (!passwordMatches) {
// // //       await this.registerFailedAttempt(user.id);
// // //       logFail("wrong_password");
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     // Phase 1B - a role that is defined in the registry but not switched on
// // //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// // //     // for it was created by hand. Roles unknown to the registry keep the old
// // //     // behaviour.
// // //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// // //       logFail("role_disabled");
// // //       throw new ForbiddenError(
// // //         "This account type is not enabled yet. Please contact support.",
// // //       );
// // //     }

// // //     // The actual gap that let a suspended tenant's staff keep logging in
// // //     // freely. platform_admin has tenantId: null and skips this entirely -
// // //     // there's no tenant to check for them.
// // //     let tenantFeatureInfo: {
// // //       isInternal: boolean;
// // //       planFeatures: string[];
// // //     } | null = null;
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         logFail("tenant_suspended");
// // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // //       }
// // //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// // //         logFail("role_not_available");
// // //         throw new ForbiddenError(
// // //           "This account type is not available for your company. Please contact support.",
// // //         );
// // //       }
// // //       // Resolved once here (reusing the same tenant row already fetched for
// // //       // the suspension check above) and returned to the frontend, so it
// // //       // knows which features this tenant's plan actually includes without a
// // //       // separate round-trip.
// // //       const plan = await Plan.findByPk(tenant.plan);
// // //       tenantFeatureInfo = {
// // //         isInternal: tenant.isInternal,
// // //         planFeatures: plan?.features ?? [],
// // //       };
// // //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// // //       // A tenant-only role row with no tenant attached: refuse.
// // //       logFail("role_not_available");
// // //       throw new ForbiddenError(
// // //         "This account type is not available. Please contact support.",
// // //       );
// // //     }

// // //     // Correct password: forget earlier wrong guesses.
// // //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// // //       await User.update(
// // //         { failedLoginCount: 0, lockedUntil: null },
// // //         { where: { id: user.id } },
// // //       );
// // //     }

// // //     const payload = await this.buildTokenPayload(user, role);
// // //     const token = signAuthToken(payload);

// // //     // Records this login for the audit trail (Login/Logout Activity Log).
// // //     // Placed here, after every validation above has already succeeded, so a
// // //     // failed attempt is recorded as "login_failed", never as a "login".
// // //     // Fire-and-forget by design (loginLogService.record() never throws) - a
// // //     // logging hiccup must never block a real login.
// // //     loginLogService.record({
// // //       userId: user.id,
// // //       tenantId: user.tenantId,
// // //       roleName: role.name,
// // //       action: "login",
// // //       ipAddress,
// // //       userAgent,
// // //     });

// // //     return {
// // //       token,
// // //       user: {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         tenantId: user.tenantId,
// // //         locationIds: payload.locationIds,
// // //         kioskLocked: user.kioskLocked,
// // //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// // //         // null/empty for platform_admin (no tenant).
// // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // //       },
// // //     };
// // //   }

// // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // //   // logged-in user's current profile using only the token, no separate
// // //   // username/password needed.
// // //   async getCurrentUser(userId: string) {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user || !user.isActive) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const role = (user as any).Role;

// // //     let isInternal = false;
// // //     let planFeatures: string[] = [];
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (tenant) {
// // //         isInternal = tenant.isInternal;
// // //         const plan = await Plan.findByPk(tenant.plan);
// // //         planFeatures = plan?.features ?? [];
// // //       }
// // //     }

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       tenantId: user.tenantId,
// // //       is_internal: isInternal,
// // //       plan_features: planFeatures,
// // //       kioskLocked: user.kioskLocked,
// // //     };
// // //   }

// // //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// // //   // actually change, rather than being a suggestion nobody acts on.
// // //   //
// // //   // Phase 1A - a new password ends every OLDER session of this user (their
// // //   // token_version is bumped), so a stolen token stops working. The caller
// // //   // gets a fresh token back so the screen they are on keeps working.
// // //   async changePassword(
// // //     userId: string,
// // //     oldPassword: string,
// // //     newPassword: string,
// // //   ): Promise<{ token: string }> {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// // //     if (!matches) {
// // //       throw new BadRequestError("Current password is incorrect");
// // //     }

// // //     if (newPassword.length < 8) {
// // //       throw new BadRequestError("New password must be at least 8 characters");
// // //     }

// // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // //     await User.update(
// // //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// // //       { where: { id: userId } },
// // //     );
// // //     await userSessionService.revokeAllSessions(userId);

// // //     const fresh = await userRepository.findByIdWithRole(userId);
// // //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// // //     return { token: signAuthToken(payload) };
// // //   }

// // //   // Issues a fresh token from a still-valid one, without re-asking for
// // //   // username/password - lets a frontend silently extend a session.
// // //   //
// // //   // Phase 1A - the new token is built from the user's CURRENT database row,
// // //   // not copied from the old token. So a refresh now (a) stops for a
// // //   // deactivated user or a revoked session, (b) picks up a changed role or
// // //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// // //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // //     let payload: AuthTokenPayload;
// // //     try {
// // //       payload = verifyAuthToken(oldToken);
// // //     } catch {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }

// // //     const user = await userRepository.findByIdWithRole(payload.sub);
// // //     if (!user || !user.isActive) {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }
// // //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// // //       throw new UnauthorizedError(
// // //         "Your session has ended. Please sign in again.",
// // //       );
// // //     }
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// // //       }
// // //     }

// // //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// // //     return { token: signAuthToken(fresh) };
// // //   }

// // //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// // //   // this doesn't technically "log the user out" - the frontend discards its
// // //   // own token regardless of what happens here. What this genuinely does is
// // //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// // //   // complete login+logout picture instead of logins only.
// // //   async logout(
// // //     userId: string,
// // //     tenantId: string | null,
// // //     roleName: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<void> {
// // //     await loginLogService.record({
// // //       userId,
// // //       tenantId,
// // //       roleName,
// // //       action: "logout",
// // //       ipAddress,
// // //       userAgent,
// // //     });
// // //   }

// // //   // One wrong password: count it atomically, and lock the account once the
// // //   // limit is reached.
// // //   private async registerFailedAttempt(userId: string): Promise<void> {
// // //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// // //     const row = await User.findByPk(userId, {
// // //       attributes: ["id", "failedLoginCount"],
// // //     });
// // //     if (row && row.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
// // //       await User.update(
// // //         {
// // //           lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
// // //           failedLoginCount: 0,
// // //         },
// // //         { where: { id: userId } },
// // //       );
// // //     }
// // //   }

// // //   // Single place that turns a user row into a JWT payload, used by login,
// // //   // refresh and change-password so they can never drift apart.
// // //   private async buildTokenPayload(
// // //     user: User,
// // //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// // //   ): Promise<AuthTokenPayload> {
// // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// // //     return {
// // //       sub: user.id,
// // //       tenantId: user.tenantId,
// // //       role: role.name,
// // //       scopeLevel: role.scopeLevel,
// // //       locationIds,
// // //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// // //       tv: user.tokenVersion ?? 0,
// // //     };
// // //   }

// // //   private async resolveLocationIds(
// // //     userId: string,
// // //     scopeLevel: string,
// // //   ): Promise<string[]> {
// // //     if (scopeLevel === "location") {
// // //       return userRepository.getLocationIds(userId);
// // //     }
// // //     return [];
// // //   }
// // // }

// // // export default new AuthService();

// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // import {
// // //   UnauthorizedError,
// // //   NotFoundError,
// // //   BadRequestError,
// // //   ForbiddenError,
// // // } from "../utils/errors/app.error";
// // // import Tenant from "../db/models/tenant";
// // // import Plan from "../db/models/plan";
// // // import loginLogService from "./loginLog.service";

// // // interface AuthResult {
// // //   token: string;
// // //   user: {
// // //     id: string;
// // //     name: string;
// // //     username: string;
// // //     role: string;
// // //     tenantId: string | null;
// // //     locationIds: string[];
// // //     is_internal: boolean;
// // //     plan_features: string[];
// // //     kioskLocked: boolean;
// // //   };
// // // }

// // // class AuthService {
// // //   async login(
// // //     username: string,
// // //     password: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<AuthResult> {
// // //     const user = await userRepository.findByUsernameWithRole(username);
// // //     if (!user || !user.isActive) {
// // //       // Same error for "no such user" and "wrong password" on purpose -
// // //       // never reveal which one it was, that leaks which usernames exist.
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // //     if (!passwordMatches) {
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // //     // logging in freely. platform_admin has tenantId: null and skips
// // //     // this entirely - there's no tenant to check for them.
// // //     let tenantFeatureInfo: {
// // //       isInternal: boolean;
// // //       planFeatures: string[];
// // //     } | null = null;
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         throw new ForbiddenError(
// // //           "Your company's account is currently suspended. Contact support to restore access.",
// // //         );
// // //       }
// // //       // NEW - resolved once here (reusing the same tenant row already
// // //       // fetched for the suspension check above) and returned to the
// // //       // frontend, so it knows which features this tenant's plan
// // //       // actually includes without a separate round-trip.
// // //       const plan = await Plan.findByPk(tenant.plan);
// // //       tenantFeatureInfo = {
// // //         isInternal: tenant.isInternal,
// // //         planFeatures: plan?.features ?? [],
// // //       };
// // //     }

// // //     const role = (user as any).Role;
// // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // //     const token = signAuthToken({
// // //       sub: user.id,
// // //       tenantId: user.tenantId,
// // //       role: role.name,
// // //       scopeLevel: role.scopeLevel,
// // //       locationIds,
// // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // //     });

// // //     // NEW - records this login for the audit trail (Login/Logout
// // //     // Activity Log). Placed here, after every validation above has
// // //     // already succeeded, so a failed attempt (wrong password,
// // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // //     // forget by design (loginLogService.record() never throws) - a
// // //     // logging hiccup must never block a real login.
// // //     loginLogService.record({
// // //       userId: user.id,
// // //       tenantId: user.tenantId,
// // //       roleName: role.name,
// // //       action: "login",
// // //       ipAddress,
// // //       userAgent,
// // //     });

// // //     return {
// // //       token,
// // //       user: {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         tenantId: user.tenantId,
// // //         locationIds,
// // //         kioskLocked: user.kioskLocked, // NEW
// // //         // NEW - lets the frontend gate nav/UI without a separate
// // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // //       },
// // //     };
// // //   }

// // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // //   // logged-in user's current profile using only the token, no separate
// // //   // username/password needed.
// // //   async getCurrentUser(userId: string) {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user || !user.isActive) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const role = (user as any).Role;

// // //     let isInternal = false;
// // //     let planFeatures: string[] = [];
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (tenant) {
// // //         isInternal = tenant.isInternal;
// // //         const plan = await Plan.findByPk(tenant.plan);
// // //         planFeatures = plan?.features ?? [];
// // //       }
// // //     }

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       tenantId: user.tenantId,
// // //       is_internal: isInternal,
// // //       plan_features: planFeatures,
// // //       kioskLocked: user.kioskLocked, // NEW
// // //     };
// // //   }

// // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // //   // that to actually change, rather than being a suggestion nobody acts on.
// // //   async changePassword(
// // //     userId: string,
// // //     oldPassword: string,
// // //     newPassword: string,
// // //   ): Promise<void> {
// // //     const user = await userRepository.findById(userId);
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // //     if (!matches) {
// // //       throw new BadRequestError("Current password is incorrect");
// // //     }

// // //     if (newPassword.length < 8) {
// // //       throw new BadRequestError("New password must be at least 8 characters");
// // //     }

// // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // //     await user.save();
// // //   }

// // //   // Issues a fresh token from a still-valid one, without re-asking for
// // //   // username/password - lets a frontend silently extend a session.
// // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // //     let payload: AuthTokenPayload;
// // //     try {
// // //       payload = verifyAuthToken(oldToken);
// // //     } catch {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }

// // //     const token = signAuthToken({
// // //       sub: payload.sub,
// // //       tenantId: payload.tenantId,
// // //       role: payload.role,
// // //       scopeLevel: payload.scopeLevel,
// // //       locationIds: payload.locationIds,
// // //     });

// // //     return { token };
// // //   }

// // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // //   // stateless (no server-side session to invalidate), so this doesn't
// // //   // technically "log the user out" - the frontend discards its own
// // //   // token regardless of what happens here. What this genuinely does
// // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // //   // Log shows a complete login+logout picture instead of logins only.
// // //   async logout(
// // //     userId: string,
// // //     tenantId: string | null,
// // //     roleName: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<void> {
// // //     await loginLogService.record({
// // //       userId,
// // //       tenantId,
// // //       roleName,
// // //       action: "logout",
// // //       ipAddress,
// // //       userAgent,
// // //     });
// // //   }

// // //   private async resolveLocationIds(
// // //     userId: string,
// // //     scopeLevel: string,
// // //   ): Promise<string[]> {
// // //     if (scopeLevel === "location") {
// // //       return userRepository.getLocationIds(userId);
// // //     }
// // //     return [];
// // //   }
// // // }

// // // export default new AuthService();

// // import bcrypt from "bcryptjs";
// // import { userRepository } from "../repositories/user.repository";
// // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // import {
// //   UnauthorizedError,
// //   NotFoundError,
// //   BadRequestError,
// //   ForbiddenError,
// //   TooManyRequestsError,
// // } from "../utils/errors/app.error";
// // import Tenant from "../db/models/tenant";
// // import Plan from "../db/models/plan";
// // import User from "../db/models/user";
// // import loginLogService from "./loginLog.service";
// // import { splitLoginId } from "../utils/usernameRules";
// // import userSessionService from "./userSession.service";
// // import {
// //   getRoleDefinition,
// //   isRoleAvailableForTenant,
// //   isRoleEnabled,
// // } from "../constants/roles.registry";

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
// //     // NEW - the company's sign-in code (null for platform staff). The app can
// //     // remember it so next time "ravi" is enough.
// //     companyCode: string | null;
// //   };
// // }

// // // Phase 1A - temporary lockout after repeated wrong passwords.
// // // 5 wrong passwords in a row -> that account cannot sign in for 15 minutes.
// // // A correct password resets the counter. Tunable without a code change.
// // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;

// // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // password" take about the same time and can't be told apart by timing.
// // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // // When the sign-in has no company code and several companies share the
// // // username, we tell them apart by password - but only up to this many
// // // accounts. Above it the user is asked for the company code instead.
// // const MAX_SHARED_USERNAME_CHECK = 5;

// // const SUSPENDED_MESSAGE =
// //   "Your company's account is currently suspended. Contact support to restore access.";

// // class AuthService {
// //   async login(
// //     username: string,
// //     password: string,
// //     ipAddress: string | null,
// //     userAgent: string | null,
// //     // NEW - both optional. Old clients send neither and behave exactly as
// //     // before. `tenant` = company code (slug); `scope: "platform"` = platform
// //     // staff sign-in.
// //     opts: { tenant?: string; scope?: "platform" } = {},
// //   ): Promise<AuthResult> {
// //     const user = await this.resolveLoginUser(username, password, opts);
// //     if (!user) {
// //       // Same error for "no such user" and "wrong password" on purpose -
// //       // never reveal which one it was, that leaks which usernames exist.
// //       await bcrypt.compare(password, DUMMY_HASH);
// //       throw new UnauthorizedError("Invalid username or password");
// //     }

// //     const role = (user as any).Role;
// //     const logFail = (reason: string) =>
// //       loginLogService.record({
// //         userId: user.id,
// //         tenantId: user.tenantId,
// //         roleName: role.name,
// //         action: "login_failed",
// //         reason,
// //         ipAddress,
// //         userAgent,
// //       });

// //     // Locked: don't even look at the password while the lock is on, so a
// //     // guesser gets nothing from the lock window.
// //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// //       const minutes = Math.max(
// //         1,
// //         Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000),
// //       );
// //       logFail("locked");
// //       throw new TooManyRequestsError(
// //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// //       );
// //     }

// //     if (!user.isActive) {
// //       await bcrypt.compare(password, DUMMY_HASH);
// //       logFail("inactive");
// //       throw new UnauthorizedError("Invalid username or password");
// //     }

// //     const passwordMatches = await bcrypt.compare(password, user.passwordHash);
// //     if (!passwordMatches) {
// //       await this.registerFailedAttempt(user.id);
// //       logFail("wrong_password");
// //       throw new UnauthorizedError("Invalid username or password");
// //     }

// //     // Phase 1B - a role that is defined in the registry but not switched on
// //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// //     // for it was created by hand. Roles unknown to the registry keep the old
// //     // behaviour.
// //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// //       logFail("role_disabled");
// //       throw new ForbiddenError(
// //         "This account type is not enabled yet. Please contact support.",
// //       );
// //     }

// //     // The actual gap that let a suspended tenant's staff keep logging in
// //     // freely. platform_admin has tenantId: null and skips this entirely -
// //     // there's no tenant to check for them.
// //     let tenantFeatureInfo: {
// //       isInternal: boolean;
// //       planFeatures: string[];
// //       slug: string;
// //     } | null = null;
// //     if (user.tenantId) {
// //       const tenant = await Tenant.findByPk(user.tenantId);
// //       if (!tenant || tenant.status !== "active") {
// //         logFail("tenant_suspended");
// //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// //       }
// //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// //         logFail("role_not_available");
// //         throw new ForbiddenError(
// //           "This account type is not available for your company. Please contact support.",
// //         );
// //       }
// //       // Resolved once here (reusing the same tenant row already fetched for
// //       // the suspension check above) and returned to the frontend, so it
// //       // knows which features this tenant's plan actually includes without a
// //       // separate round-trip.
// //       const plan = await Plan.findByPk(tenant.plan);
// //       tenantFeatureInfo = {
// //         isInternal: tenant.isInternal,
// //         planFeatures: plan?.features ?? [],
// //         slug: tenant.slug,
// //       };
// //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// //       // A tenant-only role row with no tenant attached: refuse.
// //       logFail("role_not_available");
// //       throw new ForbiddenError(
// //         "This account type is not available. Please contact support.",
// //       );
// //     }

// //     // Correct password: forget earlier wrong guesses.
// //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// //       await User.update(
// //         { failedLoginCount: 0, lockedUntil: null },
// //         { where: { id: user.id } },
// //       );
// //     }

// //     const payload = await this.buildTokenPayload(user, role);
// //     const token = signAuthToken(payload);

// //     // Records this login for the audit trail (Login/Logout Activity Log).
// //     // Placed here, after every validation above has already succeeded, so a
// //     // failed attempt is recorded as "login_failed", never as a "login".
// //     // Fire-and-forget by design (loginLogService.record() never throws) - a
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
// //         locationIds: payload.locationIds,
// //         kioskLocked: user.kioskLocked,
// //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// //         // null/empty for platform_admin (no tenant).
// //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// //         companyCode: tenantFeatureInfo?.slug ?? null,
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
// //       kioskLocked: user.kioskLocked,
// //     };
// //   }

// //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// //   // actually change, rather than being a suggestion nobody acts on.
// //   //
// //   // Phase 1A - a new password ends every OLDER session of this user (their
// //   // token_version is bumped), so a stolen token stops working. The caller
// //   // gets a fresh token back so the screen they are on keeps working.
// //   async changePassword(
// //     userId: string,
// //     oldPassword: string,
// //     newPassword: string,
// //   ): Promise<{ token: string }> {
// //     const user = await userRepository.findByIdWithRole(userId);
// //     if (!user) {
// //       throw new NotFoundError("User not found");
// //     }

// //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// //     if (!matches) {
// //       throw new BadRequestError("Current password is incorrect");
// //     }

// //     if (newPassword.length < 8) {
// //       throw new BadRequestError("New password must be at least 8 characters");
// //     }

// //     const passwordHash = await bcrypt.hash(newPassword, 10);
// //     await User.update(
// //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// //       { where: { id: userId } },
// //     );
// //     await userSessionService.revokeAllSessions(userId);

// //     const fresh = await userRepository.findByIdWithRole(userId);
// //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// //     return { token: signAuthToken(payload) };
// //   }

// //   // Issues a fresh token from a still-valid one, without re-asking for
// //   // username/password - lets a frontend silently extend a session.
// //   //
// //   // Phase 1A - the new token is built from the user's CURRENT database row,
// //   // not copied from the old token. So a refresh now (a) stops for a
// //   // deactivated user or a revoked session, (b) picks up a changed role or
// //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// //     let payload: AuthTokenPayload;
// //     try {
// //       payload = verifyAuthToken(oldToken);
// //     } catch {
// //       throw new UnauthorizedError("Invalid or expired token");
// //     }

// //     const user = await userRepository.findByIdWithRole(payload.sub);
// //     if (!user || !user.isActive) {
// //       throw new UnauthorizedError("Invalid or expired token");
// //     }
// //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// //       throw new UnauthorizedError(
// //         "Your session has ended. Please sign in again.",
// //       );
// //     }
// //     if (user.tenantId) {
// //       const tenant = await Tenant.findByPk(user.tenantId);
// //       if (!tenant || tenant.status !== "active") {
// //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// //       }
// //     }

// //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// //     return { token: signAuthToken(fresh) };
// //   }

// //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// //   // this doesn't technically "log the user out" - the frontend discards its
// //   // own token regardless of what happens here. What this genuinely does is
// //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// //   // complete login+logout picture instead of logins only.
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

// //   // NEW - picks WHICH account a sign-in is for.
// //   //   * company code given   -> only that company's user
// //   //   * scope "platform"     -> only platform staff
// //   //   * neither (old clients)-> every account with this username
// //   // Zero or one candidate is returned as-is, so the sign-in that follows is
// //   // identical to before. Only when several companies share the username do we
// //   // use the password to tell them apart: exactly one match signs in, several
// //   // matches ask for the company code, none behaves like a wrong password (and
// //   // is counted against every candidate, like any wrong password). Locked
// //   // accounts are never password-checked, so a lockout can't be used to probe
// //   // passwords.
// //   private async resolveLoginUser(
// //     username: string,
// //     password: string,
// //     opts: { tenant?: string; scope?: "platform" },
// //   ): Promise<User | null> {
// //     let candidates: User[];
// //     if (opts.scope === "platform") {
// //       const u = await userRepository.findByUsernameInScope(username, null);
// //       candidates = u ? [u] : [];
// //     } else if (opts.tenant) {
// //       const tenant = await Tenant.findOne({ where: { slug: opts.tenant } });
// //       let u = tenant
// //         ? await userRepository.findByUsernameInScope(username, tenant.id)
// //         : null;
// //       // "ravi@gameon" together with company code "gameon" is the same thing.
// //       if (!u && tenant) {
// //         const split = splitLoginId(username);
// //         if (split && split.company === tenant.slug.toLowerCase()) {
// //           u = await userRepository.findByUsernameInScope(
// //             split.local,
// //             tenant.id,
// //           );
// //         }
// //       }
// //       candidates = u ? [u] : [];
// //     } else {
// //       // One more than the limit, so "too many" can be told from "exactly the
// //       // limit".
// //       candidates = await userRepository.findAllByUsernameWithRole(
// //         username,
// //         MAX_SHARED_USERNAME_CHECK + 1,
// //       );
// //       // Nobody has exactly this username: read it as a Login ID
// //       // ("ravi@gameon" = user "ravi" of company "gameon"). A stored username
// //       // that really contains an @ (an email) is always tried first above.
// //       if (candidates.length === 0) {
// //         const split = splitLoginId(username);
// //         if (split) {
// //           const t = await Tenant.findOne({ where: { slug: split.company } });
// //           const u = t
// //             ? await userRepository.findByUsernameInScope(split.local, t.id)
// //             : null;
// //           if (u) candidates = [u];
// //         }
// //       }
// //     }

// //     if (candidates.length <= 1) return candidates[0] ?? null;
// //     // A very common username ("admin") shared by many companies: don't try
// //     // every password (slow, and a wrong guess would be counted against
// //     // strangers) - just ask for the company code.
// //     if (candidates.length > MAX_SHARED_USERNAME_CHECK) {
// //       throw new BadRequestError(
// //         "More than one account uses this username. Enter your company code to sign in.",
// //       );
// //     }

// //     const now = Date.now();
// //     const isLocked = (c: User) =>
// //       !!c.lockedUntil && c.lockedUntil.getTime() > now;
// //     const usable = candidates.filter((c) => c.isActive && !isLocked(c));

// //     const matches: User[] = [];
// //     for (const c of usable) {
// //       if (await bcrypt.compare(password, c.passwordHash)) matches.push(c);
// //     }
// //     if (matches.length === 1) return matches[0];
// //     if (matches.length > 1) {
// //       throw new BadRequestError(
// //         "More than one account uses this username. Enter your company code to sign in.",
// //       );
// //     }

// //     const locked = candidates.filter(isLocked);
// //     if (locked.length > 0) {
// //       const until = Math.max(...locked.map((c) => c.lockedUntil!.getTime()));
// //       const minutes = Math.max(1, Math.ceil((until - now) / 60_000));
// //       throw new TooManyRequestsError(
// //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// //       );
// //     }
// //     for (const c of usable) await this.registerFailedAttempt(c.id);
// //     return null;
// //   }

// //   // One wrong password: count it atomically, and lock the account once the
// //   // limit is reached.
// //   private async registerFailedAttempt(userId: string): Promise<void> {
// //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// //     const row = await User.findByPk(userId, {
// //       attributes: ["id", "failedLoginCount"],
// //     });
// //     if (row && row.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
// //       await User.update(
// //         {
// //           lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
// //           failedLoginCount: 0,
// //         },
// //         { where: { id: userId } },
// //       );
// //     }
// //   }

// //   // Single place that turns a user row into a JWT payload, used by login,
// //   // refresh and change-password so they can never drift apart.
// //   private async buildTokenPayload(
// //     user: User,
// //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// //   ): Promise<AuthTokenPayload> {
// //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// //     return {
// //       sub: user.id,
// //       tenantId: user.tenantId,
// //       role: role.name,
// //       scopeLevel: role.scopeLevel,
// //       locationIds,
// //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// //       tv: user.tokenVersion ?? 0,
// //     };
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

// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // import {
// // //   UnauthorizedError,
// // //   NotFoundError,
// // //   BadRequestError,
// // //   ForbiddenError,
// // // } from "../utils/errors/app.error";
// // // import Tenant from "../db/models/tenant";
// // // import Plan from "../db/models/plan";
// // // import loginLogService from "./loginLog.service";

// // // interface AuthResult {
// // //   token: string;
// // //   user: {
// // //     id: string;
// // //     name: string;
// // //     username: string;
// // //     role: string;
// // //     tenantId: string | null;
// // //     locationIds: string[];
// // //     is_internal: boolean;
// // //     plan_features: string[];
// // //     kioskLocked: boolean;
// // //   };
// // // }

// // // class AuthService {
// // //   async login(
// // //     username: string,
// // //     password: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<AuthResult> {
// // //     const user = await userRepository.findByUsernameWithRole(username);
// // //     if (!user || !user.isActive) {
// // //       // Same error for "no such user" and "wrong password" on purpose -
// // //       // never reveal which one it was, that leaks which usernames exist.
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // //     if (!passwordMatches) {
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // //     // logging in freely. platform_admin has tenantId: null and skips
// // //     // this entirely - there's no tenant to check for them.
// // //     let tenantFeatureInfo: {
// // //       isInternal: boolean;
// // //       planFeatures: string[];
// // //     } | null = null;
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         throw new ForbiddenError(
// // //           "Your company's account is currently suspended. Contact support to restore access.",
// // //         );
// // //       }
// // //       // NEW - resolved once here (reusing the same tenant row already
// // //       // fetched for the suspension check above) and returned to the
// // //       // frontend, so it knows which features this tenant's plan
// // //       // actually includes without a separate round-trip.
// // //       const plan = await Plan.findByPk(tenant.plan);
// // //       tenantFeatureInfo = {
// // //         isInternal: tenant.isInternal,
// // //         planFeatures: plan?.features ?? [],
// // //       };
// // //     }

// // //     const role = (user as any).Role;
// // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // //     const token = signAuthToken({
// // //       sub: user.id,
// // //       tenantId: user.tenantId,
// // //       role: role.name,
// // //       scopeLevel: role.scopeLevel,
// // //       locationIds,
// // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // //     });

// // //     // NEW - records this login for the audit trail (Login/Logout
// // //     // Activity Log). Placed here, after every validation above has
// // //     // already succeeded, so a failed attempt (wrong password,
// // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // //     // forget by design (loginLogService.record() never throws) - a
// // //     // logging hiccup must never block a real login.
// // //     loginLogService.record({
// // //       userId: user.id,
// // //       tenantId: user.tenantId,
// // //       roleName: role.name,
// // //       action: "login",
// // //       ipAddress,
// // //       userAgent,
// // //     });

// // //     return {
// // //       token,
// // //       user: {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         tenantId: user.tenantId,
// // //         locationIds,
// // //         kioskLocked: user.kioskLocked, // NEW
// // //         // NEW - lets the frontend gate nav/UI without a separate
// // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // //       },
// // //     };
// // //   }

// // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // //   // logged-in user's current profile using only the token, no separate
// // //   // username/password needed.
// // //   async getCurrentUser(userId: string) {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user || !user.isActive) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const role = (user as any).Role;

// // //     let isInternal = false;
// // //     let planFeatures: string[] = [];
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (tenant) {
// // //         isInternal = tenant.isInternal;
// // //         const plan = await Plan.findByPk(tenant.plan);
// // //         planFeatures = plan?.features ?? [];
// // //       }
// // //     }

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       tenantId: user.tenantId,
// // //       is_internal: isInternal,
// // //       plan_features: planFeatures,
// // //       kioskLocked: user.kioskLocked, // NEW
// // //     };
// // //   }

// // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // //   // that to actually change, rather than being a suggestion nobody acts on.
// // //   async changePassword(
// // //     userId: string,
// // //     oldPassword: string,
// // //     newPassword: string,
// // //   ): Promise<void> {
// // //     const user = await userRepository.findById(userId);
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // //     if (!matches) {
// // //       throw new BadRequestError("Current password is incorrect");
// // //     }

// // //     if (newPassword.length < 8) {
// // //       throw new BadRequestError("New password must be at least 8 characters");
// // //     }

// // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // //     await user.save();
// // //   }

// // //   // Issues a fresh token from a still-valid one, without re-asking for
// // //   // username/password - lets a frontend silently extend a session.
// // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // //     let payload: AuthTokenPayload;
// // //     try {
// // //       payload = verifyAuthToken(oldToken);
// // //     } catch {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }

// // //     const token = signAuthToken({
// // //       sub: payload.sub,
// // //       tenantId: payload.tenantId,
// // //       role: payload.role,
// // //       scopeLevel: payload.scopeLevel,
// // //       locationIds: payload.locationIds,
// // //     });

// // //     return { token };
// // //   }

// // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // //   // stateless (no server-side session to invalidate), so this doesn't
// // //   // technically "log the user out" - the frontend discards its own
// // //   // token regardless of what happens here. What this genuinely does
// // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // //   // Log shows a complete login+logout picture instead of logins only.
// // //   async logout(
// // //     userId: string,
// // //     tenantId: string | null,
// // //     roleName: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<void> {
// // //     await loginLogService.record({
// // //       userId,
// // //       tenantId,
// // //       roleName,
// // //       action: "logout",
// // //       ipAddress,
// // //       userAgent,
// // //     });
// // //   }

// // //   private async resolveLocationIds(
// // //     userId: string,
// // //     scopeLevel: string,
// // //   ): Promise<string[]> {
// // //     if (scopeLevel === "location") {
// // //       return userRepository.getLocationIds(userId);
// // //     }
// // //     return [];
// // //   }
// // // }

// // // export default new AuthService();

// // import bcrypt from "bcryptjs";
// // import { userRepository } from "../repositories/user.repository";
// // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // import {
// //   UnauthorizedError,
// //   NotFoundError,
// //   BadRequestError,
// //   ForbiddenError,
// //   TooManyRequestsError,
// // } from "../utils/errors/app.error";
// // import Tenant from "../db/models/tenant";
// // import Plan from "../db/models/plan";
// // import User from "../db/models/user";
// // import loginLogService from "./loginLog.service";
// // import userSessionService from "./userSession.service";
// // import {
// //   getRoleDefinition,
// //   isRoleAvailableForTenant,
// //   isRoleEnabled,
// // } from "../constants/roles.registry";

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

// // // Phase 1A - temporary lockout after repeated wrong passwords.
// // // 5 wrong passwords in a row -> that account cannot sign in for 15 minutes.
// // // A correct password resets the counter. Tunable without a code change.
// // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;

// // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // password" take about the same time and can't be told apart by timing.
// // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // const SUSPENDED_MESSAGE =
// //   "Your company's account is currently suspended. Contact support to restore access.";

// // class AuthService {
// //   async login(
// //     username: string,
// //     password: string,
// //     ipAddress: string | null,
// //     userAgent: string | null,
// //   ): Promise<AuthResult> {
// //     const user = await userRepository.findByUsernameWithRole(username);
// //     if (!user) {
// //       // Same error for "no such user" and "wrong password" on purpose -
// //       // never reveal which one it was, that leaks which usernames exist.
// //       await bcrypt.compare(password, DUMMY_HASH);
// //       throw new UnauthorizedError("Invalid username or password");
// //     }

// //     const role = (user as any).Role;
// //     const logFail = (reason: string) =>
// //       loginLogService.record({
// //         userId: user.id,
// //         tenantId: user.tenantId,
// //         roleName: role.name,
// //         action: "login_failed",
// //         reason,
// //         ipAddress,
// //         userAgent,
// //       });

// //     // Locked: don't even look at the password while the lock is on, so a
// //     // guesser gets nothing from the lock window.
// //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// //       const minutes = Math.max(
// //         1,
// //         Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000),
// //       );
// //       logFail("locked");
// //       throw new TooManyRequestsError(
// //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// //       );
// //     }

// //     if (!user.isActive) {
// //       await bcrypt.compare(password, DUMMY_HASH);
// //       logFail("inactive");
// //       throw new UnauthorizedError("Invalid username or password");
// //     }

// //     const passwordMatches = await bcrypt.compare(password, user.passwordHash);
// //     if (!passwordMatches) {
// //       await this.registerFailedAttempt(user.id);
// //       logFail("wrong_password");
// //       throw new UnauthorizedError("Invalid username or password");
// //     }

// //     // Phase 1B - a role that is defined in the registry but not switched on
// //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// //     // for it was created by hand. Roles unknown to the registry keep the old
// //     // behaviour.
// //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// //       logFail("role_disabled");
// //       throw new ForbiddenError(
// //         "This account type is not enabled yet. Please contact support.",
// //       );
// //     }

// //     // The actual gap that let a suspended tenant's staff keep logging in
// //     // freely. platform_admin has tenantId: null and skips this entirely -
// //     // there's no tenant to check for them.
// //     let tenantFeatureInfo: {
// //       isInternal: boolean;
// //       planFeatures: string[];
// //     } | null = null;
// //     if (user.tenantId) {
// //       const tenant = await Tenant.findByPk(user.tenantId);
// //       if (!tenant || tenant.status !== "active") {
// //         logFail("tenant_suspended");
// //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// //       }
// //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// //         logFail("role_not_available");
// //         throw new ForbiddenError(
// //           "This account type is not available for your company. Please contact support.",
// //         );
// //       }
// //       // Resolved once here (reusing the same tenant row already fetched for
// //       // the suspension check above) and returned to the frontend, so it
// //       // knows which features this tenant's plan actually includes without a
// //       // separate round-trip.
// //       const plan = await Plan.findByPk(tenant.plan);
// //       tenantFeatureInfo = {
// //         isInternal: tenant.isInternal,
// //         planFeatures: plan?.features ?? [],
// //       };
// //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// //       // A tenant-only role row with no tenant attached: refuse.
// //       logFail("role_not_available");
// //       throw new ForbiddenError(
// //         "This account type is not available. Please contact support.",
// //       );
// //     }

// //     // Correct password: forget earlier wrong guesses.
// //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// //       await User.update(
// //         { failedLoginCount: 0, lockedUntil: null },
// //         { where: { id: user.id } },
// //       );
// //     }

// //     const payload = await this.buildTokenPayload(user, role);
// //     const token = signAuthToken(payload);

// //     // Records this login for the audit trail (Login/Logout Activity Log).
// //     // Placed here, after every validation above has already succeeded, so a
// //     // failed attempt is recorded as "login_failed", never as a "login".
// //     // Fire-and-forget by design (loginLogService.record() never throws) - a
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
// //         locationIds: payload.locationIds,
// //         kioskLocked: user.kioskLocked,
// //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// //         // null/empty for platform_admin (no tenant).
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
// //       kioskLocked: user.kioskLocked,
// //     };
// //   }

// //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// //   // actually change, rather than being a suggestion nobody acts on.
// //   //
// //   // Phase 1A - a new password ends every OLDER session of this user (their
// //   // token_version is bumped), so a stolen token stops working. The caller
// //   // gets a fresh token back so the screen they are on keeps working.
// //   async changePassword(
// //     userId: string,
// //     oldPassword: string,
// //     newPassword: string,
// //   ): Promise<{ token: string }> {
// //     const user = await userRepository.findByIdWithRole(userId);
// //     if (!user) {
// //       throw new NotFoundError("User not found");
// //     }

// //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// //     if (!matches) {
// //       throw new BadRequestError("Current password is incorrect");
// //     }

// //     if (newPassword.length < 8) {
// //       throw new BadRequestError("New password must be at least 8 characters");
// //     }

// //     const passwordHash = await bcrypt.hash(newPassword, 10);
// //     await User.update(
// //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// //       { where: { id: userId } },
// //     );
// //     await userSessionService.revokeAllSessions(userId);

// //     const fresh = await userRepository.findByIdWithRole(userId);
// //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// //     return { token: signAuthToken(payload) };
// //   }

// //   // Issues a fresh token from a still-valid one, without re-asking for
// //   // username/password - lets a frontend silently extend a session.
// //   //
// //   // Phase 1A - the new token is built from the user's CURRENT database row,
// //   // not copied from the old token. So a refresh now (a) stops for a
// //   // deactivated user or a revoked session, (b) picks up a changed role or
// //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// //     let payload: AuthTokenPayload;
// //     try {
// //       payload = verifyAuthToken(oldToken);
// //     } catch {
// //       throw new UnauthorizedError("Invalid or expired token");
// //     }

// //     const user = await userRepository.findByIdWithRole(payload.sub);
// //     if (!user || !user.isActive) {
// //       throw new UnauthorizedError("Invalid or expired token");
// //     }
// //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// //       throw new UnauthorizedError(
// //         "Your session has ended. Please sign in again.",
// //       );
// //     }
// //     if (user.tenantId) {
// //       const tenant = await Tenant.findByPk(user.tenantId);
// //       if (!tenant || tenant.status !== "active") {
// //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// //       }
// //     }

// //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// //     return { token: signAuthToken(fresh) };
// //   }

// //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// //   // this doesn't technically "log the user out" - the frontend discards its
// //   // own token regardless of what happens here. What this genuinely does is
// //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// //   // complete login+logout picture instead of logins only.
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

// //   // One wrong password: count it atomically, and lock the account once the
// //   // limit is reached.
// //   private async registerFailedAttempt(userId: string): Promise<void> {
// //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// //     const row = await User.findByPk(userId, {
// //       attributes: ["id", "failedLoginCount"],
// //     });
// //     if (row && row.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
// //       await User.update(
// //         {
// //           lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
// //           failedLoginCount: 0,
// //         },
// //         { where: { id: userId } },
// //       );
// //     }
// //   }

// //   // Single place that turns a user row into a JWT payload, used by login,
// //   // refresh and change-password so they can never drift apart.
// //   private async buildTokenPayload(
// //     user: User,
// //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// //   ): Promise<AuthTokenPayload> {
// //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// //     return {
// //       sub: user.id,
// //       tenantId: user.tenantId,
// //       role: role.name,
// //       scopeLevel: role.scopeLevel,
// //       locationIds,
// //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// //       tv: user.tokenVersion ?? 0,
// //     };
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
// import { splitLoginId } from "../utils/usernameRules";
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
//     // NEW - the company's sign-in code (null for platform staff). The app can
//     // remember it so next time "ravi" is enough.
//     companyCode: string | null;
//   };
// }

// // Sign-in protection against password guessing (Phase 1A, strengthened).
// //
// // Wrong passwords are slowed down step by step instead of one hard lock, so a
// // person who just mistyped waits seconds, while a guessing script is pushed
// // down to a few guesses per hour:
// //   fewer than LOGIN_MAX_FAILED_ATTEMPTS (5) wrong passwords -> no wait
// //   the 5th wrong password   -> wait 30 seconds
// //   then every further wrong -> the wait doubles: 1, 2, 4, 8 minutes ...
// //   but never more than LOGIN_LOCK_MINUTES (15) minutes
// //   LOGIN_HARD_LOCK_ATTEMPTS (20) wrong in a row -> LOGIN_HARD_LOCK_MINUTES (60)
// // A correct password resets everything. The owner can still press Unlock.
// // All values can be tuned with environment variables, no code change.
// const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;
// const HARD_LOCK_ATTEMPTS = Number(process.env.LOGIN_HARD_LOCK_ATTEMPTS) || 20;
// const HARD_LOCK_MINUTES = Number(process.env.LOGIN_HARD_LOCK_MINUTES) || 60;
// const FIRST_LOCK_SECONDS = 30;

// // How long to make the person wait after this many wrong passwords in a row.
// // 0 = no wait yet.
// function lockMsForFailures(failures: number): number {
//   if (failures < MAX_FAILED_ATTEMPTS) return 0;
//   if (failures >= HARD_LOCK_ATTEMPTS) return HARD_LOCK_MINUTES * 60_000;
//   const step = failures - MAX_FAILED_ATTEMPTS; // 0, 1, 2 ...
//   return Math.min(LOCK_MINUTES * 60_000, FIRST_LOCK_SECONDS * 1000 * 2 ** step);
// }

// function lockMessage(untilMs: number): string {
//   const minutes = Math.max(1, Math.ceil((untilMs - Date.now()) / 60_000));
//   return `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`;
// }

// // One answer for every kind of failure: unknown Login ID, wrong password,
// // unknown company code, inactive account, shared Login ID with a wrong
// // password. Same message, same status, about the same waiting time.
// const INVALID_LOGIN_MESSAGE = "Invalid Login ID or password";

// // Shown ONLY after the person typed a Login ID + password that are both
// // correct for two or more companies (so we cannot know which one they mean).
// // Anyone who sees it already knows a real password, so it tells a stranger
// // nothing about which Login IDs exist. The wording is neutral on purpose.
// const NEED_COMPANY_CODE_MESSAGE =
//   "For your security, please enter your company code to continue.";

// // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // we still run one bcrypt compare against it, so "no such user" and "wrong
// // password" take about the same time and can't be told apart by timing.
// const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // Login IDs that match no account (or that are shared by several companies
// // and the password matched none of them) get the SAME wait-and-lock
// // behaviour as real accounts. Without this, "Too many attempts" would show
// // only for real accounts and give them away - and failures on a shared Login
// // ID can never lock another company's real staff. Kept in memory, bounded,
// // forgotten after an hour without a wrong attempt.
// const GHOST_TTL_MS = 60 * 60_000;
// const GHOST_MAX_ENTRIES = 5000;
// const ghostAttempts = new Map<
//   string,
//   { count: number; lockedUntil: number; last: number }
// >();

// function ghostKey(
//   username: string,
//   opts: { tenant?: string; scope?: "platform" },
// ): string {
//   return `${opts.scope ?? ""}|${(opts.tenant ?? "").toLowerCase()}|${username.trim().toLowerCase()}`;
// }
// function ghostLockedUntil(key: string): number {
//   const g = ghostAttempts.get(key);
//   if (!g) return 0;
//   if (Date.now() - g.last > GHOST_TTL_MS) {
//     ghostAttempts.delete(key);
//     return 0;
//   }
//   return g.lockedUntil > Date.now() ? g.lockedUntil : 0;
// }
// function ghostRegisterFailure(key: string): void {
//   const now = Date.now();
//   const g = ghostAttempts.get(key);
//   const count = (g && now - g.last <= GHOST_TTL_MS ? g.count : 0) + 1;
//   ghostAttempts.delete(key); // re-insert so the oldest entry is first
//   ghostAttempts.set(key, {
//     count,
//     lockedUntil: now + lockMsForFailures(count),
//     last: now,
//   });
//   while (ghostAttempts.size > GHOST_MAX_ENTRIES) {
//     const oldest = ghostAttempts.keys().next().value;
//     if (oldest === undefined) break;
//     ghostAttempts.delete(oldest);
//   }
// }

// // When several companies share a Login ID and no company code is given, the
// // password is checked against at most this many of them.
// const MAX_SHARED_USERNAME_CHECK = 10;

// const SUSPENDED_MESSAGE =
//   "Your company's account is currently suspended. Contact support to restore access.";

// class AuthService {
//   async login(
//     username: string,
//     password: string,
//     ipAddress: string | null,
//     userAgent: string | null,
//     // NEW - both optional. Old clients send neither and behave exactly as
//     // before. `tenant` = company code (slug); `scope: "platform"` = platform
//     // staff sign-in.
//     // `hint` = the company code remembered on this device. It only breaks a
//     // tie when several companies share the Login ID; a wrong or stale hint is
//     // ignored, it never makes a sign-in fail.
//     opts: { tenant?: string; scope?: "platform"; hint?: string } = {},
//   ): Promise<AuthResult> {
//     const { user, passwordVerified, compareSpent } =
//       await this.resolveLoginUser(username, password, opts);
//     if (!user) {
//       // No account matches. Behave EXACTLY like a real account would: same
//       // wait/lock after repeated tries, same time spent, same message. Never
//       // reveal which of these it was.
//       const gKey = ghostKey(username, opts);
//       const gLock = ghostLockedUntil(gKey);
//       if (gLock) throw new TooManyRequestsError(lockMessage(gLock));
//       if (!compareSpent) await bcrypt.compare(password, DUMMY_HASH);
//       ghostRegisterFailure(gKey);
//       throw new UnauthorizedError(INVALID_LOGIN_MESSAGE);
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
//       logFail("locked");
//       throw new TooManyRequestsError(lockMessage(user.lockedUntil.getTime()));
//     }

//     if (!user.isActive) {
//       await bcrypt.compare(password, DUMMY_HASH);
//       logFail("inactive");
//       throw new UnauthorizedError(INVALID_LOGIN_MESSAGE);
//     }

//     // When several companies shared the Login ID the password was already
//     // checked while finding the account - do not pay for bcrypt twice.
//     const passwordMatches =
//       passwordVerified || (await bcrypt.compare(password, user.passwordHash));
//     if (!passwordMatches) {
//       await this.registerFailedAttempt(user.id);
//       logFail("wrong_password");
//       throw new UnauthorizedError(INVALID_LOGIN_MESSAGE);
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
//       slug: string;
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
//         slug: tenant.slug,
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
//         companyCode: tenantFeatureInfo?.slug ?? null,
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

//   // NEW - picks WHICH account a sign-in is for.
//   //   * company code given   -> only that company's user
//   //   * scope "platform"     -> only platform staff
//   //   * neither              -> every account with this Login ID
//   // Zero or one candidate is returned as-is (the normal sign-in). When
//   // several companies share the Login ID:
//   //   1. the company code remembered on this device (`hint`) settles it, if
//   //      it matches one of them;
//   //   2. otherwise the PASSWORD decides: exactly one account matches -> that
//   //      person signs in; none match -> an ordinary wrong password (counted
//   //      against the Login ID, never against another company's staff);
//   //      two or more match (same Login ID AND same password in two
//   //      companies) -> only now is the company code asked for. That question
//   //      is therefore only ever shown after a correct password, so it cannot
//   //      be used to find out which Login IDs exist.
//   // Locked accounts are never password-checked, so a lock can't be used to
//   // probe passwords.
//   private async resolveLoginUser(
//     username: string,
//     password: string,
//     opts: { tenant?: string; scope?: "platform"; hint?: string },
//   ): Promise<{
//     user: User | null;
//     passwordVerified: boolean;
//     compareSpent: boolean;
//   }> {
//     const found = (user: User | null) => ({
//       user,
//       passwordVerified: false,
//       compareSpent: false,
//     });
//     let candidates: User[];
//     if (opts.scope === "platform") {
//       const u = await userRepository.findByUsernameInScope(username, null);
//       candidates = u ? [u] : [];
//     } else if (opts.tenant) {
//       const tenant = await Tenant.findOne({ where: { slug: opts.tenant } });
//       let u = tenant
//         ? await userRepository.findByUsernameInScope(username, tenant.id)
//         : null;
//       // "ravi@gameon" together with company code "gameon" is the same thing.
//       if (!u && tenant) {
//         const split = splitLoginId(username);
//         if (split && split.company === tenant.slug.toLowerCase()) {
//           u = await userRepository.findByUsernameInScope(
//             split.local,
//             tenant.id,
//           );
//         }
//       }
//       candidates = u ? [u] : [];
//     } else {
//       // One more than the limit, so "too many" can be told from "exactly the
//       // limit".
//       candidates = await userRepository.findAllByUsernameWithRole(
//         username,
//         MAX_SHARED_USERNAME_CHECK + 1,
//       );
//       // Nobody has exactly this username: read it as a Login ID
//       // ("ravi@gameon" = user "ravi" of company "gameon"). A stored username
//       // that really contains an @ (an email) is always tried first above.
//       if (candidates.length === 0) {
//         const split = splitLoginId(username);
//         if (split) {
//           const t = await Tenant.findOne({ where: { slug: split.company } });
//           const u = t
//             ? await userRepository.findByUsernameInScope(split.local, t.id)
//             : null;
//           if (u) candidates = [u];
//         }
//       }
//     }

//     if (candidates.length <= 1) return found(candidates[0] ?? null);

//     // Several accounts share this Login ID. Inactive ones are ignored here
//     // (the sign-in that follows treats an inactive account like a wrong
//     // password anyway).
//     const active = candidates.filter((c) => c.isActive);
//     if (active.length === 0) return found(candidates[0]);
//     if (active.length === 1) return found(active[0]);

//     // 1) The company code remembered on this device settles it, if it
//     //    matches one of them. A stale or wrong hint is simply ignored.
//     if (opts.hint) {
//       const hint = opts.hint.trim().toLowerCase();
//       const tenants = await Tenant.findAll({
//         where: {
//           id: active.map((c) => c.tenantId).filter(Boolean) as string[],
//         },
//         attributes: ["id", "slug"],
//       });
//       const hinted = tenants.find((t) => t.slug.toLowerCase() === hint);
//       const hit = hinted
//         ? active.find((c) => c.tenantId === hinted.id)
//         : undefined;
//       if (hit) return found(hit);
//     }

//     // 2) The password decides (accounts waiting out a lock are skipped).
//     const now = Date.now();
//     const matches: User[] = [];
//     for (const c of active.slice(0, MAX_SHARED_USERNAME_CHECK)) {
//       if (c.lockedUntil && c.lockedUntil.getTime() > now) continue;
//       if (await bcrypt.compare(password, c.passwordHash)) matches.push(c);
//     }
//     if (matches.length === 1) {
//       return { user: matches[0], passwordVerified: true, compareSpent: true };
//     }
//     if (matches.length > 1) {
//       throw new BadRequestError(NEED_COMPANY_CODE_MESSAGE);
//     }
//     return { user: null, passwordVerified: false, compareSpent: true };
//   }

//   // One wrong password: count it atomically, then make the person wait
//   // longer and longer (see lockMsForFailures). The counter is NOT reset when
//   // a wait starts, so repeated wrong tries keep growing the wait. It resets on
//   // a correct password or when an owner presses Unlock.
//   private async registerFailedAttempt(userId: string): Promise<void> {
//     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
//     const row = await User.findByPk(userId, {
//       attributes: ["id", "failedLoginCount"],
//     });
//     if (!row) return;
//     const waitMs = lockMsForFailures(row.failedLoginCount);
//     if (waitMs > 0) {
//       await User.update(
//         { lockedUntil: new Date(Date.now() + waitMs) },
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

// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // // import {
// // //   UnauthorizedError,
// // //   NotFoundError,
// // //   BadRequestError,
// // //   ForbiddenError,
// // // } from "../utils/errors/app.error";
// // // import Tenant from "../db/models/tenant";
// // // import Plan from "../db/models/plan";
// // // import loginLogService from "./loginLog.service";

// // // interface AuthResult {
// // //   token: string;
// // //   user: {
// // //     id: string;
// // //     name: string;
// // //     username: string;
// // //     role: string;
// // //     tenantId: string | null;
// // //     locationIds: string[];
// // //     is_internal: boolean;
// // //     plan_features: string[];
// // //     kioskLocked: boolean;
// // //   };
// // // }

// // // class AuthService {
// // //   async login(
// // //     username: string,
// // //     password: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<AuthResult> {
// // //     const user = await userRepository.findByUsernameWithRole(username);
// // //     if (!user || !user.isActive) {
// // //       // Same error for "no such user" and "wrong password" on purpose -
// // //       // never reveal which one it was, that leaks which usernames exist.
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
// // //     if (!passwordMatches) {
// // //       throw new UnauthorizedError("Invalid username or password");
// // //     }

// // //     // NEW - the actual gap that let a suspended tenant's staff keep
// // //     // logging in freely. platform_admin has tenantId: null and skips
// // //     // this entirely - there's no tenant to check for them.
// // //     let tenantFeatureInfo: {
// // //       isInternal: boolean;
// // //       planFeatures: string[];
// // //     } | null = null;
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (!tenant || tenant.status !== "active") {
// // //         throw new ForbiddenError(
// // //           "Your company's account is currently suspended. Contact support to restore access.",
// // //         );
// // //       }
// // //       // NEW - resolved once here (reusing the same tenant row already
// // //       // fetched for the suspension check above) and returned to the
// // //       // frontend, so it knows which features this tenant's plan
// // //       // actually includes without a separate round-trip.
// // //       const plan = await Plan.findByPk(tenant.plan);
// // //       tenantFeatureInfo = {
// // //         isInternal: tenant.isInternal,
// // //         planFeatures: plan?.features ?? [],
// // //       };
// // //     }

// // //     const role = (user as any).Role;
// // //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

// // //     const token = signAuthToken({
// // //       sub: user.id,
// // //       tenantId: user.tenantId,
// // //       role: role.name,
// // //       scopeLevel: role.scopeLevel,
// // //       locationIds,
// // //       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
// // //     });

// // //     // NEW - records this login for the audit trail (Login/Logout
// // //     // Activity Log). Placed here, after every validation above has
// // //     // already succeeded, so a failed attempt (wrong password,
// // //     // suspended tenant) never gets logged as a "login". Fire-and-
// // //     // forget by design (loginLogService.record() never throws) - a
// // //     // logging hiccup must never block a real login.
// // //     loginLogService.record({
// // //       userId: user.id,
// // //       tenantId: user.tenantId,
// // //       roleName: role.name,
// // //       action: "login",
// // //       ipAddress,
// // //       userAgent,
// // //     });

// // //     return {
// // //       token,
// // //       user: {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         tenantId: user.tenantId,
// // //         locationIds,
// // //         kioskLocked: user.kioskLocked, // NEW
// // //         // NEW - lets the frontend gate nav/UI without a separate
// // //         // round-trip. Both null/empty for platform_admin (no tenant).
// // //         is_internal: tenantFeatureInfo?.isInternal ?? false,
// // //         plan_features: tenantFeatureInfo?.planFeatures ?? [],
// // //       },
// // //     };
// // //   }

// // //   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
// // //   // logged-in user's current profile using only the token, no separate
// // //   // username/password needed.
// // //   async getCurrentUser(userId: string) {
// // //     const user = await userRepository.findByIdWithRole(userId);
// // //     if (!user || !user.isActive) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const role = (user as any).Role;

// // //     let isInternal = false;
// // //     let planFeatures: string[] = [];
// // //     if (user.tenantId) {
// // //       const tenant = await Tenant.findByPk(user.tenantId);
// // //       if (tenant) {
// // //         isInternal = tenant.isInternal;
// // //         const plan = await Plan.findByPk(tenant.plan);
// // //         planFeatures = plan?.features ?? [];
// // //       }
// // //     }

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       tenantId: user.tenantId,
// // //       is_internal: isInternal,
// // //       plan_features: planFeatures,
// // //       kioskLocked: user.kioskLocked, // NEW
// // //     };
// // //   }

// // //   // Every seeded user starts on "ChangeMe123!" - this is what forces
// // //   // that to actually change, rather than being a suggestion nobody acts on.
// // //   async changePassword(
// // //     userId: string,
// // //     oldPassword: string,
// // //     newPassword: string,
// // //   ): Promise<void> {
// // //     const user = await userRepository.findById(userId);
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
// // //     if (!matches) {
// // //       throw new BadRequestError("Current password is incorrect");
// // //     }

// // //     if (newPassword.length < 8) {
// // //       throw new BadRequestError("New password must be at least 8 characters");
// // //     }

// // //     user.passwordHash = bcrypt.hashSync(newPassword, 10);
// // //     await user.save();
// // //   }

// // //   // Issues a fresh token from a still-valid one, without re-asking for
// // //   // username/password - lets a frontend silently extend a session.
// // //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// // //     let payload: AuthTokenPayload;
// // //     try {
// // //       payload = verifyAuthToken(oldToken);
// // //     } catch {
// // //       throw new UnauthorizedError("Invalid or expired token");
// // //     }

// // //     const token = signAuthToken({
// // //       sub: payload.sub,
// // //       tenantId: payload.tenantId,
// // //       role: payload.role,
// // //       scopeLevel: payload.scopeLevel,
// // //       locationIds: payload.locationIds,
// // //     });

// // //     return { token };
// // //   }

// // //   // NEW - the actual logout endpoint's backing logic. Tokens are
// // //   // stateless (no server-side session to invalidate), so this doesn't
// // //   // technically "log the user out" - the frontend discards its own
// // //   // token regardless of what happens here. What this genuinely does
// // //   // is record that a logout HAPPENED, so the Login/Logout Activity
// // //   // Log shows a complete login+logout picture instead of logins only.
// // //   async logout(
// // //     userId: string,
// // //     tenantId: string | null,
// // //     roleName: string,
// // //     ipAddress: string | null,
// // //     userAgent: string | null,
// // //   ): Promise<void> {
// // //     await loginLogService.record({
// // //       userId,
// // //       tenantId,
// // //       roleName,
// // //       action: "logout",
// // //       ipAddress,
// // //       userAgent,
// // //     });
// // //   }

// // //   private async resolveLocationIds(
// // //     userId: string,
// // //     scopeLevel: string,
// // //   ): Promise<string[]> {
// // //     if (scopeLevel === "location") {
// // //       return userRepository.getLocationIds(userId);
// // //     }
// // //     return [];
// // //   }
// // // }

// // // export default new AuthService();

// // import bcrypt from "bcryptjs";
// // import { userRepository } from "../repositories/user.repository";
// // import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// // import {
// //   UnauthorizedError,
// //   NotFoundError,
// //   BadRequestError,
// //   ForbiddenError,
// //   TooManyRequestsError,
// // } from "../utils/errors/app.error";
// // import Tenant from "../db/models/tenant";
// // import Plan from "../db/models/plan";
// // import User from "../db/models/user";
// // import loginLogService from "./loginLog.service";
// // import userSessionService from "./userSession.service";
// // import {
// //   getRoleDefinition,
// //   isRoleAvailableForTenant,
// //   isRoleEnabled,
// // } from "../constants/roles.registry";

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

// // // Phase 1A - temporary lockout after repeated wrong passwords.
// // // 5 wrong passwords in a row -> that account cannot sign in for 15 minutes.
// // // A correct password resets the counter. Tunable without a code change.
// // const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
// // const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;

// // // A real bcrypt hash of a throw-away string. When the username doesn't exist
// // // we still run one bcrypt compare against it, so "no such user" and "wrong
// // // password" take about the same time and can't be told apart by timing.
// // const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// // const SUSPENDED_MESSAGE =
// //   "Your company's account is currently suspended. Contact support to restore access.";

// // class AuthService {
// //   async login(
// //     username: string,
// //     password: string,
// //     ipAddress: string | null,
// //     userAgent: string | null,
// //   ): Promise<AuthResult> {
// //     const user = await userRepository.findByUsernameWithRole(username);
// //     if (!user) {
// //       // Same error for "no such user" and "wrong password" on purpose -
// //       // never reveal which one it was, that leaks which usernames exist.
// //       await bcrypt.compare(password, DUMMY_HASH);
// //       throw new UnauthorizedError("Invalid username or password");
// //     }

// //     const role = (user as any).Role;
// //     const logFail = (reason: string) =>
// //       loginLogService.record({
// //         userId: user.id,
// //         tenantId: user.tenantId,
// //         roleName: role.name,
// //         action: "login_failed",
// //         reason,
// //         ipAddress,
// //         userAgent,
// //       });

// //     // Locked: don't even look at the password while the lock is on, so a
// //     // guesser gets nothing from the lock window.
// //     if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
// //       const minutes = Math.max(
// //         1,
// //         Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000),
// //       );
// //       logFail("locked");
// //       throw new TooManyRequestsError(
// //         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
// //       );
// //     }

// //     if (!user.isActive) {
// //       await bcrypt.compare(password, DUMMY_HASH);
// //       logFail("inactive");
// //       throw new UnauthorizedError("Invalid username or password");
// //     }

// //     const passwordMatches = await bcrypt.compare(password, user.passwordHash);
// //     if (!passwordMatches) {
// //       await this.registerFailedAttempt(user.id);
// //       logFail("wrong_password");
// //       throw new UnauthorizedError("Invalid username or password");
// //     }

// //     // Phase 1B - a role that is defined in the registry but not switched on
// //     // (or not allowed in this kind of tenant) cannot sign in, even if a row
// //     // for it was created by hand. Roles unknown to the registry keep the old
// //     // behaviour.
// //     if (getRoleDefinition(role.name) && !isRoleEnabled(role.name)) {
// //       logFail("role_disabled");
// //       throw new ForbiddenError(
// //         "This account type is not enabled yet. Please contact support.",
// //       );
// //     }

// //     // The actual gap that let a suspended tenant's staff keep logging in
// //     // freely. platform_admin has tenantId: null and skips this entirely -
// //     // there's no tenant to check for them.
// //     let tenantFeatureInfo: {
// //       isInternal: boolean;
// //       planFeatures: string[];
// //     } | null = null;
// //     if (user.tenantId) {
// //       const tenant = await Tenant.findByPk(user.tenantId);
// //       if (!tenant || tenant.status !== "active") {
// //         logFail("tenant_suspended");
// //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// //       }
// //       if (!isRoleAvailableForTenant(role.name, tenant.isInternal)) {
// //         logFail("role_not_available");
// //         throw new ForbiddenError(
// //           "This account type is not available for your company. Please contact support.",
// //         );
// //       }
// //       // Resolved once here (reusing the same tenant row already fetched for
// //       // the suspension check above) and returned to the frontend, so it
// //       // knows which features this tenant's plan actually includes without a
// //       // separate round-trip.
// //       const plan = await Plan.findByPk(tenant.plan);
// //       tenantFeatureInfo = {
// //         isInternal: tenant.isInternal,
// //         planFeatures: plan?.features ?? [],
// //       };
// //     } else if (!isRoleAvailableForTenant(role.name, null)) {
// //       // A tenant-only role row with no tenant attached: refuse.
// //       logFail("role_not_available");
// //       throw new ForbiddenError(
// //         "This account type is not available. Please contact support.",
// //       );
// //     }

// //     // Correct password: forget earlier wrong guesses.
// //     if (user.failedLoginCount > 0 || user.lockedUntil) {
// //       await User.update(
// //         { failedLoginCount: 0, lockedUntil: null },
// //         { where: { id: user.id } },
// //       );
// //     }

// //     const payload = await this.buildTokenPayload(user, role);
// //     const token = signAuthToken(payload);

// //     // Records this login for the audit trail (Login/Logout Activity Log).
// //     // Placed here, after every validation above has already succeeded, so a
// //     // failed attempt is recorded as "login_failed", never as a "login".
// //     // Fire-and-forget by design (loginLogService.record() never throws) - a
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
// //         locationIds: payload.locationIds,
// //         kioskLocked: user.kioskLocked,
// //         // Lets the frontend gate nav/UI without a separate round-trip. Both
// //         // null/empty for platform_admin (no tenant).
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
// //       kioskLocked: user.kioskLocked,
// //     };
// //   }

// //   // Every seeded user starts on "ChangeMe123!" - this is what forces that to
// //   // actually change, rather than being a suggestion nobody acts on.
// //   //
// //   // Phase 1A - a new password ends every OLDER session of this user (their
// //   // token_version is bumped), so a stolen token stops working. The caller
// //   // gets a fresh token back so the screen they are on keeps working.
// //   async changePassword(
// //     userId: string,
// //     oldPassword: string,
// //     newPassword: string,
// //   ): Promise<{ token: string }> {
// //     const user = await userRepository.findByIdWithRole(userId);
// //     if (!user) {
// //       throw new NotFoundError("User not found");
// //     }

// //     const matches = await bcrypt.compare(oldPassword, user.passwordHash);
// //     if (!matches) {
// //       throw new BadRequestError("Current password is incorrect");
// //     }

// //     if (newPassword.length < 8) {
// //       throw new BadRequestError("New password must be at least 8 characters");
// //     }

// //     const passwordHash = await bcrypt.hash(newPassword, 10);
// //     await User.update(
// //       { passwordHash, failedLoginCount: 0, lockedUntil: null },
// //       { where: { id: userId } },
// //     );
// //     await userSessionService.revokeAllSessions(userId);

// //     const fresh = await userRepository.findByIdWithRole(userId);
// //     const payload = await this.buildTokenPayload(fresh!, (fresh as any).Role);
// //     return { token: signAuthToken(payload) };
// //   }

// //   // Issues a fresh token from a still-valid one, without re-asking for
// //   // username/password - lets a frontend silently extend a session.
// //   //
// //   // Phase 1A - the new token is built from the user's CURRENT database row,
// //   // not copied from the old token. So a refresh now (a) stops for a
// //   // deactivated user or a revoked session, (b) picks up a changed role or
// //   // branch list, and (c) keeps kioskLocked, which the old copy silently
// //   // dropped (a kiosk-locked account could refresh into an unlocked token).
// //   async refreshToken(oldToken: string): Promise<{ token: string }> {
// //     let payload: AuthTokenPayload;
// //     try {
// //       payload = verifyAuthToken(oldToken);
// //     } catch {
// //       throw new UnauthorizedError("Invalid or expired token");
// //     }

// //     const user = await userRepository.findByIdWithRole(payload.sub);
// //     if (!user || !user.isActive) {
// //       throw new UnauthorizedError("Invalid or expired token");
// //     }
// //     if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
// //       throw new UnauthorizedError(
// //         "Your session has ended. Please sign in again.",
// //       );
// //     }
// //     if (user.tenantId) {
// //       const tenant = await Tenant.findByPk(user.tenantId);
// //       if (!tenant || tenant.status !== "active") {
// //         throw new ForbiddenError(SUSPENDED_MESSAGE);
// //       }
// //     }

// //     const fresh = await this.buildTokenPayload(user, (user as any).Role);
// //     return { token: signAuthToken(fresh) };
// //   }

// //   // The actual logout endpoint's backing logic. Tokens are stateless, so
// //   // this doesn't technically "log the user out" - the frontend discards its
// //   // own token regardless of what happens here. What this genuinely does is
// //   // record that a logout HAPPENED, so the Login/Logout Activity Log shows a
// //   // complete login+logout picture instead of logins only.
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

// //   // One wrong password: count it atomically, and lock the account once the
// //   // limit is reached.
// //   private async registerFailedAttempt(userId: string): Promise<void> {
// //     await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
// //     const row = await User.findByPk(userId, {
// //       attributes: ["id", "failedLoginCount"],
// //     });
// //     if (row && row.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
// //       await User.update(
// //         {
// //           lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
// //           failedLoginCount: 0,
// //         },
// //         { where: { id: userId } },
// //       );
// //     }
// //   }

// //   // Single place that turns a user row into a JWT payload, used by login,
// //   // refresh and change-password so they can never drift apart.
// //   private async buildTokenPayload(
// //     user: User,
// //     role: { name: string; scopeLevel: "platform" | "tenant" | "location" },
// //   ): Promise<AuthTokenPayload> {
// //     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);
// //     return {
// //       sub: user.id,
// //       tenantId: user.tenantId,
// //       role: role.name,
// //       scopeLevel: role.scopeLevel,
// //       locationIds,
// //       kioskLocked: user.kioskLocked, // only populated for location-scoped roles
// //       tv: user.tokenVersion ?? 0,
// //     };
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
// import { splitLoginId } from "../utils/usernameRules";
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
//     // NEW - the company's sign-in code (null for platform staff). The app can
//     // remember it so next time "ravi" is enough.
//     companyCode: string | null;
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

// // When the sign-in has no company code and several companies share the
// // username, we tell them apart by password - but only up to this many
// // accounts. Above it the user is asked for the company code instead.
// const MAX_SHARED_USERNAME_CHECK = 5;

// const SUSPENDED_MESSAGE =
//   "Your company's account is currently suspended. Contact support to restore access.";

// class AuthService {
//   async login(
//     username: string,
//     password: string,
//     ipAddress: string | null,
//     userAgent: string | null,
//     // NEW - both optional. Old clients send neither and behave exactly as
//     // before. `tenant` = company code (slug); `scope: "platform"` = platform
//     // staff sign-in.
//     opts: { tenant?: string; scope?: "platform" } = {},
//   ): Promise<AuthResult> {
//     const user = await this.resolveLoginUser(username, password, opts);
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
//       slug: string;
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
//         slug: tenant.slug,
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
//         companyCode: tenantFeatureInfo?.slug ?? null,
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

//   // NEW - picks WHICH account a sign-in is for.
//   //   * company code given   -> only that company's user
//   //   * scope "platform"     -> only platform staff
//   //   * neither (old clients)-> every account with this username
//   // Zero or one candidate is returned as-is, so the sign-in that follows is
//   // identical to before. Only when several companies share the username do we
//   // use the password to tell them apart: exactly one match signs in, several
//   // matches ask for the company code, none behaves like a wrong password (and
//   // is counted against every candidate, like any wrong password). Locked
//   // accounts are never password-checked, so a lockout can't be used to probe
//   // passwords.
//   private async resolveLoginUser(
//     username: string,
//     password: string,
//     opts: { tenant?: string; scope?: "platform" },
//   ): Promise<User | null> {
//     let candidates: User[];
//     if (opts.scope === "platform") {
//       const u = await userRepository.findByUsernameInScope(username, null);
//       candidates = u ? [u] : [];
//     } else if (opts.tenant) {
//       const tenant = await Tenant.findOne({ where: { slug: opts.tenant } });
//       let u = tenant
//         ? await userRepository.findByUsernameInScope(username, tenant.id)
//         : null;
//       // "ravi@gameon" together with company code "gameon" is the same thing.
//       if (!u && tenant) {
//         const split = splitLoginId(username);
//         if (split && split.company === tenant.slug.toLowerCase()) {
//           u = await userRepository.findByUsernameInScope(
//             split.local,
//             tenant.id,
//           );
//         }
//       }
//       candidates = u ? [u] : [];
//     } else {
//       // One more than the limit, so "too many" can be told from "exactly the
//       // limit".
//       candidates = await userRepository.findAllByUsernameWithRole(
//         username,
//         MAX_SHARED_USERNAME_CHECK + 1,
//       );
//       // Nobody has exactly this username: read it as a Login ID
//       // ("ravi@gameon" = user "ravi" of company "gameon"). A stored username
//       // that really contains an @ (an email) is always tried first above.
//       if (candidates.length === 0) {
//         const split = splitLoginId(username);
//         if (split) {
//           const t = await Tenant.findOne({ where: { slug: split.company } });
//           const u = t
//             ? await userRepository.findByUsernameInScope(split.local, t.id)
//             : null;
//           if (u) candidates = [u];
//         }
//       }
//     }

//     if (candidates.length <= 1) return candidates[0] ?? null;
//     // A very common username ("admin") shared by many companies: don't try
//     // every password (slow, and a wrong guess would be counted against
//     // strangers) - just ask for the company code.
//     if (candidates.length > MAX_SHARED_USERNAME_CHECK) {
//       throw new BadRequestError(
//         "More than one account uses this username. Enter your company code to sign in.",
//       );
//     }

//     const now = Date.now();
//     const isLocked = (c: User) =>
//       !!c.lockedUntil && c.lockedUntil.getTime() > now;
//     const usable = candidates.filter((c) => c.isActive && !isLocked(c));

//     const matches: User[] = [];
//     for (const c of usable) {
//       if (await bcrypt.compare(password, c.passwordHash)) matches.push(c);
//     }
//     if (matches.length === 1) return matches[0];
//     if (matches.length > 1) {
//       throw new BadRequestError(
//         "More than one account uses this username. Enter your company code to sign in.",
//       );
//     }

//     const locked = candidates.filter(isLocked);
//     if (locked.length > 0) {
//       const until = Math.max(...locked.map((c) => c.lockedUntil!.getTime()));
//       const minutes = Math.max(1, Math.ceil((until - now) / 60_000));
//       throw new TooManyRequestsError(
//         `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
//       );
//     }
//     for (const c of usable) await this.registerFailedAttempt(c.id);
//     return null;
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
  describeDevice,
  idleMinutesFor,
  tokenTtlFor,
} from "../utils/sessionPolicy";
import counterGuard from "./counterGuard.service";
import { isActivationOnly } from "../utils/counterContext";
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
import { passwordProblem } from "../utils/passwordRules";
import userSessionService from "./userSession.service";
import twoFactorService from "./twoFactor.service";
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
    idleMinutes: number; // NEW (sessions)
  };
}

// NEW (2-step) - what login returns INSTEAD of a token when the person still
// has to enter a code (twoFactorRequired) or link an authenticator first
// (twoFactorSetupRequired). No session exists yet at this point.
export interface TwoFactorPending {
  twoFactorRequired?: true;
  twoFactorSetupRequired?: true;
  challengeToken?: string;
  setupToken?: string;
  trustDays: number;
}

// Sign-in protection against password guessing (Phase 1A, strengthened).
//
// Wrong passwords are slowed down step by step instead of one hard lock, so a
// person who just mistyped waits seconds, while a guessing script is pushed
// down to a few guesses per hour:
//   fewer than LOGIN_MAX_FAILED_ATTEMPTS (5) wrong passwords -> no wait
//   the 5th wrong password   -> wait 30 seconds
//   then every further wrong -> the wait doubles: 1, 2, 4, 8 minutes ...
//   but never more than LOGIN_LOCK_MINUTES (15) minutes
//   LOGIN_HARD_LOCK_ATTEMPTS (20) wrong in a row -> LOGIN_HARD_LOCK_MINUTES (60)
// A correct password resets everything. The owner can still press Unlock.
// All values can be tuned with environment variables, no code change.
const MAX_FAILED_ATTEMPTS = Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS) || 5;
const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;
const HARD_LOCK_ATTEMPTS = Number(process.env.LOGIN_HARD_LOCK_ATTEMPTS) || 20;
const HARD_LOCK_MINUTES = Number(process.env.LOGIN_HARD_LOCK_MINUTES) || 60;
const FIRST_LOCK_SECONDS = 30;

// How long to make the person wait after this many wrong passwords in a row.
// 0 = no wait yet.
function lockMsForFailures(failures: number): number {
  if (failures < MAX_FAILED_ATTEMPTS) return 0;
  if (failures >= HARD_LOCK_ATTEMPTS) return HARD_LOCK_MINUTES * 60_000;
  const step = failures - MAX_FAILED_ATTEMPTS; // 0, 1, 2 ...
  return Math.min(LOCK_MINUTES * 60_000, FIRST_LOCK_SECONDS * 1000 * 2 ** step);
}

function lockMessage(untilMs: number): string {
  const minutes = Math.max(1, Math.ceil((untilMs - Date.now()) / 60_000));
  return `Too many failed sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`;
}

// One answer for every kind of failure: unknown Login ID, wrong password,
// unknown company code, inactive account, shared Login ID with a wrong
// password. Same message, same status, about the same waiting time.
const INVALID_LOGIN_MESSAGE = "Invalid Login ID or password";

// Shown ONLY after the person typed a Login ID + password that are both
// correct for two or more companies (so we cannot know which one they mean).
// Anyone who sees it already knows a real password, so it tells a stranger
// nothing about which Login IDs exist. The wording is neutral on purpose.
const NEED_COMPANY_CODE_MESSAGE =
  "For your security, please enter your company code to continue.";

// A real bcrypt hash of a throw-away string. When the username doesn't exist
// we still run one bcrypt compare against it, so "no such user" and "wrong
// password" take about the same time and can't be told apart by timing.
const DUMMY_HASH = bcrypt.hashSync("gameon-not-a-real-password", 10);

// Login IDs that match no account (or that are shared by several companies
// and the password matched none of them) get the SAME wait-and-lock
// behaviour as real accounts. Without this, "Too many attempts" would show
// only for real accounts and give them away - and failures on a shared Login
// ID can never lock another company's real staff. Kept in memory, bounded,
// forgotten after an hour without a wrong attempt.
const GHOST_TTL_MS = 60 * 60_000;
const GHOST_MAX_ENTRIES = 5000;
const ghostAttempts = new Map<
  string,
  { count: number; lockedUntil: number; last: number }
>();

function ghostKey(
  username: string,
  opts: { tenant?: string; scope?: "platform" },
): string {
  return `${opts.scope ?? ""}|${(opts.tenant ?? "").toLowerCase()}|${username.trim().toLowerCase()}`;
}
function ghostLockedUntil(key: string): number {
  const g = ghostAttempts.get(key);
  if (!g) return 0;
  if (Date.now() - g.last > GHOST_TTL_MS) {
    ghostAttempts.delete(key);
    return 0;
  }
  return g.lockedUntil > Date.now() ? g.lockedUntil : 0;
}
function ghostRegisterFailure(key: string): void {
  const now = Date.now();
  const g = ghostAttempts.get(key);
  const count = (g && now - g.last <= GHOST_TTL_MS ? g.count : 0) + 1;
  ghostAttempts.delete(key); // re-insert so the oldest entry is first
  ghostAttempts.set(key, {
    count,
    lockedUntil: now + lockMsForFailures(count),
    last: now,
  });
  while (ghostAttempts.size > GHOST_MAX_ENTRIES) {
    const oldest = ghostAttempts.keys().next().value;
    if (oldest === undefined) break;
    ghostAttempts.delete(oldest);
  }
}

// When several companies share a Login ID and no company code is given, the
// password is checked against at most this many of them.
const MAX_SHARED_USERNAME_CHECK = 10;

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
    // `hint` = the company code remembered on this device. It only breaks a
    // tie when several companies share the Login ID; a wrong or stale hint is
    // ignored, it never makes a sign-in fail.
    opts: {
      tenant?: string;
      scope?: "platform";
      hint?: string;
      // NEW (2-step) - the "remember this device" token saved by this browser
      // after an earlier successful code. Skips the code, never the password.
      trustedDevice?: string;
      // NEW (2-step) - false = an older app that cannot show the code screen
      // (the controller passes false when the app did not say it can).
      twoFactorCapable?: boolean;
    } = {},
  ): Promise<AuthResult | TwoFactorPending> {
    const { user, passwordVerified, compareSpent } =
      await this.resolveLoginUser(username, password, opts);
    if (!user) {
      // No account matches. Behave EXACTLY like a real account would: same
      // wait/lock after repeated tries, same time spent, same message. Never
      // reveal which of these it was.
      const gKey = ghostKey(username, opts);
      const gLock = ghostLockedUntil(gKey);
      if (gLock) throw new TooManyRequestsError(lockMessage(gLock));
      if (!compareSpent) await bcrypt.compare(password, DUMMY_HASH);
      ghostRegisterFailure(gKey);
      throw new UnauthorizedError(INVALID_LOGIN_MESSAGE);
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
      logFail("locked");
      throw new TooManyRequestsError(lockMessage(user.lockedUntil.getTime()));
    }

    if (!user.isActive) {
      await bcrypt.compare(password, DUMMY_HASH);
      logFail("inactive");
      throw new UnauthorizedError(INVALID_LOGIN_MESSAGE);
    }

    // When several companies shared the Login ID the password was already
    // checked while finding the account - do not pay for bcrypt twice.
    const passwordMatches =
      passwordVerified || (await bcrypt.compare(password, user.passwordHash));
    if (!passwordMatches) {
      await this.registerFailedAttempt(user.id);
      logFail("wrong_password");
      throw new UnauthorizedError(INVALID_LOGIN_MESSAGE);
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

    // NEW (2-step verification) - after the password, before any session
    // exists. If a code (or the one-time authenticator setup) is still needed,
    // return that instead of a token; the app finishes via /2fa/verify or
    // /2fa/setup/confirm, which end in completeTwoFactorLogin() below.
    const gate = await twoFactorService.gateLogin({
      user,
      roleName: role.name,
      trustedDevice: opts.trustedDevice ?? null,
    });
    if (gate) {
      if (opts.twoFactorCapable === false) {
        // Never hand a half-finished sign-in to an app that cannot finish it,
        // and never skip the code for it either.
        throw new ForbiddenError(
          "Two-step verification is on for this account. Please update the GameOn app, or sign in on the website.",
        );
      }
      return gate;
    }

    return this.issueLogin(user, role, tenantFeatureInfo, ipAddress, userAgent);
  }

  // The second half of sign-in: build the token, open the session, write the
  // login log. Unchanged from Phase 1, just moved here so a sign-in that went
  // through the 2-step screen ends in the very same code.
  private async issueLogin(
    user: User,
    role: any,
    tenantFeatureInfo: {
      isInternal: boolean;
      planFeatures: string[];
      slug: string;
    } | null,
    ipAddress: string | null,
    userAgent: string | null,
  ): Promise<AuthResult> {
    const payload = await this.buildTokenPayload(user, role);

    // NEW (counters) - is THIS computer allowed to finish THIS sign-in, and what
    // kind of session does it become? Throws (403, with a `code`) when not.
    // With DEVICE_MAPPING=off, or a company in "off" mode, this changes nothing.
    const gate = await counterGuard.gateLogin({
      tenantId: user.tenantId,
      roleName: role.name,
      kioskLocked: user.kioskLocked,
      scopeLevel: role.scopeLevel,
      locationIds: payload.locationIds ?? [],
      uaClient: describeDevice(userAgent).client,
    });
    // "Activate by signing in": the person only proves who they are. No session
    // and no token are created - the result is used to approve a computer.
    if (isActivationOnly()) {
      return {
        token: "",
        user: {
          id: user.id,
          name: user.name,
          username: user.username,
          role: role.name,
          tenantId: user.tenantId,
          locationIds: payload.locationIds,
          kioskLocked: user.kioskLocked,
          is_internal: false,
          plan_features: [],
          companyCode: null,
          idleMinutes: 0,
        },
      } as AuthResult;
    }
    if (gate.counter) payload.cid = gate.counter.id;

    // NEW (sessions) - every sign-in is one row in user_sessions, and its id
    // travels inside the token. That is what lets "Sign out" really end the
    // session, and lets an owner end someone else's. If the row cannot be
    // written, the person still signs in (token without a session id).
    const sid = userSessionService.enabled()
      ? userSessionService.newSessionId()
      : null;
    if (sid) payload.sid = sid;
    // NEW (phase 4) - the installed desktop app may be given a longer session
    // (env SESSION_TTL_DESKTOP; not set = unchanged).
    const client = gate.client;
    let token = signAuthToken(payload, tokenTtlFor(role.name, client));
    if (sid) {
      const opened = await userSessionService.open({
        sid,
        userId: user.id,
        tenantId: user.tenantId,
        roleName: role.name,
        token,
        ipAddress,
        userAgent,
        client,
        label: gate.counter ? gate.counter.name : undefined,
      });
      if (!opened) {
        delete payload.sid;
        delete payload.cid;
        token = signAuthToken(payload, tokenTtlFor(role.name, client));
      } else if (gate.counter) {
        await counterGuard.bindSession(sid, gate.counter.id);
      }
    }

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
        // NEW - minutes of inactivity after which this session ends (0 =
        // never). The app signs the person out on its own at the same time.
        idleMinutes: idleMinutesFor(role.name, {
          kioskLocked: user.kioskLocked,
          client,
        }),
      },
    };
  }

  // NEW (2-step) - called after the code (or the first-time setup) succeeded.
  // Re-checks everything that could have changed in the last minutes (account
  // still active, company still active) and opens the session.
  async completeTwoFactorLogin(
    userId: string,
    ipAddress: string | null,
    userAgent: string | null,
  ): Promise<AuthResult> {
    const user = await userRepository.findByIdWithRole(userId);
    if (!user || !user.isActive) {
      throw new UnauthorizedError(INVALID_LOGIN_MESSAGE);
    }
    const role = (user as any).Role;
    let tenantFeatureInfo: {
      isInternal: boolean;
      planFeatures: string[];
      slug: string;
    } | null = null;
    if (user.tenantId) {
      const tenant = await Tenant.findByPk(user.tenantId);
      if (!tenant || tenant.status !== "active") {
        throw new ForbiddenError(SUSPENDED_MESSAGE);
      }
      const plan = await Plan.findByPk(tenant.plan);
      tenantFeatureInfo = {
        isInternal: tenant.isInternal,
        planFeatures: plan?.features ?? [],
        slug: tenant.slug,
      };
    }
    return this.issueLogin(user, role, tenantFeatureInfo, ipAddress, userAgent);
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

    const ownTenant = user.tenantId
      ? await Tenant.findByPk(user.tenantId, { attributes: ["name", "slug"] })
      : null;
    const problem = passwordProblem(
      newPassword,
      {
        loginId: user.username,
        name: user.name,
        companyName: ownTenant?.name,
        companyCode: ownTenant?.slug,
      },
      (user as any).Role?.name,
    );
    if (problem) throw new BadRequestError(problem);
    if (await bcrypt.compare(newPassword, user.passwordHash)) {
      throw new BadRequestError(
        "New password must be different from the current one.",
      );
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
    const roleName = (user as any).Role?.name as string;
    // NEW (sessions) - a refresh keeps the SAME session (and fails if that
    // session was ended). A token from before sessions existed starts one.
    if (userSessionService.enabled()) {
      if (payload.sid) {
        const s = await userSessionService.check(payload.sid, {
          userId: user.id,
          role: roleName,
          kioskLocked: user.kioskLocked,
        });
        if (!s.ok) {
          throw new UnauthorizedError(
            "Your session has ended. Please sign in again.",
          );
        }
        fresh.sid = payload.sid;
        // NEW (counters) - the refreshed token stays tied to the same counter
        if (payload.cid) fresh.cid = payload.cid;
        // a refresh keeps the length that suits the device it was opened on
        const sRow = await userSessionService.getById(payload.sid);
        const token = signAuthToken(fresh, tokenTtlFor(roleName, sRow?.client));
        await userSessionService.extend(payload.sid, token);
        return { token };
      }
      const sid = userSessionService.newSessionId();
      fresh.sid = sid;
      let token = signAuthToken(fresh, tokenTtlFor(roleName));
      const opened = await userSessionService.open({
        sid,
        userId: user.id,
        tenantId: user.tenantId,
        roleName,
        token,
        ipAddress: null,
        userAgent: null,
      });
      if (!opened) {
        delete fresh.sid;
        token = signAuthToken(fresh, tokenTtlFor(roleName));
      }
      return { token };
    }
    return { token: signAuthToken(fresh, tokenTtlFor(roleName)) };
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
    sessionId?: string,
  ): Promise<void> {
    await loginLogService.record({
      userId,
      tenantId,
      roleName,
      action: "logout",
      ipAddress,
      userAgent,
    });
    // NEW (sessions) - the logout is REAL now: this session ends on the
    // server, so a copied token stops working immediately. Never blocks the
    // logout if the write fails.
    if (sessionId) {
      try {
        await userSessionService.revoke(sessionId, userId, "logout");
      } catch (err) {
        console.error("[sessions] could not end the session on logout:", err);
      }
    }
  }

  // NEW - picks WHICH account a sign-in is for.
  //   * company code given   -> only that company's user
  //   * scope "platform"     -> only platform staff
  //   * neither              -> every account with this Login ID
  // Zero or one candidate is returned as-is (the normal sign-in). When
  // several companies share the Login ID:
  //   1. the company code remembered on this device (`hint`) settles it, if
  //      it matches one of them;
  //   2. otherwise the PASSWORD decides: exactly one account matches -> that
  //      person signs in; none match -> an ordinary wrong password (counted
  //      against the Login ID, never against another company's staff);
  //      two or more match (same Login ID AND same password in two
  //      companies) -> only now is the company code asked for. That question
  //      is therefore only ever shown after a correct password, so it cannot
  //      be used to find out which Login IDs exist.
  // Locked accounts are never password-checked, so a lock can't be used to
  // probe passwords.
  private async resolveLoginUser(
    username: string,
    password: string,
    opts: { tenant?: string; scope?: "platform"; hint?: string },
  ): Promise<{
    user: User | null;
    passwordVerified: boolean;
    compareSpent: boolean;
  }> {
    const found = (user: User | null) => ({
      user,
      passwordVerified: false,
      compareSpent: false,
    });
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

    if (candidates.length <= 1) return found(candidates[0] ?? null);

    // Several accounts share this Login ID. Inactive ones are ignored here
    // (the sign-in that follows treats an inactive account like a wrong
    // password anyway).
    const active = candidates.filter((c) => c.isActive);
    if (active.length === 0) return found(candidates[0]);
    if (active.length === 1) return found(active[0]);

    // 1) The company code remembered on this device settles it, if it
    //    matches one of them. A stale or wrong hint is simply ignored.
    if (opts.hint) {
      const hint = opts.hint.trim().toLowerCase();
      const tenants = await Tenant.findAll({
        where: {
          id: active.map((c) => c.tenantId).filter(Boolean) as string[],
        },
        attributes: ["id", "slug"],
      });
      const hinted = tenants.find((t) => t.slug.toLowerCase() === hint);
      const hit = hinted
        ? active.find((c) => c.tenantId === hinted.id)
        : undefined;
      if (hit) return found(hit);
    }

    // 2) The password decides (accounts waiting out a lock are skipped).
    const now = Date.now();
    const matches: User[] = [];
    for (const c of active.slice(0, MAX_SHARED_USERNAME_CHECK)) {
      if (c.lockedUntil && c.lockedUntil.getTime() > now) continue;
      if (await bcrypt.compare(password, c.passwordHash)) matches.push(c);
    }
    if (matches.length === 1) {
      return { user: matches[0], passwordVerified: true, compareSpent: true };
    }
    if (matches.length > 1) {
      throw new BadRequestError(NEED_COMPANY_CODE_MESSAGE);
    }
    return { user: null, passwordVerified: false, compareSpent: true };
  }

  // One wrong password: count it atomically, then make the person wait
  // longer and longer (see lockMsForFailures). The counter is NOT reset when
  // a wait starts, so repeated wrong tries keep growing the wait. It resets on
  // a correct password or when an owner presses Unlock.
  private async registerFailedAttempt(userId: string): Promise<void> {
    await User.increment("failedLoginCount", { by: 1, where: { id: userId } });
    const row = await User.findByPk(userId, {
      attributes: ["id", "failedLoginCount"],
    });
    if (!row) return;
    const waitMs = lockMsForFailures(row.failedLoginCount);
    if (waitMs > 0) {
      await User.update(
        { lockedUntil: new Date(Date.now() + waitMs) },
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
