// db/migrations/20261127180000-add-card-category-color.ts
//
// A card category (Bronze / Silver / Gold ...) can now carry its own colour,
// used for the card badge on the POS. Optional: a category without a colour
// still gets the built-in look for well-known names (Bronze, Silver, Gold...)
// and a neutral steel colour otherwise.
//
// Safe for live data: only ADDS a nullable column, never touches a row, and
// can be run twice.
import { QueryInterface } from "sequelize";

async function hasColumn(qi: QueryInterface, table: string, column: string) {
  const [rows] = (await qi.sequelize.query(
    `SELECT COUNT(*) AS c FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${table}' AND COLUMN_NAME = '${column}'`,
  )) as any;
  return Number(rows[0]?.c ?? 0) > 0;
}

export async function up(queryInterface: QueryInterface) {
  if (!(await hasColumn(queryInterface, "card_categories", "color"))) {
    await queryInterface.sequelize.query(
      `ALTER TABLE card_categories ADD COLUMN color VARCHAR(7) NULL;`,
    );
  }
}

export async function down(queryInterface: QueryInterface) {
  if (await hasColumn(queryInterface, "card_categories", "color")) {
    await queryInterface.sequelize.query(
      `ALTER TABLE card_categories DROP COLUMN color;`,
    );
  }
}
