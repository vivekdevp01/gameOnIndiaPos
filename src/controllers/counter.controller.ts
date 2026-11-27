// // src/controllers/counter.controller.ts
// //
// // Thin HTTP layer for counters (registered cashier computers). All rules live in
// // the services; this file only reads the request, calls one service method and
// // wraps the answer as { message, success, data } like every other controller.
// import { Request, Response } from "express";
// import { StatusCodes } from "http-status-codes";
// import counterPairing, { Actor } from "../services/counterPairing.service";
// import counterService from "../services/counter.service";
// import counterPin from "../services/counterPin.service";
// import counterSettings from "../services/counterSettings.service";
// import { currentCounter } from "../utils/counterContext";
// import { CounterError } from "../utils/counterError";
// import { UnauthorizedError } from "../utils/errors/app.error";

// const ok = (res: Response, data: unknown, message = ""): void => {
//   res.status(StatusCodes.OK).json({ message, success: true, data });
// };

// const ip = (req: Request) => req.ip || req.socket.remoteAddress || null;
// const ua = (req: Request) => req.get("user-agent") || null;

// function actorOf(req: Request): Actor {
//   const u = req.user as any;
//   if (!u?.id) throw new UnauthorizedError("Not authenticated");
//   return {
//     id: u.id,
//     tenantId: u.tenantId ?? null,
//     role: u.role,
//     scopeLevel: u.scopeLevel,
//     locationIds: Array.isArray(u.locationIds) ? u.locationIds : [],
//     name: u.name ?? null,
//   };
// }

// // ---- public (the computer that wants to be activated) ------------------------

// export const pairStartHandler = async (req: Request, res: Response) =>
//   ok(res, await counterPairing.start(req.body || {}, ip(req)));

// export const pairPollHandler = async (req: Request, res: Response) =>
//   ok(res, await counterPairing.poll(req.body?.deviceCode, ip(req)));

// export const pairSigninHandler = async (req: Request, res: Response) =>
//   ok(res, await counterPairing.signin(req.body || {}, ip(req), ua(req)));

// export const pairSigninVerifyHandler = async (req: Request, res: Response) =>
//   ok(res, await counterPairing.signinVerify(req.body || {}, ip(req)));

// export const pairCompleteHandler = async (req: Request, res: Response) =>
//   ok(
//     res,
//     await counterPairing.complete(req.body || {}, ip(req)),
//     "Computer activated",
//   );

// // ---- device-signed (the registered computer's own login screen) ----------------

// function needCounter() {
//   const c = currentCounter();
//   if (!c) {
//     throw new CounterError(
//       401,
//       "COUNTER_PROOF_REQUIRED",
//       "PIN sign-in works only on an activated counter computer.",
//     );
//   }
//   return c;
// }

// export const pinUsersHandler = async (_req: Request, res: Response) =>
//   ok(res, await counterPin.loginList(needCounter()));

// export const pinLoginHandler = async (req: Request, res: Response) =>
//   ok(
//     res,
//     await counterPin.loginWithPin(
//       needCounter(),
//       req.body?.userId,
//       req.body?.pin,
//       ip(req),
//       ua(req),
//     ),
//   );

// // ---- authenticated (managers on the website) -------------------------------------

// export const pairLookupHandler = async (req: Request, res: Response) =>
//   ok(
//     res,
//     await counterPairing.lookup(
//       actorOf(req),
//       req.query.code,
//       req.query.tenantId,
//       ip(req),
//     ),
//   );

// export const pairApproveHandler = async (req: Request, res: Response) =>
//   ok(
//     res,
//     await counterPairing.approve(actorOf(req), req.body || {}, ip(req)),
//     "Computer activated",
//   );

// export const pairDenyHandler = async (req: Request, res: Response) =>
//   ok(res, await counterPairing.deny(actorOf(req), req.body?.code));

// export const listHandler = async (req: Request, res: Response) =>
//   ok(res, await counterService.list(actorOf(req), req.query));

// export const summaryHandler = async (req: Request, res: Response) =>
//   ok(res, await counterService.summary(actorOf(req), req.query.tenantId));

// export const renameHandler = async (req: Request, res: Response) =>
//   ok(
//     res,
//     await counterService.rename(
//       actorOf(req),
//       req.params.id,
//       req.body?.name,
//       ip(req),
//     ),
//     "Renamed",
//   );

// export const revokeHandler = async (req: Request, res: Response) =>
//   ok(
//     res,
//     await counterService.revoke(
//       actorOf(req),
//       req.params.id,
//       req.body?.reason,
//       ip(req),
//     ),
//     "Computer removed",
//   );

// // moving a counter asks for the password (and 2-step code) again
// export const moveHandler = async (req: Request, res: Response) => {
//   const actor = actorOf(req);
//   await counterPairing.stepUp(actor.id, req.body?.password, req.body?.totp);
//   ok(
//     res,
//     await counterService.move(
//       actor,
//       req.params.id,
//       req.body?.locationId,
//       ip(req),
//     ),
//     "Computer moved",
//   );
// };

// export const monitorReportHandler = async (req: Request, res: Response) =>
//   ok(
//     res,
//     await counterService.monitorReport(
//       actorOf(req),
//       req.query.tenantId,
//       req.query.days,
//     ),
//   );

// // ---- cashier PINs (manager) ------------------------------------------------------------

// export const cashiersHandler = async (req: Request, res: Response) =>
//   ok(
//     res,
//     await counterPin.listCashiers(
//       actorOf(req),
//       req.query.locationId,
//       req.query.tenantId,
//     ),
//   );

// export const setPinHandler = async (req: Request, res: Response) =>
//   ok(
//     res,
//     await counterPin.setPin(
//       actorOf(req),
//       req.params.userId,
//       req.body?.pin,
//       ip(req),
//     ),
//     "PIN saved",
//   );

// export const clearPinHandler = async (req: Request, res: Response) =>
//   ok(
//     res,
//     await counterPin.clearPin(actorOf(req), req.params.userId, ip(req)),
//     "PIN removed",
//   );

// export const unlockPinHandler = async (req: Request, res: Response) =>
//   ok(
//     res,
//     await counterPin.unlock(actorOf(req), req.params.userId),
//     "PIN unlocked",
//   );

// // ---- platform admin only ------------------------------------------------------------------

// export const fleetHandler = async (req: Request, res: Response) =>
//   ok(
//     res,
//     await counterService.fleet({
//       tenantId: req.query.tenantId,
//       staleOnly: req.query.staleOnly,
//     }),
//   );

// export const tenantSettingsGetHandler = async (req: Request, res: Response) =>
//   ok(res, await counterSettings.policy(String(req.params.tenantId)));

// export const tenantSettingsPutHandler = async (req: Request, res: Response) =>
//   ok(
//     res,
//     await counterSettings.update(
//       String(req.params.tenantId),
//       req.body || {},
//       actorOf(req).id,
//     ),
//     "Saved",
//   );

// export const planLimitsGetHandler = async (_req: Request, res: Response) =>
//   ok(res, await counterSettings.getPlanLimits());

// export const planLimitsPutHandler = async (req: Request, res: Response) =>
//   ok(
//     res,
//     await counterSettings.setPlanLimits(
//       req.params.planId,
//       req.body || {},
//       actorOf(req).id,
//     ),
//     "Saved",
//   );

// src/controllers/counter.controller.ts
//
// Thin HTTP layer for counters (registered cashier computers). All rules live in
// the services; this file only reads the request, calls one service method and
// wraps the answer as { message, success, data } like every other controller.
import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import counterPairing, { Actor } from "../services/counterPairing.service";
import counterService from "../services/counter.service";
import counterPin from "../services/counterPin.service";
import counterSettings from "../services/counterSettings.service";
import { currentCounter } from "../utils/counterContext";
import { CounterError } from "../utils/counterError";
import { UnauthorizedError } from "../utils/errors/app.error";

const ok = (res: Response, data: unknown, message = ""): void => {
  res.status(StatusCodes.OK).json({ message, success: true, data });
};

const ip = (req: Request) => req.ip || req.socket.remoteAddress || null;
const ua = (req: Request) => req.get("user-agent") || null;

function actorOf(req: Request): Actor {
  const u = req.user as any;
  if (!u?.id) throw new UnauthorizedError("Not authenticated");
  return {
    id: u.id,
    tenantId: u.tenantId ?? null,
    role: u.role,
    scopeLevel: u.scopeLevel,
    locationIds: Array.isArray(u.locationIds) ? u.locationIds : [],
    name: u.name ?? null,
  };
}

// ---- public (the computer that wants to be activated) ------------------------

export const pairStartHandler = async (req: Request, res: Response) =>
  ok(res, await counterPairing.start(req.body || {}, ip(req)));

export const pairPollHandler = async (req: Request, res: Response) =>
  ok(res, await counterPairing.poll(req.body?.deviceCode, ip(req)));

export const pairSigninHandler = async (req: Request, res: Response) =>
  ok(res, await counterPairing.signin(req.body || {}, ip(req), ua(req)));

export const pairSigninVerifyHandler = async (req: Request, res: Response) =>
  ok(res, await counterPairing.signinVerify(req.body || {}, ip(req)));

export const pairCompleteHandler = async (req: Request, res: Response) =>
  ok(
    res,
    await counterPairing.complete(req.body || {}, ip(req)),
    "Computer activated",
  );

// ---- device-signed (the registered computer's own login screen) ----------------

function needCounter() {
  const c = currentCounter();
  if (!c) {
    throw new CounterError(
      401,
      "COUNTER_PROOF_REQUIRED",
      "PIN sign-in works only on an activated counter computer.",
    );
  }
  return c;
}

export const selfHandler = async (_req: Request, res: Response) =>
  ok(res, await counterPairing.selfInfo(needCounter().id));

export const pinUsersHandler = async (_req: Request, res: Response) =>
  ok(res, await counterPin.loginList(needCounter()));

export const pinLoginHandler = async (req: Request, res: Response) =>
  ok(
    res,
    await counterPin.loginWithPin(
      needCounter(),
      req.body?.userId,
      req.body?.pin,
      ip(req),
      ua(req),
    ),
  );

// ---- authenticated (managers on the website) -------------------------------------

export const pairLookupHandler = async (req: Request, res: Response) =>
  ok(
    res,
    await counterPairing.lookup(
      actorOf(req),
      req.query.code,
      req.query.tenantId,
      ip(req),
    ),
  );

export const pairApproveHandler = async (req: Request, res: Response) =>
  ok(
    res,
    await counterPairing.approve(actorOf(req), req.body || {}, ip(req)),
    "Computer activated",
  );

export const pairDenyHandler = async (req: Request, res: Response) =>
  ok(res, await counterPairing.deny(actorOf(req), req.body?.code));

export const listHandler = async (req: Request, res: Response) =>
  ok(res, await counterService.list(actorOf(req), req.query));

export const summaryHandler = async (req: Request, res: Response) =>
  ok(res, await counterService.summary(actorOf(req), req.query.tenantId));

export const renameHandler = async (req: Request, res: Response) =>
  ok(
    res,
    await counterService.rename(
      actorOf(req),
      req.params.id,
      req.body?.name,
      ip(req),
    ),
    "Renamed",
  );

export const revokeHandler = async (req: Request, res: Response) =>
  ok(
    res,
    await counterService.revoke(
      actorOf(req),
      req.params.id,
      req.body?.reason,
      ip(req),
    ),
    "Computer removed",
  );

// moving a counter asks for the password (and 2-step code) again
export const moveHandler = async (req: Request, res: Response) => {
  const actor = actorOf(req);
  await counterPairing.stepUp(actor.id, req.body?.password, req.body?.totp);
  ok(
    res,
    await counterService.move(
      actor,
      req.params.id,
      req.body?.locationId,
      ip(req),
    ),
    "Computer moved",
  );
};

export const monitorReportHandler = async (req: Request, res: Response) =>
  ok(
    res,
    await counterService.monitorReport(
      actorOf(req),
      req.query.tenantId,
      req.query.days,
    ),
  );

// ---- cashier PINs (manager) ------------------------------------------------------------

export const cashiersHandler = async (req: Request, res: Response) =>
  ok(
    res,
    await counterPin.listCashiers(
      actorOf(req),
      req.query.locationId,
      req.query.tenantId,
    ),
  );

export const setPinHandler = async (req: Request, res: Response) =>
  ok(
    res,
    await counterPin.setPin(
      actorOf(req),
      req.params.userId,
      req.body?.pin,
      ip(req),
    ),
    "PIN saved",
  );

export const clearPinHandler = async (req: Request, res: Response) =>
  ok(
    res,
    await counterPin.clearPin(actorOf(req), req.params.userId, ip(req)),
    "PIN removed",
  );

export const unlockPinHandler = async (req: Request, res: Response) =>
  ok(
    res,
    await counterPin.unlock(actorOf(req), req.params.userId),
    "PIN unlocked",
  );

// ---- platform admin only ------------------------------------------------------------------

export const fleetHandler = async (req: Request, res: Response) =>
  ok(
    res,
    await counterService.fleet({
      tenantId: req.query.tenantId,
      staleOnly: req.query.staleOnly,
    }),
  );

export const tenantSettingsGetHandler = async (req: Request, res: Response) =>
  ok(res, await counterSettings.policy(String(req.params.tenantId)));

export const tenantSettingsPutHandler = async (req: Request, res: Response) =>
  ok(
    res,
    await counterSettings.update(
      String(req.params.tenantId),
      req.body || {},
      actorOf(req).id,
    ),
    "Saved",
  );

export const planLimitsGetHandler = async (_req: Request, res: Response) =>
  ok(res, await counterSettings.getPlanLimits());

export const planLimitsPutHandler = async (req: Request, res: Response) =>
  ok(
    res,
    await counterSettings.setPlanLimits(
      req.params.planId,
      req.body || {},
      actorOf(req).id,
    ),
    "Saved",
  );
