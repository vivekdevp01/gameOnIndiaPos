// import Coupon from "../db/models/coupon";
// import TenantScopedRepository from "./tenant.scoped.repository";

// class CouponRepository extends TenantScopedRepository<Coupon> {
//   constructor() {
//     super(Coupon);
//   }

//   async findByCodeForTenant(tenantId: string, code: string) {
//     return this.findOneForTenant(tenantId, { code: code.toUpperCase() } as any);
//   }
// }

// export default new CouponRepository();
import { Transaction } from "sequelize";
import Coupon from "../db/models/coupon";
import TenantScopedRepository from "./tenant.scoped.repository";

class CouponRepository extends TenantScopedRepository<Coupon> {
  constructor() {
    super(Coupon);
  }

  async findByCodeForTenant(tenantId: string, code: string) {
    return this.findOneForTenant(tenantId, { code: code.toUpperCase() } as any);
  }

  // NEW (Phase A) - row-locked read, used ONLY inside the sale's own
  // transaction (card.service.ts recharge() / registerCustomerWithCard()).
  // SELECT ... FOR UPDATE here is the entire fix for the usedCount
  // race condition: a second concurrent sale on the SAME coupon code
  // genuinely blocks at this line until the first sale's transaction
  // commits or rolls back, so two sales can never both read the same
  // "usedCount" and both believe there's room left.
  async findByCodeForTenantLocked(
    tenantId: string,
    code: string,
    transaction: Transaction,
  ) {
    return this.model.findOne({
      where: { tenantId, code: code.toUpperCase().trim() } as any,
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
  }
}

export default new CouponRepository();
