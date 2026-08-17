// migrations/20260818000001-add-vip-threshold-to-locations.ts
import { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`
    ALTER TABLE locations ADD COLUMN vip_threshold DECIMAL(10,2) NOT NULL DEFAULT 10000.00;
  `);
}
export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(
    `ALTER TABLE locations DROP COLUMN vip_threshold;`,
  );
}
