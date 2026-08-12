import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE packages
      MODIFY COLUMN type ENUM('recharge_bonus', 'birthday_party', 'punch_card', 'combo', 'vip', 'complimentary', 'other') NOT NULL,
      ADD COLUMN duration_hours DECIMAL(5,2) NULL AFTER validity_days,
      ADD COLUMN validity_hours INT NULL AFTER duration_hours;
    `);

    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS customer_packages (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        location_id CHAR(36) NOT NULL,
        package_id CHAR(36) NOT NULL,
        customer_id CHAR(36) NOT NULL,
        card_id CHAR(36) NULL,
        assigned_by CHAR(36) NULL,
        amount_paid DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        bonus_credited DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        guest_count INT NULL,
        duration_hours DECIMAL(5,2) NULL,
        expires_at DATETIME NULL,
        session_expires_at DATETIME NULL,
        status ENUM('active', 'expired', 'cancelled') NOT NULL DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_custpkg_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_custpkg_location FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_custpkg_package FOREIGN KEY (package_id) REFERENCES packages(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_custpkg_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_custpkg_card FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE SET NULL ON UPDATE CASCADE,
        CONSTRAINT fk_custpkg_user FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE,
        INDEX idx_custpkg_tenant (tenant_id, status),
        INDEX idx_custpkg_customer (customer_id),
        INDEX idx_custpkg_card_session (card_id, status, session_expires_at)
      );
    `);
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(
      `DROP TABLE IF EXISTS customer_packages;`,
    );
    await queryInterface.sequelize.query(`
      ALTER TABLE packages
      DROP COLUMN validity_hours,
      DROP COLUMN duration_hours,
      MODIFY COLUMN type ENUM('recharge_bonus', 'birthday_party', 'punch_card', 'combo') NOT NULL;
    `);
  },
};
