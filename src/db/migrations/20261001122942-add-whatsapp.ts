// src/db/migrations/20261001180000-add-whatsapp-report-settings.ts
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE locations
        ADD COLUMN eod_whatsapp_numbers JSON NULL,
        ADD COLUMN eod_whatsapp_enabled BOOLEAN NOT NULL DEFAULT false,
        ADD COLUMN cash_drawer_whatsapp_numbers JSON NULL,
        ADD COLUMN cash_drawer_whatsapp_enabled BOOLEAN NOT NULL DEFAULT false;
    `);
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE locations
        DROP COLUMN eod_whatsapp_numbers,
        DROP COLUMN eod_whatsapp_enabled,
        DROP COLUMN cash_drawer_whatsapp_numbers,
        DROP COLUMN cash_drawer_whatsapp_enabled;
    `);
  },
};
