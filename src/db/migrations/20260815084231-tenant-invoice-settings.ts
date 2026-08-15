import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE tenants
      ADD COLUMN pan VARCHAR(20) NULL,
      ADD COLUMN bank_account_name VARCHAR(150) NULL,
      ADD COLUMN bank_account_number VARCHAR(50) NULL,
      ADD COLUMN bank_ifsc VARCHAR(20) NULL,
      ADD COLUMN bank_account_type VARCHAR(30) NULL,
      ADD COLUMN bank_name VARCHAR(150) NULL,
      ADD COLUMN last_invoice_number INT NOT NULL DEFAULT 0;
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE tenants
      DROP COLUMN pan, DROP COLUMN bank_account_name, DROP COLUMN bank_account_number,
      DROP COLUMN bank_ifsc, DROP COLUMN bank_account_type, DROP COLUMN bank_name,
      DROP COLUMN last_invoice_number;
    `);
  },
};