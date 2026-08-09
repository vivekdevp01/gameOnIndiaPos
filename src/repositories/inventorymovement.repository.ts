import InventoryMovement from "../db/models/inventoryMovement";
import TenantScopedRepository from "./tenant.scoped.repository";
import { Transaction } from "sequelize";

class InventoryMovementRepository extends TenantScopedRepository<InventoryMovement> {
  constructor() {
    super(InventoryMovement);
  }

  async findByItemForTenant(tenantId: string, itemId: string) {
    return this.findAllForTenant(tenantId, {
      where: { itemId } as any,
      order: [["createdAt", "DESC"]],
    });
  }

  async createWithinTransaction(tenantId: string, data: any, transaction: Transaction) {
    return this.createForTenant(tenantId, data, { transaction });
  }
}

export default new InventoryMovementRepository();