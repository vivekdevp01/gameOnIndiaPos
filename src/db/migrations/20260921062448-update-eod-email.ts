// HOUSE STYLE: raw SQL via queryInterface.sequelize.query().
//
// Follow-up to the earlier eod_email_recipients/eod_email_enabled
// migration (already run) - adds per-branch send-time support.
// - eod_email_send_time: "HH:MM" (24-hour, server timezone) - each
//   branch runs its own report at its own time, e.g. one center at
//   22:00, another at 23:00, a test branch at whatever's convenient
//   for verification right now.
// - eod_email_last_sent_date: the calendar date this branch's email
//   last actually went out - stops the minute-by-minute cron from
//   ever double-sending if it fires more than once in the same
//   matching minute.
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE locations
      ADD COLUMN eod_email_send_time VARCHAR(5) NOT NULL DEFAULT '23:00';
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE locations
      ADD COLUMN eod_email_last_sent_date DATE NULL;
    `);
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      `ALTER TABLE locations DROP COLUMN eod_email_last_sent_date;`,
    );
    await queryInterface.sequelize.query(
      `ALTER TABLE locations DROP COLUMN eod_email_send_time;`,
    );
  },
};
