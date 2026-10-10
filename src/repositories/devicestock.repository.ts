import { Transaction } from "sequelize";
import DeviceStock from "../db/models/deviceStock";
import TenantScopedRepository from "./tenant.scoped.repository";

class DeviceStockRepository extends TenantScopedRepository<DeviceStock> {
  constructor() {
    super(DeviceStock);
  }

  async findByDeviceForTenant(tenantId: string, deviceId: string) {
    return this.findAllForTenant(tenantId, {
      where: { deviceId } as any,
      include: [{ association: "item" }],
      order: [["createdAt", "ASC"]],
    });
  }

  // Phase 4 (low-stock visibility) - every device_stock row across the
  // given branch(es), with its device and item attached, so the
  // service layer can filter down to just the low/out-of-stock ones
  // without a second round-trip. locationIds omitted/undefined means
  // "every branch this tenant has" (tenant_super_admin); passed as an
  // array it's the exact same `locationScope` shape device.service.ts/
  // inventory.service.ts already use for a location_admin.
  async findAllWithContextForTenant(tenantId: string, locationIds?: string[]) {
    const where: any = {};
    if (locationIds) where.locationId = locationIds;
    return this.findAllForTenant(tenantId, {
      where,
      include: [
        { association: "item" },
        { association: "Device", attributes: ["id", "name", "locationId"] },
      ],
      order: [["quantity", "ASC"]],
    } as any);
  }

  // Phase 3 (auto-deduct on win) and Phase 2 (load stock) both need
  // the single (device, item) row, locked, inside a transaction -
  // this is the one lookup both of those will share. Pass
  // `lock: true` to get the SAME row-locking pattern
  // inventory.service.ts's adjustStock already uses
  // (Transaction.LOCK.UPDATE) - required whenever a caller is about
  // to read-then-write this row inside a transaction, so two
  // concurrent requests (e.g. two near-simultaneous wins) can't both
  // read the same starting quantity and silently drop one deduction.
  async findByDeviceAndItemForTenant(
    tenantId: string,
    deviceId: string,
    itemId: string,
    options: { transaction?: Transaction; lock?: boolean } = {},
  ) {
    return this.findOneForTenant(
      tenantId,
      { deviceId, itemId } as any,
      {
        transaction: options.transaction,
        lock: options.lock ? Transaction.LOCK.UPDATE : undefined,
      } as any,
    );
  }
}

export default new DeviceStockRepository();
