import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE locations
      ADD COLUMN phone VARCHAR(20) NULL,
      ADD COLUMN gstin VARCHAR(20) NULL,
      ADD COLUMN receipt_footer_text VARCHAR(200) NULL,
      ADD COLUMN receipt_terms_text VARCHAR(300) NULL,
      ADD COLUMN paper_width_mm INT NOT NULL DEFAULT 80;
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE locations
      DROP COLUMN phone, DROP COLUMN gstin, DROP COLUMN receipt_footer_text,
      DROP COLUMN receipt_terms_text, DROP COLUMN paper_width_mm;
    `);
  },
};