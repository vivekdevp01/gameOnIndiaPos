import { QueryInterface } from "sequelize";

// Legacy VIP goodwill bonus (super-admin switch). OFF by default.
//   legacy_migration_settings.legacy_vip_bonus_enabled  master switch
//   legacy_migration_settings.legacy_vip_bonus_pct      % of (main + bonus) given extra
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
  if (!(await hasColumn(queryInterface, t, "legacy_vip_bonus_enabled"))) {
    await queryInterface.sequelize.query(
      `ALTER TABLE ${t} ADD COLUMN legacy_vip_bonus_enabled TINYINT(1) NOT NULL DEFAULT 0`,
    );
  }
  if (!(await hasColumn(queryInterface, t, "legacy_vip_bonus_pct"))) {
    await queryInterface.sequelize.query(
      `ALTER TABLE ${t} ADD COLUMN legacy_vip_bonus_pct INT NOT NULL DEFAULT 10`,
    );
  }
}

export async function down(queryInterface: QueryInterface) {
  const t = "legacy_migration_settings";
  if (await hasColumn(queryInterface, t, "legacy_vip_bonus_pct")) {
    await queryInterface.sequelize.query(`ALTER TABLE ${t} DROP COLUMN legacy_vip_bonus_pct`);
  }
  if (await hasColumn(queryInterface, t, "legacy_vip_bonus_enabled")) {
    await queryInterface.sequelize.query(`ALTER TABLE ${t} DROP COLUMN legacy_vip_bonus_enabled`);
  }
}