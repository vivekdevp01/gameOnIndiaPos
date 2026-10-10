import { Transaction } from "sequelize";
import sequelize from "../db/models/sequelize";
import Device from "../db/models/device";
import InventoryItem from "../db/models/inventoryItem";
import deviceStockRepository from "../repositories/devicestock.repository";
import deviceStockMovementRepository from "../repositories/devicestockmovement.repository";
import inventoryMovementRepository from "../repositories/inventorymovement.repository";
import { LoadDeviceStockDTO } from "../dto/deviceStock.dto";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

// Phase 2 - "Load Stock into Device." Moves quantity OUT of the
// central InventoryItem catalog (tickets, Teddy Bear, Earbuds, ...)
// and INTO one specific device's own running balance, atomically -
// both halves succeed together or neither does. Phase 3 (auto-deduct
// on win) will use the same deviceStockRepository.findByDeviceAndItemForTenant
// lock-and-update pattern this introduces.
class DeviceStockService {
  // Same branch-scoping rule every other device.service.ts/
  // inventory.service.ts method already uses - tenant_super_admin
  // sees every branch, location_admin only their own.
  private async findDeviceAccessible(
    creator: CreatorContext,
    deviceId: string,
  ): Promise<Device> {
    const device = await Device.findOne({
      where: { id: deviceId, tenantId: creator.tenantId },
    });
    if (!device) throw new NotFoundError("Device not found");
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(device.locationId)
    ) {
      throw new ForbiddenError(
        "You don't have access to this branch's devices",
      );
    }
    return device;
  }

  private async findItemAccessible(
    creator: CreatorContext,
    itemId: string,
  ): Promise<InventoryItem> {
    const item = await InventoryItem.findOne({
      where: { id: itemId, tenantId: creator.tenantId },
    });
    if (!item) throw new NotFoundError("Inventory item not found");
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(item.locationId)
    ) {
      throw new ForbiddenError(
        "You don't have access to this branch's inventory",
      );
    }
    return item;
  }

  async loadStock(
    creator: CreatorContext,
    deviceId: string,
    data: LoadDeviceStockDTO,
  ) {
    const device = await this.findDeviceAccessible(creator, deviceId);
    const item = await this.findItemAccessible(creator, data.itemId);

    // A device can only be loaded from ITS OWN branch's central
    // stock - loading a Jalandhar claw machine from Chandigarh's
    // ticket roll would silently move stock across branches with no
    // way to tell from either branch's own inventory page that it
    // happened.
    if (item.locationId !== device.locationId) {
      throw new BadRequestError(
        "This inventory item belongs to a different branch - it can't be loaded into this device",
      );
    }

    return sequelize.transaction(async (transaction: Transaction) => {
      // Lock the CENTRAL item row first, then the device's own stock
      // row below - always in this order, so two concurrent loads
      // (even against different devices) can never deadlock each
      // other by locking the two rows in reverse order.
      const lockedItem = await InventoryItem.findOne({
        where: { id: item.id, tenantId: creator.tenantId },
        transaction,
        lock: Transaction.LOCK.UPDATE,
      });
      if (!lockedItem) throw new NotFoundError("Inventory item not found");

      if (lockedItem.stockQty < data.quantity) {
        throw new BadRequestError(
          `Not enough central stock - only ${lockedItem.stockQty} ${lockedItem.unit} of "${lockedItem.name}" available, tried to load ${data.quantity}`,
        );
      }

      const newCentralQty = lockedItem.stockQty - data.quantity;
      await lockedItem.update({ stockQty: newCentralQty }, { transaction });

      await inventoryMovementRepository.createWithinTransaction(
        creator.tenantId,
        {
          itemId: lockedItem.id,
          changeQty: -data.quantity,
          reason: `Loaded into device: ${device.name}`,
          resultingQty: newCentralQty,
          operatorId: creator.userId,
        },
        transaction,
      );

      // Find-or-create this device's own stock row for this item. A
      // brand-new row is created with quantity 0 and immediately
      // updated below in the SAME transaction - nothing else can see
      // the half-finished state in between.
      let deviceStock =
        await deviceStockRepository.findByDeviceAndItemForTenant(
          creator.tenantId,
          deviceId,
          item.id,
          { transaction, lock: true },
        );

      if (!deviceStock) {
        deviceStock = await deviceStockRepository.createForTenant(
          creator.tenantId,
          {
            locationId: device.locationId,
            deviceId,
            itemId: item.id,
            quantity: 0,
            reorderLevel: data.reorderLevel ?? 20,
          } as any,
          { transaction },
        );
      } else if (data.reorderLevel !== undefined) {
        deviceStock.set({ reorderLevel: data.reorderLevel });
      }

      const newDeviceQty = deviceStock.quantity + data.quantity;
      deviceStock.set({ quantity: newDeviceQty });
      await deviceStock.save({ transaction });

      const movement =
        await deviceStockMovementRepository.createWithinTransaction(
          creator.tenantId,
          {
            deviceStockId: deviceStock.id,
            changeQty: data.quantity,
            reason: "loaded",
            resultingQty: newDeviceQty,
            operatorId: creator.userId,
            referenceId: null,
          },
          transaction,
        );

      return {
        deviceStock: this.toSummary(deviceStock, lockedItem),
        centralItem: {
          id: lockedItem.id,
          name: lockedItem.name,
          stock_qty: newCentralQty,
        },
        movement: {
          id: movement.id,
          change_qty: movement.changeQty,
          resulting_qty: movement.resultingQty,
          reason: movement.reason,
        },
      };
    });
  }

  // Phase 3 - automatic deduction when a customer wins tickets/a gift
  // from a device. Called from readerGateway.service.ts's winTickets()
  // right after it logs the DeviceTicketEvent - wrapped in its own
  // try/catch there so a stock-tracking problem can NEVER break the
  // actual response sent back to the physical reader.
  //
  // The hardware only ever reports a COUNT + a ticketType (1=Physical
  // ticket, 2=Gift) - it never says which specific InventoryItem was
  // dispensed. This method resolves that without guessing:
  //   ticketType 0 (E-ticket)  - nothing physical was dispensed by
  //                              the machine itself, so there's
  //                              nothing to deduct. Not an error.
  //   ticketType 1 (Physical)  - deducts from whichever of this
  //                              device's loaded items has its
  //                              central InventoryItem flagged
  //                              isTicketStock (the one-per-location
  //                              "this item IS the ticket roll" flag,
  //                              same pattern as isCardStock).
  //   ticketType 2 (Gift)      - deducts from this device's loaded
  //                              item(s) in the "prize" category.
  //                              If the device has more than one
  //                              prize-category item loaded at once,
  //                              there is genuinely no way to tell
  //                              which SKU was dispensed from the
  //                              count alone - this deliberately does
  //                              NOT guess, and reports "ambiguous"
  //                              instead so it can be reconciled
  //                              manually rather than silently
  //                              deducting from the wrong gift.
  //
  // A device nobody has ever loaded stock into simply gets
  // "not_tracked" back - that's the normal, expected result for most
  // game machines (this feature is opt-in per device), not a
  // failure.
  async deductForWin(
    tenantId: string,
    deviceId: string,
    ticketType: 0 | 1 | 2,
    ticketsWon: number,
    referenceId: string,
  ): Promise<{
    deducted: boolean;
    reason:
      | "e_ticket_no_physical_dispense"
      | "zero_tickets"
      | "not_tracked"
      | "ambiguous_multiple_items"
      | "already_applied"
      | "ok";
    deviceStockId?: string;
    newQuantity?: number;
    clamped?: boolean;
  }> {
    if (ticketType === 0) {
      return { deducted: false, reason: "e_ticket_no_physical_dispense" };
    }
    if (!ticketsWon || ticketsWon <= 0) {
      return { deducted: false, reason: "zero_tickets" };
    }

    const rows = await deviceStockRepository.findByDeviceForTenant(
      tenantId,
      deviceId,
    );

    const candidates = rows.filter((row: any) => {
      const item = row.item as InventoryItem | undefined;
      if (!item) return false;
      return ticketType === 1 ? item.isTicketStock : item.category === "prize";
    });

    if (candidates.length === 0) {
      return { deducted: false, reason: "not_tracked" };
    }
    if (candidates.length > 1) {
      return { deducted: false, reason: "ambiguous_multiple_items" };
    }

    const candidate = candidates[0];

    return sequelize.transaction(async (transaction: Transaction) => {
      // Idempotency - the exact same guard pattern DeviceTicketEvent's
      // UNIQUE(device_id, request_id) already gives the win-logging
      // side. A retried CARD_SWIPE/win-tickets call must never
      // deduct the same win from this device's stock twice.
      const alreadyApplied =
        await deviceStockMovementRepository.findByReferenceForTenant(
          tenantId,
          candidate.id,
          referenceId,
          { transaction },
        );
      if (alreadyApplied) {
        return { deducted: false, reason: "already_applied" };
      }

      const locked = await deviceStockRepository.findByDeviceAndItemForTenant(
        tenantId,
        deviceId,
        candidate.itemId,
        { transaction, lock: true },
      );
      if (!locked) {
        return { deducted: false, reason: "not_tracked" };
      }

      // Confirmed design decision - stock is floored at 0, never goes
      // negative, even if the device reports winning more than was
      // ever loaded. `clamped` tells the caller this happened, so it
      // can be surfaced as a discrepancy rather than silently hidden.
      const newQuantity = Math.max(0, locked.quantity - ticketsWon);
      const actualDeduction = locked.quantity - newQuantity;
      const clamped = actualDeduction < ticketsWon;

      locked.set({ quantity: newQuantity });
      await locked.save({ transaction });

      await deviceStockMovementRepository.createWithinTransaction(
        tenantId,
        {
          deviceStockId: locked.id,
          changeQty: -actualDeduction,
          reason: "dispensed_win",
          resultingQty: newQuantity,
          operatorId: null,
          referenceId,
        },
        transaction,
      );

      return {
        deducted: true,
        reason: "ok",
        deviceStockId: locked.id,
        newQuantity,
        clamped,
      };
    });
  }

  // Phase 4 - "which devices need a refill right now." Branch-scoped
  // the same way every other list endpoint in this codebase is -
  // tenant_super_admin sees every branch, location_admin only their
  // own. Deliberately only returns rows that ARE currently low/out -
  // a device with plenty of stock, or a device nobody has ever loaded
  // stock into, simply doesn't appear here at all. Reused as-is by
  // eod.service.ts's Phase 5 deviceStockAlerts section, so the EOD
  // report and this endpoint can never disagree with each other.
  async getLowStockDevices(creator: CreatorContext) {
    const locationIds =
      creator.role === "tenant_super_admin" ? undefined : creator.locationIds;

    const rows = await deviceStockRepository.findAllWithContextForTenant(
      creator.tenantId,
      locationIds,
    );

    return rows
      .filter((row: any) => row.quantity <= row.reorderLevel)
      .map((row: any) => ({
        deviceId: row.deviceId,
        deviceName: row.Device?.name ?? "Unknown device",
        locationId: row.locationId,
        itemId: row.itemId,
        itemName: row.item?.name ?? "Unknown item",
        category: row.item?.category ?? null,
        unit: row.item?.unit ?? "pcs",
        quantity: row.quantity,
        reorder_level: row.reorderLevel,
        out_of_stock: row.quantity <= 0,
      }));
  }

  async getDeviceStock(creator: CreatorContext, deviceId: string) {
    await this.findDeviceAccessible(creator, deviceId);

    const rows = await deviceStockRepository.findByDeviceForTenant(
      creator.tenantId,
      deviceId,
    );
    return rows.map((row) => this.toSummary(row, (row as any).item));
  }

  private toSummary(deviceStock: any, item?: InventoryItem | null) {
    return {
      id: deviceStock.id,
      deviceId: deviceStock.deviceId,
      itemId: deviceStock.itemId,
      item_name: item?.name ?? null,
      category: item?.category ?? null,
      unit: item?.unit ?? "pcs",
      quantity: deviceStock.quantity,
      reorder_level: deviceStock.reorderLevel,
      low_stock:
        deviceStock.quantity > 0 &&
        deviceStock.quantity <= deviceStock.reorderLevel,
      out_of_stock: deviceStock.quantity <= 0,
      updated_at: deviceStock.updatedAt,
    };
  }
}

export default new DeviceStockService();
