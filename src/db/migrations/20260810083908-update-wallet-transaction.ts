// src/db/migrations/20260812-02-add-ticket-support-to-wallet-transactions.ts
import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions
        MODIFY COLUMN type ENUM('recharge','deduct','adjustment','refund','ticket_credit','ticket_deposit') NOT NULL,
        ADD COLUMN amount_tickets INT NOT NULL DEFAULT 0 AFTER amount_bonus,
        ADD COLUMN balance_after_tickets INT NULL AFTER balance_after_bonus;
    `);
  },
  async down(queryInterface: QueryInterface) {
    // Note: this fails if any rows already use the new enum values -
    // clean those up first if you ever need to roll back.
    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions
        DROP COLUMN amount_tickets,
        DROP COLUMN balance_after_tickets,
        MODIFY COLUMN type ENUM('recharge','deduct','adjustment','refund') NOT NULL;
    `);
  },
};