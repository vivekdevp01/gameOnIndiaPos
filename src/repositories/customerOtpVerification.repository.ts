import CustomerOtpVerification from "../db/models/customerOtpVerification";
import TenantScopedRepository from "./tenant.scoped.repository";
import { Op } from "sequelize";

class CustomerOtpVerificationRepository extends TenantScopedRepository<CustomerOtpVerification> {
  constructor() {
    super(CustomerOtpVerification);
  }

  async findActiveForPhone(tenantId: string, phone: string) {
    return this.findOneForTenant(tenantId, {
      phone,
      expiresAt: { [Op.gt]: new Date() },
    } as any);
  }

  async createForPhone(
    tenantId: string,
    phone: string,
    codeHash: string,
    expiresAt: Date,
  ) {
    return CustomerOtpVerification.create({
      tenantId,
      phone,
      codeHash,
      expiresAt,
    });
  }

  async incrementAttempts(id: string) {
    const row = await CustomerOtpVerification.findByPk(id);
    if (!row) return null;
    await row.update({ attempts: row.attempts + 1 });
    return row;
  }

  async markVerified(id: string, verifiedTokenExpiresAt: Date) {
    const row = await CustomerOtpVerification.findByPk(id);
    if (!row) return null;
    await row.update({ verifiedAt: new Date(), verifiedTokenExpiresAt });
    return row;
  }
}

export default new CustomerOtpVerificationRepository();
