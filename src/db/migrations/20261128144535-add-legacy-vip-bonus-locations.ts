import { QueryInterface } from "sequelize";

// Branch-wise switch for the legacy VIP goodwill bonus.
//   legacy_migration_settings.legacy_vip_bonus_location_ids
//     NULL        = every branch (when the master switch is ON)
//     JSON array  = only migrations done at these branches (location ids)
// Idempotent: safe to re-run.
async function hasColumn(qi: QueryInterface, table: string, column: string) {
  const [rows] = (await qi.sequelize.query(
    `SELECT COUNT(*) AS c FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${table}' AND COLUMN_NAME = '${column}'`,
  )) as any;
  return Number(rows[0]?.c ?? 0) > 0;
}

export async function up(queryInterface: QueryInterface) {
  const t = "legacy_migration_settings";
  if (!(await hasColumn(queryInterface, t, "legacy_vip_bonus_location_ids"))) {
    await queryInterface.sequelize.query(
      `ALTER TABLE ${t} ADD COLUMN legacy_vip_bonus_location_ids JSON NULL`,
    );
  }
}

export async function down(queryInterface: QueryInterface) {
  const t = "legacy_migration_settings";
  if (await hasColumn(queryInterface, t, "legacy_vip_bonus_location_ids")) {
    await queryInterface.sequelize.query(
      `ALTER TABLE ${t} DROP COLUMN legacy_vip_bonus_location_ids`,
    );
  }
}
