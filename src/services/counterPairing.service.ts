// // src/services/counterPairing.service.ts
// //
// // Activating a computer as a counter. Two ways, one result:
// //
// //  A) code / QR (normal)
// //     1. the desktop app calls start()   -> shows a QR + typed code + a number
// //     2. the approver (on the web) calls lookup(), sees WHICH computer it is,
// //        picks the matching number, re-enters their password (+ 2-step code)
// //     3. approve() creates the counter; the app's poll() collects it
// //
// //  B) "sign in to activate" (no phone/web needed)
// //     the manager types their own Login ID + password (+ 2-step code) on the
// //     computer itself -> a short-lived ticket -> complete() creates the counter.
// //
// // Both end in createFromPairing(): ONE place that checks the branch, the limit
// // (under a lock, so two approvals cannot both take the last slot), records it
// // in the audit log and ends the sessions of a replaced computer.
// import { randomUUID } from "crypto";
// import bcrypt from "bcryptjs";
// import jwt from "jsonwebtoken";
// import { Op, Transaction } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import Counter from "../db/models/counter";
// import CounterPairing from "../db/models/counterPairing";
// import Location from "../db/models/location";
// import Tenant from "../db/models/tenant";
// import User from "../db/models/user";
// import counterSettings from "./counterSettings.service";
// import counterGuard from "./counterGuard.service";
// import auditLogService from "./auditLog.service";
// import twoFactorService from "./twoFactor.service";
// import authService from "./auth.service";
// import { userRepository } from "../repositories/user.repository";
// import { roleCanUseRoute } from "../constants/roles.registry";
// import { CounterError } from "../utils/counterError";
// import { runWithCounter } from "../utils/counterContext";
// import * as limiter from "../utils/counterLimiter";
// import {
//   formatUserCode,
//   genDeviceCode,
//   genMatchNumber,
//   genUserCode,
//   hashDeviceCode,
//   matchChoices,
//   normalizeUserCode,
//   parsePublicKey,
// } from "../utils/counterCrypto";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
//   UnauthorizedError,
// } from "../utils/errors/app.error";

// export const PAIRING_TTL_SEC = 600; // the code lives 10 minutes
// const APPROVED_PICKUP_SEC = 600; // an approved activation can be collected for 10 min
// // Only 3 numbers are shown, so many tries would let anyone who somehow had the
// // code simply try all three. One slip is forgiven; the second cancels the code
// // (the computer then shows a fresh one).
// const MAX_WRONG_MATCHES = 2;
// const TICKET_TTL_SEC = 300;

// export interface Actor {
//   id: string;
//   tenantId: string | null;
//   role: string;
//   scopeLevel: string;
//   locationIds: string[];
//   name?: string | null;
// }

// function clean(v: unknown, max: number): string | null {
//   const s = String(v ?? "")
//     // eslint-disable-next-line no-control-regex
//     .replace(/[\u0000-\u001f\u007f]/g, " ")
//     .replace(/\s+/g, " ")
//     .trim();
//   return s ? s.slice(0, max) : null;
// }

// function publicBase(): string {
//   const explicit = process.env.APP_PUBLIC_URL;
//   if (explicit) return explicit.replace(/\/+$/, "");
//   const origins = (process.env.CORS_ORIGINS || "")
//     .split(",")
//     .map((s) => s.trim())
//     .filter(Boolean);
//   const https = origins.find((o) => o.startsWith("https://"));
//   return (https || origins[0] || "https://pos.gameonplay.in").replace(
//     /\/+$/,
//     "",
//   );
// }

// function canApproveRole(role: string): boolean {
//   return (
//     role === "platform_admin" ||
//     roleCanUseRoute(role, ["tenant_super_admin", "location_admin"], "POST")
//   );
// }

// class CounterPairingService {
//   // ---- step 1: the computer asks for a code ---------------------------------

//   async start(
//     input: {
//       publicKey?: unknown;
//       hostname?: unknown;
//       osInfo?: unknown;
//       appVersion?: unknown;
//     },
//     ip: string | null,
//   ) {
//     const rl = await limiter.hit(`pair:start:${ip || "?"}`, 12, 3600);
//     if (!rl.ok) {
//       throw new CounterError(
//         429,
//         "RATE_LIMIT",
//         "Too many activation requests from this network. Please try again in a while.",
//       );
//     }
//     const key = parsePublicKey(input.publicKey);
//     if (!key) throw new BadRequestError("The computer's key is not valid");
//     const known = await Counter.findOne({
//       where: { keyThumb: key.thumb },
//       attributes: ["id", "status"],
//     });
//     if (known) {
//       // A removed computer's key stays dead for good (a copied key can never come
//       // back). The app makes a brand-new key when it is told it was removed.
//       throw new CounterError(
//         409,
//         known.status === "active" ? "ALREADY_REGISTERED" : "KEY_RETIRED",
//         known.status === "active"
//           ? "This computer is already registered"
//           : "This computer was removed. The app will create a new identity - restart it and activate again.",
//       );
//     }

//     // an unused code from an earlier try of the SAME computer is replaced
//     await CounterPairing.update(
//       { status: "expired" },
//       { where: { keyThumb: key.thumb, status: "pending" } },
//     );

//     const deviceCode = genDeviceCode();
//     const matchNumber = genMatchNumber();
//     let userCode = "";
//     for (let i = 0; i < 8; i++) {
//       const c = genUserCode();
//       const clash = await CounterPairing.count({
//         where: {
//           userCode: c,
//           status: "pending",
//           expiresAt: { [Op.gt]: new Date() },
//         },
//       });
//       if (!clash) {
//         userCode = c;
//         break;
//       }
//     }
//     if (!userCode)
//       throw new CounterError(
//         503,
//         "TRY_AGAIN",
//         "Could not make a code. Please try again.",
//       );

//     const expiresAt = new Date(Date.now() + PAIRING_TTL_SEC * 1000);
//     await CounterPairing.create({
//       id: randomUUID(),
//       deviceCodeHash: hashDeviceCode(deviceCode),
//       userCode,
//       publicKey: key.pem,
//       keyThumb: key.thumb,
//       matchNumber,
//       hostname: clean(input.hostname, 120),
//       osInfo: clean(input.osInfo, 120),
//       appVersion: clean(input.appVersion, 30),
//       ip: ip ? ip.slice(0, 64) : null,
//       status: "pending",
//       wrongAttempts: 0,
//       expiresAt,
//       counterId: null,
//       approvedBy: null,
//       approvedAt: null,
//     });

//     const shown = formatUserCode(userCode);
//     return {
//       deviceCode,
//       userCode: shown,
//       matchNumber,
//       verificationUri: `${publicBase()}/activate`,
//       verificationUriComplete: `${publicBase()}/activate?code=${shown}`,
//       expiresIn: PAIRING_TTL_SEC,
//       interval: 5,
//     };
//   }

//   // ---- step 3: the computer collects the result --------------------------------

//   async poll(deviceCode: unknown, ip: string | null) {
//     const code = String(deviceCode ?? "");
//     if (code.length < 20 || code.length > 100) {
//       return { status: "invalid" as const };
//     }
//     const hash = hashDeviceCode(code);
//     const rl = await limiter.hit(`pair:poll:${hash.slice(0, 16)}`, 60, 60);
//     if (!rl.ok) {
//       throw new CounterError(
//         429,
//         "SLOW_DOWN",
//         "Please wait a few seconds between checks.",
//         { retryAfterSec: rl.retryAfterSec },
//       );
//     }
//     void ip;
//     const p = await CounterPairing.findOne({ where: { deviceCodeHash: hash } });
//     if (!p) return { status: "invalid" as const };
//     const now = Date.now();
//     if (p.status === "pending") {
//       if (p.expiresAt.getTime() <= now) {
//         await p.update({ status: "expired" });
//         return { status: "expired" as const };
//       }
//       return { status: "pending" as const };
//     }
//     if (p.status === "denied") return { status: "denied" as const };
//     if (p.status === "expired") return { status: "expired" as const };
//     // approved
//     if (
//       !p.counterId ||
//       !p.approvedAt ||
//       now - p.approvedAt.getTime() > APPROVED_PICKUP_SEC * 1000
//     ) {
//       return { status: "expired" as const };
//     }
//     const c = await Counter.findByPk(p.counterId);
//     if (!c || c.status !== "active") return { status: "denied" as const };
//     const [tenant, loc] = await Promise.all([
//       Tenant.findByPk(c.tenantId, {
//         attributes: ["id", "name", "slug", "logoUrl"],
//       }),
//       Location.findByPk(c.locationId, { attributes: ["id", "name"] }),
//     ]);
//     return {
//       status: "approved" as const,
//       counter: { id: c.id, name: c.name },
//       tenant: tenant
//         ? {
//             id: tenant.id,
//             name: tenant.name,
//             slug: tenant.slug,
//             logoUrl: tenant.logoUrl ?? null,
//           }
//         : null,
//       location: loc ? { id: loc.id, name: (loc as any).name } : null,
//     };
//   }

//   // ---- who may place a counter where -----------------------------------------------

//   async allowedLocations(actor: Actor, tenantId: string) {
//     const locs = await Location.findAll({
//       where: { tenantId, status: "active" } as any,
//       attributes: ["id", "name"],
//       order: [["name", "ASC"]],
//     });
//     if (actor.role === "platform_admin" || actor.scopeLevel === "tenant") {
//       return locs.map((l) => ({ id: l.id, name: (l as any).name as string }));
//     }
//     const mine = new Set(actor.locationIds);
//     return locs
//       .filter((l) => mine.has(l.id))
//       .map((l) => ({ id: l.id, name: (l as any).name as string }));
//   }

//   // The company the actor is working on: their own, or (platform admin) the
//   // one they name.
//   resolveTenant(actor: Actor, tenantIdParam?: unknown): string {
//     if (actor.role === "platform_admin") {
//       const t = String(tenantIdParam ?? "");
//       if (!/^[0-9a-f-]{36}$/i.test(t))
//         throw new BadRequestError("tenantId is required");
//       return t;
//     }
//     if (!actor.tenantId) throw new ForbiddenError("No company on this account");
//     return actor.tenantId;
//   }

//   // ---- step 2a: the approver looks the code up --------------------------------------

//   private async findPending(code: unknown): Promise<CounterPairing | null> {
//     const norm = normalizeUserCode(code);
//     if (!norm) return null;
//     const p = await CounterPairing.findOne({
//       where: {
//         userCode: norm,
//         status: "pending",
//         expiresAt: { [Op.gt]: new Date() },
//       },
//     });
//     return p;
//   }

//   async lookup(
//     actor: Actor,
//     code: unknown,
//     tenantIdParam: unknown,
//     ip: string | null,
//   ) {
//     if (!canApproveRole(actor.role))
//       throw new ForbiddenError("You cannot activate computers");
//     const rl = await limiter.hit(`pair:lookup:${actor.id}`, 20, 600);
//     const rlIp = await limiter.hit(`pair:lookup:ip:${ip || "?"}`, 60, 600);
//     if (!rl.ok || !rlIp.ok) {
//       throw new CounterError(
//         429,
//         "RATE_LIMIT",
//         "Too many tries. Please wait a few minutes.",
//       );
//     }
//     const tenantId = this.resolveTenant(actor, tenantIdParam);
//     const p = await this.findPending(code);
//     if (!p)
//       throw new NotFoundError(
//         "This code is not valid or has expired. Ask for a new code on the computer.",
//       );

//     const locations = await this.allowedLocations(actor, tenantId);
//     const limits = await this.limitSummary(
//       tenantId,
//       locations.map((l) => l.id),
//     );
//     return {
//       computer: {
//         hostname: p.hostname,
//         os: p.osInfo,
//         appVersion: p.appVersion,
//         ip: p.ip,
//         requestedAt: p.createdAt,
//         expiresAt: p.expiresAt,
//         fingerprint: p.keyThumb.slice(0, 4).toUpperCase(),
//       },
//       // three numbers, one of them is on the computer's own screen
//       numberChoices: matchChoices(p.matchNumber),
//       locations,
//       limits,
//     };
//   }

//   async limitSummary(tenantId: string, locationIds: string[]) {
//     const policy = await counterSettings.policy(tenantId);
//     const rows = await Counter.findAll({
//       where: { tenantId, status: "active" },
//       attributes: ["locationId"],
//     });
//     const byLoc: Record<string, number> = {};
//     for (const r of rows) byLoc[r.locationId] = (byLoc[r.locationId] || 0) + 1;
//     const perBranch: Record<string, { used: number; limit: number | null }> =
//       {};
//     for (const id of locationIds)
//       perBranch[id] = { used: byLoc[id] || 0, limit: policy.maxPerBranch };
//     return {
//       unlimited: policy.maxPerBranch === null && policy.maxTotal === null,
//       isInternal: policy.isInternal,
//       total: { used: rows.length, limit: policy.maxTotal },
//       perBranch,
//     };
//   }

//   // ---- step 2b: approve ---------------------------------------------------------------

//   // Re-asks the approver's password (and 2-step code when they have one). A
//   // stolen, already-open web session must not be enough to add a computer.
//   async stepUp(
//     userId: string,
//     password: unknown,
//     code: unknown,
//   ): Promise<User> {
//     const rl = await limiter.hit(`pair:stepup:${userId}`, 8, 900);
//     if (!rl.ok)
//       throw new CounterError(
//         429,
//         "RATE_LIMIT",
//         "Too many wrong attempts. Please wait a few minutes.",
//       );
//     const user = await User.findByPk(userId);
//     if (!user || !user.isActive)
//       throw new UnauthorizedError("Your account is no longer active");
//     const pw = String(password ?? "");
//     if (!pw || !(await bcrypt.compare(pw, user.passwordHash))) {
//       throw new UnauthorizedError("Your password is not correct");
//     }
//     const role = await userRepository.findByIdWithRole(userId);
//     const roleName = (role as any)?.Role?.name as string;
//     if (
//       twoFactorService.isLinked(user) &&
//       twoFactorService.requiredFor(user, roleName)
//     ) {
//       const c = String(code ?? "").trim();
//       if (!c)
//         throw new BadRequestError(
//           "Enter the 6-digit code from your authenticator app",
//         );
//       await twoFactorService.checkCode(user, c);
//     }
//     await limiter.reset(`pair:stepup:${userId}`);
//     return user;
//   }

//   async approve(
//     actor: Actor,
//     body: {
//       code?: unknown;
//       selectedNumber?: unknown;
//       locationId?: unknown;
//       name?: unknown;
//       password?: unknown;
//       totp?: unknown;
//       replacesCounterId?: unknown;
//       tenantId?: unknown;
//     },
//     ip: string | null,
//   ) {
//     if (!canApproveRole(actor.role))
//       throw new ForbiddenError("You cannot activate computers");
//     const tenantId = this.resolveTenant(actor, body.tenantId);
//     const p = await this.findPending(body.code);
//     if (!p)
//       throw new NotFoundError(
//         "This code is not valid or has expired. Ask for a new code on the computer.",
//       );

//     // the number on the computer's screen must be picked
//     if (Number(body.selectedNumber) !== p.matchNumber) {
//       const wrong = p.wrongAttempts + 1;
//       if (wrong >= MAX_WRONG_MATCHES) {
//         await p.update({ wrongAttempts: wrong, status: "denied" });
//         throw new CounterError(
//           400,
//           "CODE_LOCKED",
//           "Too many wrong numbers. This code was cancelled. Ask for a new code on the computer.",
//         );
//       }
//       await p.update({ wrongAttempts: wrong });
//       throw new CounterError(
//         400,
//         "NUMBER_MISMATCH",
//         "That is not the number shown on the computer. Check the screen again. If you did not start this activation yourself, do NOT approve it.",
//       );
//     }

//     await this.stepUp(actor.id, body.password, body.totp);

//     const name = clean(body.name, 80);
//     if (!name)
//       throw new BadRequestError("Give the computer a name, like 'Counter 1'");
//     const locationId = String(body.locationId ?? "");
//     const counter = await this.createFromPairing({
//       pairingId: p.id,
//       tenantId,
//       locationId,
//       name,
//       actor,
//       via: actor.role === "platform_admin" ? "platform" : "code",
//       replacesCounterId: body.replacesCounterId
//         ? String(body.replacesCounterId)
//         : null,
//       ip,
//     });
//     return counter;
//   }

//   async deny(actor: Actor, code: unknown) {
//     if (!canApproveRole(actor.role))
//       throw new ForbiddenError("You cannot activate computers");
//     const p = await this.findPending(code);
//     if (!p) throw new NotFoundError("This code is not valid or has expired");
//     await p.update({ status: "denied" });
//     return { denied: true };
//   }

//   // ---- the one place a counter is created -----------------------------------------------

//   async createFromPairing(a: {
//     pairingId: string;
//     tenantId: string;
//     locationId: string;
//     name: string;
//     actor: Actor;
//     via: "code" | "signin" | "platform";
//     replacesCounterId: string | null;
//     ip: string | null;
//   }) {
//     // the branch must belong to the company AND to the actor's scope
//     const allowed = await this.allowedLocations(a.actor, a.tenantId);
//     const loc = allowed.find((l) => l.id === a.locationId);
//     if (!loc)
//       throw new ForbiddenError("You cannot place a computer in that branch");
//     const tenant = await Tenant.findByPk(a.tenantId, {
//       attributes: ["id", "name", "status"],
//     });
//     if (!tenant || tenant.status !== "active")
//       throw new ForbiddenError("This company is not active");

//     let replaced: Counter | null = null;
//     if (a.replacesCounterId) {
//       replaced = await Counter.findOne({
//         where: {
//           id: a.replacesCounterId,
//           tenantId: a.tenantId,
//           status: "active",
//         },
//       });
//       if (!replaced)
//         throw new NotFoundError(
//           "The computer you want to replace was not found",
//         );
//       const mine = await this.allowedLocations(a.actor, a.tenantId);
//       if (!mine.some((l) => l.id === replaced!.locationId)) {
//         throw new ForbiddenError(
//           "You cannot replace a computer of another branch",
//         );
//       }
//     }

//     const t: Transaction = await sequelize.transaction();
//     let created: Counter;
//     try {
//       // one row lock per company: two approvals cannot both take the last slot
//       await Tenant.findByPk(a.tenantId, {
//         transaction: t,
//         lock: t.LOCK.UPDATE,
//         attributes: ["id"],
//       });

//       const p = await CounterPairing.findOne({
//         where: { id: a.pairingId },
//         transaction: t,
//         lock: t.LOCK.UPDATE,
//       });
//       if (!p || p.status !== "pending" || p.expiresAt.getTime() <= Date.now()) {
//         throw new NotFoundError(
//           "This code is not valid or has expired. Ask for a new code on the computer.",
//         );
//       }

//       const policy = await counterSettings.policy(a.tenantId);
//       const activeAll = await Counter.findAll({
//         where: { tenantId: a.tenantId, status: "active" },
//         attributes: ["id", "locationId"],
//         transaction: t,
//       });
//       let total = activeAll.length;
//       let inBranch = activeAll.filter(
//         (c) => c.locationId === a.locationId,
//       ).length;
//       if (replaced) {
//         total -= 1;
//         if (replaced.locationId === a.locationId) inBranch -= 1;
//       }
//       if (policy.maxTotal !== null && total + 1 > policy.maxTotal) {
//         throw new CounterError(
//           409,
//           "LIMIT_TOTAL",
//           `Your plan allows ${policy.maxTotal} registered computers and all are in use. Remove an old computer or upgrade the plan.`,
//           { limit: policy.maxTotal, used: total },
//         );
//       }
//       if (policy.maxPerBranch !== null && inBranch + 1 > policy.maxPerBranch) {
//         throw new CounterError(
//           409,
//           "LIMIT_BRANCH",
//           `${loc.name} already has ${inBranch} of ${policy.maxPerBranch} allowed computers. Remove one or upgrade the plan.`,
//           { limit: policy.maxPerBranch, used: inBranch },
//         );
//       }

//       if (replaced) {
//         await replaced.update(
//           {
//             status: "revoked",
//             revokedAt: new Date(),
//             revokedBy: a.actor.id,
//             revokedReason: "replaced",
//             updatedAt: new Date(),
//           },
//           { transaction: t },
//         );
//       }

//       created = await Counter.create(
//         {
//           id: randomUUID(),
//           tenantId: a.tenantId,
//           locationId: a.locationId,
//           name: a.name,
//           publicKey: p.publicKey,
//           keyThumb: p.keyThumb,
//           status: "active",
//           hostname: p.hostname,
//           osInfo: p.osInfo,
//           appVersion: p.appVersion,
//           lastIp: p.ip,
//           lastSeenAt: null,
//           createdBy: a.actor.id,
//           approvedVia: a.via,
//           replacedCounterId: replaced ? replaced.id : null,
//           revokedAt: null,
//           revokedBy: null,
//           revokedReason: null,
//         } as any,
//         { transaction: t },
//       );
//       await p.update(
//         {
//           status: "approved",
//           counterId: created.id,
//           approvedBy: a.actor.id,
//           approvedAt: new Date(),
//         },
//         { transaction: t },
//       );
//       await t.commit();
//     } catch (err) {
//       await t.rollback().catch(() => undefined);
//       throw err;
//     }

//     if (replaced) {
//       counterGuard.dropCache(replaced.id);
//       await counterGuard.endSessionsOf(replaced.id, a.actor.id);
//     }
//     await auditLogService.log({
//       tenantId: a.tenantId,
//       locationId: a.locationId,
//       actorId: a.actor.id,
//       actorName: a.actor.name ?? null,
//       actorRole: a.actor.role,
//       action: "create",
//       entityType: "counter",
//       entityId: created.id,
//       summary: `Activated computer "${a.name}" for ${loc.name}${replaced ? ` (replacing "${replaced.name}")` : ""}`,
//       meta: {
//         via: a.via,
//         hostname: created.hostname,
//         replaced: replaced?.id ?? null,
//       },
//       ipAddress: a.ip,
//     });
//     return {
//       id: created.id,
//       name: created.name,
//       status: created.status,
//       locationId: created.locationId,
//       locationName: loc.name,
//       replaced: replaced ? { id: replaced.id, name: replaced.name } : null,
//     };
//   }

//   // ---- B) sign in on the computer itself -----------------------------------------------

//   private signTicket(user: User, pairingId: string): string {
//     return jwt.sign(
//       {
//         sub: user.id,
//         tv: user.tokenVersion ?? 0,
//         p: "counter-activate",
//         pid: pairingId,
//       },
//       process.env.JWT_SECRET as string,
//       { expiresIn: TICKET_TTL_SEC },
//     );
//   }

//   private async pendingByDeviceCode(
//     deviceCode: unknown,
//   ): Promise<CounterPairing> {
//     const code = String(deviceCode ?? "");
//     if (code.length < 20 || code.length > 100)
//       throw new BadRequestError("This activation has expired. Start again.");
//     const p = await CounterPairing.findOne({
//       where: { deviceCodeHash: hashDeviceCode(code), status: "pending" },
//     });
//     if (!p || p.expiresAt.getTime() <= Date.now()) {
//       throw new BadRequestError("This activation has expired. Start again.");
//     }
//     return p;
//   }

//   private async ticketResult(userId: string, pairing: CounterPairing) {
//     const full = await userRepository.findByIdWithRole(userId);
//     if (!full || !full.isActive)
//       throw new UnauthorizedError("Invalid Login ID or password");
//     const role = (full as any).Role;
//     if (role.name === "platform_admin" || !canApproveRole(role.name)) {
//       throw new ForbiddenError(
//         "Only an owner or a store manager can activate a computer.",
//       );
//     }
//     const locIds =
//       role.scopeLevel === "location"
//         ? await userRepository.getLocationIds(userId)
//         : [];
//     const actor: Actor = {
//       id: userId,
//       tenantId: full.tenantId,
//       role: role.name,
//       scopeLevel: role.scopeLevel,
//       locationIds: locIds,
//       name: full.name,
//     };
//     const locations = await this.allowedLocations(
//       actor,
//       full.tenantId as string,
//     );
//     if (locations.length === 0)
//       throw new ForbiddenError("No branch is available for your account.");
//     return {
//       ticket: this.signTicket(full, pairing.id),
//       expiresIn: TICKET_TTL_SEC,
//       person: { id: full.id, name: full.name },
//       locations,
//       limits: await this.limitSummary(
//         full.tenantId as string,
//         locations.map((l) => l.id),
//       ),
//     };
//   }

//   async signin(
//     body: {
//       deviceCode?: unknown;
//       username?: unknown;
//       password?: unknown;
//       tenant?: unknown;
//     },
//     ip: string | null,
//     ua: string | null,
//   ) {
//     const rl = await limiter.hit(`pair:signin:${ip || "?"}`, 15, 600);
//     if (!rl.ok)
//       throw new CounterError(
//         429,
//         "RATE_LIMIT",
//         "Too many attempts. Please wait a few minutes.",
//       );
//     const pairing = await this.pendingByDeviceCode(body.deviceCode);
//     const result: any = await runWithCounter({ activationOnly: true }, () =>
//       authService.login(
//         String(body.username ?? ""),
//         String(body.password ?? ""),
//         ip,
//         ua,
//         {
//           tenant: body.tenant ? String(body.tenant) : undefined,
//           twoFactorCapable: true,
//         },
//       ),
//     );
//     if (result.twoFactorSetupRequired) {
//       throw new ForbiddenError(
//         "Set up two-step verification on the website first, then activate this computer.",
//       );
//     }
//     if (result.twoFactorRequired) {
//       return {
//         twoFactorRequired: true as const,
//         challengeToken: result.challengeToken as string,
//       };
//     }
//     return {
//       twoFactorRequired: false as const,
//       ...(await this.ticketResult(result.user.id, pairing)),
//     };
//   }

//   async signinVerify(
//     body: { deviceCode?: unknown; challengeToken?: unknown; code?: unknown },
//     ip: string | null,
//   ) {
//     const rl = await limiter.hit(`pair:signin2:${ip || "?"}`, 15, 600);
//     if (!rl.ok)
//       throw new CounterError(
//         429,
//         "RATE_LIMIT",
//         "Too many attempts. Please wait a few minutes.",
//       );
//     const pairing = await this.pendingByDeviceCode(body.deviceCode);
//     const user = await twoFactorService.userFromToken(
//       String(body.challengeToken ?? ""),
//       "challenge",
//     );
//     const full = await userRepository.findByIdWithRole(user.id);
//     const roleName = (full as any)?.Role?.name as string;
//     if (
//       !twoFactorService.requiredFor(user, roleName) ||
//       !twoFactorService.isLinked(user)
//     ) {
//       throw new UnauthorizedError(
//         "This step has expired. Please sign in again.",
//       );
//     }
//     await twoFactorService.checkCode(user, String(body.code ?? ""));
//     return this.ticketResult(user.id, pairing);
//   }

//   async complete(
//     body: {
//       deviceCode?: unknown;
//       ticket?: unknown;
//       locationId?: unknown;
//       name?: unknown;
//       replacesCounterId?: unknown;
//     },
//     ip: string | null,
//   ) {
//     const pairing = await this.pendingByDeviceCode(body.deviceCode);
//     let payload: any;
//     try {
//       payload = jwt.verify(
//         String(body.ticket ?? ""),
//         process.env.JWT_SECRET as string,
//       );
//     } catch {
//       throw new UnauthorizedError(
//         "This step has expired. Please sign in again.",
//       );
//     }
//     if (payload?.p !== "counter-activate" || payload?.pid !== pairing.id) {
//       throw new UnauthorizedError(
//         "This step has expired. Please sign in again.",
//       );
//     }
//     const full = await userRepository.findByIdWithRole(String(payload.sub));
//     if (
//       !full ||
//       !full.isActive ||
//       (payload.tv ?? 0) !== (full.tokenVersion ?? 0)
//     ) {
//       throw new UnauthorizedError("Please sign in again.");
//     }
//     const role = (full as any).Role;
//     if (role.name === "platform_admin" || !canApproveRole(role.name)) {
//       throw new ForbiddenError(
//         "Only an owner or a store manager can activate a computer.",
//       );
//     }
//     const locIds =
//       role.scopeLevel === "location"
//         ? await userRepository.getLocationIds(full.id)
//         : [];
//     const actor: Actor = {
//       id: full.id,
//       tenantId: full.tenantId,
//       role: role.name,
//       scopeLevel: role.scopeLevel,
//       locationIds: locIds,
//       name: full.name,
//     };
//     const name = clean(body.name, 80);
//     if (!name)
//       throw new BadRequestError("Give the computer a name, like 'Counter 1'");
//     return this.createFromPairing({
//       pairingId: pairing.id,
//       tenantId: full.tenantId as string,
//       locationId: String(body.locationId ?? ""),
//       name,
//       actor,
//       via: "signin",
//       replacesCounterId: body.replacesCounterId
//         ? String(body.replacesCounterId)
//         : null,
//       ip,
//     });
//   }

//   // housekeeping: forget old pairing rows
//   async purgeOld(): Promise<number> {
//     const cutoff = new Date(Date.now() - 24 * 3600_000);
//     return CounterPairing.destroy({
//       where: { expiresAt: { [Op.lt]: cutoff } },
//     });
//   }
// }

// export default new CounterPairingService();

// src/services/counterPairing.service.ts
//
// Activating a computer as a counter. Two ways, one result:
//
//  A) code / QR (normal)
//     1. the desktop app calls start()   -> shows a QR + typed code + a number
//     2. the approver (on the web) calls lookup(), sees WHICH computer it is,
//        picks the matching number, re-enters their password (+ 2-step code)
//     3. approve() creates the counter; the app's poll() collects it
//
//  B) "sign in to activate" (no phone/web needed)
//     the manager types their own Login ID + password (+ 2-step code) on the
//     computer itself -> a short-lived ticket -> complete() creates the counter.
//
// Both end in createFromPairing(): ONE place that checks the branch, the limit
// (under a lock, so two approvals cannot both take the last slot), records it
// in the audit log and ends the sessions of a replaced computer.
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Op, Transaction } from "sequelize";
import sequelize from "../db/models/sequelize";
import Counter from "../db/models/counter";
import CounterPairing from "../db/models/counterPairing";
import Location from "../db/models/location";
import Tenant from "../db/models/tenant";
import User from "../db/models/user";
import counterSettings from "./counterSettings.service";
import counterGuard from "./counterGuard.service";
import auditLogService from "./auditLog.service";
import twoFactorService from "./twoFactor.service";
import authService from "./auth.service";
import { userRepository } from "../repositories/user.repository";
import { roleCanUseRoute } from "../constants/roles.registry";
import { CounterError } from "../utils/counterError";
import { runWithCounter } from "../utils/counterContext";
import * as limiter from "../utils/counterLimiter";
import {
  formatUserCode,
  genDeviceCode,
  genMatchNumber,
  genUserCode,
  hashDeviceCode,
  matchChoices,
  normalizeUserCode,
  parsePublicKey,
} from "../utils/counterCrypto";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from "../utils/errors/app.error";

export const PAIRING_TTL_SEC = 600; // the code lives 10 minutes
const APPROVED_PICKUP_SEC = 600; // an approved activation can be collected for 10 min
// Only 3 numbers are shown, so many tries would let anyone who somehow had the
// code simply try all three. One slip is forgiven; the second cancels the code
// (the computer then shows a fresh one).
const MAX_WRONG_MATCHES = 2;
const TICKET_TTL_SEC = 300;

export interface Actor {
  id: string;
  tenantId: string | null;
  role: string;
  scopeLevel: string;
  locationIds: string[];
  name?: string | null;
}

function clean(v: unknown, max: number): string | null {
  const s = String(v ?? "")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return s ? s.slice(0, max) : null;
}

function publicBase(): string {
  const explicit = process.env.APP_PUBLIC_URL;
  if (explicit) return explicit.replace(/\/+$/, "");
  const origins = (process.env.CORS_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const https = origins.find((o) => o.startsWith("https://"));
  return (https || origins[0] || "https://pos.gameonplay.in").replace(
    /\/+$/,
    "",
  );
}

function canApproveRole(role: string): boolean {
  return (
    role === "platform_admin" ||
    roleCanUseRoute(role, ["tenant_super_admin", "location_admin"], "POST")
  );
}

class CounterPairingService {
  // ---- step 1: the computer asks for a code ---------------------------------

  async start(
    input: {
      publicKey?: unknown;
      hostname?: unknown;
      osInfo?: unknown;
      appVersion?: unknown;
    },
    ip: string | null,
  ) {
    const rl = await limiter.hit(`pair:start:${ip || "?"}`, 12, 3600);
    if (!rl.ok) {
      throw new CounterError(
        429,
        "RATE_LIMIT",
        "Too many activation requests from this network. Please try again in a while.",
      );
    }
    const key = parsePublicKey(input.publicKey);
    if (!key) throw new BadRequestError("The computer's key is not valid");
    const known = await Counter.findOne({
      where: { keyThumb: key.thumb },
      attributes: ["id", "status"],
    });
    if (known) {
      // A removed computer's key stays dead for good (a copied key can never come
      // back). The app makes a brand-new key when it is told it was removed.
      throw new CounterError(
        409,
        known.status === "active" ? "ALREADY_REGISTERED" : "KEY_RETIRED",
        known.status === "active"
          ? "This computer is already registered"
          : "This computer was removed. The app will create a new identity - restart it and activate again.",
      );
    }

    // an unused code from an earlier try of the SAME computer is replaced
    await CounterPairing.update(
      { status: "expired" },
      { where: { keyThumb: key.thumb, status: "pending" } },
    );

    const deviceCode = genDeviceCode();
    const matchNumber = genMatchNumber();
    let userCode = "";
    for (let i = 0; i < 8; i++) {
      const c = genUserCode();
      const clash = await CounterPairing.count({
        where: {
          userCode: c,
          status: "pending",
          expiresAt: { [Op.gt]: new Date() },
        },
      });
      if (!clash) {
        userCode = c;
        break;
      }
    }
    if (!userCode)
      throw new CounterError(
        503,
        "TRY_AGAIN",
        "Could not make a code. Please try again.",
      );

    const expiresAt = new Date(Date.now() + PAIRING_TTL_SEC * 1000);
    await CounterPairing.create({
      id: randomUUID(),
      deviceCodeHash: hashDeviceCode(deviceCode),
      userCode,
      publicKey: key.pem,
      keyThumb: key.thumb,
      matchNumber,
      hostname: clean(input.hostname, 120),
      osInfo: clean(input.osInfo, 120),
      appVersion: clean(input.appVersion, 30),
      ip: ip ? ip.slice(0, 64) : null,
      status: "pending",
      wrongAttempts: 0,
      expiresAt,
      counterId: null,
      approvedBy: null,
      approvedAt: null,
    });

    const shown = formatUserCode(userCode);
    return {
      deviceCode,
      userCode: shown,
      matchNumber,
      verificationUri: `${publicBase()}/activate`,
      verificationUriComplete: `${publicBase()}/activate?code=${shown}`,
      expiresIn: PAIRING_TTL_SEC,
      interval: 5,
    };
  }

  // ---- step 3: the computer collects the result --------------------------------

  async poll(deviceCode: unknown, ip: string | null) {
    const code = String(deviceCode ?? "");
    if (code.length < 20 || code.length > 100) {
      return { status: "invalid" as const };
    }
    const hash = hashDeviceCode(code);
    const rl = await limiter.hit(`pair:poll:${hash.slice(0, 16)}`, 60, 60);
    if (!rl.ok) {
      throw new CounterError(
        429,
        "SLOW_DOWN",
        "Please wait a few seconds between checks.",
        { retryAfterSec: rl.retryAfterSec },
      );
    }
    void ip;
    const p = await CounterPairing.findOne({ where: { deviceCodeHash: hash } });
    if (!p) return { status: "invalid" as const };
    const now = Date.now();
    if (p.status === "pending") {
      if (p.expiresAt.getTime() <= now) {
        await p.update({ status: "expired" });
        return { status: "expired" as const };
      }
      return { status: "pending" as const };
    }
    if (p.status === "denied") return { status: "denied" as const };
    if (p.status === "expired") return { status: "expired" as const };
    // approved
    if (
      !p.counterId ||
      !p.approvedAt ||
      now - p.approvedAt.getTime() > APPROVED_PICKUP_SEC * 1000
    ) {
      return { status: "expired" as const };
    }
    const c = await Counter.findByPk(p.counterId);
    if (!c || c.status !== "active") return { status: "denied" as const };
    const [tenant, loc] = await Promise.all([
      Tenant.findByPk(c.tenantId, {
        attributes: ["id", "name", "slug", "logoUrl"],
      }),
      Location.findByPk(c.locationId, { attributes: ["id", "name"] }),
    ]);
    return {
      status: "approved" as const,
      counter: { id: c.id, name: c.name },
      tenant: tenant
        ? {
            id: tenant.id,
            name: tenant.name,
            slug: tenant.slug,
            logoUrl: tenant.logoUrl ?? null,
          }
        : null,
      location: loc ? { id: loc.id, name: (loc as any).name } : null,
    };
  }

  // ---- the computer asks "who am I now?" ---------------------------------------------

  // The desktop app calls this every little while (signed by the computer
  // itself). It lets a rename or a move done on the website reach the counter
  // screen, and lets a computer that was removed find out within seconds
  // instead of at its next sign-in.
  async selfInfo(counterId: string) {
    const c = await Counter.findByPk(counterId);
    if (!c || c.status !== "active") {
      throw new CounterError(
        401,
        "COUNTER_REVOKED",
        "This computer was removed from your account. It must be activated again before it can be used.",
      );
    }
    const [tenant, loc] = await Promise.all([
      Tenant.findByPk(c.tenantId, {
        attributes: ["id", "name", "slug", "logoUrl"],
      }),
      Location.findByPk(c.locationId, { attributes: ["id", "name"] }),
    ]);
    return {
      counter: { id: c.id, name: c.name },
      tenant: tenant
        ? {
            id: tenant.id,
            name: tenant.name,
            slug: tenant.slug,
            logoUrl: tenant.logoUrl ?? null,
          }
        : null,
      location: loc ? { id: loc.id, name: (loc as any).name } : null,
    };
  }

  // ---- who may place a counter where -----------------------------------------------

  async allowedLocations(actor: Actor, tenantId: string) {
    const locs = await Location.findAll({
      where: { tenantId, status: "active" } as any,
      attributes: ["id", "name"],
      order: [["name", "ASC"]],
    });
    if (actor.role === "platform_admin" || actor.scopeLevel === "tenant") {
      return locs.map((l) => ({ id: l.id, name: (l as any).name as string }));
    }
    const mine = new Set(actor.locationIds);
    return locs
      .filter((l) => mine.has(l.id))
      .map((l) => ({ id: l.id, name: (l as any).name as string }));
  }

  // The company the actor is working on: their own, or (platform admin) the
  // one they name.
  resolveTenant(actor: Actor, tenantIdParam?: unknown): string {
    if (actor.role === "platform_admin") {
      const t = String(tenantIdParam ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(t))
        throw new BadRequestError("tenantId is required");
      return t;
    }
    if (!actor.tenantId) throw new ForbiddenError("No company on this account");
    return actor.tenantId;
  }

  // ---- step 2a: the approver looks the code up --------------------------------------

  private async findPending(code: unknown): Promise<CounterPairing | null> {
    const norm = normalizeUserCode(code);
    if (!norm) return null;
    const p = await CounterPairing.findOne({
      where: {
        userCode: norm,
        status: "pending",
        expiresAt: { [Op.gt]: new Date() },
      },
    });
    return p;
  }

  async lookup(
    actor: Actor,
    code: unknown,
    tenantIdParam: unknown,
    ip: string | null,
  ) {
    if (!canApproveRole(actor.role))
      throw new ForbiddenError("You cannot activate computers");
    const rl = await limiter.hit(`pair:lookup:${actor.id}`, 20, 600);
    const rlIp = await limiter.hit(`pair:lookup:ip:${ip || "?"}`, 60, 600);
    if (!rl.ok || !rlIp.ok) {
      throw new CounterError(
        429,
        "RATE_LIMIT",
        "Too many tries. Please wait a few minutes.",
      );
    }
    const tenantId = this.resolveTenant(actor, tenantIdParam);
    const p = await this.findPending(code);
    if (!p)
      throw new NotFoundError(
        "This code is not valid or has expired. Ask for a new code on the computer.",
      );

    const locations = await this.allowedLocations(actor, tenantId);
    const limits = await this.limitSummary(
      tenantId,
      locations.map((l) => l.id),
    );
    return {
      computer: {
        hostname: p.hostname,
        os: p.osInfo,
        appVersion: p.appVersion,
        ip: p.ip,
        requestedAt: p.createdAt,
        expiresAt: p.expiresAt,
        fingerprint: p.keyThumb.slice(0, 4).toUpperCase(),
      },
      // three numbers, one of them is on the computer's own screen
      numberChoices: matchChoices(p.matchNumber),
      locations,
      limits,
    };
  }

  async limitSummary(tenantId: string, locationIds: string[]) {
    const policy = await counterSettings.policy(tenantId);
    const rows = await Counter.findAll({
      where: { tenantId, status: "active" },
      attributes: ["locationId"],
    });
    const byLoc: Record<string, number> = {};
    for (const r of rows) byLoc[r.locationId] = (byLoc[r.locationId] || 0) + 1;
    const perBranch: Record<string, { used: number; limit: number | null }> =
      {};
    for (const id of locationIds)
      perBranch[id] = { used: byLoc[id] || 0, limit: policy.maxPerBranch };
    return {
      unlimited: policy.maxPerBranch === null && policy.maxTotal === null,
      isInternal: policy.isInternal,
      total: { used: rows.length, limit: policy.maxTotal },
      perBranch,
    };
  }

  // ---- step 2b: approve ---------------------------------------------------------------

  // Re-asks the approver's password (and 2-step code when they have one). A
  // stolen, already-open web session must not be enough to add a computer.
  async stepUp(
    userId: string,
    password: unknown,
    code: unknown,
  ): Promise<User> {
    const rl = await limiter.hit(`pair:stepup:${userId}`, 8, 900);
    if (!rl.ok)
      throw new CounterError(
        429,
        "RATE_LIMIT",
        "Too many wrong attempts. Please wait a few minutes.",
      );
    const user = await User.findByPk(userId);
    if (!user || !user.isActive)
      throw new UnauthorizedError("Your account is no longer active");
    const pw = String(password ?? "");
    if (!pw || !(await bcrypt.compare(pw, user.passwordHash))) {
      throw new UnauthorizedError("Your password is not correct");
    }
    const role = await userRepository.findByIdWithRole(userId);
    const roleName = (role as any)?.Role?.name as string;
    if (
      twoFactorService.isLinked(user) &&
      twoFactorService.requiredFor(user, roleName)
    ) {
      const c = String(code ?? "").trim();
      if (!c)
        throw new BadRequestError(
          "Enter the 6-digit code from your authenticator app",
        );
      await twoFactorService.checkCode(user, c);
    }
    await limiter.reset(`pair:stepup:${userId}`);
    return user;
  }

  async approve(
    actor: Actor,
    body: {
      code?: unknown;
      selectedNumber?: unknown;
      locationId?: unknown;
      name?: unknown;
      password?: unknown;
      totp?: unknown;
      replacesCounterId?: unknown;
      tenantId?: unknown;
    },
    ip: string | null,
  ) {
    if (!canApproveRole(actor.role))
      throw new ForbiddenError("You cannot activate computers");
    const tenantId = this.resolveTenant(actor, body.tenantId);
    const p = await this.findPending(body.code);
    if (!p)
      throw new NotFoundError(
        "This code is not valid or has expired. Ask for a new code on the computer.",
      );

    // the number on the computer's screen must be picked
    if (Number(body.selectedNumber) !== p.matchNumber) {
      const wrong = p.wrongAttempts + 1;
      if (wrong >= MAX_WRONG_MATCHES) {
        await p.update({ wrongAttempts: wrong, status: "denied" });
        throw new CounterError(
          400,
          "CODE_LOCKED",
          "Too many wrong numbers. This code was cancelled. Ask for a new code on the computer.",
        );
      }
      await p.update({ wrongAttempts: wrong });
      throw new CounterError(
        400,
        "NUMBER_MISMATCH",
        "That is not the number shown on the computer. Check the screen again. If you did not start this activation yourself, do NOT approve it.",
      );
    }

    await this.stepUp(actor.id, body.password, body.totp);

    const name = clean(body.name, 80);
    if (!name)
      throw new BadRequestError("Give the computer a name, like 'Counter 1'");
    const locationId = String(body.locationId ?? "");
    const counter = await this.createFromPairing({
      pairingId: p.id,
      tenantId,
      locationId,
      name,
      actor,
      via: actor.role === "platform_admin" ? "platform" : "code",
      replacesCounterId: body.replacesCounterId
        ? String(body.replacesCounterId)
        : null,
      ip,
    });
    return counter;
  }

  async deny(actor: Actor, code: unknown) {
    if (!canApproveRole(actor.role))
      throw new ForbiddenError("You cannot activate computers");
    const p = await this.findPending(code);
    if (!p) throw new NotFoundError("This code is not valid or has expired");
    await p.update({ status: "denied" });
    return { denied: true };
  }

  // ---- the one place a counter is created -----------------------------------------------

  async createFromPairing(a: {
    pairingId: string;
    tenantId: string;
    locationId: string;
    name: string;
    actor: Actor;
    via: "code" | "signin" | "platform";
    replacesCounterId: string | null;
    ip: string | null;
  }) {
    // the branch must belong to the company AND to the actor's scope
    const allowed = await this.allowedLocations(a.actor, a.tenantId);
    const loc = allowed.find((l) => l.id === a.locationId);
    if (!loc)
      throw new ForbiddenError("You cannot place a computer in that branch");
    const tenant = await Tenant.findByPk(a.tenantId, {
      attributes: ["id", "name", "status"],
    });
    if (!tenant || tenant.status !== "active")
      throw new ForbiddenError("This company is not active");

    let replaced: Counter | null = null;
    if (a.replacesCounterId) {
      replaced = await Counter.findOne({
        where: {
          id: a.replacesCounterId,
          tenantId: a.tenantId,
          status: "active",
        },
      });
      if (!replaced)
        throw new NotFoundError(
          "The computer you want to replace was not found",
        );
      const mine = await this.allowedLocations(a.actor, a.tenantId);
      if (!mine.some((l) => l.id === replaced!.locationId)) {
        throw new ForbiddenError(
          "You cannot replace a computer of another branch",
        );
      }
    }

    const t: Transaction = await sequelize.transaction();
    let created: Counter;
    try {
      // one row lock per company: two approvals cannot both take the last slot
      await Tenant.findByPk(a.tenantId, {
        transaction: t,
        lock: t.LOCK.UPDATE,
        attributes: ["id"],
      });

      const p = await CounterPairing.findOne({
        where: { id: a.pairingId },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!p || p.status !== "pending" || p.expiresAt.getTime() <= Date.now()) {
        throw new NotFoundError(
          "This code is not valid or has expired. Ask for a new code on the computer.",
        );
      }

      const policy = await counterSettings.policy(a.tenantId);
      const activeAll = await Counter.findAll({
        where: { tenantId: a.tenantId, status: "active" },
        attributes: ["id", "locationId"],
        transaction: t,
      });
      let total = activeAll.length;
      let inBranch = activeAll.filter(
        (c) => c.locationId === a.locationId,
      ).length;
      if (replaced) {
        total -= 1;
        if (replaced.locationId === a.locationId) inBranch -= 1;
      }
      if (policy.maxTotal !== null && total + 1 > policy.maxTotal) {
        throw new CounterError(
          409,
          "LIMIT_TOTAL",
          `Your plan allows ${policy.maxTotal} registered computers and all are in use. Remove an old computer or upgrade the plan.`,
          { limit: policy.maxTotal, used: total },
        );
      }
      if (policy.maxPerBranch !== null && inBranch + 1 > policy.maxPerBranch) {
        throw new CounterError(
          409,
          "LIMIT_BRANCH",
          `${loc.name} already has ${inBranch} of ${policy.maxPerBranch} allowed computers. Remove one or upgrade the plan.`,
          { limit: policy.maxPerBranch, used: inBranch },
        );
      }

      if (replaced) {
        await replaced.update(
          {
            status: "revoked",
            revokedAt: new Date(),
            revokedBy: a.actor.id,
            revokedReason: "replaced",
            updatedAt: new Date(),
          },
          { transaction: t },
        );
      }

      created = await Counter.create(
        {
          id: randomUUID(),
          tenantId: a.tenantId,
          locationId: a.locationId,
          name: a.name,
          publicKey: p.publicKey,
          keyThumb: p.keyThumb,
          status: "active",
          hostname: p.hostname,
          osInfo: p.osInfo,
          appVersion: p.appVersion,
          lastIp: p.ip,
          lastSeenAt: null,
          createdBy: a.actor.id,
          approvedVia: a.via,
          replacedCounterId: replaced ? replaced.id : null,
          revokedAt: null,
          revokedBy: null,
          revokedReason: null,
        } as any,
        { transaction: t },
      );
      await p.update(
        {
          status: "approved",
          counterId: created.id,
          approvedBy: a.actor.id,
          approvedAt: new Date(),
        },
        { transaction: t },
      );
      await t.commit();
    } catch (err) {
      await t.rollback().catch(() => undefined);
      throw err;
    }

    if (replaced) {
      counterGuard.dropCache(replaced.id);
      await counterGuard.endSessionsOf(replaced.id, a.actor.id);
    }
    await auditLogService.log({
      tenantId: a.tenantId,
      locationId: a.locationId,
      actorId: a.actor.id,
      actorName: a.actor.name ?? null,
      actorRole: a.actor.role,
      action: "create",
      entityType: "counter",
      entityId: created.id,
      summary: `Activated computer "${a.name}" for ${loc.name}${replaced ? ` (replacing "${replaced.name}")` : ""}`,
      meta: {
        via: a.via,
        hostname: created.hostname,
        replaced: replaced?.id ?? null,
      },
      ipAddress: a.ip,
    });
    return {
      id: created.id,
      name: created.name,
      status: created.status,
      locationId: created.locationId,
      locationName: loc.name,
      replaced: replaced ? { id: replaced.id, name: replaced.name } : null,
    };
  }

  // ---- B) sign in on the computer itself -----------------------------------------------

  private signTicket(user: User, pairingId: string): string {
    return jwt.sign(
      {
        sub: user.id,
        tv: user.tokenVersion ?? 0,
        p: "counter-activate",
        pid: pairingId,
      },
      process.env.JWT_SECRET as string,
      { expiresIn: TICKET_TTL_SEC },
    );
  }

  private async pendingByDeviceCode(
    deviceCode: unknown,
  ): Promise<CounterPairing> {
    const code = String(deviceCode ?? "");
    if (code.length < 20 || code.length > 100)
      throw new BadRequestError("This activation has expired. Start again.");
    const p = await CounterPairing.findOne({
      where: { deviceCodeHash: hashDeviceCode(code), status: "pending" },
    });
    if (!p || p.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestError("This activation has expired. Start again.");
    }
    return p;
  }

  private async ticketResult(userId: string, pairing: CounterPairing) {
    const full = await userRepository.findByIdWithRole(userId);
    if (!full || !full.isActive)
      throw new UnauthorizedError("Invalid Login ID or password");
    const role = (full as any).Role;
    if (role.name === "platform_admin" || !canApproveRole(role.name)) {
      throw new ForbiddenError(
        "Only an owner or a store manager can activate a computer.",
      );
    }
    const locIds =
      role.scopeLevel === "location"
        ? await userRepository.getLocationIds(userId)
        : [];
    const actor: Actor = {
      id: userId,
      tenantId: full.tenantId,
      role: role.name,
      scopeLevel: role.scopeLevel,
      locationIds: locIds,
      name: full.name,
    };
    const locations = await this.allowedLocations(
      actor,
      full.tenantId as string,
    );
    if (locations.length === 0)
      throw new ForbiddenError("No branch is available for your account.");
    return {
      ticket: this.signTicket(full, pairing.id),
      expiresIn: TICKET_TTL_SEC,
      person: { id: full.id, name: full.name },
      locations,
      limits: await this.limitSummary(
        full.tenantId as string,
        locations.map((l) => l.id),
      ),
    };
  }

  async signin(
    body: {
      deviceCode?: unknown;
      username?: unknown;
      password?: unknown;
      tenant?: unknown;
    },
    ip: string | null,
    ua: string | null,
  ) {
    const rl = await limiter.hit(`pair:signin:${ip || "?"}`, 15, 600);
    if (!rl.ok)
      throw new CounterError(
        429,
        "RATE_LIMIT",
        "Too many attempts. Please wait a few minutes.",
      );
    const pairing = await this.pendingByDeviceCode(body.deviceCode);
    const result: any = await runWithCounter({ activationOnly: true }, () =>
      authService.login(
        String(body.username ?? ""),
        String(body.password ?? ""),
        ip,
        ua,
        {
          tenant: body.tenant ? String(body.tenant) : undefined,
          twoFactorCapable: true,
        },
      ),
    );
    if (result.twoFactorSetupRequired) {
      throw new ForbiddenError(
        "Set up two-step verification on the website first, then activate this computer.",
      );
    }
    if (result.twoFactorRequired) {
      return {
        twoFactorRequired: true as const,
        challengeToken: result.challengeToken as string,
      };
    }
    return {
      twoFactorRequired: false as const,
      ...(await this.ticketResult(result.user.id, pairing)),
    };
  }

  async signinVerify(
    body: { deviceCode?: unknown; challengeToken?: unknown; code?: unknown },
    ip: string | null,
  ) {
    const rl = await limiter.hit(`pair:signin2:${ip || "?"}`, 15, 600);
    if (!rl.ok)
      throw new CounterError(
        429,
        "RATE_LIMIT",
        "Too many attempts. Please wait a few minutes.",
      );
    const pairing = await this.pendingByDeviceCode(body.deviceCode);
    const user = await twoFactorService.userFromToken(
      String(body.challengeToken ?? ""),
      "challenge",
    );
    const full = await userRepository.findByIdWithRole(user.id);
    const roleName = (full as any)?.Role?.name as string;
    if (
      !twoFactorService.requiredFor(user, roleName) ||
      !twoFactorService.isLinked(user)
    ) {
      throw new UnauthorizedError(
        "This step has expired. Please sign in again.",
      );
    }
    await twoFactorService.checkCode(user, String(body.code ?? ""));
    return this.ticketResult(user.id, pairing);
  }

  async complete(
    body: {
      deviceCode?: unknown;
      ticket?: unknown;
      locationId?: unknown;
      name?: unknown;
      replacesCounterId?: unknown;
    },
    ip: string | null,
  ) {
    const pairing = await this.pendingByDeviceCode(body.deviceCode);
    let payload: any;
    try {
      payload = jwt.verify(
        String(body.ticket ?? ""),
        process.env.JWT_SECRET as string,
      );
    } catch {
      throw new UnauthorizedError(
        "This step has expired. Please sign in again.",
      );
    }
    if (payload?.p !== "counter-activate" || payload?.pid !== pairing.id) {
      throw new UnauthorizedError(
        "This step has expired. Please sign in again.",
      );
    }
    const full = await userRepository.findByIdWithRole(String(payload.sub));
    if (
      !full ||
      !full.isActive ||
      (payload.tv ?? 0) !== (full.tokenVersion ?? 0)
    ) {
      throw new UnauthorizedError("Please sign in again.");
    }
    const role = (full as any).Role;
    if (role.name === "platform_admin" || !canApproveRole(role.name)) {
      throw new ForbiddenError(
        "Only an owner or a store manager can activate a computer.",
      );
    }
    const locIds =
      role.scopeLevel === "location"
        ? await userRepository.getLocationIds(full.id)
        : [];
    const actor: Actor = {
      id: full.id,
      tenantId: full.tenantId,
      role: role.name,
      scopeLevel: role.scopeLevel,
      locationIds: locIds,
      name: full.name,
    };
    const name = clean(body.name, 80);
    if (!name)
      throw new BadRequestError("Give the computer a name, like 'Counter 1'");
    return this.createFromPairing({
      pairingId: pairing.id,
      tenantId: full.tenantId as string,
      locationId: String(body.locationId ?? ""),
      name,
      actor,
      via: "signin",
      replacesCounterId: body.replacesCounterId
        ? String(body.replacesCounterId)
        : null,
      ip,
    });
  }

  // housekeeping: forget old pairing rows
  async purgeOld(): Promise<number> {
    const cutoff = new Date(Date.now() - 24 * 3600_000);
    return CounterPairing.destroy({
      where: { expiresAt: { [Op.lt]: cutoff } },
    });
  }
}

export default new CounterPairingService();
