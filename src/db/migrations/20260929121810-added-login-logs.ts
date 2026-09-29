// src/db/migrations/20260929120000-add-login-log-retention-to-tenants.ts
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE tenants 
      ADD COLUMN login_log_retention_days INT NOT NULL DEFAULT 90;
    `);
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      `ALTER TABLE tenants DROP COLUMN login_log_retention_days;`,
    );
  },
};
