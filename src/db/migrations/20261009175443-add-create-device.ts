import { QueryInterface } from "sequelize";

// Phase 1 of per-device ticket/gift stock tracking. Two tables,
// mirroring the exact same pattern inventory_items/inventory_movements
// already use (a running-total row + an immutable ledger of every
// change that led there) - just scoped to ONE DEVICE instead of one
// branch.
//
// device_stock: one row per (device, inventory item) combo - "how
// many of THIS item are currently loaded into THIS machine right
// now." Links to the existing inventory_items table so the same
// catalog (tickets, Teddy Bear, Earbuds, ...) used for central stock
// is reused here, not duplicated.
//
// device_stock_movements: every load/dispense/adjustment/removal
// against a device_stock row, permanently recorded - same principle
// as inventory_movements and wallet_transactions. reference_id lets a
// "dispensed_win" movement be tied back to the exact DeviceTicketEvent
// requestId that caused it (Phase 3), so a retried/duplicate
// CARD_SWIPE win-tickets request can't double-deduct - the service
// layer checks for an existing movement with the same reference_id
// before writing another one, the same idempotency pattern
// DeviceTicketEvent's own UNIQUE(device_id, request_id) already uses.
export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS device_stock (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        location_id CHAR(36) NOT NULL,
        device_id CHAR(36) NOT NULL,
        item_id CHAR(36) NOT NULL,
        quantity INT NOT NULL DEFAULT 0,
        reorder_level INT NOT NULL DEFAULT 20,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_device_stock_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
        CONSTRAINT fk_device_stock_location FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE RESTRICT,
        CONSTRAINT fk_device_stock_device FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE RESTRICT,
        CONSTRAINT fk_device_stock_item FOREIGN KEY (item_id) REFERENCES inventory_items(id) ON DELETE RESTRICT,
        UNIQUE KEY uniq_device_stock_device_item (device_id, item_id),
        INDEX idx_device_stock_tenant_location (tenant_id, location_id),
        INDEX idx_device_stock_item (item_id)
      );
    `);

    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS device_stock_movements (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        device_stock_id CHAR(36) NOT NULL,
        change_qty INT NOT NULL,
        reason ENUM('loaded','dispensed_win','adjustment','removed') NOT NULL,
        resulting_qty INT NOT NULL,
        operator_id CHAR(36) NULL,
        reference_id VARCHAR(100) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_device_stock_movements_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
        CONSTRAINT fk_device_stock_movements_stock FOREIGN KEY (device_stock_id) REFERENCES device_stock(id) ON DELETE RESTRICT,
        CONSTRAINT fk_device_stock_movements_operator FOREIGN KEY (operator_id) REFERENCES users(id) ON DELETE SET NULL,
        INDEX idx_device_stock_movements_stock (device_stock_id),
        INDEX idx_device_stock_movements_reference (device_stock_id, reference_id)
      );
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(
      `DROP TABLE IF EXISTS device_stock_movements;`,
    );
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS device_stock;`);
  },
};