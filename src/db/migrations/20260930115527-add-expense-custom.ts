// src/db/migrations/20260930180000-add-expense-custom-category.ts
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE expenses ADD COLUMN custom_category_label VARCHAR(50) NULL;
    `);
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE expenses DROP COLUMN custom_category_label;
    `);
  },
};
