import { QueryInterface } from "sequelize";

// show_in_customer_app: lets the super admin hide a branch / a package from the
// customer (guest) app without touching the POS. DEFAULT 1 (TRUE) means every
// existing row keeps showing exactly as it does today - nothing changes until
// someone flips a toggle.
async function hasColumn(qi: QueryInterface, table: string, column: string) {
  const [rows] = (await qi.sequelize.query(
    `SELECT COUNT(*) AS c FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${table}' AND COLUMN_NAME = '${column}'`,
  )) as any;
  return Number(rows[0]?.c ?? 0) > 0;
}

export async function up(queryInterface: QueryInterface) {
  if (!(await hasColumn(queryInterface, "locations", "show_in_customer_app"))) {
    await queryInterface.sequelize.query(
      `ALTER TABLE locations ADD COLUMN show_in_customer_app TINYINT(1) NOT NULL DEFAULT 1`,
    );
  }
  if (!(await hasColumn(queryInterface, "packages", "show_in_customer_app"))) {
    await queryInterface.sequelize.query(
      `ALTER TABLE packages ADD COLUMN show_in_customer_app TINYINT(1) NOT NULL DEFAULT 1`,
    );
  }
}

export async function down(queryInterface: QueryInterface) {
  if (await hasColumn(queryInterface, "locations", "show_in_customer_app")) {
    await queryInterface.sequelize.query(`ALTER TABLE locations DROP COLUMN show_in_customer_app`);
  }
  if (await hasColumn(queryInterface, "packages", "show_in_customer_app")) {
    await queryInterface.sequelize.query(`ALTER TABLE packages DROP COLUMN show_in_customer_app`);
  }
}