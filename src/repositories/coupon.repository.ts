import Coupon from "../db/models/coupon";
import TenantScopedRepository from "./tenant.scoped.repository";

class CouponRepository extends TenantScopedRepository<Coupon> {
  constructor() {
    super(Coupon);
  }

  async findByCodeForTenant(tenantId: string, code: string) {
    return this.findOneForTenant(tenantId, { code: code.toUpperCase() } as any);
  }
}

export default new CouponRepository();
