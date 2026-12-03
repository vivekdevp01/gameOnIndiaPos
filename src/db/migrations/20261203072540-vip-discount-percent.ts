import { QueryInterface } from "sequelize";

// VIP discount percent (Floor & Devices).
//   locations.vip_discount_percent  NULL / 0 = VIP switched off for the branch
//   devices.vip_auto                1 = this device's VIP price is derived from
//                                       its regular price and the branch percent
// Both are additive and default to "off", so every existing device keeps its
// current fixed vip_price exactly as it is until someone opts in.
// Idempotent: safe to re-run.
async function hasColumn(qi: QueryInterface, table: string, column: string) {
  const [rows] = (await qi.sequelize.query(
    `SELECT COUNT(*) AS c FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${table}' AND COLUMN_NAME = '${column}'`,
  )) as any;
  return Number(rows[0]?.c ?? 0) > 0;
}

export async function up(queryInterface: QueryInterface) {
  if (!(await hasColumn(queryInterface, "locations", "vip_discount_percent"))) {
    await queryInterface.sequelize.query(
      `ALTER TABLE locations ADD COLUMN vip_discount_percent DECIMAL(5,2) NULL`,
    );
  }
  if (!(await hasColumn(queryInterface, "devices", "vip_auto"))) {
    await queryInterface.sequelize.query(
      `ALTER TABLE devices ADD COLUMN vip_auto TINYINT(1) NOT NULL DEFAULT 0`,
    );
  }
}

export async function down(queryInterface: QueryInterface) {
  if (await hasColumn(queryInterface, "devices", "vip_auto")) {
    await queryInterface.sequelize.query(
      `ALTER TABLE devices DROP COLUMN vip_auto`,
    );
  }
  if (await hasColumn(queryInterface, "locations", "vip_discount_percent")) {
    await queryInterface.sequelize.query(
      `ALTER TABLE locations DROP COLUMN vip_discount_percent`,
    );
  }
}
