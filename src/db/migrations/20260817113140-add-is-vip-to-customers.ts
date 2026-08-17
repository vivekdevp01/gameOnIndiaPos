// migrations/20260818000000-add-is-vip-to-customers.ts
import { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`
    ALTER TABLE customers ADD COLUMN is_vip BOOLEAN NOT NULL DEFAULT false;
  `);
}
export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`ALTER TABLE customers DROP COLUMN is_vip;`);
}