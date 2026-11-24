import { QueryInterface } from "sequelize";

// Phase 1A - login hardening. ADDITIVE ONLY: three new columns on users, one
// new column and one new enum value on login_logs. Nothing is renamed,
// dropped or rewritten, so the previous app version keeps working against
// this schema (rollback of the code needs no rollback of the schema).
//
//   users.token_version       bumped to log a person out everywhere
//   users.failed_login_count  consecutive wrong passwords
//   users.locked_until        temporary lockout after too many wrong passwords
//   login_logs.reason         why a login attempt failed (NULL for old rows)
//   login_logs.action         gains the value 'login_failed'
//
// Idempotent: safe to re-run.

async function hasColumn(qi: QueryInterface, table: string, column: string) {
  const [rows] = (await qi.sequelize.query(
    `SELECT COUNT(*) AS c FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${table}' AND COLUMN_NAME = '${column}'`,
  )) as any;
  return Number(rows[0]?.c ?? 0) > 0;
}

async function columnType(qi: QueryInterface, table: string, column: string) {
  const [rows] = (await qi.sequelize.query(
    `SELECT COLUMN_TYPE AS t FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${table}' AND COLUMN_NAME = '${column}'`,
  )) as any;
  return String(rows[0]?.t ?? "");
}

export async function up(queryInterface: QueryInterface) {
  const q = (sql: string) => queryInterface.sequelize.query(sql);

  if (!(await hasColumn(queryInterface, "users", "token_version"))) {
    await q(
      `ALTER TABLE users ADD COLUMN token_version INT NOT NULL DEFAULT 0;`,
    );
  }
  if (!(await hasColumn(queryInterface, "users", "failed_login_count"))) {
    await q(
      `ALTER TABLE users ADD COLUMN failed_login_count INT NOT NULL DEFAULT 0;`,
    );
  }
  if (!(await hasColumn(queryInterface, "users", "locked_until"))) {
    await q(`ALTER TABLE users ADD COLUMN locked_until DATETIME NULL;`);
  }

  if (!(await hasColumn(queryInterface, "login_logs", "reason"))) {
    await q(`ALTER TABLE login_logs ADD COLUMN reason VARCHAR(40) NULL;`);
  }
  // Appending a value at the END of an ENUM is a metadata-only change in
  // MySQL 8 (no table rebuild), so this is quick even on a big login_logs.
  const actionType = await columnType(queryInterface, "login_logs", "action");
  if (!actionType.includes("login_failed")) {
    await q(
      `ALTER TABLE login_logs MODIFY COLUMN action ENUM('login','logout','login_failed') NOT NULL;`,
    );
  }
}

export async function down(queryInterface: QueryInterface) {
  const q = (sql: string) => queryInterface.sequelize.query(sql);

  // Failed-login rows cannot exist in the old 2-value enum.
  await q(`DELETE FROM login_logs WHERE action = 'login_failed';`);
  const actionType = await columnType(queryInterface, "login_logs", "action");
  if (actionType.includes("login_failed")) {
    await q(
      `ALTER TABLE login_logs MODIFY COLUMN action ENUM('login','logout') NOT NULL;`,
    );
  }
  if (await hasColumn(queryInterface, "login_logs", "reason")) {
    await q(`ALTER TABLE login_logs DROP COLUMN reason;`);
  }
  for (const col of ["locked_until", "failed_login_count", "token_version"]) {
    if (await hasColumn(queryInterface, "users", col)) {
      await q(`ALTER TABLE users DROP COLUMN ${col};`);
    }
  }
}
