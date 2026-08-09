import InventoryItem from "../db/models/inventoryItem";
import TenantScopedRepository from "./tenant.scoped.repository";

class InventoryItemRepository extends TenantScopedRepository<InventoryItem> {
  constructor() {
    super(InventoryItem);
  }

  async findByCategoryForTenant(tenantId: string, category?: string) {
    return this.findAllForTenant(tenantId, {
      where: (category ? { category } : {}) as any,
      order: [["name", "ASC"]],
    });
  }
}

export default new InventoryItemRepository();