// src/db/migrations/20261128100000-add-two-factor.ts
//
// Phase 3 (two-step verification). ADDITIVE and safe on a live database:
//   * 7 new, optional columns on `users` (nothing is required, nobody is
//     locked out by this migration alone)
//   * 2 new tables: `user_recovery_codes`, `user_trusted_devices`
// Idempotent - running it twice does nothing the second time.
//
// Like user_sessions / user_permissions there is deliberately no foreign key:
// the app removes these rows itself, and a missing FK can never block a user
// delete or fail on a column collation mismatch in production.
//
// One deliberate side effect (first run only): every platform-admin account
// is signed out once, so the next sign-in goes through the new 2-step setup
// instead of an old session carrying on without it.
import { QueryInterface } from "sequelize";

async function hasTable(qi: QueryInterface, table: string) {
  const [rows] = (await qi.sequelize.query(
    `SELECT COUNT(*) AS c FROM information_schema.TABLES
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${table}'`,
  )) as any;
  return Number(rows[0]?.c ?? 0) > 0;
}

async function hasColumn(qi: QueryInterface, table: string, column: string) {
  const [rows] = (await qi.sequelize.query(
    `SELECT COUNT(*) AS c FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${table}'
        AND COLUMN_NAME = '${column}'`,
  )) as any;
  return Number(rows[0]?.c ?? 0) > 0;
}

const USER_COLUMNS: Array<[string, string]> = [
  // The authenticator secret, encrypted (never stored in plain text).
  ["twofa_secret", "VARCHAR(255) NULL"],
  // Set once the person has proved the authenticator works. NULL = not linked.
  ["twofa_confirmed_at", "DATETIME NULL"],
  // Is a code asked at sign-in? (platform admins: always, by role.)
  ["twofa_required", "TINYINT(1) NOT NULL DEFAULT 0"],
  // Who switched it on: 'self' | 'owner' | 'platform'. Decides who may switch
  // it off again (a person cannot undo what their owner / support enforced).
  ["twofa_required_by", "VARCHAR(20) NULL"],
  // The last accepted 30-second step - a used code cannot be replayed.
  ["twofa_last_step", "BIGINT NULL"],
  ["twofa_failed_count", "INT NOT NULL DEFAULT 0"],
  ["twofa_locked_until", "DATETIME NULL"],
];

export default {
  async up(queryInterface: QueryInterface) {
    const qi = queryInterface;

    const firstRun = !(await hasColumn(qi, "users", "twofa_required"));
    for (const [name, ddl] of USER_COLUMNS) {
      if (await hasColumn(qi, "users", name)) continue;
      await qi.sequelize.query(`ALTER TABLE users ADD COLUMN ${name} ${ddl}`);
    }

    if (!(await hasTable(qi, "user_recovery_codes"))) {
      await qi.sequelize.query(`
        CREATE TABLE user_recovery_codes (
          id CHAR(36) NOT NULL PRIMARY KEY,
          user_id CHAR(36) NOT NULL,
          code_hash CHAR(64) NOT NULL,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          used_at DATETIME NULL,
          INDEX idx_recovery_user (user_id, used_at),
          UNIQUE KEY uq_recovery_hash (user_id, code_hash)
        );
      `);
    }

    if (!(await hasTable(qi, "user_trusted_devices"))) {
      await qi.sequelize.query(`
        CREATE TABLE user_trusted_devices (
          id CHAR(36) NOT NULL PRIMARY KEY,
          user_id CHAR(36) NOT NULL,
          token_hash CHAR(64) NOT NULL,
          label VARCHAR(120) NULL,
          ip_address VARCHAR(64) NULL,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          last_used_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          expires_at DATETIME NOT NULL,
          revoked_at DATETIME NULL,
          UNIQUE KEY uq_trusted_hash (token_hash),
          INDEX idx_trusted_user (user_id, revoked_at)
        );
      `);
    }

    if (firstRun) {
      // Sign platform admins out once so they pick up the mandatory setup.
      await qi.sequelize.query(`
        UPDATE users u
          JOIN roles r ON r.id = u.role_id
           SET u.token_version = u.token_version + 1
         WHERE r.name = 'platform_admin'
      `);
    }
  },

  async down(queryInterface: QueryInterface) {
    const qi = queryInterface;
    await qi.sequelize.query(`DROP TABLE IF EXISTS user_trusted_devices;`);
    await qi.sequelize.query(`DROP TABLE IF EXISTS user_recovery_codes;`);
    for (const [name] of [...USER_COLUMNS].reverse()) {
      if (await hasColumn(qi, "users", name)) {
        await qi.sequelize.query(`ALTER TABLE users DROP COLUMN ${name}`);
      }
    }
  },
};
