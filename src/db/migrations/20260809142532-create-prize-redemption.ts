import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS prizes (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        location_id CHAR(36) NOT NULL,
        inventory_item_id CHAR(36) NULL,
        name VARCHAR(200) NOT NULL,
        category VARCHAR(100) NOT NULL DEFAULT 'Toys',
        ticket_cost INT NOT NULL,
        stock INT NOT NULL DEFAULT 0,
        min_stock INT NOT NULL DEFAULT 10,
        created_by CHAR(36) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        deleted_at TIMESTAMP NULL,
        CONSTRAINT fk_prizes_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
        CONSTRAINT fk_prizes_location FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE RESTRICT,
        CONSTRAINT fk_prizes_inventory_item FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id) ON DELETE SET NULL,
        CONSTRAINT fk_prizes_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
        INDEX idx_prizes_tenant_location (tenant_id, location_id)
      );
    `);

    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS redemptions (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        card_id CHAR(36) NOT NULL,
        location_id CHAR(36) NOT NULL,
        total_tickets INT NOT NULL,
        operator_id CHAR(36) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_redemptions_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
        CONSTRAINT fk_redemptions_card FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE RESTRICT,
        CONSTRAINT fk_redemptions_location FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE RESTRICT,
        CONSTRAINT fk_redemptions_operator FOREIGN KEY (operator_id) REFERENCES users(id) ON DELETE SET NULL,
        INDEX idx_redemptions_card (card_id)
      );
    `);

    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS redemption_items (
        id CHAR(36) NOT NULL PRIMARY KEY,
        redemption_id CHAR(36) NOT NULL,
        prize_id CHAR(36) NOT NULL,
        prize_name VARCHAR(200) NOT NULL,
        qty INT NOT NULL,
        ticket_cost INT NOT NULL,
        CONSTRAINT fk_redemption_items_redemption FOREIGN KEY (redemption_id) REFERENCES redemptions(id) ON DELETE RESTRICT,
        CONSTRAINT fk_redemption_items_prize FOREIGN KEY (prize_id) REFERENCES prizes(id) ON DELETE RESTRICT,
        INDEX idx_redemption_items_redemption (redemption_id)
      );
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(
      `DROP TABLE IF EXISTS redemption_items;`,
    );
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS redemptions;`);
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS prizes;`);
  },
};
