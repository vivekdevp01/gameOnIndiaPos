import PaymentSplit from "../db/models/paymentSplit";
import TenantScopedRepository from "./tenant.scoped.repository";
import { Transaction } from "sequelize";

class PaymentSplitRepository extends TenantScopedRepository<PaymentSplit> {
  constructor() {
    super(PaymentSplit);
  }

  async createManyWithinTransaction(
    tenantId: string,
    transactionId: string,
    splits: { paymentMode: string; amount: number }[],
    dbTransaction: Transaction,
  ) {
    const rows = splits.map((s) => ({
      tenantId,
      transactionId,
      paymentMode: s.paymentMode,
      amount: s.amount.toFixed(2),
    }));
    return PaymentSplit.bulkCreate(rows as any, { transaction: dbTransaction });
  }

  async findByTransaction(tenantId: string, transactionId: string) {
    return this.findAllForTenant(tenantId, { where: { transactionId } as any });
  }
}
export default new PaymentSplitRepository();
