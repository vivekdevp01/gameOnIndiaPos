import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // Default 1 (Physical) - matches this tenant's real-world
    // hardware setup (every reader always reports physical tickets
    // in practice), so an existing/new row that never explicitly
    // sets this still reflects reality rather than a generic 0.
    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions
      ADD COLUMN ticket_type TINYINT NOT NULL DEFAULT 1;
    `);
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions DROP COLUMN ticket_type;
    `);
  },
};
