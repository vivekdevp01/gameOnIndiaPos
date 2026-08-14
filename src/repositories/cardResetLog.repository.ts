import CardResetLog from "../db/models/cardResetingLog";
import TenantScopedRepository from "./tenant.scoped.repository";

class CardResetLogRepository extends TenantScopedRepository<CardResetLog> {
  constructor() {
    super(CardResetLog);
  }
}
export default new CardResetLogRepository();
