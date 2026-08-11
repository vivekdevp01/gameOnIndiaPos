import Expense from "../db/models/expense";
import User from "../db/models/user";
import TenantScopedRepository from "./tenant.scoped.repository";

class ExpenseRepository extends TenantScopedRepository<Expense> {
  constructor() {
    super(Expense);
  }
   async findAndCountForTenantWithCreator(tenantId: string, options: any) {
    return this.findAndCountForTenant(tenantId, {
      ...options,
      include: [{ model: User, as: "creator", attributes: ["id", "name"] }],
    });
  }
}

export default new ExpenseRepository();
