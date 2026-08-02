import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS packages (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        name VARCHAR(150) NOT NULL,
        type ENUM('recharge_bonus', 'birthday_party', 'punch_card', 'combo') NOT NULL,
        base_price DECIMAL(10,2) NOT NULL,
        bonus_value DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        guest_count INT NULL,
        validity_days INT NULL,
        status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        deleted_at TIMESTAMP NULL,
        CONSTRAINT fk_packages_tenant
          FOREIGN KEY (tenant_id) REFERENCES tenants(id)
          ON DELETE RESTRICT ON UPDATE CASCADE,
        INDEX idx_packages_tenant (tenant_id, status)
      );
    `);
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS packages;`);
  },
};