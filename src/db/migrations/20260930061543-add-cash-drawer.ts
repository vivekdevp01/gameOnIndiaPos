// src/db/migrations/20260930150000-add-cash-drawer-email-settings.ts
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE locations 
      ADD COLUMN cash_drawer_email_recipients JSON NULL,
      ADD COLUMN cash_drawer_email_enabled BOOLEAN NOT NULL DEFAULT FALSE,
      ADD COLUMN cash_drawer_email_send_time VARCHAR(5) NOT NULL DEFAULT '21:00',
      ADD COLUMN cash_drawer_email_last_sent_date DATE NULL;
    `);
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE locations 
      DROP COLUMN cash_drawer_email_recipients,
      DROP COLUMN cash_drawer_email_enabled,
      DROP COLUMN cash_drawer_email_send_time,
      DROP COLUMN cash_drawer_email_last_sent_date;
    `);
  },
};
