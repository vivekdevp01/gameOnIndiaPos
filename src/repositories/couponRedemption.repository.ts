import CouponRedemption from "../db/models/couponRedemption";
import TenantScopedRepository from "./tenant.scoped.repository";

class CouponRedemptionRepository extends TenantScopedRepository<CouponRedemption> {
  constructor() {
    super(CouponRedemption);
  }

  async countForCustomer(
    tenantId: string,
    couponId: string,
    customerId: string,
  ) {
    return this.countForTenant(tenantId, { couponId, customerId } as any);
  }
}
export default new CouponRedemptionRepository();
