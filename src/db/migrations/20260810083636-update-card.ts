// src/db/migrations/20260812-01-rename-points-to-ticket-balance.ts
import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE cards
        CHANGE COLUMN points ticket_balance INT NOT NULL DEFAULT 0,
        ADD COLUMN time_play_balance DECIMAL(10,2) NOT NULL DEFAULT 0;
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE cards
        CHANGE COLUMN ticket_balance points INT NOT NULL DEFAULT 0,
        DROP COLUMN time_play_balance;
    `);
  },
};