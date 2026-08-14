import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE tenants
      ADD COLUMN gstin VARCHAR(20) NULL,
      ADD COLUMN gst_rate DECIMAL(5,2) NOT NULL DEFAULT 18.00,
      ADD COLUMN logo_url VARCHAR(500) NULL,
      ADD COLUMN support_phone VARCHAR(20) NULL,
      ADD COLUMN support_email VARCHAR(150) NULL;
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE tenants
      DROP COLUMN gstin, DROP COLUMN gst_rate, DROP COLUMN logo_url,
      DROP COLUMN support_phone, DROP COLUMN support_email;
    `);
  },
};