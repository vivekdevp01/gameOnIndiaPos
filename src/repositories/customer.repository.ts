import Customer from "../db/models/customer";
import Card from "../db/models/card";
import TenantScopedRepository from "./tenant.scoped.repository";
import { Op } from "sequelize";

class CustomerRepository extends TenantScopedRepository<Customer> {
  constructor() {
    super(Customer);
  }

  async findByPhoneForTenant(tenantId: string, phone: string) {
    return this.findOneForTenant(tenantId, { phone } as any);
  }

  // Powers the cashier's "search by name or phone" lookup - partial
  // match on either field, scoped to the tenant as always.
  async searchForTenant(tenantId: string, query: string) {
    return this.findAllForTenant(tenantId, {
      where: {
        [Op.or]: [
          { name: { [Op.like]: `%${query}%` } },
          { phone: { [Op.like]: `%${query}%` } },
        ],
      } as any,
      include: [{ model: Card }],
      limit: 20,
    });
  }
}

export default new CustomerRepository();
