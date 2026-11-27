// // src/controllers/twoFactor.controller.ts
// //
// // Two-step verification endpoints (mounted at /api/v1/2fa).
// //
// //   Sign-in (public, the short-lived token from /auth/login is the proof):
// //     POST /verify          code (or recovery code) -> signed in
// //     POST /setup/begin     first-time link: secret + QR
// //     POST /setup/confirm   first code -> signed in + recovery codes
// //   Me (signed in):
// //     GET  /status
// //     POST /enroll/begin    POST /enroll/confirm   POST /enable   POST /disable
// //     POST /replace/begin   POST /replace/confirm  (change phone)
// //     POST /recovery-codes  (new set, needs password + code)
// //     GET/DELETE /trusted   POST /trusted/revoke-all
// //   Admin (company owner for their managers; platform admin for anyone):
// //     GET  /users?ids=a,b     PUT /user/:userId/required   POST /user/:userId/reset
// //     PUT  /managers/required {required, audience: managers|owners|all, tenantId}
// import { NextFunction, Request, Response } from "express";
// import { StatusCodes } from "http-status-codes";
// import User from "../db/models/user";
// import Role from "../db/models/role";
// import authService from "../services/auth.service";
// import twoFactorService from "../services/twoFactor.service";
// import userSessionService from "../services/userSession.service";
// import auditLogService from "../services/auditLog.service";
// import loginLogService from "../services/loginLog.service";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
//   UnauthorizedError,
// } from "../utils/errors/app.error";

// const UUID_RE =
//   /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// const ok = (res: Response, data: unknown, message = "") =>
//   res.status(StatusCodes.OK).json({ message, success: true, data });

// const roleOf = (u: User) => (u as any).Role?.name as string;
// const clientInfo = (req: Request) => ({
//   ip: req.ip || req.socket.remoteAddress || null,
//   ua: req.get("user-agent") || null,
// });

// async function loadMe(req: Request): Promise<User> {
//   const id = req.user?.id;
//   if (!id) throw new UnauthorizedError("Not authenticated");
//   const user = await User.findByPk(id, { include: [{ model: Role }] });
//   if (!user || !user.isActive) throw new UnauthorizedError("Not authenticated");
//   if (!twoFactorService.eligible(roleOf(user), user.kioskLocked)) {
//     throw new ForbiddenError(
//       "Two-step verification is not available for this login.",
//     );
//   }
//   return user;
// }

// async function audit(
//   actor: { id: string; role: string },
//   target: User,
//   summary: string,
//   meta: Record<string, unknown> = {},
//   ip?: string | null,
// ) {
//   if (!target.tenantId) return;
//   await auditLogService.log({
//     tenantId: target.tenantId,
//     actorId: actor.id,
//     actorRole: actor.role,
//     action: "update",
//     entityType: "user_2fa",
//     entityId: target.id,
//     summary,
//     meta: { targetName: target.name ?? null, ...meta },
//     ipAddress: ip ?? null,
//   } as any);
// }

// // ---- sign-in -------------------------------------------------------------------

// export async function verifyHandler(
//   req: Request,
//   res: Response,
//   _n: NextFunction,
// ) {
//   const { challengeToken, code, trustDevice } = req.body || {};
//   const user = await twoFactorService.userFromToken(
//     challengeToken,
//     "challenge",
//   );
//   const roleName = roleOf(user);
//   if (
//     !twoFactorService.requiredFor(user, roleName) ||
//     !twoFactorService.isLinked(user)
//   ) {
//     throw new UnauthorizedError("This step has expired. Please sign in again.");
//   }
//   const { ip, ua } = clientInfo(req);

//   let proof;
//   try {
//     proof = await twoFactorService.checkCode(user, String(code || ""));
//   } catch (err) {
//     loginLogService.record({
//       userId: user.id,
//       tenantId: user.tenantId,
//       roleName,
//       action: "login_failed",
//       reason: "2fa_failed",
//       ipAddress: ip,
//       userAgent: ua,
//     });
//     throw err;
//   }

//   const result = await authService.completeTwoFactorLogin(user.id, ip, ua);
//   const trusted = trustDevice
//     ? await twoFactorService.createTrustedDevice(user, roleName, ip, ua)
//     : null;
//   if (proof.method === "recovery") {
//     await audit(
//       { id: user.id, role: roleName },
//       user,
//       "Signed in with a recovery code",
//       { recoveryCodesLeft: proof.recoveryLeft },
//       ip,
//     );
//   }
//   ok(
//     res,
//     {
//       ...result,
//       trustedDevice: trusted
//         ? {
//             token: trusted.token,
//             expiresAt: trusted.expiresAt,
//             days: trusted.days,
//           }
//         : null,
//       usedRecoveryCode: proof.method === "recovery",
//       recoveryCodesLeft: proof.recoveryLeft,
//     },
//     "Login successful",
//   );
// }

// export async function setupBeginHandler(
//   req: Request,
//   res: Response,
//   _n: NextFunction,
// ) {
//   const user = await twoFactorService.userFromToken(
//     req.body?.setupToken,
//     "setup",
//   );
//   if (!twoFactorService.requiredFor(user, roleOf(user))) {
//     throw new UnauthorizedError("This step has expired. Please sign in again.");
//   }
//   ok(res, await twoFactorService.beginEnroll(user));
// }

// export async function setupConfirmHandler(
//   req: Request,
//   res: Response,
//   _n: NextFunction,
// ) {
//   const { setupToken, code, trustDevice } = req.body || {};
//   const user = await twoFactorService.userFromToken(setupToken, "setup");
//   const roleName = roleOf(user);
//   if (!twoFactorService.requiredFor(user, roleName)) {
//     throw new UnauthorizedError("This step has expired. Please sign in again.");
//   }
//   const { ip, ua } = clientInfo(req);
//   const recoveryCodes = await twoFactorService.confirmEnroll(
//     user,
//     String(code || ""),
//   );
//   const result = await authService.completeTwoFactorLogin(user.id, ip, ua);
//   const trusted = trustDevice
//     ? await twoFactorService.createTrustedDevice(user, roleName, ip, ua)
//     : null;
//   await audit(
//     { id: user.id, role: roleName },
//     user,
//     "Linked an authenticator app",
//     {},
//     ip,
//   );
//   ok(
//     res,
//     {
//       ...result,
//       recoveryCodes,
//       trustedDevice: trusted
//         ? {
//             token: trusted.token,
//             expiresAt: trusted.expiresAt,
//             days: trusted.days,
//           }
//         : null,
//     },
//     "Two-step verification is on",
//   );
// }

// // ---- me ----------------------------------------------------------------------------

// export async function statusHandler(
//   req: Request,
//   res: Response,
//   _n: NextFunction,
// ) {
//   const id = req.user?.id;
//   if (!id) throw new UnauthorizedError("Not authenticated");
//   const user = await User.findByPk(id, { include: [{ model: Role }] });
//   if (!user) throw new UnauthorizedError("Not authenticated");
//   ok(res, await twoFactorService.status(user, roleOf(user)));
// }

// export async function enrollBeginHandler(
//   req: Request,
//   res: Response,
//   _n: NextFunction,
// ) {
//   const user = await loadMe(req);
//   ok(res, await twoFactorService.beginEnroll(user));
// }

// export async function enrollConfirmHandler(
//   req: Request,
//   res: Response,
//   _n: NextFunction,
// ) {
//   const user = await loadMe(req);
//   const codes = await twoFactorService.confirmEnroll(
//     user,
//     String(req.body?.code || ""),
//   );
//   // Voluntary link: from now on a code is asked at sign-in.
//   if (!user.twofaRequired) {
//     await User.update(
//       { twofaRequired: true, twofaRequiredBy: "self" },
//       { where: { id: user.id } },
//     );
//   }
//   // Every OTHER device signs in again (this one stays).
//   await userSessionService.revokeAllForUser(
//     user.id,
//     user.id,
//     "security",
//     req.user!.sessionId,
//   );
//   await audit(
//     req.user!,
//     user,
//     "Turned on two-step verification",
//     {},
//     clientInfo(req).ip,
//   );
//   ok(res, { recoveryCodes: codes }, "Two-step verification is on");
// }

// // Change my phone: step 1 (password + a current code) -> new QR.
// export async function replaceBeginHandler(
//   req: Request,
//   res: Response,
//   _n: NextFunction,
// ) {
//   const user = await loadMe(req);
//   ok(
//     res,
//     await twoFactorService.beginReplace(
//       user,
//       String(req.body?.password || ""),
//       String(req.body?.code || ""),
//     ),
//   );
// }

// // Change my phone: step 2 (first code from the new phone) -> new recovery codes.
// export async function replaceConfirmHandler(
//   req: Request,
//   res: Response,
//   _n: NextFunction,
// ) {
//   const user = await loadMe(req);
//   const codes = await twoFactorService.confirmReplace(
//     user,
//     String(req.body?.code || ""),
//   );
//   // Every OTHER device signs in again (this one stays).
//   await userSessionService.revokeAllForUser(
//     user.id,
//     user.id,
//     "security",
//     req.user!.sessionId,
//   );
//   await audit(
//     req.user!,
//     user,
//     "Changed the authenticator (new phone)",
//     {},
//     clientInfo(req).ip,
//   );
//   ok(res, { recoveryCodes: codes }, "New phone linked");
// }

// export async function enableHandler(
//   req: Request,
//   res: Response,
//   _n: NextFunction,
// ) {
//   const user = await loadMe(req);
//   await twoFactorService.enableSelf(user, String(req.body?.code || ""));
//   await userSessionService.revokeAllForUser(
//     user.id,
//     user.id,
//     "security",
//     req.user!.sessionId,
//   );
//   await audit(
//     req.user!,
//     user,
//     "Turned on two-step verification",
//     {},
//     clientInfo(req).ip,
//   );
//   ok(res, null, "Two-step verification is on");
// }

// export async function disableHandler(
//   req: Request,
//   res: Response,
//   _n: NextFunction,
// ) {
//   const user = await loadMe(req);
//   await twoFactorService.disableSelf(
//     user,
//     roleOf(user),
//     String(req.body?.password || ""),
//     String(req.body?.code || ""),
//   );
//   await audit(
//     req.user!,
//     user,
//     "Removed two-step verification",
//     {},
//     clientInfo(req).ip,
//   );
//   ok(res, null, "Two-step verification removed");
// }

// export async function newRecoveryCodesHandler(
//   req: Request,
//   res: Response,
//   _n: NextFunction,
// ) {
//   const user = await loadMe(req);
//   if (!twoFactorService.isLinked(user)) {
//     throw new BadRequestError("Link an authenticator first.");
//   }
//   const bcrypt = (await import("bcryptjs")).default;
//   if (
//     !(await bcrypt.compare(String(req.body?.password || ""), user.passwordHash))
//   ) {
//     throw new UnauthorizedError("Password is not correct.");
//   }
//   await twoFactorService.checkCode(user, String(req.body?.code || ""), {
//     allowRecovery: false,
//   });
//   const codes = await twoFactorService.regenerateRecoveryCodes(user.id);
//   await audit(
//     req.user!,
//     user,
//     "Made new recovery codes",
//     {},
//     clientInfo(req).ip,
//   );
//   ok(res, { recoveryCodes: codes }, "New recovery codes ready");
// }

// export async function listTrustedHandler(
//   req: Request,
//   res: Response,
//   _n: NextFunction,
// ) {
//   const user = await loadMe(req);
//   ok(res, await twoFactorService.listTrustedDevices(user.id));
// }

// export async function revokeTrustedHandler(
//   req: Request,
//   res: Response,
//   _n: NextFunction,
// ) {
//   const user = await loadMe(req);
//   const id = String(req.params.id || "");
//   if (
//     !UUID_RE.test(id) ||
//     !(await twoFactorService.revokeTrustedDevice(user.id, id))
//   ) {
//     throw new NotFoundError("Device not found");
//   }
//   ok(res, null, "Device removed");
// }

// export async function revokeAllTrustedHandler(
//   req: Request,
//   res: Response,
//   _n: NextFunction,
// ) {
//   const user = await loadMe(req);
//   await twoFactorService.revokeAllTrustedDevices(user.id);
//   ok(res, null, "All remembered devices removed");
// }

// // ---- admin ---------------------------------------------------------------------------

// async function loadTarget(req: Request): Promise<User> {
//   const actor = req.user;
//   if (!actor) throw new UnauthorizedError("Not authenticated");
//   const id = String(req.params.userId || "");
//   const target = UUID_RE.test(id)
//     ? await User.findByPk(id, { include: [{ model: Role }] })
//     : null;
//   if (!target) throw new NotFoundError("User not found");
//   if (actor.role !== "platform_admin" && target.tenantId !== actor.tenantId) {
//     throw new NotFoundError("User not found");
//   }
//   return target;
// }

// export async function usersStatusHandler(
//   req: Request,
//   res: Response,
//   _n: NextFunction,
// ) {
//   const actor = req.user!;
//   const ids = String(req.query.ids || "")
//     .split(",")
//     .map((s) => s.trim())
//     .filter((s) => UUID_RE.test(s))
//     .slice(0, 200);
//   const rows = await twoFactorService.statusForUsers(ids);
//   ok(
//     res,
//     rows
//       .filter(
//         (r) => actor.role === "platform_admin" || r.tenantId === actor.tenantId,
//       )
//       .map(({ tenantId: _t, ...rest }) => rest),
//   );
// }

// export async function setRequiredHandler(
//   req: Request,
//   res: Response,
//   _n: NextFunction,
// ) {
//   const actor = req.user!;
//   const target = await loadTarget(req);
//   if (typeof req.body?.required !== "boolean") {
//     throw new BadRequestError("`required` must be true or false.");
//   }
//   const required = req.body.required as boolean;
//   await twoFactorService.setRequired(actor, target, roleOf(target), required);
//   // Turning it ON: sign that person out everywhere so the next sign-in goes
//   // through the code step (and the one-time link, if they have no app yet).
//   if (required) await userSessionService.revokeAllSessions(target.id);
//   await audit(
//     actor,
//     target,
//     required
//       ? "Switched two-step verification ON"
//       : "Switched two-step verification OFF",
//     { required },
//     clientInfo(req).ip,
//   );
//   ok(
//     res,
//     null,
//     required ? "Two-step verification is on" : "Two-step verification is off",
//   );
// }

// export async function resetHandler(
//   req: Request,
//   res: Response,
//   _n: NextFunction,
// ) {
//   const actor = req.user!;
//   const target = await loadTarget(req);
//   await twoFactorService.resetFor(actor, target, roleOf(target));
//   await userSessionService.revokeAllSessions(target.id);
//   await audit(
//     actor,
//     target,
//     "Reset two-step verification (lost phone)",
//     {},
//     clientInfo(req).ip,
//   );
//   ok(res, null, "Reset. They will link a new authenticator at next sign-in.");
// }

// // One switch for every controller / store manager of a company.
// export async function setManagersRequiredHandler(
//   req: Request,
//   res: Response,
//   _n: NextFunction,
// ) {
//   const actor = req.user!;
//   if (typeof req.body?.required !== "boolean") {
//     throw new BadRequestError("`required` must be true or false.");
//   }
//   const required = req.body.required as boolean;
//   // Who in the company: managers (default), owners, or everyone. A company
//   // owner can only do "managers" - they never switch themselves.
//   const audience = String(req.body?.audience || "managers");
//   if (!["managers", "owners", "all"].includes(audience)) {
//     throw new BadRequestError("`audience` must be managers, owners or all.");
//   }
//   if (audience !== "managers" && actor.role !== "platform_admin") {
//     throw new ForbiddenError("Only platform support can switch owners.");
//   }
//   const tenantId =
//     actor.role === "platform_admin"
//       ? String(req.body?.tenantId || "")
//       : actor.tenantId;
//   if (!tenantId || !UUID_RE.test(tenantId)) {
//     throw new BadRequestError("Company is required.");
//   }
//   const users = await User.findAll({
//     where: { tenantId, isActive: true },
//     include: [{ model: Role }],
//   });
//   let changed = 0;
//   let skipped = 0;
//   for (const u of users) {
//     const rn = roleOf(u);
//     if (rn === "platform_admin" || rn === "cashier" || u.kioskLocked) continue;
//     const isOwner = rn === "tenant_super_admin";
//     if (isOwner ? audience === "managers" : audience === "owners") continue;
//     try {
//       await twoFactorService.setRequired(actor, u, rn, required);
//       if (required) await userSessionService.revokeAllSessions(u.id);
//       await audit(
//         actor,
//         u,
//         required
//           ? "Switched two-step verification ON"
//           : "Switched two-step verification OFF",
//         { required, bulk: true },
//         clientInfo(req).ip,
//       );
//       changed++;
//     } catch (e) {
//       if (e instanceof ForbiddenError) skipped++;
//       else throw e;
//     }
//   }
//   ok(
//     res,
//     { changed, skipped },
//     required
//       ? `Two-step verification is on for ${changed} ${changed === 1 ? "person" : "people"}`
//       : `Two-step verification is off for ${changed} ${changed === 1 ? "person" : "people"}`,
//   );
// }

// src/controllers/twoFactor.controller.ts
//
// Two-step verification endpoints (mounted at /api/v1/2fa).
//
//   Sign-in (public, the short-lived token from /auth/login is the proof):
//     POST /verify          code (or recovery code) -> signed in
//     POST /setup/begin     first-time link: secret + QR
//     POST /setup/confirm   first code -> signed in + recovery codes
//   Me (signed in):
//     GET  /status
//     POST /enroll/begin    POST /enroll/confirm   POST /enable   POST /disable
//     POST /replace/begin   POST /replace/confirm  (change phone)
//     POST /recovery-codes  (new set, needs password + code)
//     GET/DELETE /trusted   POST /trusted/revoke-all
//   Admin (company owner for their managers; platform admin for anyone):
//     GET  /users?ids=a,b     PUT /user/:userId/required   POST /user/:userId/reset
//     PUT  /managers/required {required, audience: managers|owners|all, tenantId}
import { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import User from "../db/models/user";
import Role from "../db/models/role";
import authService from "../services/auth.service";
import twoFactorService from "../services/twoFactor.service";
import userSessionService from "../services/userSession.service";
import auditLogService from "../services/auditLog.service";
import loginLogService from "../services/loginLog.service";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from "../utils/errors/app.error";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ok = (res: Response, data: unknown, message = "") =>
  res.status(StatusCodes.OK).json({ message, success: true, data });

const roleOf = (u: User) => (u as any).Role?.name as string;
const clientInfo = (req: Request) => ({
  ip: req.ip || req.socket.remoteAddress || null,
  ua: req.get("user-agent") || null,
});

async function loadMe(req: Request): Promise<User> {
  const id = req.user?.id;
  if (!id) throw new UnauthorizedError("Not authenticated");
  const user = await User.findByPk(id, { include: [{ model: Role }] });
  if (!user || !user.isActive) throw new UnauthorizedError("Not authenticated");
  if (!twoFactorService.eligible(roleOf(user), user.kioskLocked)) {
    throw new ForbiddenError(
      "Two-step verification is not available for this login.",
    );
  }
  return user;
}

async function audit(
  actor: { id: string; role: string },
  target: User,
  summary: string,
  meta: Record<string, unknown> = {},
  ip?: string | null,
) {
  if (!target.tenantId) return;
  await auditLogService.log({
    tenantId: target.tenantId,
    actorId: actor.id,
    actorRole: actor.role,
    action: "update",
    entityType: "user_2fa",
    entityId: target.id,
    summary,
    meta: { targetName: target.name ?? null, ...meta },
    ipAddress: ip ?? null,
  } as any);
}

// ---- sign-in -------------------------------------------------------------------

export async function verifyHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const { challengeToken, code, trustDevice } = req.body || {};
  const user = await twoFactorService.userFromToken(
    challengeToken,
    "challenge",
  );
  const roleName = roleOf(user);
  if (
    !twoFactorService.requiredFor(user, roleName) ||
    !twoFactorService.isLinked(user)
  ) {
    throw new UnauthorizedError("This step has expired. Please sign in again.");
  }
  const { ip, ua } = clientInfo(req);

  let proof;
  try {
    proof = await twoFactorService.checkCode(user, String(code || ""));
  } catch (err) {
    loginLogService.record({
      userId: user.id,
      tenantId: user.tenantId,
      roleName,
      action: "login_failed",
      reason: "2fa_failed",
      ipAddress: ip,
      userAgent: ua,
    });
    throw err;
  }

  const result = await authService.completeTwoFactorLogin(user.id, ip, ua);
  const trusted = trustDevice
    ? await twoFactorService.createTrustedDevice(user, roleName, ip, ua)
    : null;
  if (proof.method === "recovery") {
    await audit(
      { id: user.id, role: roleName },
      user,
      "Signed in with a recovery code",
      { recoveryCodesLeft: proof.recoveryLeft },
      ip,
    );
  }
  ok(
    res,
    {
      ...result,
      trustedDevice: trusted
        ? {
            token: trusted.token,
            expiresAt: trusted.expiresAt,
            days: trusted.days,
          }
        : null,
      usedRecoveryCode: proof.method === "recovery",
      recoveryCodesLeft: proof.recoveryLeft,
    },
    "Login successful",
  );
}

export async function setupBeginHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const user = await twoFactorService.userFromToken(
    req.body?.setupToken,
    "setup",
  );
  if (!twoFactorService.requiredFor(user, roleOf(user))) {
    throw new UnauthorizedError("This step has expired. Please sign in again.");
  }
  ok(res, await twoFactorService.beginEnroll(user));
}

export async function setupConfirmHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const { setupToken, code, trustDevice } = req.body || {};
  const user = await twoFactorService.userFromToken(setupToken, "setup");
  const roleName = roleOf(user);
  if (!twoFactorService.requiredFor(user, roleName)) {
    throw new UnauthorizedError("This step has expired. Please sign in again.");
  }
  const { ip, ua } = clientInfo(req);
  const recoveryCodes = await twoFactorService.confirmEnroll(
    user,
    String(code || ""),
  );
  const result = await authService.completeTwoFactorLogin(user.id, ip, ua);
  const trusted = trustDevice
    ? await twoFactorService.createTrustedDevice(user, roleName, ip, ua)
    : null;
  await audit(
    { id: user.id, role: roleName },
    user,
    "Linked an authenticator app",
    {},
    ip,
  );
  ok(
    res,
    {
      ...result,
      recoveryCodes,
      trustedDevice: trusted
        ? {
            token: trusted.token,
            expiresAt: trusted.expiresAt,
            days: trusted.days,
          }
        : null,
    },
    "Two-step verification is on",
  );
}

// ---- me ----------------------------------------------------------------------------

export async function statusHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const id = req.user?.id;
  if (!id) throw new UnauthorizedError("Not authenticated");
  const user = await User.findByPk(id, { include: [{ model: Role }] });
  if (!user) throw new UnauthorizedError("Not authenticated");
  ok(res, await twoFactorService.status(user, roleOf(user)));
}

export async function enrollBeginHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const user = await loadMe(req);
  ok(res, await twoFactorService.beginEnroll(user));
}

export async function enrollConfirmHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const user = await loadMe(req);
  const codes = await twoFactorService.confirmEnroll(
    user,
    String(req.body?.code || ""),
  );
  // Voluntary link: from now on a code is asked at sign-in.
  if (!user.twofaRequired) {
    await User.update(
      { twofaRequired: true, twofaRequiredBy: "self" },
      { where: { id: user.id } },
    );
  }
  // Every OTHER device signs in again (this one stays).
  await userSessionService.revokeAllForUser(
    user.id,
    user.id,
    "security",
    req.user!.sessionId,
  );
  await audit(
    req.user!,
    user,
    "Turned on two-step verification",
    {},
    clientInfo(req).ip,
  );
  ok(res, { recoveryCodes: codes }, "Two-step verification is on");
}

// Change my phone: step 1 (password + a current code) -> new QR.
export async function replaceBeginHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const user = await loadMe(req);
  ok(
    res,
    await twoFactorService.beginReplace(
      user,
      String(req.body?.password || ""),
      String(req.body?.code || ""),
    ),
  );
}

// Change my phone: step 2 (first code from the new phone) -> new recovery codes.
export async function replaceConfirmHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const user = await loadMe(req);
  const codes = await twoFactorService.confirmReplace(
    user,
    String(req.body?.code || ""),
  );
  // Every OTHER device signs in again (this one stays).
  await userSessionService.revokeAllForUser(
    user.id,
    user.id,
    "security",
    req.user!.sessionId,
  );
  await audit(
    req.user!,
    user,
    "Changed the authenticator (new phone)",
    {},
    clientInfo(req).ip,
  );
  ok(res, { recoveryCodes: codes }, "New phone linked");
}

export async function enableHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const user = await loadMe(req);
  await twoFactorService.enableSelf(user, String(req.body?.code || ""));
  await userSessionService.revokeAllForUser(
    user.id,
    user.id,
    "security",
    req.user!.sessionId,
  );
  await audit(
    req.user!,
    user,
    "Turned on two-step verification",
    {},
    clientInfo(req).ip,
  );
  ok(res, null, "Two-step verification is on");
}

export async function disableHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const user = await loadMe(req);
  await twoFactorService.disableSelf(
    user,
    roleOf(user),
    String(req.body?.password || ""),
    String(req.body?.code || ""),
  );
  await audit(
    req.user!,
    user,
    "Removed two-step verification",
    {},
    clientInfo(req).ip,
  );
  ok(res, null, "Two-step verification removed");
}

export async function newRecoveryCodesHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const user = await loadMe(req);
  if (!twoFactorService.isLinked(user)) {
    throw new BadRequestError("Link an authenticator first.");
  }
  const bcrypt = (await import("bcryptjs")).default;
  if (
    !(await bcrypt.compare(String(req.body?.password || ""), user.passwordHash))
  ) {
    throw new UnauthorizedError("Password is not correct.");
  }
  await twoFactorService.checkCode(user, String(req.body?.code || ""), {
    allowRecovery: false,
  });
  const codes = await twoFactorService.regenerateRecoveryCodes(user.id);
  await audit(
    req.user!,
    user,
    "Made new recovery codes",
    {},
    clientInfo(req).ip,
  );
  ok(res, { recoveryCodes: codes }, "New recovery codes ready");
}

export async function listTrustedHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const user = await loadMe(req);
  ok(res, await twoFactorService.listTrustedDevices(user.id));
}

export async function revokeTrustedHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const user = await loadMe(req);
  const id = String(req.params.id || "");
  if (
    !UUID_RE.test(id) ||
    !(await twoFactorService.revokeTrustedDevice(user.id, id))
  ) {
    throw new NotFoundError("Device not found");
  }
  ok(res, null, "Device removed");
}

export async function revokeAllTrustedHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const user = await loadMe(req);
  await twoFactorService.revokeAllTrustedDevices(user.id);
  ok(res, null, "All remembered devices removed");
}

// ---- admin ---------------------------------------------------------------------------

async function loadTarget(req: Request): Promise<User> {
  const actor = req.user;
  if (!actor) throw new UnauthorizedError("Not authenticated");
  const id = String(req.params.userId || "");
  const target = UUID_RE.test(id)
    ? await User.findByPk(id, { include: [{ model: Role }] })
    : null;
  if (!target) throw new NotFoundError("User not found");
  if (actor.role !== "platform_admin" && target.tenantId !== actor.tenantId) {
    throw new NotFoundError("User not found");
  }
  return target;
}

export async function usersStatusHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const actor = req.user!;
  const ids = String(req.query.ids || "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => UUID_RE.test(s))
    .slice(0, 200);
  const rows = await twoFactorService.statusForUsers(ids);
  ok(
    res,
    rows
      .filter(
        (r) => actor.role === "platform_admin" || r.tenantId === actor.tenantId,
      )
      .map(({ tenantId: _t, ...rest }) => rest),
  );
}

export async function setRequiredHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const actor = req.user!;
  const target = await loadTarget(req);
  if (typeof req.body?.required !== "boolean") {
    throw new BadRequestError("`required` must be true or false.");
  }
  const required = req.body.required as boolean;
  await twoFactorService.setRequired(actor, target, roleOf(target), required);
  // Turning it ON: sign that person out everywhere so the next sign-in goes
  // through the code step (and the one-time link, if they have no app yet).
  if (required) await userSessionService.revokeAllSessions(target.id);
  await audit(
    actor,
    target,
    required
      ? "Switched two-step verification ON"
      : "Switched two-step verification OFF",
    { required },
    clientInfo(req).ip,
  );
  ok(
    res,
    null,
    required ? "Two-step verification is on" : "Two-step verification is off",
  );
}

// ---- an owner / platform admin looks after a staff member's remembered devices ----
// (the person themselves uses /2fa/trusted; this is for "their laptop was stolen")

export async function listUserTrustedHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const actor = req.user!;
  const target = await loadTarget(req);
  twoFactorService.assertCanManage(
    actor,
    {
      id: target.id,
      tenantId: target.tenantId,
      roleName: roleOf(target),
      kioskLocked: target.kioskLocked,
    },
    "reset",
  );
  ok(res, await twoFactorService.listTrustedDevices(target.id));
}

export async function revokeUserTrustedHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const actor = req.user!;
  const target = await loadTarget(req);
  twoFactorService.assertCanManage(
    actor,
    {
      id: target.id,
      tenantId: target.tenantId,
      roleName: roleOf(target),
      kioskLocked: target.kioskLocked,
    },
    "reset",
  );
  const id = String(req.params.id || "");
  if (!UUID_RE.test(id)) throw new NotFoundError("Device not found");
  const done = await twoFactorService.revokeTrustedDevice(target.id, id);
  if (!done) throw new NotFoundError("Device not found");
  await audit(
    actor,
    target,
    "Removed a remembered device",
    {},
    clientInfo(req).ip,
  );
  ok(res, null, "Removed. They will be asked for a code on that device.");
}

export async function resetHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const actor = req.user!;
  const target = await loadTarget(req);
  await twoFactorService.resetFor(actor, target, roleOf(target));
  await userSessionService.revokeAllSessions(target.id);
  await audit(
    actor,
    target,
    "Reset two-step verification (lost phone)",
    {},
    clientInfo(req).ip,
  );
  ok(res, null, "Reset. They will link a new authenticator at next sign-in.");
}

// One switch for every controller / store manager of a company.
export async function setManagersRequiredHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const actor = req.user!;
  if (typeof req.body?.required !== "boolean") {
    throw new BadRequestError("`required` must be true or false.");
  }
  const required = req.body.required as boolean;
  // Who in the company: managers (default), owners, or everyone. A company
  // owner can only do "managers" - they never switch themselves.
  const audience = String(req.body?.audience || "managers");
  if (!["managers", "owners", "all"].includes(audience)) {
    throw new BadRequestError("`audience` must be managers, owners or all.");
  }
  if (audience !== "managers" && actor.role !== "platform_admin") {
    throw new ForbiddenError("Only platform support can switch owners.");
  }
  const tenantId =
    actor.role === "platform_admin"
      ? String(req.body?.tenantId || "")
      : actor.tenantId;
  if (!tenantId || !UUID_RE.test(tenantId)) {
    throw new BadRequestError("Company is required.");
  }
  const users = await User.findAll({
    where: { tenantId, isActive: true },
    include: [{ model: Role }],
  });
  let changed = 0;
  let skipped = 0;
  for (const u of users) {
    const rn = roleOf(u);
    if (rn === "platform_admin" || rn === "cashier" || u.kioskLocked) continue;
    const isOwner = rn === "tenant_super_admin";
    if (isOwner ? audience === "managers" : audience === "owners") continue;
    try {
      await twoFactorService.setRequired(actor, u, rn, required);
      if (required) await userSessionService.revokeAllSessions(u.id);
      await audit(
        actor,
        u,
        required
          ? "Switched two-step verification ON"
          : "Switched two-step verification OFF",
        { required, bulk: true },
        clientInfo(req).ip,
      );
      changed++;
    } catch (e) {
      if (e instanceof ForbiddenError) skipped++;
      else throw e;
    }
  }
  ok(
    res,
    { changed, skipped },
    required
      ? `Two-step verification is on for ${changed} ${changed === 1 ? "person" : "people"}`
      : `Two-step verification is off for ${changed} ${changed === 1 ? "person" : "people"}`,
  );
}
