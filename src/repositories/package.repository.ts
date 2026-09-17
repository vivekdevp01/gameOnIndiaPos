

import Package from "../db/models/package";
import User from "../db/models/user";
import TenantScopedRepository from "./tenant.scoped.repository";

class PackageRepository extends TenantScopedRepository<Package> {
  constructor() {
    super(Package);
  }

  // NEW - eager-loads the creator's name for the "who created this"
  // column, same pattern as Expense's creatorName resolution.
  async findAllForTenantWithCreator(tenantId: string, options: any) {
    return this.findAllForTenant(tenantId, {
      ...options,
      include: [{ model: User, as: "creator", attributes: ["id", "name"] }],
    });
  }
}
export default new PackageRepository();
