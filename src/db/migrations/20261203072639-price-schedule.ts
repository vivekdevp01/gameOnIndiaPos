import { QueryInterface } from "sequelize";

// Scheduler v2 - all additive, every new column is nullable or has a default
// that reproduces the old behaviour, so existing schedules are untouched.
//   discount_type      'fixed' (old behaviour) | 'percent'
//   discount_percent   e.g. 50.00 for "50% off"
//   vip_mode           NULL (legacy: newVipPrice => fixed, else none)
//                      | none | follow | same_percent | fixed
//   valid_from/until   optional date range for recurring rules (branch-local dates)
//   timezone           zone the rule was created in (NULL = legacy rule, which
//                      keeps running on the server clock exactly as before)
//   applied_snapshot   per-device prices captured at APPLY time, used to revert
// Idempotent: safe to re-run.
async function hasColumn(qi: QueryInterface, table: string, column: string) {
  const [rows] = (await qi.sequelize.query(
    `SELECT COUNT(*) AS c FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${table}' AND COLUMN_NAME = '${column}'`,
  )) as any;
  return Number(rows[0]?.c ?? 0) > 0;
}

const COLUMNS: Array<[string, string]> = [
  ["discount_type", "VARCHAR(10) NOT NULL DEFAULT 'fixed'"],
  ["discount_percent", "DECIMAL(5,2) NULL"],
  ["vip_mode", "VARCHAR(16) NULL"],
  ["valid_from", "DATE NULL"],
  ["valid_until", "DATE NULL"],
  ["timezone", "VARCHAR(50) NULL"],
  ["applied_snapshot", "JSON NULL"],
];

export async function up(queryInterface: QueryInterface) {
  for (const [name, ddl] of COLUMNS) {
    if (!(await hasColumn(queryInterface, "price_schedules", name))) {
      await queryInterface.sequelize.query(
        `ALTER TABLE price_schedules ADD COLUMN ${name} ${ddl}`,
      );
    }
  }
}

export async function down(queryInterface: QueryInterface) {
  for (const [name] of [...COLUMNS].reverse()) {
    if (await hasColumn(queryInterface, "price_schedules", name)) {
      await queryInterface.sequelize.query(
        `ALTER TABLE price_schedules DROP COLUMN ${name}`,
      );
    }
  }
}
