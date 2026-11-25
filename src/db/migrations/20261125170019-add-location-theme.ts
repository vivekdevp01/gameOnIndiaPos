import { QueryInterface } from "sequelize";

// Branch theme colour. ADDITIVE ONLY: one new nullable column on locations.
// NULL means "no branch colour set": the app keeps using the business-wide
// colour from Branding, exactly as it does today. The previous app version
// ignores the column, so rolling the code back needs no schema rollback.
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
  if (!(await hasColumn(queryInterface, "locations", "theme_color"))) {
    await queryInterface.sequelize.query(
      `ALTER TABLE locations ADD COLUMN theme_color VARCHAR(7) NULL;`,
    );
  }
}

export async function down(queryInterface: QueryInterface) {
  if (await hasColumn(queryInterface, "locations", "theme_color")) {
    await queryInterface.sequelize.query(
      `ALTER TABLE locations DROP COLUMN theme_color;`,
    );
  }
}
