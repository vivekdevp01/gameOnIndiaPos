import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE invoices MODIFY COLUMN invoice_number VARCHAR(30) NULL;
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE invoices MODIFY COLUMN invoice_number VARCHAR(30) NOT NULL;
    `);
  },
};