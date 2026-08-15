import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE invoices
      ADD COLUMN issuer_gst_profile_id CHAR(36) NULL,
      ADD COLUMN issuer_legal_name VARCHAR(200) NULL,
      ADD COLUMN issuer_gstin VARCHAR(20) NULL,
      ADD COLUMN issuer_address TEXT NULL,
      ADD COLUMN issuer_state VARCHAR(100) NULL,
      ADD CONSTRAINT fk_invoices_gst_profile FOREIGN KEY (issuer_gst_profile_id)
        REFERENCES tenant_gst_profiles(id) ON DELETE SET NULL;
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE invoices
      DROP FOREIGN KEY fk_invoices_gst_profile,
      DROP COLUMN issuer_gst_profile_id, DROP COLUMN issuer_legal_name,
      DROP COLUMN issuer_gstin, DROP COLUMN issuer_address, DROP COLUMN issuer_state;
    `);
  },
};