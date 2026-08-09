import Prize from "../db/models/prize";
import TenantScopedRepository from "./tenant.scoped.repository";

class PrizeRepository extends TenantScopedRepository<Prize> {
  constructor() {
    super(Prize);
  }
}

export default new PrizeRepository();
