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

  // Idempotency check - same reference_id for this tenant means "already processed."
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
}
export default new WalletTransactionRepository();
