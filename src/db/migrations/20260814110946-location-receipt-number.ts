import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE locations
      ADD COLUMN branch_code VARCHAR(10) NULL,
      ADD COLUMN last_receipt_number INT NOT NULL DEFAULT 0;
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE locations DROP COLUMN branch_code, DROP COLUMN last_receipt_number;
    `);
  },
};