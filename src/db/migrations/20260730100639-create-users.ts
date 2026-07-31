// src/migrations/20260730120300-create-users.ts
import { QueryInterface } from 'sequelize';

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS users (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NULL,
        role_id CHAR(36) NOT NULL,
        name VARCHAR(150) NOT NULL,
        username VARCHAR(100) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        deleted_at TIMESTAMP NULL,
        CONSTRAINT fk_users_tenant
          FOREIGN KEY (tenant_id) REFERENCES tenants(id)
          ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_users_role
          FOREIGN KEY (role_id) REFERENCES roles(id)
          ON DELETE RESTRICT ON UPDATE CASCADE,
        INDEX idx_users_tenant (tenant_id)
      );
    `);
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS users;`);
  },
};