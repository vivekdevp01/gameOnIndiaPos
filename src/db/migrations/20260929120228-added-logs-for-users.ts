// src/db/migrations/20260929100000-create-login-logs.ts
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      CREATE TABLE login_logs (
        id CHAR(36) NOT NULL PRIMARY KEY,
        user_id CHAR(36) NOT NULL,
        tenant_id CHAR(36) NULL,
        role_name VARCHAR(50) NOT NULL,
        action ENUM('login', 'logout') NOT NULL,
        ip_address VARCHAR(64) NULL,
        user_agent VARCHAR(500) NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_login_logs_user FOREIGN KEY (user_id) REFERENCES users(id)
      );
    `);
    await queryInterface.sequelize.query(`
      CREATE INDEX idx_login_logs_tenant_created ON login_logs (tenant_id, created_at);
    `);
    await queryInterface.sequelize.query(`
      CREATE INDEX idx_login_logs_user ON login_logs (user_id);
    `);
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`DROP TABLE login_logs;`);
  },
};