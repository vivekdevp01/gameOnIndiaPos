// import { Request, Response, NextFunction } from "express";
// import WalletTransaction from "../db/models/walletTransaction";
// import permissionsService from "../services/permissions.service";
// import {
//   ForbiddenError,
//   NotFoundError,
//   UnauthorizedError,
// } from "../utils/errors/app.error";

// // Gate for every "reverse a transaction" route.
// //
// // A reversal is judged by WHAT is being reversed:
// //   * a game / play charge ("deduct")  -> needs  reversals.game
// //   * anything else (recharge, fee, credit ...) -> needs reversals.money
// //
// // The Super Admin can therefore switch off a Store Manager's right to
// // reverse money (recharges) while still letting them fix a wrongly charged
// // game - or the other way round - from the Permissions screen.
// // Super Admin is never blocked. Role checks (authorize) still run first.
// export function requireReversalPermission() {
//   return async (req: Request, _res: Response, next: NextFunction) => {
//     const tenantId = req.user?.tenantId;
//     const role = req.user?.role;
//     if (!tenantId || !role) {
//       throw new UnauthorizedError("No tenant/role context on this request");
//     }
//     if (role === "tenant_super_admin") return next();

//     const txn = await WalletTransaction.findOne({
//       where: { id: String(req.params.transactionId), tenantId },
//       attributes: ["id", "type"],
//     });
//     // Unknown id: let the normal handler give its usual "not found" answer.
//     if (!txn) throw new NotFoundError("Transaction not found");

//     const isGame = txn.type === "deduct";
//     const key = isGame ? "reversals.game" : "reversals.money";
//     const allowed = await permissionsService.can(tenantId, role, key);
//     if (!allowed) {
//       throw new ForbiddenError(
//         isGame
//           ? "You don't have permission to reverse game charges. Ask the Super Admin."
//           : "You don't have permission to reverse money transactions (recharges, fees, credits). Ask the Super Admin.",
//       );
//     }
//     next();
//   };
// }

import { Request, Response, NextFunction } from "express";
import WalletTransaction from "../db/models/walletTransaction";
import permissionsService from "../services/permissions.service";
import {
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from "../utils/errors/app.error";

// Gate for every "reverse a transaction" route.
//
// A reversal is judged by WHAT is being reversed:
//   * a game / play charge ("deduct")  -> needs  reversals.game
//   * anything else (recharge, fee, credit ...) -> needs reversals.money
//
// The Super Admin can therefore switch off a Store Manager's right to
// reverse money (recharges) while still letting them fix a wrongly charged
// game - or the other way round - from the Permissions screen.
// Super Admin is never blocked. Role checks (authorize) still run first.
export function requireReversalPermission() {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const tenantId = req.user?.tenantId;
    const role = req.user?.role;
    if (!tenantId || !role) {
      throw new UnauthorizedError("No tenant/role context on this request");
    }
    if (role === "tenant_super_admin") return next();

    const txn = await WalletTransaction.findOne({
      where: { id: String(req.params.transactionId), tenantId },
      attributes: ["id", "type"],
    });
    // Unknown id: let the normal handler give its usual "not found" answer.
    if (!txn) throw new NotFoundError("Transaction not found");

    const isGame = txn.type === "deduct";
    const key = isGame ? "reversals.game" : "reversals.money";
    const allowed = await permissionsService.can(
      tenantId,
      role,
      key,
      req.user?.id,
    );
    if (!allowed) {
      throw new ForbiddenError(
        isGame
          ? "You don't have permission to reverse game charges. Ask the Super Admin."
          : "You don't have permission to reverse money transactions (recharges, fees, credits). Ask the Super Admin.",
      );
    }
    next();
  };
}
