// Adds a per-account kiosk lock. A user with kiosk_locked = true is a
// dedicated wall-mounted-tablet account, not a real staff member's
// own login - their JWT is restricted server-side
// (authenticate.middleware.ts) to only the soft-play endpoints, no
// matter what URL they navigate to.
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE users
      ADD COLUMN kiosk_locked BOOLEAN NOT NULL DEFAULT false;
    `);
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE users DROP COLUMN kiosk_locked;
    `);
  },
};