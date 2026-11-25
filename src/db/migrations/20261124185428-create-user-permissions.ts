import { QueryInterface } from "sequelize";

// Phase 1C - per-person permission overrides. A person starts from their
// ROLE's permissions (role_permissions, unchanged) and an override can then
// GRANT one extra permission or DENY one the role would give.
//
// ADDITIVE ONLY: one new table, nothing else touched. No rows = nobody has an
// override = everything behaves exactly as before. Idempotent.
//
// There is deliberately no foreign key to users: the app removes a person's
// overrides itself when the person is deleted, and a missing FK can never
// block a user delete in production.

async function hasTable(qi: QueryInterface, table: string) {
  const [rows] = (await qi.sequelize.query(
    `SELECT COUNT(*) AS c FROM information_schema.TABLES
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${table}'`,
  )) as any;
  return Number(rows[0]?.c ?? 0) > 0;
}

export async function up(queryInterface: QueryInterface) {
  if (await hasTable(queryInterface, "user_permissions")) return;
  await queryInterface.sequelize.query(`
    CREATE TABLE user_permissions (
      id CHAR(36) NOT NULL PRIMARY KEY,
      tenant_id CHAR(36) NOT NULL,
      user_id CHAR(36) NOT NULL,
      permission_key VARCHAR(100) NOT NULL,
      effect ENUM('grant','deny') NOT NULL,
      granted_by CHAR(36) NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_user_permission (user_id, permission_key),
      INDEX idx_user_permissions_user (tenant_id, user_id)
    );
  `);
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(
    `DROP TABLE IF EXISTS user_permissions;`,
  );
}
