import { QueryInterface } from "sequelize";

// Package card colour. ADDITIVE ONLY: one new nullable column on packages.
// NULL means "no colour chosen": the POS and Packages page fall back to the
// default colour of the package type, exactly as the new UI does today.
// The previous app version ignores the column, so rolling the code back
// needs no schema rollback.
//
// Idempotent: safe to re-run.

async function hasColumn(qi: QueryInterface, table: string, column: string) {
  const [rows] = (await qi.sequelize.query(
    `SELECT COUNT(*) AS c FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${table}' AND COLUMN_NAME = '${column}'`,
  )) as any;
  return Number(rows[0]?.c ?? 0) > 0;
}

export async function up(queryInterface: QueryInterface) {
  if (!(await hasColumn(queryInterface, "packages", "color"))) {
    await queryInterface.sequelize.query(
      `ALTER TABLE packages ADD COLUMN color VARCHAR(7) NULL;`,
    );
  }
}

export async function down(queryInterface: QueryInterface) {
  if (await hasColumn(queryInterface, "packages", "color")) {
    await queryInterface.sequelize.query(
      `ALTER TABLE packages DROP COLUMN color;`,
    );
  }
}
