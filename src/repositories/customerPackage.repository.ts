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

  // Is there an active, still-open timed session on this specific card
  // right now? This is what readerGateway.service.ts's cardSwipe()
  // checks before falling back to normal money-balance authorization.
  async findActiveTimedSessionForCard(tenantId: string, cardId: string) {
    return this.findOneForTenant(tenantId, {
      cardId,
      status: "active",
      sessionExpiresAt: { [Op.gt]: new Date() },
    } as any);
  }

  // NEW - used by report.service.ts's getCustomerPackageReport(). The
  // FULL matching set, no pagination - needed because that report
  // filters by packageType, which lives on the associated Package row,
  // not on customer_packages itself, so pagination/filtering happens
  // in JS after this returns everything in the date range.
  async findAllForReport(tenantId: string, where: any) {
    return this.findAllForTenant(tenantId, {
      where,
      include: [{ model: Package }],
    });
  }

  // Not currently called (getCustomerPackageReport paginates in JS
  // instead), but added for consistency with every other report
  // repository (wallettransaction, cardReissue) in case a future report
  // needs direct DB-level pagination here.
  async findForReport(
    tenantId: string,
    where: any,
    limit: number,
    offset: number,
  ) {
    return this.findAllForTenant(tenantId, {
      where,
      order: [["createdAt", "DESC"]],
      limit,
      offset,
      include: [{ model: Package }],
    });
  }

  async countForReport(tenantId: string, where: any) {
    return this.countForTenant(tenantId, where);
  }
}
export default new CustomerPackageRepository();
