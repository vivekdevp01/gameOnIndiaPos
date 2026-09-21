// HOUSE STYLE: raw SQL via queryInterface.sequelize.query().
//
// Per-branch Daily Sale Report recipients - stored as a JSON array
// (not fixed primary/secondary columns), so a branch can send to
// anywhere from 1 to several people without a schema change. MySQL's
// native JSON type handles this cleanly.
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE locations
      ADD COLUMN eod_email_recipients JSON NULL;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE locations
      ADD COLUMN eod_email_enabled BOOLEAN NOT NULL DEFAULT false;
    `);
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      `ALTER TABLE locations DROP COLUMN eod_email_enabled;`,
    );
    await queryInterface.sequelize.query(
      `ALTER TABLE locations DROP COLUMN eod_email_recipients;`,
    );
  },
};