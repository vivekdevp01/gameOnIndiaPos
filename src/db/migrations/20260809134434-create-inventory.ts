import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS inventory_items (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        location_id CHAR(36) NOT NULL,
        name VARCHAR(200) NOT NULL,
        category ENUM('prize','fnb','consumable','merchandise','other') NOT NULL DEFAULT 'consumable',
        sku VARCHAR(100) NULL,
        unit VARCHAR(20) NOT NULL DEFAULT 'pcs',
        stock_qty INT NOT NULL DEFAULT 0,
        reorder_level INT NOT NULL DEFAULT 5,
        cost_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        sale_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        description TEXT NULL,
        created_by CHAR(36) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        deleted_at TIMESTAMP NULL,
        CONSTRAINT fk_inventory_items_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
        CONSTRAINT fk_inventory_items_location FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE RESTRICT,
        CONSTRAINT fk_inventory_items_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
        INDEX idx_inventory_items_tenant_location (tenant_id, location_id),
        INDEX idx_inventory_items_category (category)
      );
    `);

    // Immutable ledger, same principle as wallet_transactions - stock_qty
    // on the item row is the current total, but every single movement
    // that led there is permanently recorded here and never overwritten.
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS inventory_movements (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        item_id CHAR(36) NOT NULL,
        change_qty INT NOT NULL,
        reason VARCHAR(500) NULL,
        resulting_qty INT NOT NULL,
        operator_id CHAR(36) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_inventory_movements_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
        CONSTRAINT fk_inventory_movements_item FOREIGN KEY (item_id) REFERENCES inventory_items(id) ON DELETE RESTRICT,
        CONSTRAINT fk_inventory_movements_operator FOREIGN KEY (operator_id) REFERENCES users(id) ON DELETE SET NULL,
        INDEX idx_inventory_movements_item (item_id)
      );
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS inventory_movements;`);
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS inventory_items;`);
  },
};