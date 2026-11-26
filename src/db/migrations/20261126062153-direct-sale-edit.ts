import { QueryInterface } from "sequelize";

// Two additive changes, both nullable, so the previous app version simply
// ignores them (rolling the code back needs no schema rollback):
//
//  1. direct_sales: audit columns for a corrected payment mode
//     (what it was before, who fixed it, when, why).
//  2. prizes.sale_price: optional default cash price for a Direct Sale.
//     NULL = no default, the cashier types the price like today.
//
// Idempotent: safe to re-run.

async function hasColumn(qi: QueryInterface, table: string, column: string) {
  const [rows] = (await qi.sequelize.query(
    `SELECT COUNT(*) AS c FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${table}' AND COLUMN_NAME = '${column}'`,
  )) as any;
  return Number(rows[0]?.c ?? 0) > 0;
}

const DIRECT_SALE_COLUMNS: [string, string][] = [
  ["original_payment_mode", "VARCHAR(10) NULL"],
  ["payment_mode_edited_by", "CHAR(36) NULL"],
  ["payment_mode_edited_at", "DATETIME NULL"],
  ["payment_mode_edit_reason", "VARCHAR(500) NULL"],
];

export async function up(queryInterface: QueryInterface) {
  for (const [name, ddl] of DIRECT_SALE_COLUMNS) {
    if (!(await hasColumn(queryInterface, "direct_sales", name))) {
      await queryInterface.sequelize.query(
        `ALTER TABLE direct_sales ADD COLUMN ${name} ${ddl};`,
      );
    }
  }
  if (!(await hasColumn(queryInterface, "prizes", "sale_price"))) {
    await queryInterface.sequelize.query(
      `ALTER TABLE prizes ADD COLUMN sale_price DECIMAL(10,2) NULL;`,
    );
  }
}

export async function down(queryInterface: QueryInterface) {
  for (const [name] of DIRECT_SALE_COLUMNS) {
    if (await hasColumn(queryInterface, "direct_sales", name)) {
      await queryInterface.sequelize.query(
        `ALTER TABLE direct_sales DROP COLUMN ${name};`,
      );
    }
  }
  if (await hasColumn(queryInterface, "prizes", "sale_price")) {
    await queryInterface.sequelize.query(
      `ALTER TABLE prizes DROP COLUMN sale_price;`,
    );
  }
}
