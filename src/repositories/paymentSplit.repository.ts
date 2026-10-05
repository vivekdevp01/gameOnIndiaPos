// import PaymentSplit from "../db/models/paymentSplit";
// import TenantScopedRepository from "./tenant.scoped.repository";
// import { Transaction } from "sequelize";

// class PaymentSplitRepository extends TenantScopedRepository<PaymentSplit> {
//   constructor() {
//     super(PaymentSplit);
//   }

//   async createManyWithinTransaction(
//     tenantId: string,
//     transactionId: string,
//     splits: { paymentMode: string; amount: number }[],
//     dbTransaction: Transaction,
//   ) {
//     const rows = splits.map((s) => ({
//       tenantId,
//       transactionId,
//       paymentMode: s.paymentMode,
//       amount: s.amount.toFixed(2),
//     }));
//     return PaymentSplit.bulkCreate(rows as any, { transaction: dbTransaction });
//   }

//   async findByTransaction(tenantId: string, transactionId: string) {
//     return this.findAllForTenant(tenantId, { where: { transactionId } as any });
//   }
// }
// export default new PaymentSplitRepository();

import PaymentSplit from "../db/models/paymentSplit";
import TenantScopedRepository from "./tenant.scoped.repository";
import { Transaction } from "sequelize";

class PaymentSplitRepository extends TenantScopedRepository<PaymentSplit> {
  constructor() {
    super(PaymentSplit);
  }

  // NEW (Phase B) - sourceType is additive and optional, defaulting
  // to "wallet_transaction" so every EXISTING call site
  // (card.service.ts's recharge() and registerCustomerWithCard(),
  // which only ever pass 4 arguments) keeps working completely
  // unchanged. Only directSale.service.ts passes "direct_sale"
  // explicitly - required now, since transactionId there is a
  // direct_sales.id, not a wallet_transactions.id (see the Phase B
  // migration and paymentSplit.ts model for why that distinction
  // matters).
  async createManyWithinTransaction(
    tenantId: string,
    transactionId: string,
    splits: { paymentMode: string; amount: number }[],
    dbTransaction: Transaction,
    sourceType: "wallet_transaction" | "direct_sale" = "wallet_transaction",
  ) {
    const rows = splits.map((s) => ({
      tenantId,
      transactionId,
      sourceType,
      paymentMode: s.paymentMode,
      amount: s.amount.toFixed(2),
    }));
    return PaymentSplit.bulkCreate(rows as any, { transaction: dbTransaction });
  }

  // NEW (Phase B) - sourceType is optional here too; omitting it
  // keeps the old behavior (every split row for that transactionId,
  // regardless of origin). Passed explicitly wherever a caller
  // genuinely needs to disambiguate - e.g. the cash drawer hooks
  // reading a direct sale's split rows, where a collision with an
  // unrelated wallet_transactions id of the same UUID is
  // astronomically unlikely but filtering explicitly costs nothing
  // and removes the question entirely.
  async findByTransaction(
    tenantId: string,
    transactionId: string,
    sourceType?: "wallet_transaction" | "direct_sale",
  ) {
    const where: any = { transactionId };
    if (sourceType) where.sourceType = sourceType;
    return this.findAllForTenant(tenantId, { where } as any);
  }
}
export default new PaymentSplitRepository();
