import Package from "../db/models/package";
import TenantScopedRepository from "./tenant.scoped.repository";

class PackageRepository extends TenantScopedRepository<Package> {
  constructor() {
    super(Package);
  }
  async findActiveForTenant(tenantId: string) {
    return this.findAllForTenant(tenantId, {
      where: { status: "active" } as any,
    });
  }
}
export default new PackageRepository();
