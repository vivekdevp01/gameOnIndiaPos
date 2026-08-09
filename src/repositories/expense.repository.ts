import Expense from "../db/models/expense";
import TenantScopedRepository from "./tenant.scoped.repository";

class ExpenseRepository extends TenantScopedRepository<Expense> {
  constructor() {
    super(Expense);
  }
}

export default new ExpenseRepository();
