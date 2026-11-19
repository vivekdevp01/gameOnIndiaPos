import { QueryInterface } from "sequelize";

// 'auto' = the normal threshold rule decides is_vip (existing behaviour).
// 'on' / 'off' = superadmin override; the automatic rule never touches it.
// Idempotent: safe to re-run if the column was added by hand earlier.
async function hasColumn(qi: QueryInterface, table: string, column: string) {
  const [rows] = (await qi.sequelize.query(
    `SELECT COUNT(*) AS c FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${table}' AND COLUMN_NAME = '${column}'`,
  )) as any;
  return Number(rows[0]?.c ?? 0) > 0;
}

export async function up(queryInterface: QueryInterface) {
  if (await hasColumn(queryInterface, "customers", "vip_mode")) return;
  await queryInterface.sequelize.query(`
    ALTER TABLE customers
      ADD COLUMN vip_mode ENUM('auto','on','off') NOT NULL DEFAULT 'auto';
  `);
}
export async function down(queryInterface: QueryInterface) {
  if (!(await hasColumn(queryInterface, "customers", "vip_mode"))) return;
  await queryInterface.sequelize.query(`ALTER TABLE customers DROP COLUMN vip_mode;`);
}