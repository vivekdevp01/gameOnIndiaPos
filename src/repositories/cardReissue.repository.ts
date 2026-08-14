import CardReissue from "../db/models/cardReissue";
import Card from "../db/models/card";
import TenantScopedRepository from "./tenant.scoped.repository";

class CardReissueRepository extends TenantScopedRepository<CardReissue> {
  constructor() {
    super(CardReissue);
  }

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
      include: [
        { model: Card, as: "oldCard", attributes: ["rfidUid"] },
        { model: Card, as: "newCard", attributes: ["rfidUid"] },
      ],
    });
  }

  async findAllForReport(tenantId: string, where: any) {
    return this.findAllForTenant(tenantId, { where });
  }

  async countForReport(tenantId: string, where: any) {
    return this.countForTenant(tenantId, where);
  }
}
export default new CardReissueRepository();
