import { QueryInterface } from "sequelize";

/**
 * One additive column:
 *
 *  legacy_migration_settings.require_second_approval  TINYINT(1) NOT NULL DEFAULT 1
 *
 * DEFAULT 1 = every company keeps asking for a second person's approval exactly
 * as it does today. The super admin can switch it OFF in Settings; the OTP step
 * is not affected by this column.
 *
 * Safe to run twice. RUN THIS BEFORE DEPLOYING the new backend code.
 */
export default {
  async up(queryInterface: QueryInterface) {
    const t = (await queryInterface.describeTable(
      "legacy_migration_settings",
    )) as Record<string, unknown>;
    if (!t.require_second_approval) {
      await queryInterface.sequelize.query(
        `ALTER TABLE legacy_migration_settings ADD COLUMN require_second_approval TINYINT(1) NOT NULL DEFAULT 1`,
      );
    }
  },
  async down(queryInterface: QueryInterface) {
    const t = (await queryInterface.describeTable(
      "legacy_migration_settings",
    )) as Record<string, unknown>;
    if (t.require_second_approval) {
      await queryInterface.sequelize.query(
        `ALTER TABLE legacy_migration_settings DROP COLUMN require_second_approval`,
      );
    }
  },
};
