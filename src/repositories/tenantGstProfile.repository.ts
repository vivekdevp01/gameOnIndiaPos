import TenantGstProfile from "../db/models/tenantGstProfile";
import TenantScopedRepository from "./tenant.scoped.repository";

class TenantGstProfileRepository extends TenantScopedRepository<TenantGstProfile> {
  constructor() {
    super(TenantGstProfile);
  }

  async findActiveForTenant(tenantId: string) {
    return this.findAllForTenant(tenantId, {
      where: { status: "active" } as any,
      order: [["createdAt", "ASC"]],
    });
  }
}
export default new TenantGstProfileRepository();
