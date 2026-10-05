// import CouponRedemption from "../db/models/couponRedemption";
// import TenantScopedRepository from "./tenant.scoped.repository";

// class CouponRedemptionRepository extends TenantScopedRepository<CouponRedemption> {
//   constructor() {
//     super(CouponRedemption);
//   }

//   async countForCustomer(
//     tenantId: string,
//     couponId: string,
//     customerId: string,
//   ) {
//     return this.countForTenant(tenantId, { couponId, customerId } as any);
//   }
// }
// export default new CouponRedemptionRepository();
import { Transaction } from "sequelize";
import CouponRedemption from "../db/models/couponRedemption";
import TenantScopedRepository from "./tenant.scoped.repository";

class CouponRedemptionRepository extends TenantScopedRepository<CouponRedemption> {
  constructor() {
    super(CouponRedemption);
  }

  // NEW (Phase A) - optional transaction, so this can run on the SAME
  // connection as the coupon-row lock it's being checked under (see
  // coupon.service.ts applyCouponWithinTransaction). Purely additive -
  // every existing caller that doesn't pass a transaction behaves
  // exactly as before.
  async countForCustomer(
    tenantId: string,
    couponId: string,
    customerId: string,
    options: { transaction?: Transaction } = {},
  ) {
    return this.countForTenant(
      tenantId,
      { couponId, customerId } as any,
      options,
    );
  }
}
export default new CouponRedemptionRepository();
