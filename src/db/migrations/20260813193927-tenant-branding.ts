import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE tenants
      ADD COLUMN tagline VARCHAR(200) NULL,
      ADD COLUMN primary_color VARCHAR(20) NOT NULL DEFAULT '#3E63FF';
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE tenants DROP COLUMN tagline, DROP COLUMN primary_color;
    `);
  },
};