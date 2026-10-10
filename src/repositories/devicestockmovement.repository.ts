import { Transaction } from "sequelize";
import DeviceStockMovement from "../db/models/deviceStockMovement";
import TenantScopedRepository from "./tenant.scoped.repository";

class DeviceStockMovementRepository extends TenantScopedRepository<DeviceStockMovement> {
  constructor() {
    super(DeviceStockMovement);
  }

  async findByDeviceStockForTenant(tenantId: string, deviceStockId: string) {
    return this.findAllForTenant(tenantId, {
      where: { deviceStockId } as any,
      order: [["createdAt", "DESC"]],
    });
  }

  // Phase 3's idempotency check - "has this exact win-tickets request
  // already been applied to this device's stock?" Same purpose as
  // DeviceTicketEvent's own UNIQUE(device_id, request_id): a retried
  // CARD_SWIPE call must never deduct the same win twice.
  async findByReferenceForTenant(
    tenantId: string,
    deviceStockId: string,
    referenceId: string,
    options: { transaction?: Transaction } = {},
  ) {
    return this.findOneForTenant(
      tenantId,
      { deviceStockId, referenceId } as any,
      { transaction: options.transaction },
    );
  }

  async createWithinTransaction(
    tenantId: string,
    data: any,
    transaction: Transaction,
  ) {
    return this.createForTenant(tenantId, data, { transaction });
  }
}

export default new DeviceStockMovementRepository();
