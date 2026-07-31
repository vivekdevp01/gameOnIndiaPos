// src/migrations/20260730120000-create-tenants.ts
import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS tenants (
        id CHAR(36) NOT NULL PRIMARY KEY,
        name VARCHAR(150) NOT NULL,
        slug VARCHAR(80) NOT NULL UNIQUE,
        plan ENUM('trial', 'basic', 'pro', 'enterprise') NOT NULL DEFAULT 'trial',
        status ENUM('active', 'suspended', 'cancelled') NOT NULL DEFAULT 'active',
        billing_email VARCHAR(150) NULL,
        timezone VARCHAR(50) NOT NULL DEFAULT 'Asia/Kolkata',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        deleted_at TIMESTAMP NULL,
        INDEX idx_tenants_status (status)
      );
    `);
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS tenants;`);
  },
};
