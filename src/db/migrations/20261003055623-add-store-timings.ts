// src/db/migrations/20261003000000-add-store-hours-to-locations.ts
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE locations
        ADD COLUMN opening_time VARCHAR(5) NULL,
        ADD COLUMN closing_time VARCHAR(5) NULL;
    `);
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE locations
        DROP COLUMN opening_time,
        DROP COLUMN closing_time;
    `);
  },
};
