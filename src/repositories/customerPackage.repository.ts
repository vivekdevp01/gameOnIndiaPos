import CustomerPackage from "../db/models/customerPackage";
import Package from "../db/models/package";
import { Op } from "sequelize";
import TenantScopedRepository from "./tenant.scoped.repository";

class CustomerPackageRepository extends TenantScopedRepository<CustomerPackage> {
  constructor() {
    super(CustomerPackage);
  }

  async findForCustomer(tenantId: string, customerId: string) {
    return this.findAllForTenant(tenantId, {
      where: { customerId } as any,
      include: [{ model: Package }],
      order: [["createdAt", "DESC"]],
    });
  }

  // NEW - the actual enforcement query. Is there an active, still-open
  // timed session on this specific card right now? This is what
  // readerGateway.service.ts's cardSwipe() checks before falling back to
  // normal money-balance authorization.
  async findActiveTimedSessionForCard(tenantId: string, cardId: string) {
    return this.findOneForTenant(tenantId, {
      cardId,
      status: "active",
      sessionExpiresAt: { [Op.gt]: new Date() },
    } as any);
  }
}
export default new CustomerPackageRepository();
