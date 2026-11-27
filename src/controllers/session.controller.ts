// // src/controllers/session.controller.ts
// //
// // Devices / sessions.
// //   Mine:   GET /sessions/mine, DELETE /sessions/mine/:sid,
// //           POST /sessions/mine/revoke-others
// //           (owner, controller, store manager - NOT cashier or kiosk logins)
// //   Admin:  GET /sessions/user/:userId, DELETE /sessions/user/:userId/:sid,
// //           POST /sessions/user/:userId/revoke-all
// //           (company owner for their own company; platform admin for anyone)
// import { NextFunction, Request, Response } from "express";
// import { StatusCodes } from "http-status-codes";
// import User from "../db/models/user";
// import userSessionService from "../services/userSession.service";
// import auditLogService from "../services/auditLog.service";
// import {
//   ForbiddenError,
//   NotFoundError,
//   UnauthorizedError,
// } from "../utils/errors/app.error";

// const UUID_RE =
//   /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// function shape(row: any, currentSid?: string) {
//   return {
//     id: row.id,
//     deviceLabel: row.deviceLabel || "Unknown device",
//     client: row.client,
//     ipAddress: row.ipAddress,
//     createdAt: row.createdAt,
//     lastSeenAt: row.lastSeenAt,
//     expiresAt: row.expiresAt,
//     current: !!currentSid && row.id === currentSid,
//   };
// }

// function requireSelfService(req: Request) {
//   const u = req.user;
//   if (!u) throw new UnauthorizedError("Not authenticated");
//   // A front-desk (cashier) login and a wall-tablet (kiosk) login have no
//   // device screen: their owner manages them from the staff page.
//   if (u.role === "cashier" || u.kioskLocked) {
//     throw new ForbiddenError("This account cannot manage devices.");
//   }
//   return u;
// }

// export async function listMySessionsHandler(
//   req: Request,
//   res: Response,
//   _n: NextFunction,
// ) {
//   const u = requireSelfService(req);
//   const rows = await userSessionService.listActive(u.id);
//   res.status(StatusCodes.OK).json({
//     message: "",
//     success: true,
//     data: rows.map((r) => shape(r, u.sessionId)),
//   });
// }

// export async function revokeMySessionHandler(
//   req: Request,
//   res: Response,
//   _n: NextFunction,
// ) {
//   const u = requireSelfService(req);
//   const sid = String(req.params.sid || "");
//   const row = UUID_RE.test(sid) ? await userSessionService.getById(sid) : null;
//   if (!row || row.userId !== u.id) throw new NotFoundError("Device not found");
//   await userSessionService.revoke(sid, u.id, "logout");
//   res.status(StatusCodes.OK).json({
//     message: sid === u.sessionId ? "Signed out" : "Device signed out",
//     success: true,
//     data: { endedCurrent: sid === u.sessionId },
//   });
// }

// export async function revokeMyOtherSessionsHandler(
//   req: Request,
//   res: Response,
//   _n: NextFunction,
// ) {
//   const u = requireSelfService(req);
//   const n = await userSessionService.revokeAllForUser(
//     u.id,
//     u.id,
//     "logout",
//     u.sessionId,
//   );
//   res.status(StatusCodes.OK).json({
//     message: n
//       ? `Signed out of ${n} other device${n === 1 ? "" : "s"}`
//       : "No other devices",
//     success: true,
//     data: { count: n },
//   });
// }

// // ---- admin ---------------------------------------------------------------

// // The company owner may only touch people of their own company; the platform
// // admin may touch anyone. A person from another company looks like "not found".
// async function loadTarget(req: Request) {
//   const actor = req.user;
//   if (!actor) throw new UnauthorizedError("Not authenticated");
//   const userId = String(req.params.userId || "");
//   const target = UUID_RE.test(userId)
//     ? await User.findByPk(userId, { attributes: ["id", "name", "tenantId"] })
//     : null;
//   if (!target) throw new NotFoundError("User not found");
//   if (actor.role !== "platform_admin" && target.tenantId !== actor.tenantId) {
//     throw new NotFoundError("User not found");
//   }
//   return { actor, target };
// }

// async function audit(
//   actor: NonNullable<Request["user"]>,
//   target: any,
//   summary: string,
//   meta: Record<string, unknown>,
// ) {
//   if (!target.tenantId) return;
//   await auditLogService.log({
//     tenantId: target.tenantId,
//     actorId: actor.id,
//     actorRole: actor.role,
//     action: "update",
//     entityType: "user_session",
//     entityId: target.id,
//     summary,
//     meta: { targetName: target.name ?? null, ...meta },
//   });
// }

// export async function listUserSessionsHandler(
//   req: Request,
//   res: Response,
//   _n: NextFunction,
// ) {
//   const { target } = await loadTarget(req);
//   const rows = await userSessionService.listActive(target.id);
//   res.status(StatusCodes.OK).json({
//     message: "",
//     success: true,
//     data: rows.map((r) => shape(r)),
//   });
// }

// export async function revokeUserSessionHandler(
//   req: Request,
//   res: Response,
//   _n: NextFunction,
// ) {
//   const { actor, target } = await loadTarget(req);
//   const sid = String(req.params.sid || "");
//   const row = UUID_RE.test(sid) ? await userSessionService.getById(sid) : null;
//   if (!row || row.userId !== target.id)
//     throw new NotFoundError("Device not found");
//   await userSessionService.revoke(sid, actor.id, "admin");
//   await audit(actor, target, `Signed ${target.name} out of one device`, {
//     device: row.deviceLabel,
//   });
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Signed out", success: true, data: null });
// }

// export async function revokeAllUserSessionsHandler(
//   req: Request,
//   res: Response,
//   _n: NextFunction,
// ) {
//   const { actor, target } = await loadTarget(req);
//   const n = await userSessionService.revokeAllForUser(
//     target.id,
//     actor.id,
//     "admin",
//   );
//   await audit(actor, target, `Signed ${target.name} out of every device`, {
//     count: n,
//   });
//   res.status(StatusCodes.OK).json({
//     message: n
//       ? `Signed out of ${n} device${n === 1 ? "" : "s"}`
//       : "They had no active device",
//     success: true,
//     data: { count: n },
//   });
// }

// src/controllers/session.controller.ts
//
// Devices / sessions.
//   Mine:   GET /sessions/mine, DELETE /sessions/mine/:sid,
//           POST /sessions/mine/revoke-others
//           (owner, controller, store manager - NOT cashier or kiosk logins)
//   Admin:  GET /sessions/user/:userId, DELETE /sessions/user/:userId/:sid,
//           POST /sessions/user/:userId/revoke-all
//           (company owner for their own company; platform admin for anyone)
import { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import User from "../db/models/user";
import userSessionService from "../services/userSession.service";
import auditLogService from "../services/auditLog.service";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from "../utils/errors/app.error";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function shape(row: any, currentSid?: string) {
  return {
    id: row.id,
    deviceLabel: row.deviceLabel || "Unknown device",
    client: row.client,
    ipAddress: row.ipAddress,
    createdAt: row.createdAt,
    lastSeenAt: row.lastSeenAt,
    expiresAt: row.expiresAt,
    current: !!currentSid && row.id === currentSid,
  };
}

function requireSelfService(req: Request) {
  const u = req.user;
  if (!u) throw new UnauthorizedError("Not authenticated");
  // A front-desk (cashier) login and a wall-tablet (kiosk) login have no
  // device screen: their owner manages them from the staff page.
  if (u.role === "cashier" || u.kioskLocked) {
    throw new ForbiddenError("This account cannot manage devices.");
  }
  return u;
}

export async function listMySessionsHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const u = requireSelfService(req);
  const rows = await userSessionService.listActive(u.id);
  res.status(StatusCodes.OK).json({
    message: "",
    success: true,
    data: rows.map((r) => shape(r, u.sessionId)),
  });
}

export async function revokeMySessionHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const u = requireSelfService(req);
  const sid = String(req.params.sid || "");
  const row = UUID_RE.test(sid) ? await userSessionService.getById(sid) : null;
  if (!row || row.userId !== u.id) throw new NotFoundError("Device not found");
  await userSessionService.revoke(sid, u.id, "logout");
  res.status(StatusCodes.OK).json({
    message: sid === u.sessionId ? "Signed out" : "Device signed out",
    success: true,
    data: { endedCurrent: sid === u.sessionId },
  });
}

export async function revokeMyOtherSessionsHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const u = requireSelfService(req);
  const n = await userSessionService.revokeAllForUser(
    u.id,
    u.id,
    "logout",
    u.sessionId,
  );
  res.status(StatusCodes.OK).json({
    message: n
      ? `Signed out of ${n} other device${n === 1 ? "" : "s"}`
      : "No other devices",
    success: true,
    data: { count: n },
  });
}

// ---- admin ---------------------------------------------------------------

// The company owner may only touch people of their own company; the platform
// admin may touch anyone. A person from another company looks like "not found".
async function loadTarget(req: Request) {
  const actor = req.user;
  if (!actor) throw new UnauthorizedError("Not authenticated");
  const userId = String(req.params.userId || "");
  const target = UUID_RE.test(userId)
    ? await User.findByPk(userId, { attributes: ["id", "name", "tenantId"] })
    : null;
  if (!target) throw new NotFoundError("User not found");
  if (actor.role !== "platform_admin" && target.tenantId !== actor.tenantId) {
    throw new NotFoundError("User not found");
  }
  return { actor, target };
}

async function audit(
  actor: NonNullable<Request["user"]>,
  target: any,
  summary: string,
  meta: Record<string, unknown>,
) {
  if (!target.tenantId) return;
  await auditLogService.log({
    tenantId: target.tenantId,
    actorId: actor.id,
    actorRole: actor.role,
    action: "update",
    entityType: "user_session",
    entityId: target.id,
    summary,
    meta: { targetName: target.name ?? null, ...meta },
  });
}

export async function listUserSessionsHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const { target } = await loadTarget(req);
  const rows = await userSessionService.listActive(target.id);
  res.status(StatusCodes.OK).json({
    message: "",
    success: true,
    data: rows.map((r) => shape(r)),
  });
}

export async function revokeUserSessionHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const { actor, target } = await loadTarget(req);
  const sid = String(req.params.sid || "");
  const row = UUID_RE.test(sid) ? await userSessionService.getById(sid) : null;
  if (!row || row.userId !== target.id)
    throw new NotFoundError("Device not found");
  await userSessionService.revoke(sid, actor.id, "admin");
  await audit(actor, target, `Signed ${target.name} out of one device`, {
    device: row.deviceLabel,
  });
  res
    .status(StatusCodes.OK)
    .json({ message: "Signed out", success: true, data: null });
}

// "Their laptop / phone was lost or stolen": ONE action that ends every
// session AND every remembered-device pass, so nothing on that machine can get
// back in without the password (and the code). Unlike "sign out everywhere"
// it also makes every token they hold stop working at once.
export async function lostDeviceHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const { actor, target } = await loadTarget(req);
  if (actor.id === target.id) {
    throw new BadRequestError(
      "Use 'Sign out of other devices' on your own Security page.",
    );
  }
  const active = await userSessionService.listActive(target.id);
  await userSessionService.revokeAllSessions(target.id, actor.id, "admin");
  await audit(
    actor,
    target,
    `Marked ${target.name}'s device as lost: signed out everywhere and removed remembered devices`,
    { sessions: active.length },
  );
  res.status(StatusCodes.OK).json({
    message:
      "Done. Every device is signed out and remembered devices are removed. They must sign in again with their password.",
    success: true,
    data: { count: active.length },
  });
}

export async function revokeAllUserSessionsHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const { actor, target } = await loadTarget(req);
  const n = await userSessionService.revokeAllForUser(
    target.id,
    actor.id,
    "admin",
  );
  await audit(actor, target, `Signed ${target.name} out of every device`, {
    count: n,
  });
  res.status(StatusCodes.OK).json({
    message: n
      ? `Signed out of ${n} device${n === 1 ? "" : "s"}`
      : "They had no active device",
    success: true,
    data: { count: n },
  });
}
