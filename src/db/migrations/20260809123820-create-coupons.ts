import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS coupons (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        code VARCHAR(50) NOT NULL,
        type ENUM('percent','flat') NOT NULL,
        value DECIMAL(10,2) NOT NULL,
        min_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        max_discount DECIMAL(10,2) NULL,
        applies_to ENUM('all','recharge','package','deposit') NOT NULL DEFAULT 'all',
        valid_from DATETIME NULL,
        valid_to DATETIME NULL,
        usage_limit INT NOT NULL DEFAULT 0,
        per_customer_limit INT NOT NULL DEFAULT 1,
        used_count INT NOT NULL DEFAULT 0,
        description TEXT NULL,
        status ENUM('active','inactive') NOT NULL DEFAULT 'active',
        created_by CHAR(36) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        deleted_at TIMESTAMP NULL,
        CONSTRAINT fk_coupons_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
        CONSTRAINT fk_coupons_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
        UNIQUE KEY uq_coupons_tenant_code (tenant_id, code)
      );
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS coupons;`);
  },
};
