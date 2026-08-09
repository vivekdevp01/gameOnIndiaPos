import Redemption from "../db/models/redemption";
import TenantScopedRepository from "./tenant.scoped.repository";
import { Transaction } from "sequelize";

class RedemptionRepository extends TenantScopedRepository<Redemption> {
  constructor() {
    super(Redemption);
  }

  async createWithinTransaction(tenantId: string, data: any, transaction: Transaction) {
    return this.createForTenant(tenantId, data, { transaction });
  }
}

export default new RedemptionRepository();