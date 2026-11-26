// src/db/migrations/20261127100000-create-user-sessions.ts
//
// Phase 1 (sessions). ADDITIVE and safe on a live database: it only creates
// ONE new table, `user_sessions`. Nothing existing is touched. Idempotent -
// running it twice does nothing the second time.
//
// One row = one sign-in on one device. Its id is the `sid` carried inside the
// JWT, so a person can be signed out of one device (or all) instantly.
//
// Like user_permissions, there is deliberately no foreign key to users: the
// app removes a person's sessions itself when the person is deleted, and a
// missing FK can never block a user delete (or fail on a column collation
// mismatch) in production.
import { QueryInterface } from "sequelize";

async function hasTable(qi: QueryInterface, table: string) {
  const [rows] = (await qi.sequelize.query(
    `SELECT COUNT(*) AS c FROM information_schema.TABLES
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${table}'`,
  )) as any;
  return Number(rows[0]?.c ?? 0) > 0;
}

export default {
  async up(queryInterface: QueryInterface) {
    if (await hasTable(queryInterface, "user_sessions")) return;
    await queryInterface.sequelize.query(`
      CREATE TABLE user_sessions (
        id CHAR(36) NOT NULL PRIMARY KEY,
        user_id CHAR(36) NOT NULL,
        tenant_id CHAR(36) NULL,
        role_name VARCHAR(50) NOT NULL,
        client VARCHAR(20) NOT NULL DEFAULT 'web',
        device_label VARCHAR(120) NULL,
        ip_address VARCHAR(64) NULL,
        user_agent VARCHAR(500) NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        last_seen_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        expires_at DATETIME NOT NULL,
        revoked_at DATETIME NULL,
        revoked_by CHAR(36) NULL,
        revoked_reason VARCHAR(40) NULL,
        INDEX idx_user_sessions_user_active (user_id, revoked_at),
        INDEX idx_user_sessions_tenant (tenant_id)
      );
    `);
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS user_sessions;`);
  },
};