// src/db/migrations/20260930190000-create-audit-logs.ts
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      CREATE TABLE audit_logs (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        location_id CHAR(36) NULL,
        actor_id CHAR(36) NULL,
        -- Denormalized snapshot - genuinely so a log entry still reads
        -- correctly ("Vivek exported Expense Report") even if that
        -- staff account is later deleted or renamed. The whole point
        -- of an audit log is that it must never silently lose meaning.
        actor_name VARCHAR(150) NULL,
        actor_role VARCHAR(50) NULL,
        action ENUM(
          'create', 'update', 'delete', 'export',
          'permission_change', 'settings_change'
        ) NOT NULL,
        entity_type VARCHAR(50) NOT NULL,
        entity_id CHAR(36) NULL,
        summary VARCHAR(300) NOT NULL,
        meta JSON NULL,
        ip_address VARCHAR(45) NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_audit_location FOREIGN KEY (location_id) REFERENCES locations(id),
        CONSTRAINT fk_audit_actor FOREIGN KEY (actor_id) REFERENCES users(id)
      );
    `);
    await queryInterface.sequelize.query(`
      CREATE INDEX idx_audit_tenant_date ON audit_logs (tenant_id, created_at);
    `);
    await queryInterface.sequelize.query(`
      CREATE INDEX idx_audit_tenant_entity ON audit_logs (tenant_id, entity_type);
    `);
    await queryInterface.sequelize.query(`
      CREATE INDEX idx_audit_actor ON audit_logs (actor_id);
    `);
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`DROP TABLE audit_logs;`);
  },
};
