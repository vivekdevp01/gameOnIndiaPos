// import { Op } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import Card from "../db/models/card";
// import Customer from "../db/models/customer";
// import Location from "../db/models/location";
// import User from "../db/models/user";
// import PaymentSplit from "../db/models/paymentSplit";
// import WalletTransaction from "../db/models/walletTransaction";
// import CashDrawerBalance from "../db/models/cashDrawerBalance";
// import cardService from "./card.service";
// import auditLogService from "./auditLog.service";
// import { istStart, istEnd, istTodayISO } from "../utils/date.util";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import { CreateQuickSaleDTO } from "../dto/quickSale.dto";

// export interface Actor {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// const r2 = (n: number) => Math.round(n * 100) / 100;

// /**
//  * Quick Sale = "ring up an amount" for a PRIVATE branch (Outdoor / events).
//  *
//  * It is NOT a new money path. Each private branch has one hidden "Walk-in
//  * Sales" account (a system customer + one virtual card). A quick sale is a
//  * normal recharge on that card, made through the existing cardService.recharge,
//  * so receipt numbering, payment splits, EOD, cash drawer, reversal and
//  * payment-mode correction all behave exactly like any other recharge.
//  */
// class QuickSaleService {
//   private assertAtBranch(actor: Actor, locationId: string) {
//     if (
//       actor.role !== "tenant_super_admin" &&
//       !actor.locationIds.includes(locationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only use Quick Sale for your own branch",
//       );
//     }
//   }

//   private async privateBranch(tenantId: string, locationId: string) {
//     const loc = await Location.findOne({ where: { id: locationId, tenantId } });
//     if (!loc) throw new NotFoundError("Branch not found");
//     if (!loc.customersPrivate) {
//       throw new BadRequestError(
//         "Quick Sale is only for branches whose customers are set to private",
//       );
//     }
//     return loc;
//   }

//   async getAccount(tenantId: string, locationId: string) {
//     const customer = await Customer.findOne({
//       where: { tenantId, locationId, isSystemAccount: true },
//     });
//     if (!customer) return null;
//     const card = await Card.findOne({
//       where: { tenantId, customerId: customer.id },
//     });
//     if (!card) return null;
//     return { customer, card };
//   }

//   /** What the Quick Sale screen needs on open. */
//   async status(actor: Actor, locationId: string) {
//     this.assertAtBranch(actor, locationId);
//     const loc = await Location.findOne({
//       where: { id: locationId, tenantId: actor.tenantId },
//     });
//     if (!loc) throw new NotFoundError("Branch not found");
//     const account = loc.customersPrivate
//       ? await this.getAccount(actor.tenantId, locationId)
//       : null;
//     const drawerRows = await CashDrawerBalance.count({
//       where: { tenantId: actor.tenantId, locationId },
//     });
//     return {
//       branchName: loc.name,
//       isPrivateBranch: !!loc.customersPrivate,
//       accountReady: !!account,
//       accountName: account?.customer.name ?? null,
//       accountCustomerId: account?.customer.id ?? null,
//       drawerReady: drawerRows > 0,
//       canSetup: actor.role === "tenant_super_admin",
//     };
//   }

//   /** Super admin only. Safe to call twice - returns the existing account. */
//   async ensureAccount(actor: Actor, locationId: string) {
//     if (actor.role !== "tenant_super_admin") {
//       throw new ForbiddenError(
//         "Only a super admin can set up the Walk-in Sales account",
//       );
//     }
//     return this.ensureAccountInternal(actor, locationId);
//   }

//   /**
//    * Creates the hidden Walk-in Sales customer + virtual card if missing.
//    * Idempotent. Called automatically when a branch is made private and (as a
//    * safety net) on the first sale, so nobody has to create a customer by hand.
//    */
//   async ensureAccountInternal(
//     actor: { tenantId: string; userId: string; role: string },
//     locationId: string,
//   ) {
//     const loc = await this.privateBranch(actor.tenantId, locationId);
//     const existing = await this.getAccount(actor.tenantId, locationId);
//     if (existing)
//       return {
//         created: false,
//         customerId: existing.customer.id,
//         rfidUid: existing.card.rfidUid,
//       };

//     const base = `QS-${(loc.branchCode || loc.id.slice(0, 6)).toString().toUpperCase()}`;
//     let rfid = base;
//     for (
//       let i = 2;
//       await Card.findOne({
//         where: { tenantId: actor.tenantId, rfidUid: rfid },
//       });
//       i++
//     ) {
//       rfid = `${base}-${i}`;
//     }

//     const out = await sequelize.transaction(async (transaction) => {
//       const customer = await Customer.create(
//         {
//           tenantId: actor.tenantId,
//           locationId,
//           name: `${loc.name} - Walk-in Sales`,
//           phone: "0000000000",
//           email: null,
//           dob: null,
//           createdBy: actor.userId,
//           legacyGuid: null,
//           marketingOptOut: true, // never message this account
//           vipMode: "off",
//           isSystemAccount: true,
//         } as any,
//         { transaction },
//       );
//       const card = await Card.create(
//         {
//           tenantId: actor.tenantId,
//           customerId: customer.id,
//           issuedLocationId: locationId,
//           rfidUid: rfid,
//           status: "active",
//           cardType: "customer",
//           categoryId: null,
//           assignedAt: new Date(),
//           legacyGuid: null,
//         } as any,
//         { transaction },
//       );
//       return { customer, card };
//     });

//     await auditLogService.log({
//       tenantId: actor.tenantId,
//       locationId,
//       actorId: actor.userId,
//       actorRole: actor.role,
//       action: "create",
//       entityType: "customer",
//       entityId: out.customer.id,
//       summary: `Walk-in Sales account set up for "${loc.name}" (card ${rfid})`,
//       meta: { event: "quick_sale_account" },
//     } as any);

//     return { created: true, customerId: out.customer.id, rfidUid: rfid };
//   }

//   async createSale(actor: Actor, data: CreateQuickSaleDTO) {
//     this.assertAtBranch(actor, data.locationId);
//     await this.privateBranch(actor.tenantId, data.locationId);
//     let account = await this.getAccount(actor.tenantId, data.locationId);
//     if (!account) {
//       await this.ensureAccountInternal(actor, data.locationId);
//       account = await this.getAccount(actor.tenantId, data.locationId);
//       if (!account)
//         throw new BadRequestError(
//           "Could not set up Walk-in Sales for this branch",
//         );
//     }
//     const amount = r2(data.amount);
//     if (data.splits) {
//       const total = r2(data.splits.reduce((s, x) => s + x.amount, 0));
//       if (total !== amount) {
//         throw new BadRequestError(
//           `Split amounts total ${total} but the sale is ${amount} - they must match`,
//         );
//       }
//     }
//     // Cash only reaches the drawer if the branch's drawer has been set up. Refuse
//     // a cash sale rather than let cash silently miss the drawer.
//     const hasCash =
//       data.paymentMode === "CASH" ||
//       !!data.splits?.some((s) => s.paymentMode === "CASH");
//     if (hasCash) {
//       const drawer = await CashDrawerBalance.count({
//         where: { tenantId: actor.tenantId, locationId: data.locationId },
//       });
//       if (drawer === 0) {
//         throw new BadRequestError(
//           "This branch's cash drawer is not set up yet - ask the super admin to set the opening balance first (UPI / card sales still work)",
//         );
//       }
//     }
//     const result = await cardService.recharge(actor, account.card.id, {
//       locationId: data.locationId,
//       amountMain: amount,
//       amountBonus: 0,
//       paymentMode: data.splits ? undefined : data.paymentMode,
//       splits: data.splits,
//       referenceId: data.clientRequestId
//         ? `quicksale-${data.clientRequestId}`
//         : undefined,
//     } as any);
//     return {
//       transactionId: result.transactionId,
//       receiptNumber: result.receiptNumber,
//       amount: Number(result.finalAmount),
//     };
//   }

//   /** A day's quick sales for one branch (default today, IST). */
//   async listDay(actor: Actor, locationId: string, date?: string) {
//     this.assertAtBranch(actor, locationId);
//     const account = await this.getAccount(actor.tenantId, locationId);
//     const day = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : istTodayISO();
//     const empty = {
//       date: day,
//       totals: { total: 0, count: 0, CASH: 0, CARD: 0, UPI: 0 },
//       sales: [] as any[],
//     };
//     if (!account) return empty;

//     const txs = await WalletTransaction.findAll({
//       where: {
//         tenantId: actor.tenantId,
//         cardId: account.card.id,
//         locationId,
//         type: "recharge",
//         createdAt: { [Op.between]: [istStart(day), istEnd(day)] },
//       },
//       order: [["createdAt", "DESC"]],
//     });
//     if (txs.length === 0) return empty;

//     const splits = await PaymentSplit.findAll({
//       where: {
//         transactionId: txs.map((t) => t.id),
//         sourceType: "wallet_transaction",
//       },
//     });
//     const users = await User.findAll({
//       where: {
//         id: [
//           ...new Set(txs.map((t) => t.cashierId).filter(Boolean) as string[]),
//         ],
//       },
//       attributes: ["id", "name"],
//     });
//     const nameOf = new Map(users.map((u) => [u.id, u.name]));

//     const totals = { total: 0, count: 0, CASH: 0, CARD: 0, UPI: 0 };
//     const sales = txs.map((t) => {
//       const parts =
//         t.paymentMode === "MIXED"
//           ? splits
//               .filter((s) => s.transactionId === t.id)
//               .map((s) => ({
//                 mode: s.paymentMode as string,
//                 amount: Number(s.amount),
//               }))
//           : [{ mode: String(t.paymentMode), amount: Number(t.finalAmount) }];
//       if (!t.isReversed) {
//         totals.total = r2(totals.total + Number(t.finalAmount));
//         totals.count += 1;
//         for (const p of parts) {
//           if (p.mode === "CASH" || p.mode === "CARD" || p.mode === "UPI") {
//             totals[p.mode] = r2(totals[p.mode] + p.amount);
//           }
//         }
//       }
//       return {
//         id: t.id,
//         receiptNumber: t.receiptNumber,
//         createdAt: t.createdAt,
//         amount: Number(t.finalAmount),
//         parts,
//         isReversed: !!t.isReversed,
//         cashier: t.cashierId ? (nameOf.get(t.cashierId) ?? null) : null,
//       };
//     });
//     return { date: day, totals, sales };
//   }
// }

// export default new QuickSaleService();

import { Op } from "sequelize";
import sequelize from "../db/models/sequelize";
import Card from "../db/models/card";
import Customer from "../db/models/customer";
import Location from "../db/models/location";
import User from "../db/models/user";
import PaymentSplit from "../db/models/paymentSplit";
import WalletTransaction from "../db/models/walletTransaction";
import CashDrawerBalance from "../db/models/cashDrawerBalance";
import cardService from "./card.service";
import auditLogService from "./auditLog.service";
import { istStart, istEnd, istTodayISO } from "../utils/date.util";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import { CreateQuickSaleDTO } from "../dto/quickSale.dto";

export interface Actor {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Quick Sale = "ring up an amount" for a PRIVATE branch (Outdoor / events).
 *
 * It is NOT a new money path. Each private branch has one hidden "Walk-in
 * Sales" account (a system customer + one virtual card). A quick sale is a
 * normal recharge on that card, made through the existing cardService.recharge,
 * so receipt numbering, payment splits, EOD, cash drawer, reversal and
 * payment-mode correction all behave exactly like any other recharge.
 */
class QuickSaleService {
  private assertAtBranch(actor: Actor, locationId: string) {
    if (
      actor.role !== "tenant_super_admin" &&
      !actor.locationIds.includes(locationId)
    ) {
      throw new ForbiddenError(
        "You can only use Quick Sale for your own branch",
      );
    }
  }

  private async privateBranch(tenantId: string, locationId: string) {
    const loc = await Location.findOne({ where: { id: locationId, tenantId } });
    if (!loc) throw new NotFoundError("Branch not found");
    if (!loc.customersPrivate) {
      throw new BadRequestError(
        "Quick Sale is only for branches whose customers are set to private",
      );
    }
    return loc;
  }

  async getAccount(tenantId: string, locationId: string) {
    const customer = await Customer.findOne({
      where: { tenantId, locationId, isSystemAccount: true },
    });
    if (!customer) return null;
    const card = await Card.findOne({
      where: { tenantId, customerId: customer.id },
    });
    if (!card) return null;
    return { customer, card };
  }

  /** What the Quick Sale screen needs on open. */
  async status(actor: Actor, locationId: string) {
    this.assertAtBranch(actor, locationId);
    const loc = await Location.findOne({
      where: { id: locationId, tenantId: actor.tenantId },
    });
    if (!loc) throw new NotFoundError("Branch not found");
    const account = loc.customersPrivate
      ? await this.getAccount(actor.tenantId, locationId)
      : null;
    const drawerRows = await CashDrawerBalance.count({
      where: { tenantId: actor.tenantId, locationId },
    });
    return {
      branchName: loc.name,
      isPrivateBranch: !!loc.customersPrivate,
      accountReady: !!account,
      accountName: account?.customer.name ?? null,
      accountCustomerId: account?.customer.id ?? null,
      drawerReady: drawerRows > 0,
      canSetup: actor.role === "tenant_super_admin",
    };
  }

  /** Super admin only. Safe to call twice - returns the existing account. */
  async ensureAccount(actor: Actor, locationId: string) {
    if (actor.role !== "tenant_super_admin") {
      throw new ForbiddenError(
        "Only a super admin can set up the Walk-in Sales account",
      );
    }
    return this.ensureAccountInternal(actor, locationId);
  }

  /**
   * Creates the hidden Walk-in Sales customer + virtual card if missing.
   * Idempotent. Called automatically when a branch is made private and (as a
   * safety net) on the first sale, so nobody has to create a customer by hand.
   */
  async ensureAccountInternal(
    actor: { tenantId: string; userId: string; role: string },
    locationId: string,
  ) {
    const loc = await this.privateBranch(actor.tenantId, locationId);
    const existing = await this.getAccount(actor.tenantId, locationId);
    if (existing)
      return {
        created: false,
        customerId: existing.customer.id,
        rfidUid: existing.card.rfidUid,
      };

    const base = `QS-${(loc.branchCode || loc.id.slice(0, 6)).toString().toUpperCase()}`;
    let rfid = base;
    for (
      let i = 2;
      await Card.findOne({
        where: { tenantId: actor.tenantId, rfidUid: rfid },
      });
      i++
    ) {
      rfid = `${base}-${i}`;
    }

    const out = await sequelize.transaction(async (transaction) => {
      const customer = await Customer.create(
        {
          tenantId: actor.tenantId,
          locationId,
          name: `${loc.name} - Walk-in Sales`,
          phone: "0000000000",
          email: null,
          dob: null,
          createdBy: actor.userId,
          legacyGuid: null,
          marketingOptOut: true, // never message this account
          vipMode: "off",
          isSystemAccount: true,
        } as any,
        { transaction },
      );
      const card = await Card.create(
        {
          tenantId: actor.tenantId,
          customerId: customer.id,
          issuedLocationId: locationId,
          rfidUid: rfid,
          status: "active",
          cardType: "customer",
          categoryId: null,
          assignedAt: new Date(),
          legacyGuid: null,
        } as any,
        { transaction },
      );
      return { customer, card };
    });

    await auditLogService.log({
      tenantId: actor.tenantId,
      locationId,
      actorId: actor.userId,
      actorRole: actor.role,
      action: "create",
      entityType: "customer",
      entityId: out.customer.id,
      summary: `Walk-in Sales account set up for "${loc.name}" (card ${rfid})`,
      meta: { event: "quick_sale_account" },
    } as any);

    return { created: true, customerId: out.customer.id, rfidUid: rfid };
  }

  async createSale(actor: Actor, data: CreateQuickSaleDTO) {
    this.assertAtBranch(actor, data.locationId);
    await this.privateBranch(actor.tenantId, data.locationId);
    let account = await this.getAccount(actor.tenantId, data.locationId);
    if (!account) {
      await this.ensureAccountInternal(actor, data.locationId);
      account = await this.getAccount(actor.tenantId, data.locationId);
      if (!account)
        throw new BadRequestError(
          "Could not set up Walk-in Sales for this branch",
        );
    }
    const amount = r2(data.amount);
    if (data.splits) {
      const total = r2(data.splits.reduce((s, x) => s + x.amount, 0));
      if (total !== amount) {
        throw new BadRequestError(
          `Split amounts total ${total} but the sale is ${amount} - they must match`,
        );
      }
    }
    // Cash only reaches the drawer if the branch's drawer has been set up. Refuse
    // a cash sale rather than let cash silently miss the drawer.
    const hasCash =
      data.paymentMode === "CASH" ||
      !!data.splits?.some((s) => s.paymentMode === "CASH");
    if (hasCash) {
      const drawer = await CashDrawerBalance.count({
        where: { tenantId: actor.tenantId, locationId: data.locationId },
      });
      if (drawer === 0) {
        throw new BadRequestError(
          "This branch's cash drawer is not set up yet - ask the super admin to set the opening balance first (UPI / card sales still work)",
        );
      }
    }
    const result = await cardService.recharge(actor, account.card.id, {
      locationId: data.locationId,
      amountMain: amount,
      amountBonus: 0,
      paymentMode: data.splits ? undefined : data.paymentMode,
      splits: data.splits,
      referenceId: data.clientRequestId
        ? `quicksale-${data.clientRequestId}`
        : undefined,
    } as any);
    return {
      transactionId: result.transactionId,
      receiptNumber: result.receiptNumber,
      amount: Number(result.finalAmount),
    };
  }

  /** A day's quick sales for one branch (default today, IST). */
  // opts (all optional - without them the result is exactly what it was before):
  //   mode   CASH | UPI | CARD | SPLIT   -> only sales paid that way
  //   status active | reversed            -> hide / show reversed sales
  //   q      part of a receipt number
  //   page + pageSize                     -> return just that page
  // "totals" always cover the WHOLE day (not the filter), so the day's money
  // summary never changes when someone filters the list.
  async listDay(
    actor: Actor,
    locationId: string,
    date?: string,
    opts: {
      mode?: string;
      status?: string;
      q?: string;
      page?: number;
      pageSize?: number;
    } = {},
  ) {
    this.assertAtBranch(actor, locationId);
    const account = await this.getAccount(actor.tenantId, locationId);
    const day = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : istTodayISO();
    const empty = {
      date: day,
      totals: { total: 0, count: 0, CASH: 0, CARD: 0, UPI: 0 },
      sales: [] as any[],
      pagination: {
        page: 1,
        pageSize: opts.pageSize ?? 0,
        total: 0,
        totalPages: 1,
      },
    };
    if (!account) return empty;

    const txs = await WalletTransaction.findAll({
      where: {
        tenantId: actor.tenantId,
        cardId: account.card.id,
        locationId,
        type: "recharge",
        createdAt: { [Op.between]: [istStart(day), istEnd(day)] },
      },
      order: [["createdAt", "DESC"]],
    });
    if (txs.length === 0) return empty;

    const splits = await PaymentSplit.findAll({
      where: {
        transactionId: txs.map((t) => t.id),
        sourceType: "wallet_transaction",
      },
    });
    const users = await User.findAll({
      where: {
        id: [
          ...new Set(txs.map((t) => t.cashierId).filter(Boolean) as string[]),
        ],
      },
      attributes: ["id", "name"],
    });
    const nameOf = new Map(users.map((u) => [u.id, u.name]));

    const totals = { total: 0, count: 0, CASH: 0, CARD: 0, UPI: 0 };
    const sales = txs.map((t) => {
      const parts =
        t.paymentMode === "MIXED"
          ? splits
              .filter((s) => s.transactionId === t.id)
              .map((s) => ({
                mode: s.paymentMode as string,
                amount: Number(s.amount),
              }))
          : [{ mode: String(t.paymentMode), amount: Number(t.finalAmount) }];
      if (!t.isReversed) {
        totals.total = r2(totals.total + Number(t.finalAmount));
        totals.count += 1;
        for (const p of parts) {
          if (p.mode === "CASH" || p.mode === "CARD" || p.mode === "UPI") {
            totals[p.mode] = r2(totals[p.mode] + p.amount);
          }
        }
      }
      return {
        id: t.id,
        receiptNumber: t.receiptNumber,
        createdAt: t.createdAt,
        amount: Number(t.finalAmount),
        parts,
        isReversed: !!t.isReversed,
        cashier: t.cashierId ? (nameOf.get(t.cashierId) ?? null) : null,
      };
    });

    // ----- optional filters + paging (the list only, never the totals) -----
    let shown = sales;
    if (opts.mode === "CASH" || opts.mode === "UPI" || opts.mode === "CARD") {
      shown = shown.filter((s) => s.parts.some((p) => p.mode === opts.mode));
    } else if (opts.mode === "SPLIT") {
      shown = shown.filter((s) => s.parts.length > 1);
    }
    if (opts.status === "active") shown = shown.filter((s) => !s.isReversed);
    else if (opts.status === "reversed")
      shown = shown.filter((s) => s.isReversed);
    const needle = (opts.q ?? "").trim().toLowerCase();
    if (needle) {
      shown = shown.filter((s) =>
        String(s.receiptNumber ?? "")
          .toLowerCase()
          .includes(needle),
      );
    }
    const total = shown.length;
    const pageSize =
      opts.pageSize && opts.pageSize > 0 ? Math.min(opts.pageSize, 100) : 0;
    if (pageSize) {
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const page = Math.min(Math.max(1, opts.page ?? 1), totalPages);
      shown = shown.slice((page - 1) * pageSize, page * pageSize);
      return {
        date: day,
        totals,
        sales: shown,
        pagination: { page, pageSize, total, totalPages },
      };
    }
    return {
      date: day,
      totals,
      sales: shown,
      pagination: { page: 1, pageSize: 0, total, totalPages: 1 },
    };
  }
}

export default new QuickSaleService();
