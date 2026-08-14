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

//   // Idempotency check - same reference_id for this tenant means "already processed."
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
//   // add this method to the existing class:
//   async findLatestForCard(tenantId: string, cardId: string) {
//     const rows = await this.findAllForTenant(tenantId, {
//       where: { cardId } as any,
//       order: [["createdAt", "DESC"]],
//       limit: 1,
//     });
//     return rows[0] ?? null;
//   }
// }
// export default new WalletTransactionRepository();
import WalletTransaction from "../db/models/walletTransaction";
import TenantScopedRepository from "./tenant.scoped.repository";
import { Transaction } from "sequelize";

class WalletTransactionRepository extends TenantScopedRepository<WalletTransaction> {
  constructor() {
    super(WalletTransaction);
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
