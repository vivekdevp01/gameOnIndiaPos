// // import WalletTransaction from "../db/models/walletTransaction";
// // import TenantScopedRepository from "./tenant.scoped.repository";
// // import { Transaction } from "sequelize";

// // class WalletTransactionRepository extends TenantScopedRepository<WalletTransaction> {
// //   constructor() {
// //     super(WalletTransaction);
// //   }

// //   async findByCardForTenant(tenantId: string, cardId: string) {
// //     return this.findAllForTenant(tenantId, {
// //       where: { cardId } as any,
// //       order: [["createdAt", "DESC"]],
// //       limit: 50,
// //     });
// //   }

// //   async referenceExists(
// //     tenantId: string,
// //     referenceId: string,
// //   ): Promise<boolean> {
// //     return this.existsForTenant(tenantId, { referenceId } as any);
// //   }

// //   async createWithinTransaction(
// //     tenantId: string,
// //     data: any,
// //     transaction: Transaction,
// //   ) {
// //     return this.createForTenant(tenantId, data, { transaction });
// //   }

// //   async findLatestForCard(tenantId: string, cardId: string) {
// //     const rows = await this.findAllForTenant(tenantId, {
// //       where: { cardId } as any,
// //       order: [["createdAt", "DESC"]],
// //       limit: 1,
// //     });
// //     return rows[0] ?? null;
// //   }

// //   // Paginated detail rows for the report table.
// //   async findForReport(
// //     tenantId: string,
// //     where: any,
// //     limit: number,
// //     offset: number,
// //   ) {
// //     return this.findAllForTenant(tenantId, {
// //       where,
// //       order: [["createdAt", "DESC"]],
// //       limit,
// //       offset,
// //     });
// //   }

// //   // Full matching set (no pagination) - used only for computing summary
// //   // totals, since those need to reflect the whole selected date range.
// //   async findAllForReport(tenantId: string, where: any) {
// //     return this.findAllForTenant(tenantId, { where });
// //   }

// //   async countForReport(tenantId: string, where: any) {
// //     return this.countForTenant(tenantId, where);
// //   }
// // }
// // export default new WalletTransactionRepository();

// import WalletTransaction from "../db/models/walletTransaction";
// import TenantScopedRepository from "./tenant.scoped.repository";
// import { Op, Transaction, WhereOptions, literal } from "sequelize";

// class WalletTransactionRepository extends TenantScopedRepository<WalletTransaction> {
//   constructor() {
//     super(WalletTransaction);
//   }

//   // One page of a card's history (including earlier cards it replaced),
//   // filtered and counted IN THE DATABASE. The old approach loaded only
//   // the newest 50 rows per card and then filtered/paged them in memory,
//   // so on a busy card the original recharge (older than the latest 50
//   // plays) vanished from the Wallet tab and the totals were capped at 50.
//   //
//   // "wallet" = money-in-the-wallet events; a reversal counts as wallet
//   // when it took money away and moved no tickets. "activity" = the rest.
//   async findHistoryPageForTenant(
//     tenantId: string,
//     chain: { cardId: string; assignedAt: Date | null }[],
//     kind: "wallet" | "activity" | undefined,
//     page: number,
//     pageSize: number,
//   ) {
//     const cardCond = {
//       [Op.or]: chain.map((c) =>
//         c.assignedAt
//           ? { cardId: c.cardId, createdAt: { [Op.gte]: c.assignedAt } }
//           : { cardId: c.cardId },
//       ),
//     };
//     const walletCond = {
//       [Op.or]: [
//         {
//           type: {
//             [Op.in]: [
//               "recharge",
//               "refund",
//               "reissue_fee",
//               "migration_credit",
//               "merge_credit",
//               "adjustment",
//             ],
//           },
//         },
//         {
//           type: "reversal",
//           amountTickets: 0,
//           [Op.and]: [literal("(amount_main + amount_bonus) <= 0")],
//         },
//       ],
//     };
//     const conds: any[] = [cardCond];
//     if (kind === "wallet") conds.push(walletCond);
//     if (kind === "activity") conds.push({ [Op.not]: walletCond });
//     return this.findAndCountForTenant(tenantId, {
//       where: { [Op.and]: conds } as unknown as WhereOptions<WalletTransaction>,
//       order: [
//         ["createdAt", "DESC"],
//         ["id", "DESC"],
//       ],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });
//   }

//   async findByCardForTenant(tenantId: string, cardId: string) {
//     return this.findAllForTenant(tenantId, {
//       where: { cardId } as any,
//       order: [["createdAt", "DESC"]],
//       limit: 50,
//     });
//   }

//   async referenceExists(
//     tenantId: string,
//     referenceId: string,
//   ): Promise<boolean> {
//     return this.existsForTenant(tenantId, { referenceId } as any);
//   }

//   async createWithinTransaction(
//     tenantId: string,
//     data: any,
//     transaction: Transaction,
//   ) {
//     return this.createForTenant(tenantId, data, { transaction });
//   }

//   async findLatestForCard(tenantId: string, cardId: string) {
//     const rows = await this.findAllForTenant(tenantId, {
//       where: { cardId } as any,
//       order: [["createdAt", "DESC"]],
//       limit: 1,
//     });
//     return rows[0] ?? null;
//   }

//   // Paginated detail rows for the report table.
//   async findForReport(
//     tenantId: string,
//     where: any,
//     limit: number,
//     offset: number,
//   ) {
//     return this.findAllForTenant(tenantId, {
//       where,
//       order: [["createdAt", "DESC"]],
//       limit,
//       offset,
//     });
//   }

//   // Full matching set (no pagination) - used only for computing summary
//   // totals, since those need to reflect the whole selected date range.
//   async findAllForReport(tenantId: string, where: any) {
//     return this.findAllForTenant(tenantId, { where });
//   }

//   async countForReport(tenantId: string, where: any) {
//     return this.countForTenant(tenantId, where);
//   }
// }
// export default new WalletTransactionRepository();
// import WalletTransaction from "../db/models/walletTransaction";
// import TenantScopedRepository from "./tenant.scoped.repository";
// import { Transaction } from "sequelize";

// class WalletTransactionRepository extends TenantScopedRepository<WalletTransaction> {
//   constructor() {
//     super(WalletTransaction);
//   }

//   async findByCardForTenant(tenantId: string, cardId: string) {
//     return this.findAllForTenant(tenantId, {
//       where: { cardId } as any,
//       order: [["createdAt", "DESC"]],
//       limit: 50,
//     });
//   }

//   async referenceExists(
//     tenantId: string,
//     referenceId: string,
//   ): Promise<boolean> {
//     return this.existsForTenant(tenantId, { referenceId } as any);
//   }

//   async createWithinTransaction(
//     tenantId: string,
//     data: any,
//     transaction: Transaction,
//   ) {
//     return this.createForTenant(tenantId, data, { transaction });
//   }

//   async findLatestForCard(tenantId: string, cardId: string) {
//     const rows = await this.findAllForTenant(tenantId, {
//       where: { cardId } as any,
//       order: [["createdAt", "DESC"]],
//       limit: 1,
//     });
//     return rows[0] ?? null;
//   }

//   // Paginated detail rows for the report table.
//   async findForReport(
//     tenantId: string,
//     where: any,
//     limit: number,
//     offset: number,
//   ) {
//     return this.findAllForTenant(tenantId, {
//       where,
//       order: [["createdAt", "DESC"]],
//       limit,
//       offset,
//     });
//   }

//   // Full matching set (no pagination) - used only for computing summary
//   // totals, since those need to reflect the whole selected date range.
//   async findAllForReport(tenantId: string, where: any) {
//     return this.findAllForTenant(tenantId, { where });
//   }

//   async countForReport(tenantId: string, where: any) {
//     return this.countForTenant(tenantId, where);
//   }
// }
// export default new WalletTransactionRepository();

import WalletTransaction from "../db/models/walletTransaction";
import TenantScopedRepository from "./tenant.scoped.repository";
import { Op, Transaction, WhereOptions, literal } from "sequelize";

class WalletTransactionRepository extends TenantScopedRepository<WalletTransaction> {
  constructor() {
    super(WalletTransaction);
  }

  // One page of a card's history (including earlier cards it replaced),
  // filtered and counted IN THE DATABASE. The old approach loaded only
  // the newest 50 rows per card and then filtered/paged them in memory,
  // so on a busy card the original recharge (older than the latest 50
  // plays) vanished from the Wallet tab and the totals were capped at 50.
  //
  // "wallet" = money-in-the-wallet events; a reversal counts as wallet
  // when it took money away and moved no tickets. "activity" = the rest.
  async findHistoryPageForTenant(
    tenantId: string,
    chain: { cardId: string; assignedAt: Date | null }[],
    kind: "wallet" | "activity" | undefined,
    page: number,
    pageSize: number,
  ) {
    const cardCond = {
      [Op.or]: chain.map((c) =>
        c.assignedAt
          ? { cardId: c.cardId, createdAt: { [Op.gte]: c.assignedAt } }
          : { cardId: c.cardId },
      ),
    };
    const walletCond = {
      [Op.or]: [
        {
          type: {
            [Op.in]: [
              "recharge",
              "refund",
              "reissue_fee",
              "migration_credit",
              "merge_credit",
              "adjustment",
              "balance_refund", // NEW - card balance refund (money handed back)
              "conversion", // NEW - ticket / bonus / main conversion
            ],
          },
        },
        {
          type: "reversal",
          amountTickets: 0,
          [Op.and]: [literal("(amount_main + amount_bonus) <= 0")],
        },
      ],
    };
    const conds: any[] = [cardCond];
    if (kind === "wallet") conds.push(walletCond);
    if (kind === "activity") conds.push({ [Op.not]: walletCond });
    return this.findAndCountForTenant(tenantId, {
      where: { [Op.and]: conds } as unknown as WhereOptions<WalletTransaction>,
      order: [
        ["createdAt", "DESC"],
        ["id", "DESC"],
      ],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });
  }

  async findByCardForTenant(tenantId: string, cardId: string) {
    return this.findAllForTenant(tenantId, {
      where: { cardId } as any,
      order: [["createdAt", "DESC"]],
      limit: 50,
    });
  }

  async referenceExists(
    tenantId: string,
    referenceId: string,
  ): Promise<boolean> {
    return this.existsForTenant(tenantId, { referenceId } as any);
  }

  async createWithinTransaction(
    tenantId: string,
    data: any,
    transaction: Transaction,
  ) {
    return this.createForTenant(tenantId, data, { transaction });
  }

  async findLatestForCard(tenantId: string, cardId: string) {
    const rows = await this.findAllForTenant(tenantId, {
      where: { cardId } as any,
      order: [["createdAt", "DESC"]],
      limit: 1,
    });
    return rows[0] ?? null;
  }

  // Paginated detail rows for the report table.
  async findForReport(
    tenantId: string,
    where: any,
    limit: number,
    offset: number,
  ) {
    return this.findAllForTenant(tenantId, {
      where,
      order: [["createdAt", "DESC"]],
      limit,
      offset,
    });
  }

  // Full matching set (no pagination) - used only for computing summary
  // totals, since those need to reflect the whole selected date range.
  async findAllForReport(tenantId: string, where: any) {
    return this.findAllForTenant(tenantId, { where });
  }

  async countForReport(tenantId: string, where: any) {
    return this.countForTenant(tenantId, where);
  }
}
export default new WalletTransactionRepository();
