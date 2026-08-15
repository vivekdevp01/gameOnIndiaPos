import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions
      ADD COLUMN receipt_number VARCHAR(20) NULL;
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions DROP COLUMN receipt_number;
    `);
  },
};