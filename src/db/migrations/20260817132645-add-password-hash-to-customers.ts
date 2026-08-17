// migrations/20260818000000-add-password-hash-to-customers.ts
import { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`
    ALTER TABLE customers
    ADD COLUMN password_hash VARCHAR(255) NULL;
  `);
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`
    ALTER TABLE customers DROP COLUMN password_hash;
  `);
}