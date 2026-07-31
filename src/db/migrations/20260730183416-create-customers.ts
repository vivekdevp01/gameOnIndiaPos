import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS customers (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        location_id CHAR(36) NOT NULL,
        name VARCHAR(150) NOT NULL,
        phone VARCHAR(20) NOT NULL,
        email VARCHAR(150) NULL,
        dob DATE NULL,
        created_by CHAR(36) NULL,
        legacy_guid VARCHAR(100) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        deleted_at TIMESTAMP NULL,
        CONSTRAINT fk_customers_tenant
          FOREIGN KEY (tenant_id) REFERENCES tenants(id)
          ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_customers_location
          FOREIGN KEY (location_id) REFERENCES locations(id)
          ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_customers_created_by
          FOREIGN KEY (created_by) REFERENCES users(id)
          ON DELETE SET NULL ON UPDATE CASCADE,
        INDEX idx_customers_tenant (tenant_id),
        INDEX idx_customers_phone (tenant_id, phone),
        INDEX idx_customers_name (tenant_id, name),
        UNIQUE KEY uq_customers_legacy_guid (tenant_id, legacy_guid)
      );
    `);
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS customers;`);
  },
};
