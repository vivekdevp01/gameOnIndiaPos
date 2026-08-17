// migrations/20260817000000-add-is-card-stock-to-inventory-items.ts
import { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`
    ALTER TABLE inventory_items
    ADD COLUMN is_card_stock BOOLEAN NOT NULL DEFAULT false;
  `);
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`
    ALTER TABLE inventory_items
    DROP COLUMN is_card_stock;
  `);
}