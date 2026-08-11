import ExpenseAuditLog from "../db/models/expenseAuditLog";
import User from "../db/models/user";
import TenantScopedRepository from "./tenant.scoped.repository";

class ExpenseAuditLogRepository extends TenantScopedRepository<ExpenseAuditLog> {
  constructor() {
    super(ExpenseAuditLog);
  }

  async findByExpenseForTenant(tenantId: string, expenseId: string) {
    return this.findAllForTenant(tenantId, {
      where: { expenseId } as any,
      include: [{ model: User, as: "editor", attributes: ["id", "name"] }], // NEW - who made this edit
      order: [["createdAt", "DESC"]],
    });
  }
}

export default new ExpenseAuditLogRepository();
