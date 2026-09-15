// HOUSE STYLE: raw SQL via queryInterface.sequelize.query(), matching
// every other migration in this project (MySQL-specific DDL, not
// Sequelize's database-agnostic createTable() builder).
//
// Single-row table - id is always 1, forever. Read by two places:
// the authenticated PUT /platform/maintenance (platform_admin only,
// via platform.controller.ts) and the public GET /app-status that
// the customer mobile app polls with no auth at all.
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      CREATE TABLE platform_settings (
        id INT NOT NULL PRIMARY KEY,
        maintenanceMode BOOLEAN NOT NULL DEFAULT false,
        maintenanceMessage TEXT NULL,
        updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    await queryInterface.sequelize.query(`
      INSERT INTO platform_settings (id, maintenanceMode, maintenanceMessage, updatedAt)
      VALUES (1, false, NULL, NOW());
    `);
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      `DROP TABLE IF EXISTS platform_settings;`,
    );
  },
};
