import ExpenseAuditLog from "../db/models/expenseAuditLog";
import TenantScopedRepository from "./tenant.scoped.repository";

class ExpenseAuditLogRepository extends TenantScopedRepository<ExpenseAuditLog> {
  constructor() {
    super(ExpenseAuditLog);
  }

  async findByExpenseForTenant(tenantId: string, expenseId: string) {
    return this.findAllForTenant(tenantId, {
      where: { expenseId } as any,
      order: [["createdAt", "DESC"]],
    });
  }
}

export default new ExpenseAuditLogRepository();