// src/db/migrations/20260930170000-add-cash-drawer-reopen-audit.ts
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE cash_drawer_days
      ADD COLUMN reopened_by CHAR(36) NULL,
      ADD COLUMN reopened_at DATETIME NULL,
      ADD COLUMN reopen_reason VARCHAR(500) NULL,
      ADD CONSTRAINT fk_cdd_reopened_by FOREIGN KEY (reopened_by) REFERENCES users(id);
    `);
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE cash_drawer_days
      DROP FOREIGN KEY fk_cdd_reopened_by,
      DROP COLUMN reopened_by,
      DROP COLUMN reopened_at,
      DROP COLUMN reopen_reason;
    `);
  },
};
