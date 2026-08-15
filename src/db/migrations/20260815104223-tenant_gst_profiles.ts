import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      CREATE TABLE tenant_gst_profiles (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        label VARCHAR(100) NOT NULL,
        legal_name VARCHAR(200) NOT NULL,
        gstin VARCHAR(20) NOT NULL,
        address TEXT NULL,
        state VARCHAR(100) NULL,
        is_default TINYINT(1) NOT NULL DEFAULT 0,
        status ENUM('active','inactive') NOT NULL DEFAULT 'active',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_tenant_gst_profiles_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
        CONSTRAINT uq_tenant_gst_profiles_gstin UNIQUE (tenant_id, gstin),
        INDEX idx_tenant_gst_profiles_tenant (tenant_id)
      ) ENGINE=InnoDB;
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS tenant_gst_profiles;`);
  },
};