// // Store-to-store cash handover.
// //
// //   create  (Super Admin)                : sending branch's drawer goes DOWN now -> status "pending" (cash in transit)
// //   receive (Super Admin / that branch's Store Manager with cash_handover.receive)
// //                                        : receiving branch's drawer goes UP by the cash actually counted
// //   cancel  (Super Admin, only pending)  : sending branch's drawer comes back UP
// //
// // Every step touches exactly ONE branch's drawer, and the handover row + its
// // ledger entry are written in ONE database transaction - either both happen
// // or neither does. Nothing here is ever edited or deleted afterwards; a wrong
// // entry is corrected by cancelling (while pending) or a manual adjustment.
// import { Op, Transaction, UniqueConstraintError } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import CashHandover from "../db/models/cashHandover";
// import CashDrawerBalance from "../db/models/cashDrawerBalance";
// import Location from "../db/models/location";
// import User from "../db/models/user";
// import cashDrawerService from "./cashDrawer.service";
// import permissionsService from "./permissions.service";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";

// interface Creator {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// export const HANDOVER_RECEIVE_PERMISSION = "cash_handover.receive";
// const MAX_AMOUNT = 99_999_999;
// const STALE_HOURS = 24;

// const to2 = (n: number) => Number(n.toFixed(2));
// const isMoney = (n: unknown): n is number =>
//   typeof n === "number" &&
//   Number.isFinite(n) &&
//   Math.round(n * 100) / 100 === n;

// function cleanNote(v: unknown, label: string, min = 5): string {
//   const s = typeof v === "string" ? v.trim() : "";
//   if (s.length < min) {
//     throw new BadRequestError(
//       `${label} is required (at least ${min} characters)`,
//     );
//   }
//   return s.slice(0, 400);
// }

// class CashHandoverService {
//   private async canReceiveAt(creator: Creator, toLocationId: string) {
//     if (creator.role === "tenant_super_admin") return true;
//     if (creator.role !== "location_admin") return false;
//     if (!creator.locationIds.includes(toLocationId)) return false;
//     return permissionsService.can(
//       creator.tenantId,
//       creator.role,
//       HANDOVER_RECEIVE_PERMISSION,
//     );
//   }

//   /* ───────────────────────── create ───────────────────────── */
//   async create(
//     creator: Creator,
//     input: {
//       fromLocationId: string;
//       toLocationId: string;
//       amount: number;
//       note: string;
//       idempotencyKey?: string | null;
//     },
//   ) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError("Only a super admin can start a cash handover");
//     }
//     const { fromLocationId, toLocationId } = input;
//     if (!fromLocationId || !toLocationId) {
//       throw new BadRequestError("Choose the sending and the receiving branch");
//     }
//     if (fromLocationId === toLocationId) {
//       throw new BadRequestError(
//         "Sending and receiving branch must be different",
//       );
//     }
//     if (!isMoney(input.amount) || input.amount <= 0) {
//       throw new BadRequestError(
//         "Enter a valid amount (more than 0, up to 2 decimals)",
//       );
//     }
//     if (input.amount > MAX_AMOUNT) {
//       throw new BadRequestError("That amount is too large");
//     }
//     const note = cleanNote(
//       input.note,
//       "A note (who is carrying the cash / why)",
//     );
//     const idem =
//       typeof input.idempotencyKey === "string" && input.idempotencyKey.trim()
//         ? input.idempotencyKey.trim().slice(0, 64)
//         : null;

//     if (idem) {
//       const prior = await CashHandover.findOne({
//         where: { tenantId: creator.tenantId, idempotencyKey: idem },
//       });
//       if (prior) return { handover: prior, duplicate: true };
//     }

//     const locs = await Location.findAll({
//       where: {
//         id: { [Op.in]: [fromLocationId, toLocationId] },
//         tenantId: creator.tenantId,
//       },
//       attributes: ["id", "name"],
//     });
//     const from = locs.find((l) => l.id === fromLocationId);
//     const to = locs.find((l) => l.id === toLocationId);
//     if (!from || !to) {
//       throw new BadRequestError("Both branches must belong to your business");
//     }
//     // The cash must have somewhere to land - otherwise it would sit "in transit" forever.
//     const toDrawer = await CashDrawerBalance.findOne({
//       where: {
//         tenantId: creator.tenantId,
//         locationId: toLocationId,
//         account: "main",
//       },
//     });
//     if (!toDrawer) {
//       throw new BadRequestError(
//         `${to.name}'s cash drawer isn't set up yet - set its opening balance first, then send the cash.`,
//       );
//     }

//     try {
//       const handover = await sequelize.transaction(async (t: Transaction) => {
//         const row = await CashHandover.create(
//           {
//             tenantId: creator.tenantId,
//             fromLocationId,
//             toLocationId,
//             amount: input.amount.toFixed(2),
//             status: "pending",
//             note,
//             createdBy: creator.userId,
//             idempotencyKey: idem,
//           } as any,
//           { transaction: t },
//         );
//         const led = await cashDrawerService.applyCashMovementInTx(
//           {
//             tenantId: creator.tenantId,
//             locationId: fromLocationId,
//             account: "main",
//             amount: -input.amount,
//             movementType: "handover_out",
//             sourceType: "handover",
//             sourceId: row.id,
//             performedBy: creator.userId,
//             note: `Cash handed over to ${to.name} (in transit): ${note}`,
//           },
//           t,
//         );
//         await row.update({ outLedgerId: led.id }, { transaction: t });
//         return row;
//       });
//       return { handover, duplicate: false };
//     } catch (e) {
//       // two identical requests raced: the unique key stopped the second one
//       if (e instanceof UniqueConstraintError && idem) {
//         const prior = await CashHandover.findOne({
//           where: { tenantId: creator.tenantId, idempotencyKey: idem },
//         });
//         if (prior) return { handover: prior, duplicate: true };
//       }
//       throw e;
//     }
//   }

//   /* ───────────────────────── receive ───────────────────────── */
//   async receive(
//     creator: Creator,
//     id: string,
//     input: { receivedAmount: number; note?: string | null },
//   ) {
//     return sequelize.transaction(async (t: Transaction) => {
//       const row = await CashHandover.findOne({
//         where: { id, tenantId: creator.tenantId },
//         transaction: t,
//         lock: t.LOCK.UPDATE,
//       });
//       if (!row) throw new NotFoundError("Handover not found");
//       if (!(await this.canReceiveAt(creator, row.toLocationId))) {
//         throw new ForbiddenError(
//           "Only a super admin, or the receiving branch's manager (with permission), can confirm this cash",
//         );
//       }
//       if (row.status !== "pending") {
//         throw new BadRequestError(
//           row.status === "received"
//             ? "This handover has already been received"
//             : "This handover was cancelled",
//         );
//       }
//       const sent = Number(row.amount);
//       const got = input.receivedAmount;
//       if (!isMoney(got) || got < 0) {
//         throw new BadRequestError(
//           "Enter the cash you actually counted (0 or more, up to 2 decimals)",
//         );
//       }
//       if (got > sent) {
//         throw new BadRequestError(
//           `You can't receive more (₹${got.toFixed(2)}) than was sent (₹${sent.toFixed(2)}). Check the count, or ask the sender.`,
//         );
//       }
//       const shortfall = to2(sent - got);
//       const receiveNote =
//         shortfall > 0
//           ? cleanNote(
//               input.note,
//               `A note explaining the ₹${shortfall.toFixed(2)} shortfall`,
//             )
//           : input.note && String(input.note).trim()
//             ? String(input.note).trim().slice(0, 400)
//             : null;

//       const fromLoc = await Location.findByPk(row.fromLocationId, {
//         attributes: ["name"],
//         transaction: t,
//       });

//       let inLedgerId: string | null = null;
//       if (got > 0) {
//         const led = await cashDrawerService.applyCashMovementInTx(
//           {
//             tenantId: creator.tenantId,
//             locationId: row.toLocationId,
//             account: "main",
//             amount: got,
//             movementType: "handover_in",
//             sourceType: "handover",
//             sourceId: row.id,
//             performedBy: creator.userId,
//             note:
//               `Cash received from ${fromLoc?.name ?? "another branch"}` +
//               (shortfall > 0
//                 ? ` (₹${shortfall.toFixed(2)} short of ₹${sent.toFixed(2)})`
//                 : ""),
//           },
//           t,
//         );
//         inLedgerId = led.id;
//       }
//       await row.update(
//         {
//           status: "received",
//           receivedAmount: got.toFixed(2),
//           shortfall: shortfall.toFixed(2),
//           receiveNote,
//           receivedBy: creator.userId,
//           receivedAt: new Date(),
//           inLedgerId,
//         },
//         { transaction: t },
//       );
//       return row;
//     });
//   }

//   /* ───────────────────────── cancel ───────────────────────── */
//   async cancel(creator: Creator, id: string, reason: string) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError("Only a super admin can cancel a handover");
//     }
//     const why = cleanNote(reason, "A reason for cancelling");
//     return sequelize.transaction(async (t: Transaction) => {
//       const row = await CashHandover.findOne({
//         where: { id, tenantId: creator.tenantId },
//         transaction: t,
//         lock: t.LOCK.UPDATE,
//       });
//       if (!row) throw new NotFoundError("Handover not found");
//       if (row.status !== "pending") {
//         throw new BadRequestError(
//           row.status === "received"
//             ? "This cash has already been received, so it can't be cancelled. Use a manual adjustment if something is wrong."
//             : "This handover is already cancelled",
//         );
//       }
//       const toLoc = await Location.findByPk(row.toLocationId, {
//         attributes: ["name"],
//         transaction: t,
//       });
//       const led = await cashDrawerService.applyCashMovementInTx(
//         {
//           tenantId: creator.tenantId,
//           locationId: row.fromLocationId,
//           account: "main",
//           amount: Number(row.amount),
//           movementType: "handover_cancel",
//           sourceType: "handover",
//           sourceId: row.id,
//           performedBy: creator.userId,
//           note: `Handover to ${toLoc?.name ?? "another branch"} cancelled - cash returned: ${why}`,
//         },
//         t,
//       );
//       await row.update(
//         {
//           status: "cancelled",
//           cancelReason: why,
//           cancelledBy: creator.userId,
//           cancelledAt: new Date(),
//           cancelLedgerId: led.id,
//         },
//         { transaction: t },
//       );
//       return row;
//     });
//   }

//   /* ───────────────────────── list ───────────────────────── */
//   async list(
//     creator: Creator,
//     f: {
//       status?: string;
//       locationId?: string;
//       page?: number;
//       pageSize?: number;
//     },
//   ) {
//     const page = Math.max(1, Number(f.page) || 1);
//     const pageSize = Math.min(100, Math.max(1, Number(f.pageSize) || 25));
//     const and: any[] = [{ tenantId: creator.tenantId }];

//     if (creator.role !== "tenant_super_admin") {
//       if (!creator.locationIds.length) {
//         return {
//           entries: [],
//           total: 0,
//           page,
//           pageSize,
//           stats: { inTransitCount: 0, inTransitTotal: 0, staleCount: 0 },
//         };
//       }
//       and.push({
//         [Op.or]: [
//           { fromLocationId: { [Op.in]: creator.locationIds } },
//           { toLocationId: { [Op.in]: creator.locationIds } },
//         ],
//       });
//     }
//     if (f.locationId) {
//       and.push({
//         [Op.or]: [
//           { fromLocationId: f.locationId },
//           { toLocationId: f.locationId },
//         ],
//       });
//     }
//     const scope = { [Op.and]: [...and] };
//     if (f.status && ["pending", "received", "cancelled"].includes(f.status)) {
//       and.push({ status: f.status });
//     }

//     const { rows, count } = await CashHandover.findAndCountAll({
//       where: { [Op.and]: and },
//       include: [
//         { model: Location, as: "fromLocation", attributes: ["id", "name"] },
//         { model: Location, as: "toLocation", attributes: ["id", "name"] },
//         { model: User, as: "creator", attributes: ["id", "name"] },
//         { model: User, as: "receiver", attributes: ["id", "name"] },
//         { model: User, as: "canceller", attributes: ["id", "name"] },
//       ],
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });

//     const pending = await CashHandover.findAll({
//       where: { [Op.and]: [scope, { status: "pending" }] },
//       attributes: ["amount", "createdAt"],
//     });
//     const now = Date.now();
//     const stats = {
//       inTransitCount: pending.length,
//       inTransitTotal: to2(pending.reduce((s, p) => s + Number(p.amount), 0)),
//       staleCount: pending.filter(
//         (p) => now - new Date(p.createdAt).getTime() > STALE_HOURS * 3600_000,
//       ).length,
//     };

//     // one permission lookup for the whole page, not one per row
//     const hasReceivePerm =
//       creator.role === "tenant_super_admin" ||
//       (creator.role === "location_admin" &&
//         (await permissionsService.can(
//           creator.tenantId,
//           creator.role,
//           HANDOVER_RECEIVE_PERMISSION,
//         )));
//     const entries = [];
//     for (const r of rows as any[]) {
//       const pend = r.status === "pending";
//       entries.push({
//         id: r.id,
//         status: r.status,
//         amount: Number(r.amount),
//         receivedAmount:
//           r.receivedAmount != null ? Number(r.receivedAmount) : null,
//         shortfall: r.shortfall != null ? Number(r.shortfall) : null,
//         note: r.note,
//         receiveNote: r.receiveNote,
//         cancelReason: r.cancelReason,
//         fromLocationId: r.fromLocationId,
//         fromLocationName: r.fromLocation?.name ?? null,
//         toLocationId: r.toLocationId,
//         toLocationName: r.toLocation?.name ?? null,
//         createdAt: r.createdAt,
//         createdByName: r.creator?.name ?? null,
//         receivedAt: r.receivedAt,
//         receivedByName: r.receiver?.name ?? null,
//         cancelledAt: r.cancelledAt,
//         cancelledByName: r.canceller?.name ?? null,
//         ageHours: pend
//           ? Math.floor((now - new Date(r.createdAt).getTime()) / 3600_000)
//           : null,
//         stale:
//           pend &&
//           now - new Date(r.createdAt).getTime() > STALE_HOURS * 3600_000,
//         canReceive:
//           pend &&
//           hasReceivePerm &&
//           (creator.role === "tenant_super_admin" ||
//             creator.locationIds.includes(r.toLocationId)),
//         canCancel: pend && creator.role === "tenant_super_admin",
//       });
//     }
//     return { entries, total: count, page, pageSize, stats };
//   }
// }

// export default new CashHandoverService();

// Store-to-store cash handover.
//
//   create  (Super Admin)                : sending branch's drawer goes DOWN now -> status "pending" (cash in transit)
//   receive (Super Admin / that branch's Store Manager with cash_handover.receive)
//                                        : receiving branch's drawer goes UP by the cash actually counted
//   cancel  (Super Admin, only pending)  : sending branch's drawer comes back UP
//
// Every step touches exactly ONE branch's drawer, and the handover row + its
// ledger entry are written in ONE database transaction - either both happen
// or neither does. Nothing here is ever edited or deleted afterwards; a wrong
// entry is corrected by cancelling (while pending) or a manual adjustment.
import { isBranchScopedAdmin } from "../constants/roles.registry";
import { Op, Transaction, UniqueConstraintError } from "sequelize";
import sequelize from "../db/models/sequelize";
import CashHandover from "../db/models/cashHandover";
import CashDrawerBalance from "../db/models/cashDrawerBalance";
import Location from "../db/models/location";
import User from "../db/models/user";
import cashDrawerService from "./cashDrawer.service";
import permissionsService from "./permissions.service";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";

interface Creator {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

export const HANDOVER_RECEIVE_PERMISSION = "cash_handover.receive";
const MAX_AMOUNT = 99_999_999;
const STALE_HOURS = 24;

const to2 = (n: number) => Number(n.toFixed(2));
const isMoney = (n: unknown): n is number =>
  typeof n === "number" &&
  Number.isFinite(n) &&
  Math.round(n * 100) / 100 === n;

function cleanNote(v: unknown, label: string, min = 5): string {
  const s = typeof v === "string" ? v.trim() : "";
  if (s.length < min) {
    throw new BadRequestError(
      `${label} is required (at least ${min} characters)`,
    );
  }
  return s.slice(0, 400);
}

class CashHandoverService {
  private async canReceiveAt(creator: Creator, toLocationId: string) {
    if (creator.role === "tenant_super_admin") return true;
    if (!isBranchScopedAdmin(creator.role)) return false;
    if (!creator.locationIds.includes(toLocationId)) return false;
    return permissionsService.can(
      creator.tenantId,
      creator.role,
      HANDOVER_RECEIVE_PERMISSION,
      creator.userId,
    );
  }

  /* ───────────────────────── create ───────────────────────── */
  async create(
    creator: Creator,
    input: {
      fromLocationId: string;
      toLocationId: string;
      amount: number;
      note: string;
      idempotencyKey?: string | null;
    },
  ) {
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError("Only a super admin can start a cash handover");
    }
    const { fromLocationId, toLocationId } = input;
    if (!fromLocationId || !toLocationId) {
      throw new BadRequestError("Choose the sending and the receiving branch");
    }
    if (fromLocationId === toLocationId) {
      throw new BadRequestError(
        "Sending and receiving branch must be different",
      );
    }
    if (!isMoney(input.amount) || input.amount <= 0) {
      throw new BadRequestError(
        "Enter a valid amount (more than 0, up to 2 decimals)",
      );
    }
    if (input.amount > MAX_AMOUNT) {
      throw new BadRequestError("That amount is too large");
    }
    const note = cleanNote(
      input.note,
      "A note (who is carrying the cash / why)",
    );
    const idem =
      typeof input.idempotencyKey === "string" && input.idempotencyKey.trim()
        ? input.idempotencyKey.trim().slice(0, 64)
        : null;

    if (idem) {
      const prior = await CashHandover.findOne({
        where: { tenantId: creator.tenantId, idempotencyKey: idem },
      });
      if (prior) return { handover: prior, duplicate: true };
    }

    const locs = await Location.findAll({
      where: {
        id: { [Op.in]: [fromLocationId, toLocationId] },
        tenantId: creator.tenantId,
      },
      attributes: ["id", "name"],
    });
    const from = locs.find((l) => l.id === fromLocationId);
    const to = locs.find((l) => l.id === toLocationId);
    if (!from || !to) {
      throw new BadRequestError("Both branches must belong to your business");
    }
    // The cash must have somewhere to land - otherwise it would sit "in transit" forever.
    const toDrawer = await CashDrawerBalance.findOne({
      where: {
        tenantId: creator.tenantId,
        locationId: toLocationId,
        account: "main",
      },
    });
    if (!toDrawer) {
      throw new BadRequestError(
        `${to.name}'s cash drawer isn't set up yet - set its opening balance first, then send the cash.`,
      );
    }

    try {
      const handover = await sequelize.transaction(async (t: Transaction) => {
        const row = await CashHandover.create(
          {
            tenantId: creator.tenantId,
            fromLocationId,
            toLocationId,
            amount: input.amount.toFixed(2),
            status: "pending",
            note,
            createdBy: creator.userId,
            idempotencyKey: idem,
          } as any,
          { transaction: t },
        );
        const led = await cashDrawerService.applyCashMovementInTx(
          {
            tenantId: creator.tenantId,
            locationId: fromLocationId,
            account: "main",
            amount: -input.amount,
            movementType: "handover_out",
            sourceType: "handover",
            sourceId: row.id,
            performedBy: creator.userId,
            note: `Cash handed over to ${to.name} (in transit): ${note}`,
          },
          t,
        );
        await row.update({ outLedgerId: led.id }, { transaction: t });
        return row;
      });
      return { handover, duplicate: false };
    } catch (e) {
      // two identical requests raced: the unique key stopped the second one
      if (e instanceof UniqueConstraintError && idem) {
        const prior = await CashHandover.findOne({
          where: { tenantId: creator.tenantId, idempotencyKey: idem },
        });
        if (prior) return { handover: prior, duplicate: true };
      }
      throw e;
    }
  }

  /* ───────────────────────── receive ───────────────────────── */
  async receive(
    creator: Creator,
    id: string,
    input: { receivedAmount: number; note?: string | null },
  ) {
    return sequelize.transaction(async (t: Transaction) => {
      const row = await CashHandover.findOne({
        where: { id, tenantId: creator.tenantId },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!row) throw new NotFoundError("Handover not found");
      if (!(await this.canReceiveAt(creator, row.toLocationId))) {
        throw new ForbiddenError(
          "Only a super admin, or the receiving branch's manager (with permission), can confirm this cash",
        );
      }
      if (row.status !== "pending") {
        throw new BadRequestError(
          row.status === "received"
            ? "This handover has already been received"
            : "This handover was cancelled",
        );
      }
      const sent = Number(row.amount);
      const got = input.receivedAmount;
      if (!isMoney(got) || got < 0) {
        throw new BadRequestError(
          "Enter the cash you actually counted (0 or more, up to 2 decimals)",
        );
      }
      if (got > sent) {
        throw new BadRequestError(
          `You can't receive more (₹${got.toFixed(2)}) than was sent (₹${sent.toFixed(2)}). Check the count, or ask the sender.`,
        );
      }
      const shortfall = to2(sent - got);
      const receiveNote =
        shortfall > 0
          ? cleanNote(
              input.note,
              `A note explaining the ₹${shortfall.toFixed(2)} shortfall`,
            )
          : input.note && String(input.note).trim()
            ? String(input.note).trim().slice(0, 400)
            : null;

      const fromLoc = await Location.findByPk(row.fromLocationId, {
        attributes: ["name"],
        transaction: t,
      });

      let inLedgerId: string | null = null;
      if (got > 0) {
        const led = await cashDrawerService.applyCashMovementInTx(
          {
            tenantId: creator.tenantId,
            locationId: row.toLocationId,
            account: "main",
            amount: got,
            movementType: "handover_in",
            sourceType: "handover",
            sourceId: row.id,
            performedBy: creator.userId,
            note:
              `Cash received from ${fromLoc?.name ?? "another branch"}` +
              (shortfall > 0
                ? ` (₹${shortfall.toFixed(2)} short of ₹${sent.toFixed(2)})`
                : ""),
          },
          t,
        );
        inLedgerId = led.id;
      }
      await row.update(
        {
          status: "received",
          receivedAmount: got.toFixed(2),
          shortfall: shortfall.toFixed(2),
          receiveNote,
          receivedBy: creator.userId,
          receivedAt: new Date(),
          inLedgerId,
        },
        { transaction: t },
      );
      return row;
    });
  }

  /* ───────────────────────── cancel ───────────────────────── */
  async cancel(creator: Creator, id: string, reason: string) {
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError("Only a super admin can cancel a handover");
    }
    const why = cleanNote(reason, "A reason for cancelling");
    return sequelize.transaction(async (t: Transaction) => {
      const row = await CashHandover.findOne({
        where: { id, tenantId: creator.tenantId },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!row) throw new NotFoundError("Handover not found");
      if (row.status !== "pending") {
        throw new BadRequestError(
          row.status === "received"
            ? "This cash has already been received, so it can't be cancelled. Use a manual adjustment if something is wrong."
            : "This handover is already cancelled",
        );
      }
      const toLoc = await Location.findByPk(row.toLocationId, {
        attributes: ["name"],
        transaction: t,
      });
      const led = await cashDrawerService.applyCashMovementInTx(
        {
          tenantId: creator.tenantId,
          locationId: row.fromLocationId,
          account: "main",
          amount: Number(row.amount),
          movementType: "handover_cancel",
          sourceType: "handover",
          sourceId: row.id,
          performedBy: creator.userId,
          note: `Handover to ${toLoc?.name ?? "another branch"} cancelled - cash returned: ${why}`,
        },
        t,
      );
      await row.update(
        {
          status: "cancelled",
          cancelReason: why,
          cancelledBy: creator.userId,
          cancelledAt: new Date(),
          cancelLedgerId: led.id,
        },
        { transaction: t },
      );
      return row;
    });
  }

  /* ───────────────────────── list ───────────────────────── */
  async list(
    creator: Creator,
    f: {
      status?: string;
      locationId?: string;
      page?: number;
      pageSize?: number;
    },
  ) {
    const page = Math.max(1, Number(f.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(f.pageSize) || 25));
    const and: any[] = [{ tenantId: creator.tenantId }];

    if (creator.role !== "tenant_super_admin") {
      if (!creator.locationIds.length) {
        return {
          entries: [],
          total: 0,
          page,
          pageSize,
          stats: { inTransitCount: 0, inTransitTotal: 0, staleCount: 0 },
        };
      }
      and.push({
        [Op.or]: [
          { fromLocationId: { [Op.in]: creator.locationIds } },
          { toLocationId: { [Op.in]: creator.locationIds } },
        ],
      });
    }
    if (f.locationId) {
      and.push({
        [Op.or]: [
          { fromLocationId: f.locationId },
          { toLocationId: f.locationId },
        ],
      });
    }
    const scope = { [Op.and]: [...and] };
    if (f.status && ["pending", "received", "cancelled"].includes(f.status)) {
      and.push({ status: f.status });
    }

    const { rows, count } = await CashHandover.findAndCountAll({
      where: { [Op.and]: and },
      include: [
        { model: Location, as: "fromLocation", attributes: ["id", "name"] },
        { model: Location, as: "toLocation", attributes: ["id", "name"] },
        { model: User, as: "creator", attributes: ["id", "name"] },
        { model: User, as: "receiver", attributes: ["id", "name"] },
        { model: User, as: "canceller", attributes: ["id", "name"] },
      ],
      order: [["createdAt", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });

    const pending = await CashHandover.findAll({
      where: { [Op.and]: [scope, { status: "pending" }] },
      attributes: ["amount", "createdAt"],
    });
    const now = Date.now();
    const stats = {
      inTransitCount: pending.length,
      inTransitTotal: to2(pending.reduce((s, p) => s + Number(p.amount), 0)),
      staleCount: pending.filter(
        (p) => now - new Date(p.createdAt).getTime() > STALE_HOURS * 3600_000,
      ).length,
    };

    // one permission lookup for the whole page, not one per row
    const hasReceivePerm =
      creator.role === "tenant_super_admin" ||
      (isBranchScopedAdmin(creator.role) &&
        (await permissionsService.can(
          creator.tenantId,
          creator.role,
          HANDOVER_RECEIVE_PERMISSION,
          creator.userId,
        )));
    const entries = [];
    for (const r of rows as any[]) {
      const pend = r.status === "pending";
      entries.push({
        id: r.id,
        status: r.status,
        amount: Number(r.amount),
        receivedAmount:
          r.receivedAmount != null ? Number(r.receivedAmount) : null,
        shortfall: r.shortfall != null ? Number(r.shortfall) : null,
        note: r.note,
        receiveNote: r.receiveNote,
        cancelReason: r.cancelReason,
        fromLocationId: r.fromLocationId,
        fromLocationName: r.fromLocation?.name ?? null,
        toLocationId: r.toLocationId,
        toLocationName: r.toLocation?.name ?? null,
        createdAt: r.createdAt,
        createdByName: r.creator?.name ?? null,
        receivedAt: r.receivedAt,
        receivedByName: r.receiver?.name ?? null,
        cancelledAt: r.cancelledAt,
        cancelledByName: r.canceller?.name ?? null,
        ageHours: pend
          ? Math.floor((now - new Date(r.createdAt).getTime()) / 3600_000)
          : null,
        stale:
          pend &&
          now - new Date(r.createdAt).getTime() > STALE_HOURS * 3600_000,
        canReceive:
          pend &&
          hasReceivePerm &&
          (creator.role === "tenant_super_admin" ||
            creator.locationIds.includes(r.toLocationId)),
        canCancel: pend && creator.role === "tenant_super_admin",
      });
    }
    return { entries, total: count, page, pageSize, stats };
  }
}

export default new CashHandoverService();
