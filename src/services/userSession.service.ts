// // // // // src/services/userSession.service.ts
// // // // //
// // // // // "Log this person out everywhere, now." JWTs are stateless, so the only way
// // // // // to end a session early is to change something the token is checked against.
// // // // // Each user has a token_version; the JWT carries the version it was issued
// // // // // with (claim "tv"); authenticate() rejects a token whose version no longer
// // // // // matches. Bumping the version therefore kills every token issued before it.
// // // // import User from "../db/models/user";
// // // // import { invalidateUserAuthCache } from "../utils/userAuthCache";

// // // // class UserSessionService {
// // // //   // Call after: password change/reset, role change, branch (location)
// // // //   // reassignment. Deactivation also calls this.
// // // //   async revokeAllSessions(userId: string): Promise<void> {
// // // //     await User.increment("tokenVersion", { by: 1, where: { id: userId } });
// // // //     invalidateUserAuthCache(userId);
// // // //   }

// // // //   // For a user who has just been deleted: nothing to bump, only drop the
// // // //   // cached entry so the very next request is rejected.
// // // //   forgetUser(userId: string): void {
// // // //     invalidateUserAuthCache(userId);
// // // //   }
// // // // }

// // // // export default new UserSessionService();

// // // // src/services/userSession.service.ts
// // // //
// // // // Sessions: one row in `user_sessions` per sign-in on one device. The row's id
// // // // is the `sid` inside the JWT, so a person can be signed out of ONE device or
// // // // ALL of them, immediately - instead of the old "the token is valid until it
// // // // expires in 8 hours" behaviour.
// // // //
// // // // Two layers work together:
// // // //   * token_version (`tv`)  - "log out everywhere" for a user, bumped on
// // // //     password change / role change / deactivation (unchanged, Phase 1A).
// // // //   * session id (`sid`)    - "log out THIS device" and "show me my devices".
// // // //
// // // // Safe to roll out:
// // // //   * Tokens issued before this existed have no `sid`; they keep working until
// // // //     they expire (at most 8h) and are simply not listed.
// // // //   * SESSIONS=off turns the whole thing off without a redeploy (no checks, no
// // // //     new rows) - the same kill-switch idea as AUTH_USER_CHECK=off.
// // // //   * If the table cannot be written (for example the migration has not run
// // // //     yet) sign-in still works, it just issues a token without a `sid`.
// // // import { randomUUID } from "crypto";
// // // import jwt from "jsonwebtoken";
// // // import { Op } from "sequelize";
// // // import User from "../db/models/user";
// // // import UserSession from "../db/models/userSession";
// // // import { invalidateUserAuthCache } from "../utils/userAuthCache";
// // // import { describeDevice, idleMinutesFor } from "../utils/sessionPolicy";

// // // const CACHE_TTL_MS = 10_000; // another server instance may lag by this much
// // // const LAST_SEEN_WRITE_MS = 60_000; // write "last seen" to the DB at most once a minute
// // // const MAX_ENTRIES = 5_000;
// // // const MAX_ACTIVE_PER_USER = 30; // a shared front-desk login cannot pile up forever

// // // export type EndReason =
// // //   | "logout"
// // //   | "admin"
// // //   | "security"
// // //   | "idle"
// // //   | "limit"
// // //   | "other";

// // // interface Entry {
// // //   userId: string;
// // //   roleName: string;
// // //   client: string;
// // //   revoked: boolean;
// // //   expiresAt: number;
// // //   lastSeen: number; // ms
// // //   dbSeen: number; // ms - when "last seen" was last written to the DB
// // //   cachedAt: number;
// // // }

// // // const cache = new Map<string, Entry>();

// // // function dropCache(sid: string) {
// // //   cache.delete(sid);
// // // }
// // // function dropCacheForUser(userId: string) {
// // //   for (const [sid, e] of cache) if (e.userId === userId) cache.delete(sid);
// // // }

// // // export type SessionCheck =
// // //   | { ok: true }
// // //   | { ok: false; reason: "ended" | "idle" };

// // // class UserSessionService {
// // //   enabled(): boolean {
// // //     return process.env.SESSIONS !== "off";
// // //   }

// // //   newSessionId(): string {
// // //     return randomUUID();
// // //   }

// // //   // Records a new sign-in. `token` is the JWT that was just signed with this
// // //   // sid; its expiry becomes the session's expiry. Never throws: on any
// // //   // problem it returns false and the caller carries on without a `sid`.
// // //   async open(params: {
// // //     sid: string;
// // //     userId: string;
// // //     tenantId: string | null;
// // //     roleName: string;
// // //     token: string;
// // //     ipAddress: string | null;
// // //     userAgent: string | null;
// // //   }): Promise<boolean> {
// // //     try {
// // //       const exp = (jwt.decode(params.token) as { exp?: number } | null)?.exp;
// // //       const expiresAt = exp
// // //         ? new Date(exp * 1000)
// // //         : new Date(Date.now() + 8 * 3600_000);
// // //       const dev = describeDevice(params.userAgent);
// // //       await UserSession.create({
// // //         id: params.sid,
// // //         userId: params.userId,
// // //         tenantId: params.tenantId,
// // //         roleName: params.roleName,
// // //         client: dev.client,
// // //         deviceLabel: dev.label,
// // //         ipAddress: params.ipAddress ? params.ipAddress.slice(0, 64) : null,
// // //         userAgent: params.userAgent ? params.userAgent.slice(0, 500) : null,
// // //         expiresAt,
// // //         revokedAt: null,
// // //         revokedBy: null,
// // //         revokedReason: null,
// // //       });
// // //       void this.housekeeping(params.userId);
// // //       return true;
// // //     } catch (err) {
// // //       console.error("[sessions] could not record the session:", err);
// // //       return false;
// // //     }
// // //   }

// // //   // Keep the table small: cap one person's active sessions, and now and then
// // //   // delete sessions that ended more than 30 days ago.
// // //   private async housekeeping(userId: string): Promise<void> {
// // //     try {
// // //       const active = await UserSession.findAll({
// // //         where: { userId, revokedAt: null, expiresAt: { [Op.gt]: new Date() } },
// // //         order: [["lastSeenAt", "DESC"]],
// // //         attributes: ["id"],
// // //       });
// // //       if (active.length > MAX_ACTIVE_PER_USER) {
// // //         const surplus = active.slice(MAX_ACTIVE_PER_USER).map((r) => r.id);
// // //         await UserSession.update(
// // //           { revokedAt: new Date(), revokedReason: "limit" },
// // //           { where: { id: { [Op.in]: surplus } } },
// // //         );
// // //         surplus.forEach(dropCache);
// // //       }
// // //       if (Math.random() < 0.02) {
// // //         const cutoff = new Date(Date.now() - 30 * 24 * 3600_000);
// // //         await UserSession.destroy({
// // //           where: { expiresAt: { [Op.lt]: cutoff } },
// // //           limit: 500,
// // //         } as any);
// // //       }
// // //     } catch (err) {
// // //       console.error("[sessions] housekeeping failed:", err);
// // //     }
// // //   }

// // //   // Called by authenticate() on every request that carries a `sid`.
// // //   async check(
// // //     sid: string,
// // //     who: { userId: string; role: string; kioskLocked?: boolean },
// // //   ): Promise<SessionCheck> {
// // //     const now = Date.now();
// // //     let e = cache.get(sid);
// // //     if (!e || now - e.cachedAt > CACHE_TTL_MS) {
// // //       let row: UserSession | null;
// // //       try {
// // //         row = await UserSession.findByPk(sid);
// // //       } catch (err) {
// // //         // Cannot read sessions (DB hiccup): do not lock everyone out.
// // //         console.error(
// // //           "[sessions] lookup failed, letting the request through:",
// // //           err,
// // //         );
// // //         return { ok: true };
// // //       }
// // //       if (!row) return { ok: false, reason: "ended" };
// // //       // Keep the freshest "last seen" we already hold for this instance.
// // //       const dbLast = row.lastSeenAt ? new Date(row.lastSeenAt).getTime() : now;
// // //       const memLast = e ? e.lastSeen : 0;
// // //       if (cache.size >= MAX_ENTRIES) cache.clear();
// // //       e = {
// // //         userId: row.userId,
// // //         roleName: row.roleName,
// // //         client: row.client,
// // //         revoked: !!row.revokedAt,
// // //         expiresAt: new Date(row.expiresAt).getTime(),
// // //         lastSeen: Math.max(dbLast, memLast),
// // //         dbSeen: dbLast,
// // //         cachedAt: now,
// // //       };
// // //       cache.set(sid, e);
// // //     }

// // //     if (e.revoked || e.userId !== who.userId || e.expiresAt < now) {
// // //       return { ok: false, reason: "ended" };
// // //     }

// // //     const idleMin = idleMinutesFor(who.role, {
// // //       kioskLocked: who.kioskLocked,
// // //       client: e.client,
// // //     });
// // //     if (idleMin > 0 && now - e.lastSeen > idleMin * 60_000) {
// // //       await this.revoke(sid, null, "idle");
// // //       return { ok: false, reason: "idle" };
// // //     }

// // //     e.lastSeen = now;
// // //     if (now - e.dbSeen > LAST_SEEN_WRITE_MS) {
// // //       e.dbSeen = now;
// // //       UserSession.update(
// // //         { lastSeenAt: new Date(now) },
// // //         { where: { id: sid } },
// // //       ).catch((err) =>
// // //         console.error("[sessions] last-seen write failed:", err),
// // //       );
// // //     }
// // //     return { ok: true };
// // //   }

// // //   // Slide the expiry when a token is refreshed.
// // //   async extend(sid: string, token: string): Promise<void> {
// // //     try {
// // //       const exp = (jwt.decode(token) as { exp?: number } | null)?.exp;
// // //       if (!exp) return;
// // //       await UserSession.update(
// // //         { expiresAt: new Date(exp * 1000) },
// // //         { where: { id: sid, revokedAt: null } },
// // //       );
// // //       dropCache(sid);
// // //     } catch (err) {
// // //       console.error("[sessions] extend failed:", err);
// // //     }
// // //   }

// // //   // Ends ONE session. `by` is the person who did it (null = the system).
// // //   async revoke(
// // //     sid: string,
// // //     by: string | null,
// // //     reason: EndReason,
// // //   ): Promise<boolean> {
// // //     const [n] = await UserSession.update(
// // //       { revokedAt: new Date(), revokedBy: by, revokedReason: reason },
// // //       { where: { id: sid, revokedAt: null } },
// // //     );
// // //     dropCache(sid);
// // //     return n > 0;
// // //   }

// // //   // Ends every session of a user except (optionally) one. Returns how many.
// // //   async revokeAllForUser(
// // //     userId: string,
// // //     by: string | null,
// // //     reason: EndReason,
// // //     exceptSid?: string,
// // //   ): Promise<number> {
// // //     const where: Record<string, unknown> = { userId, revokedAt: null };
// // //     if (exceptSid) where.id = { [Op.ne]: exceptSid };
// // //     const [n] = await UserSession.update(
// // //       { revokedAt: new Date(), revokedBy: by, revokedReason: reason },
// // //       { where },
// // //     );
// // //     dropCacheForUser(userId);
// // //     return n;
// // //   }

// // //   async getById(sid: string): Promise<UserSession | null> {
// // //     return UserSession.findByPk(sid);
// // //   }

// // //   async listActive(userId: string): Promise<UserSession[]> {
// // //     return UserSession.findAll({
// // //       where: { userId, revokedAt: null, expiresAt: { [Op.gt]: new Date() } },
// // //       order: [["lastSeenAt", "DESC"]],
// // //     });
// // //   }

// // //   // ---- unchanged from Phase 1A (token_version) ---------------------------

// // //   // Call after: password change/reset, role change, branch (location)
// // //   // reassignment. Deactivation also calls this. Bumping the version kills
// // //   // every token issued before it; the session rows are marked ended too so
// // //   // the "devices" list does not keep showing them.
// // //   async revokeAllSessions(userId: string): Promise<void> {
// // //     await User.increment("tokenVersion", { by: 1, where: { id: userId } });
// // //     invalidateUserAuthCache(userId);
// // //     try {
// // //       await this.revokeAllForUser(userId, null, "security");
// // //     } catch (err) {
// // //       console.error("[sessions] could not mark sessions ended:", err);
// // //     }
// // //   }

// // //   // For a user who has just been deleted: nothing to bump, only drop the
// // //   // cached entry so the very next request is rejected.
// // //   forgetUser(userId: string): void {
// // //     invalidateUserAuthCache(userId);
// // //     dropCacheForUser(userId);
// // //     // There is no foreign key (see the migration), so remove the rows here.
// // //     UserSession.destroy({ where: { userId } }).catch((err) =>
// // //       console.error(
// // //         "[sessions] could not remove sessions of a deleted user:",
// // //         err,
// // //       ),
// // //     );
// // //   }
// // // }

// // // export default new UserSessionService();

// // // // src/services/userSession.service.ts
// // // //
// // // // "Log this person out everywhere, now." JWTs are stateless, so the only way
// // // // to end a session early is to change something the token is checked against.
// // // // Each user has a token_version; the JWT carries the version it was issued
// // // // with (claim "tv"); authenticate() rejects a token whose version no longer
// // // // matches. Bumping the version therefore kills every token issued before it.
// // // import User from "../db/models/user";
// // // import { invalidateUserAuthCache } from "../utils/userAuthCache";

// // // class UserSessionService {
// // //   // Call after: password change/reset, role change, branch (location)
// // //   // reassignment. Deactivation also calls this.
// // //   async revokeAllSessions(userId: string): Promise<void> {
// // //     await User.increment("tokenVersion", { by: 1, where: { id: userId } });
// // //     invalidateUserAuthCache(userId);
// // //   }

// // //   // For a user who has just been deleted: nothing to bump, only drop the
// // //   // cached entry so the very next request is rejected.
// // //   forgetUser(userId: string): void {
// // //     invalidateUserAuthCache(userId);
// // //   }
// // // }

// // // export default new UserSessionService();

// // // src/services/userSession.service.ts
// // //
// // // Sessions: one row in `user_sessions` per sign-in on one device. The row's id
// // // is the `sid` inside the JWT, so a person can be signed out of ONE device or
// // // ALL of them, immediately - instead of the old "the token is valid until it
// // // expires in 8 hours" behaviour.
// // //
// // // Two layers work together:
// // //   * token_version (`tv`)  - "log out everywhere" for a user, bumped on
// // //     password change / role change / deactivation (unchanged, Phase 1A).
// // //   * session id (`sid`)    - "log out THIS device" and "show me my devices".
// // //
// // // Safe to roll out:
// // //   * Tokens issued before this existed have no `sid`; they keep working until
// // //     they expire (at most 8h) and are simply not listed.
// // //   * SESSIONS=off turns the whole thing off without a redeploy (no checks, no
// // //     new rows) - the same kill-switch idea as AUTH_USER_CHECK=off.
// // //   * If the table cannot be written (for example the migration has not run
// // //     yet) sign-in still works, it just issues a token without a `sid`.
// // import { randomUUID } from "crypto";
// // import jwt from "jsonwebtoken";
// // import { Op } from "sequelize";
// // import User from "../db/models/user";
// // import UserSession from "../db/models/userSession";
// // import { invalidateUserAuthCache } from "../utils/userAuthCache";
// // import { describeDevice, idleMinutesFor } from "../utils/sessionPolicy";
// // import twoFactorService from "./twoFactor.service";

// // const CACHE_TTL_MS = 10_000; // another server instance may lag by this much
// // const LAST_SEEN_WRITE_MS = 60_000; // write "last seen" to the DB at most once a minute
// // const MAX_ENTRIES = 5_000;
// // const MAX_ACTIVE_PER_USER = 30; // a shared front-desk login cannot pile up forever

// // export type EndReason =
// //   | "logout"
// //   | "admin"
// //   | "security"
// //   | "idle"
// //   | "limit"
// //   | "other";

// // interface Entry {
// //   userId: string;
// //   roleName: string;
// //   client: string;
// //   revoked: boolean;
// //   expiresAt: number;
// //   lastSeen: number; // ms
// //   dbSeen: number; // ms - when "last seen" was last written to the DB
// //   cachedAt: number;
// // }

// // const cache = new Map<string, Entry>();

// // function dropCache(sid: string) {
// //   cache.delete(sid);
// // }
// // function dropCacheForUser(userId: string) {
// //   for (const [sid, e] of cache) if (e.userId === userId) cache.delete(sid);
// // }

// // export type SessionCheck =
// //   | { ok: true }
// //   | { ok: false; reason: "ended" | "idle" };

// // class UserSessionService {
// //   enabled(): boolean {
// //     return process.env.SESSIONS !== "off";
// //   }

// //   newSessionId(): string {
// //     return randomUUID();
// //   }

// //   // Records a new sign-in. `token` is the JWT that was just signed with this
// //   // sid; its expiry becomes the session's expiry. Never throws: on any
// //   // problem it returns false and the caller carries on without a `sid`.
// //   async open(params: {
// //     sid: string;
// //     userId: string;
// //     tenantId: string | null;
// //     roleName: string;
// //     token: string;
// //     ipAddress: string | null;
// //     userAgent: string | null;
// //   }): Promise<boolean> {
// //     try {
// //       const exp = (jwt.decode(params.token) as { exp?: number } | null)?.exp;
// //       const expiresAt = exp
// //         ? new Date(exp * 1000)
// //         : new Date(Date.now() + 8 * 3600_000);
// //       const dev = describeDevice(params.userAgent);
// //       await UserSession.create({
// //         id: params.sid,
// //         userId: params.userId,
// //         tenantId: params.tenantId,
// //         roleName: params.roleName,
// //         client: dev.client,
// //         deviceLabel: dev.label,
// //         ipAddress: params.ipAddress ? params.ipAddress.slice(0, 64) : null,
// //         userAgent: params.userAgent ? params.userAgent.slice(0, 500) : null,
// //         expiresAt,
// //         revokedAt: null,
// //         revokedBy: null,
// //         revokedReason: null,
// //       });
// //       void this.housekeeping(params.userId);
// //       return true;
// //     } catch (err) {
// //       console.error("[sessions] could not record the session:", err);
// //       return false;
// //     }
// //   }

// //   // Keep the table small: cap one person's active sessions, and now and then
// //   // delete sessions that ended more than 30 days ago.
// //   private async housekeeping(userId: string): Promise<void> {
// //     try {
// //       const active = await UserSession.findAll({
// //         where: { userId, revokedAt: null, expiresAt: { [Op.gt]: new Date() } },
// //         order: [["lastSeenAt", "DESC"]],
// //         attributes: ["id"],
// //       });
// //       if (active.length > MAX_ACTIVE_PER_USER) {
// //         const surplus = active.slice(MAX_ACTIVE_PER_USER).map((r) => r.id);
// //         await UserSession.update(
// //           { revokedAt: new Date(), revokedReason: "limit" },
// //           { where: { id: { [Op.in]: surplus } } },
// //         );
// //         surplus.forEach(dropCache);
// //       }
// //       if (Math.random() < 0.02) {
// //         const cutoff = new Date(Date.now() - 30 * 24 * 3600_000);
// //         await UserSession.destroy({
// //           where: { expiresAt: { [Op.lt]: cutoff } },
// //           limit: 500,
// //         } as any);
// //       }
// //     } catch (err) {
// //       console.error("[sessions] housekeeping failed:", err);
// //     }
// //   }

// //   // Called by authenticate() on every request that carries a `sid`.
// //   async check(
// //     sid: string,
// //     who: { userId: string; role: string; kioskLocked?: boolean },
// //   ): Promise<SessionCheck> {
// //     const now = Date.now();
// //     let e = cache.get(sid);
// //     if (!e || now - e.cachedAt > CACHE_TTL_MS) {
// //       let row: UserSession | null;
// //       try {
// //         row = await UserSession.findByPk(sid);
// //       } catch (err) {
// //         // Cannot read sessions (DB hiccup): do not lock everyone out.
// //         console.error(
// //           "[sessions] lookup failed, letting the request through:",
// //           err,
// //         );
// //         return { ok: true };
// //       }
// //       if (!row) return { ok: false, reason: "ended" };
// //       // Keep the freshest "last seen" we already hold for this instance.
// //       const dbLast = row.lastSeenAt ? new Date(row.lastSeenAt).getTime() : now;
// //       const memLast = e ? e.lastSeen : 0;
// //       if (cache.size >= MAX_ENTRIES) cache.clear();
// //       e = {
// //         userId: row.userId,
// //         roleName: row.roleName,
// //         client: row.client,
// //         revoked: !!row.revokedAt,
// //         expiresAt: new Date(row.expiresAt).getTime(),
// //         lastSeen: Math.max(dbLast, memLast),
// //         dbSeen: dbLast,
// //         cachedAt: now,
// //       };
// //       cache.set(sid, e);
// //     }

// //     if (e.revoked || e.userId !== who.userId || e.expiresAt < now) {
// //       return { ok: false, reason: "ended" };
// //     }

// //     const idleMin = idleMinutesFor(who.role, {
// //       kioskLocked: who.kioskLocked,
// //       client: e.client,
// //     });
// //     if (idleMin > 0 && now - e.lastSeen > idleMin * 60_000) {
// //       await this.revoke(sid, null, "idle");
// //       return { ok: false, reason: "idle" };
// //     }

// //     e.lastSeen = now;
// //     if (now - e.dbSeen > LAST_SEEN_WRITE_MS) {
// //       e.dbSeen = now;
// //       UserSession.update(
// //         { lastSeenAt: new Date(now) },
// //         { where: { id: sid } },
// //       ).catch((err) =>
// //         console.error("[sessions] last-seen write failed:", err),
// //       );
// //     }
// //     return { ok: true };
// //   }

// //   // Slide the expiry when a token is refreshed.
// //   async extend(sid: string, token: string): Promise<void> {
// //     try {
// //       const exp = (jwt.decode(token) as { exp?: number } | null)?.exp;
// //       if (!exp) return;
// //       await UserSession.update(
// //         { expiresAt: new Date(exp * 1000) },
// //         { where: { id: sid, revokedAt: null } },
// //       );
// //       dropCache(sid);
// //     } catch (err) {
// //       console.error("[sessions] extend failed:", err);
// //     }
// //   }

// //   // Ends ONE session. `by` is the person who did it (null = the system).
// //   async revoke(
// //     sid: string,
// //     by: string | null,
// //     reason: EndReason,
// //   ): Promise<boolean> {
// //     const [n] = await UserSession.update(
// //       { revokedAt: new Date(), revokedBy: by, revokedReason: reason },
// //       { where: { id: sid, revokedAt: null } },
// //     );
// //     dropCache(sid);
// //     return n > 0;
// //   }

// //   // Ends every session of a user except (optionally) one. Returns how many.
// //   async revokeAllForUser(
// //     userId: string,
// //     by: string | null,
// //     reason: EndReason,
// //     exceptSid?: string,
// //   ): Promise<number> {
// //     const where: Record<string, unknown> = { userId, revokedAt: null };
// //     if (exceptSid) where.id = { [Op.ne]: exceptSid };
// //     const [n] = await UserSession.update(
// //       { revokedAt: new Date(), revokedBy: by, revokedReason: reason },
// //       { where },
// //     );
// //     dropCacheForUser(userId);
// //     return n;
// //   }

// //   async getById(sid: string): Promise<UserSession | null> {
// //     return UserSession.findByPk(sid);
// //   }

// //   async listActive(userId: string): Promise<UserSession[]> {
// //     return UserSession.findAll({
// //       where: { userId, revokedAt: null, expiresAt: { [Op.gt]: new Date() } },
// //       order: [["lastSeenAt", "DESC"]],
// //     });
// //   }

// //   // ---- unchanged from Phase 1A (token_version) ---------------------------

// //   // Call after: password change/reset, role change, branch (location)
// //   // reassignment. Deactivation also calls this. Bumping the version kills
// //   // every token issued before it; the session rows are marked ended too so
// //   // the "devices" list does not keep showing them.
// //   async revokeAllSessions(userId: string): Promise<void> {
// //     await User.increment("tokenVersion", { by: 1, where: { id: userId } });
// //     invalidateUserAuthCache(userId);
// //     // NEW (2-step) - "remember this device" ends together with the sessions
// //     // (password change / reset / role change / deactivation / 2-step switched on).
// //     try {
// //       await twoFactorService.revokeAllTrustedDevices(userId);
// //     } catch (err) {
// //       console.error("[2fa] could not end remembered devices:", err);
// //     }
// //     try {
// //       await this.revokeAllForUser(userId, null, "security");
// //     } catch (err) {
// //       console.error("[sessions] could not mark sessions ended:", err);
// //     }
// //   }

// //   // For a user who has just been deleted: nothing to bump, only drop the
// //   // cached entry so the very next request is rejected.
// //   forgetUser(userId: string): void {
// //     invalidateUserAuthCache(userId);
// //     dropCacheForUser(userId);
// //     // There is no foreign key (see the migration), so remove the rows here.
// //     void twoFactorService.purgeUser(userId);
// //     UserSession.destroy({ where: { userId } }).catch((err) =>
// //       console.error(
// //         "[sessions] could not remove sessions of a deleted user:",
// //         err,
// //       ),
// //     );
// //   }
// // }

// // export default new UserSessionService();

// // // src/services/userSession.service.ts
// // //
// // // "Log this person out everywhere, now." JWTs are stateless, so the only way
// // // to end a session early is to change something the token is checked against.
// // // Each user has a token_version; the JWT carries the version it was issued
// // // with (claim "tv"); authenticate() rejects a token whose version no longer
// // // matches. Bumping the version therefore kills every token issued before it.
// // import User from "../db/models/user";
// // import { invalidateUserAuthCache } from "../utils/userAuthCache";

// // class UserSessionService {
// //   // Call after: password change/reset, role change, branch (location)
// //   // reassignment. Deactivation also calls this.
// //   async revokeAllSessions(userId: string): Promise<void> {
// //     await User.increment("tokenVersion", { by: 1, where: { id: userId } });
// //     invalidateUserAuthCache(userId);
// //   }

// //   // For a user who has just been deleted: nothing to bump, only drop the
// //   // cached entry so the very next request is rejected.
// //   forgetUser(userId: string): void {
// //     invalidateUserAuthCache(userId);
// //   }
// // }

// // export default new UserSessionService();

// // src/services/userSession.service.ts
// //
// // Sessions: one row in `user_sessions` per sign-in on one device. The row's id
// // is the `sid` inside the JWT, so a person can be signed out of ONE device or
// // ALL of them, immediately - instead of the old "the token is valid until it
// // expires in 8 hours" behaviour.
// //
// // Two layers work together:
// //   * token_version (`tv`)  - "log out everywhere" for a user, bumped on
// //     password change / role change / deactivation (unchanged, Phase 1A).
// //   * session id (`sid`)    - "log out THIS device" and "show me my devices".
// //
// // Safe to roll out:
// //   * Tokens issued before this existed have no `sid`; they keep working until
// //     they expire (at most 8h) and are simply not listed.
// //   * SESSIONS=off turns the whole thing off without a redeploy (no checks, no
// //     new rows) - the same kill-switch idea as AUTH_USER_CHECK=off.
// //   * If the table cannot be written (for example the migration has not run
// //     yet) sign-in still works, it just issues a token without a `sid`.
// import { randomUUID } from "crypto";
// import jwt from "jsonwebtoken";
// import { Op } from "sequelize";
// import User from "../db/models/user";
// import UserSession from "../db/models/userSession";
// import { invalidateUserAuthCache } from "../utils/userAuthCache";
// import { describeDevice, idleMinutesFor } from "../utils/sessionPolicy";
// import twoFactorService from "./twoFactor.service";

// const CACHE_TTL_MS = 10_000; // another server instance may lag by this much
// const LAST_SEEN_WRITE_MS = 60_000; // write "last seen" to the DB at most once a minute
// const MAX_ENTRIES = 5_000;
// const MAX_ACTIVE_PER_USER = 30; // a shared front-desk login cannot pile up forever

// export type EndReason =
//   | "logout"
//   | "admin"
//   | "security"
//   | "idle"
//   | "limit"
//   | "other";

// interface Entry {
//   userId: string;
//   roleName: string;
//   client: string;
//   revoked: boolean;
//   expiresAt: number;
//   lastSeen: number; // ms
//   dbSeen: number; // ms - when "last seen" was last written to the DB
//   cachedAt: number;
// }

// const cache = new Map<string, Entry>();

// function dropCache(sid: string) {
//   cache.delete(sid);
// }
// function dropCacheForUser(userId: string) {
//   for (const [sid, e] of cache) if (e.userId === userId) cache.delete(sid);
// }

// export type SessionCheck =
//   | { ok: true }
//   | { ok: false; reason: "ended" | "idle" };

// class UserSessionService {
//   enabled(): boolean {
//     return process.env.SESSIONS !== "off";
//   }

//   newSessionId(): string {
//     return randomUUID();
//   }

//   // Records a new sign-in. `token` is the JWT that was just signed with this
//   // sid; its expiry becomes the session's expiry. Never throws: on any
//   // problem it returns false and the caller carries on without a `sid`.
//   async open(params: {
//     sid: string;
//     userId: string;
//     tenantId: string | null;
//     roleName: string;
//     token: string;
//     ipAddress: string | null;
//     userAgent: string | null;
//   }): Promise<boolean> {
//     try {
//       const exp = (jwt.decode(params.token) as { exp?: number } | null)?.exp;
//       const expiresAt = exp
//         ? new Date(exp * 1000)
//         : new Date(Date.now() + 8 * 3600_000);
//       const dev = describeDevice(params.userAgent);
//       await UserSession.create({
//         id: params.sid,
//         userId: params.userId,
//         tenantId: params.tenantId,
//         roleName: params.roleName,
//         client: dev.client,
//         deviceLabel: dev.label,
//         ipAddress: params.ipAddress ? params.ipAddress.slice(0, 64) : null,
//         userAgent: params.userAgent ? params.userAgent.slice(0, 500) : null,
//         expiresAt,
//         revokedAt: null,
//         revokedBy: null,
//         revokedReason: null,
//       });
//       void this.housekeeping(params.userId);
//       return true;
//     } catch (err) {
//       console.error("[sessions] could not record the session:", err);
//       return false;
//     }
//   }

//   // Keep the table small: cap one person's active sessions, and now and then
//   // delete sessions that ended more than 30 days ago.
//   private async housekeeping(userId: string): Promise<void> {
//     try {
//       const active = await UserSession.findAll({
//         where: { userId, revokedAt: null, expiresAt: { [Op.gt]: new Date() } },
//         order: [["lastSeenAt", "DESC"]],
//         attributes: ["id"],
//       });
//       if (active.length > MAX_ACTIVE_PER_USER) {
//         const surplus = active.slice(MAX_ACTIVE_PER_USER).map((r) => r.id);
//         await UserSession.update(
//           { revokedAt: new Date(), revokedReason: "limit" },
//           { where: { id: { [Op.in]: surplus } } },
//         );
//         surplus.forEach(dropCache);
//       }
//       if (Math.random() < 0.02) {
//         const cutoff = new Date(Date.now() - 30 * 24 * 3600_000);
//         await UserSession.destroy({
//           where: { expiresAt: { [Op.lt]: cutoff } },
//           limit: 500,
//         } as any);
//       }
//     } catch (err) {
//       console.error("[sessions] housekeeping failed:", err);
//     }
//   }

//   // Called by authenticate() on every request that carries a `sid`.
//   async check(
//     sid: string,
//     who: { userId: string; role: string; kioskLocked?: boolean },
//   ): Promise<SessionCheck> {
//     const now = Date.now();
//     let e = cache.get(sid);
//     if (!e || now - e.cachedAt > CACHE_TTL_MS) {
//       let row: UserSession | null;
//       try {
//         row = await UserSession.findByPk(sid);
//       } catch (err) {
//         // Cannot read sessions (DB hiccup): do not lock everyone out.
//         console.error(
//           "[sessions] lookup failed, letting the request through:",
//           err,
//         );
//         return { ok: true };
//       }
//       if (!row) return { ok: false, reason: "ended" };
//       // Keep the freshest "last seen" we already hold for this instance.
//       const dbLast = row.lastSeenAt ? new Date(row.lastSeenAt).getTime() : now;
//       const memLast = e ? e.lastSeen : 0;
//       if (cache.size >= MAX_ENTRIES) cache.clear();
//       e = {
//         userId: row.userId,
//         roleName: row.roleName,
//         client: row.client,
//         revoked: !!row.revokedAt,
//         expiresAt: new Date(row.expiresAt).getTime(),
//         lastSeen: Math.max(dbLast, memLast),
//         dbSeen: dbLast,
//         cachedAt: now,
//       };
//       cache.set(sid, e);
//     }

//     if (e.revoked || e.userId !== who.userId || e.expiresAt < now) {
//       return { ok: false, reason: "ended" };
//     }

//     const idleMin = idleMinutesFor(who.role, {
//       kioskLocked: who.kioskLocked,
//       client: e.client,
//     });
//     if (idleMin > 0 && now - e.lastSeen > idleMin * 60_000) {
//       await this.revoke(sid, null, "idle");
//       return { ok: false, reason: "idle" };
//     }

//     e.lastSeen = now;
//     if (now - e.dbSeen > LAST_SEEN_WRITE_MS) {
//       e.dbSeen = now;
//       UserSession.update(
//         { lastSeenAt: new Date(now) },
//         { where: { id: sid } },
//       ).catch((err) =>
//         console.error("[sessions] last-seen write failed:", err),
//       );
//     }
//     return { ok: true };
//   }

//   // Slide the expiry when a token is refreshed.
//   async extend(sid: string, token: string): Promise<void> {
//     try {
//       const exp = (jwt.decode(token) as { exp?: number } | null)?.exp;
//       if (!exp) return;
//       await UserSession.update(
//         { expiresAt: new Date(exp * 1000) },
//         { where: { id: sid, revokedAt: null } },
//       );
//       dropCache(sid);
//     } catch (err) {
//       console.error("[sessions] extend failed:", err);
//     }
//   }

//   // Ends ONE session. `by` is the person who did it (null = the system).
//   async revoke(
//     sid: string,
//     by: string | null,
//     reason: EndReason,
//   ): Promise<boolean> {
//     const [n] = await UserSession.update(
//       { revokedAt: new Date(), revokedBy: by, revokedReason: reason },
//       { where: { id: sid, revokedAt: null } },
//     );
//     dropCache(sid);
//     return n > 0;
//   }

//   // Ends every session of a user except (optionally) one. Returns how many.
//   async revokeAllForUser(
//     userId: string,
//     by: string | null,
//     reason: EndReason,
//     exceptSid?: string,
//   ): Promise<number> {
//     const where: Record<string, unknown> = { userId, revokedAt: null };
//     if (exceptSid) where.id = { [Op.ne]: exceptSid };
//     const [n] = await UserSession.update(
//       { revokedAt: new Date(), revokedBy: by, revokedReason: reason },
//       { where },
//     );
//     dropCacheForUser(userId);
//     return n;
//   }

//   async getById(sid: string): Promise<UserSession | null> {
//     return UserSession.findByPk(sid);
//   }

//   async listActive(userId: string): Promise<UserSession[]> {
//     return UserSession.findAll({
//       where: { userId, revokedAt: null, expiresAt: { [Op.gt]: new Date() } },
//       order: [["lastSeenAt", "DESC"]],
//     });
//   }

//   // ---- unchanged from Phase 1A (token_version) ---------------------------

//   // Call after: password change/reset, role change, branch (location)
//   // reassignment. Deactivation also calls this. Bumping the version kills
//   // every token issued before it; the session rows are marked ended too so
//   // the "devices" list does not keep showing them.
//   async revokeAllSessions(
//     userId: string,
//     by: string | null = null,
//     reason: EndReason = "security",
//   ): Promise<void> {
//     await User.increment("tokenVersion", { by: 1, where: { id: userId } });
//     invalidateUserAuthCache(userId);
//     // NEW (2-step) - "remember this device" ends together with the sessions
//     // (password change / reset / role change / deactivation / 2-step switched on).
//     try {
//       await twoFactorService.revokeAllTrustedDevices(userId);
//     } catch (err) {
//       console.error("[2fa] could not end remembered devices:", err);
//     }
//     try {
//       await this.revokeAllForUser(userId, by, reason);
//     } catch (err) {
//       console.error("[sessions] could not mark sessions ended:", err);
//     }
//   }

//   // For a user who has just been deleted: nothing to bump, only drop the
//   // cached entry so the very next request is rejected.
//   forgetUser(userId: string): void {
//     invalidateUserAuthCache(userId);
//     dropCacheForUser(userId);
//     // There is no foreign key (see the migration), so remove the rows here.
//     void twoFactorService.purgeUser(userId);
//     UserSession.destroy({ where: { userId } }).catch((err) =>
//       console.error(
//         "[sessions] could not remove sessions of a deleted user:",
//         err,
//       ),
//     );
//   }
// }

// export default new UserSessionService();

// // src/services/userSession.service.ts
// //
// // "Log this person out everywhere, now." JWTs are stateless, so the only way
// // to end a session early is to change something the token is checked against.
// // Each user has a token_version; the JWT carries the version it was issued
// // with (claim "tv"); authenticate() rejects a token whose version no longer
// // matches. Bumping the version therefore kills every token issued before it.
// import User from "../db/models/user";
// import { invalidateUserAuthCache } from "../utils/userAuthCache";

// class UserSessionService {
//   // Call after: password change/reset, role change, branch (location)
//   // reassignment. Deactivation also calls this.
//   async revokeAllSessions(userId: string): Promise<void> {
//     await User.increment("tokenVersion", { by: 1, where: { id: userId } });
//     invalidateUserAuthCache(userId);
//   }

//   // For a user who has just been deleted: nothing to bump, only drop the
//   // cached entry so the very next request is rejected.
//   forgetUser(userId: string): void {
//     invalidateUserAuthCache(userId);
//   }
// }

// export default new UserSessionService();

// src/services/userSession.service.ts
//
// Sessions: one row in `user_sessions` per sign-in on one device. The row's id
// is the `sid` inside the JWT, so a person can be signed out of ONE device or
// ALL of them, immediately - instead of the old "the token is valid until it
// expires in 8 hours" behaviour.
//
// Two layers work together:
//   * token_version (`tv`)  - "log out everywhere" for a user, bumped on
//     password change / role change / deactivation (unchanged, Phase 1A).
//   * session id (`sid`)    - "log out THIS device" and "show me my devices".
//
// Safe to roll out:
//   * Tokens issued before this existed have no `sid`; they keep working until
//     they expire (at most 8h) and are simply not listed.
//   * SESSIONS=off turns the whole thing off without a redeploy (no checks, no
//     new rows) - the same kill-switch idea as AUTH_USER_CHECK=off.
//   * If the table cannot be written (for example the migration has not run
//     yet) sign-in still works, it just issues a token without a `sid`.
import { randomUUID } from "crypto";
import jwt from "jsonwebtoken";
import { Op } from "sequelize";
import User from "../db/models/user";
import UserSession from "../db/models/userSession";
import { invalidateUserAuthCache } from "../utils/userAuthCache";
import { describeDevice, idleMinutesFor } from "../utils/sessionPolicy";
import twoFactorService from "./twoFactor.service";

const CACHE_TTL_MS = 10_000; // another server instance may lag by this much
const LAST_SEEN_WRITE_MS = 60_000; // write "last seen" to the DB at most once a minute
const MAX_ENTRIES = 5_000;
const MAX_ACTIVE_PER_USER = 30; // a shared front-desk login cannot pile up forever

export type EndReason =
  | "logout"
  | "admin"
  | "security"
  | "idle"
  | "limit"
  | "other";

interface Entry {
  userId: string;
  roleName: string;
  client: string;
  revoked: boolean;
  expiresAt: number;
  lastSeen: number; // ms
  dbSeen: number; // ms - when "last seen" was last written to the DB
  cachedAt: number;
}

const cache = new Map<string, Entry>();

function dropCache(sid: string) {
  cache.delete(sid);
}
function dropCacheForUser(userId: string) {
  for (const [sid, e] of cache) if (e.userId === userId) cache.delete(sid);
}

export type SessionCheck =
  | { ok: true; client?: string }
  | { ok: false; reason: "ended" | "idle" };

class UserSessionService {
  enabled(): boolean {
    return process.env.SESSIONS !== "off";
  }

  newSessionId(): string {
    return randomUUID();
  }

  // Records a new sign-in. `token` is the JWT that was just signed with this
  // sid; its expiry becomes the session's expiry. Never throws: on any
  // problem it returns false and the caller carries on without a `sid`.
  async open(params: {
    sid: string;
    userId: string;
    tenantId: string | null;
    roleName: string;
    token: string;
    ipAddress: string | null;
    userAgent: string | null;
    // NEW (counters) - a session opened on a registered counter is always a
    // "desktop" session, labelled with the counter's name ("Counter 1").
    client?: "desktop" | "web";
    label?: string;
  }): Promise<boolean> {
    try {
      const exp = (jwt.decode(params.token) as { exp?: number } | null)?.exp;
      const expiresAt = exp
        ? new Date(exp * 1000)
        : new Date(Date.now() + 8 * 3600_000);
      const dev = describeDevice(params.userAgent);
      await UserSession.create({
        id: params.sid,
        userId: params.userId,
        tenantId: params.tenantId,
        roleName: params.roleName,
        client: params.client ?? dev.client,
        deviceLabel: params.label ? params.label.slice(0, 120) : dev.label,
        ipAddress: params.ipAddress ? params.ipAddress.slice(0, 64) : null,
        userAgent: params.userAgent ? params.userAgent.slice(0, 500) : null,
        expiresAt,
        revokedAt: null,
        revokedBy: null,
        revokedReason: null,
      });
      void this.housekeeping(params.userId);
      return true;
    } catch (err) {
      console.error("[sessions] could not record the session:", err);
      return false;
    }
  }

  // Keep the table small: cap one person's active sessions, and now and then
  // delete sessions that ended more than 30 days ago.
  private async housekeeping(userId: string): Promise<void> {
    try {
      const active = await UserSession.findAll({
        where: { userId, revokedAt: null, expiresAt: { [Op.gt]: new Date() } },
        order: [["lastSeenAt", "DESC"]],
        attributes: ["id"],
      });
      if (active.length > MAX_ACTIVE_PER_USER) {
        const surplus = active.slice(MAX_ACTIVE_PER_USER).map((r) => r.id);
        await UserSession.update(
          { revokedAt: new Date(), revokedReason: "limit" },
          { where: { id: { [Op.in]: surplus } } },
        );
        surplus.forEach(dropCache);
      }
      if (Math.random() < 0.02) {
        const cutoff = new Date(Date.now() - 30 * 24 * 3600_000);
        await UserSession.destroy({
          where: { expiresAt: { [Op.lt]: cutoff } },
          limit: 500,
        } as any);
      }
    } catch (err) {
      console.error("[sessions] housekeeping failed:", err);
    }
  }

  // Called by authenticate() on every request that carries a `sid`.
  async check(
    sid: string,
    who: { userId: string; role: string; kioskLocked?: boolean },
  ): Promise<SessionCheck> {
    const now = Date.now();
    let e = cache.get(sid);
    if (!e || now - e.cachedAt > CACHE_TTL_MS) {
      let row: UserSession | null;
      try {
        row = await UserSession.findByPk(sid);
      } catch (err) {
        // Cannot read sessions (DB hiccup): do not lock everyone out.
        console.error(
          "[sessions] lookup failed, letting the request through:",
          err,
        );
        return { ok: true };
      }
      if (!row) return { ok: false, reason: "ended" };
      // Keep the freshest "last seen" we already hold for this instance.
      const dbLast = row.lastSeenAt ? new Date(row.lastSeenAt).getTime() : now;
      const memLast = e ? e.lastSeen : 0;
      if (cache.size >= MAX_ENTRIES) cache.clear();
      e = {
        userId: row.userId,
        roleName: row.roleName,
        client: row.client,
        revoked: !!row.revokedAt,
        expiresAt: new Date(row.expiresAt).getTime(),
        lastSeen: Math.max(dbLast, memLast),
        dbSeen: dbLast,
        cachedAt: now,
      };
      cache.set(sid, e);
    }

    if (e.revoked || e.userId !== who.userId || e.expiresAt < now) {
      return { ok: false, reason: "ended" };
    }

    const idleMin = idleMinutesFor(who.role, {
      kioskLocked: who.kioskLocked,
      client: e.client,
    });
    if (idleMin > 0 && now - e.lastSeen > idleMin * 60_000) {
      await this.revoke(sid, null, "idle");
      return { ok: false, reason: "idle" };
    }

    e.lastSeen = now;
    if (now - e.dbSeen > LAST_SEEN_WRITE_MS) {
      e.dbSeen = now;
      UserSession.update(
        { lastSeenAt: new Date(now) },
        { where: { id: sid } },
      ).catch((err) =>
        console.error("[sessions] last-seen write failed:", err),
      );
    }
    return { ok: true, client: e.client };
  }

  // Slide the expiry when a token is refreshed.
  async extend(sid: string, token: string): Promise<void> {
    try {
      const exp = (jwt.decode(token) as { exp?: number } | null)?.exp;
      if (!exp) return;
      await UserSession.update(
        { expiresAt: new Date(exp * 1000) },
        { where: { id: sid, revokedAt: null } },
      );
      dropCache(sid);
    } catch (err) {
      console.error("[sessions] extend failed:", err);
    }
  }

  // Ends ONE session. `by` is the person who did it (null = the system).
  async revoke(
    sid: string,
    by: string | null,
    reason: EndReason,
  ): Promise<boolean> {
    const [n] = await UserSession.update(
      { revokedAt: new Date(), revokedBy: by, revokedReason: reason },
      { where: { id: sid, revokedAt: null } },
    );
    dropCache(sid);
    return n > 0;
  }

  // Ends every session of a user except (optionally) one. Returns how many.
  async revokeAllForUser(
    userId: string,
    by: string | null,
    reason: EndReason,
    exceptSid?: string,
  ): Promise<number> {
    const where: Record<string, unknown> = { userId, revokedAt: null };
    if (exceptSid) where.id = { [Op.ne]: exceptSid };
    const [n] = await UserSession.update(
      { revokedAt: new Date(), revokedBy: by, revokedReason: reason },
      { where },
    );
    dropCacheForUser(userId);
    return n;
  }

  async getById(sid: string): Promise<UserSession | null> {
    return UserSession.findByPk(sid);
  }

  async listActive(userId: string): Promise<UserSession[]> {
    return UserSession.findAll({
      where: { userId, revokedAt: null, expiresAt: { [Op.gt]: new Date() } },
      order: [["lastSeenAt", "DESC"]],
    });
  }

  // ---- unchanged from Phase 1A (token_version) ---------------------------

  // Call after: password change/reset, role change, branch (location)
  // reassignment. Deactivation also calls this. Bumping the version kills
  // every token issued before it; the session rows are marked ended too so
  // the "devices" list does not keep showing them.
  async revokeAllSessions(
    userId: string,
    by: string | null = null,
    reason: EndReason = "security",
  ): Promise<void> {
    await User.increment("tokenVersion", { by: 1, where: { id: userId } });
    invalidateUserAuthCache(userId);
    // NEW (2-step) - "remember this device" ends together with the sessions
    // (password change / reset / role change / deactivation / 2-step switched on).
    try {
      await twoFactorService.revokeAllTrustedDevices(userId);
    } catch (err) {
      console.error("[2fa] could not end remembered devices:", err);
    }
    try {
      await this.revokeAllForUser(userId, by, reason);
    } catch (err) {
      console.error("[sessions] could not mark sessions ended:", err);
    }
  }

  // For a user who has just been deleted: nothing to bump, only drop the
  // cached entry so the very next request is rejected.
  forgetUser(userId: string): void {
    invalidateUserAuthCache(userId);
    dropCacheForUser(userId);
    // There is no foreign key (see the migration), so remove the rows here.
    void twoFactorService.purgeUser(userId);
    UserSession.destroy({ where: { userId } }).catch((err) =>
      console.error(
        "[sessions] could not remove sessions of a deleted user:",
        err,
      ),
    );
  }
}

export default new UserSessionService();
