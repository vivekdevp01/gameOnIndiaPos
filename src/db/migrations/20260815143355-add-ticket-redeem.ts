// src/db/migrations/20260815-add-ticket-redeem.js
import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions
        MODIFY COLUMN type ENUM(
          'recharge','deduct','adjustment','refund',
          'ticket_credit','ticket_deposit','ticket_redeem',
          'reversal','reissue_fee'
        ) NOT NULL;
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      DELETE FROM wallet_transactions WHERE type = 'ticket_redeem';
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions
        MODIFY COLUMN type ENUM(
          'recharge','deduct','adjustment','refund',
          'ticket_credit','ticket_deposit',
          'reversal','reissue_fee'
        ) NOT NULL;
    `);
  },
};