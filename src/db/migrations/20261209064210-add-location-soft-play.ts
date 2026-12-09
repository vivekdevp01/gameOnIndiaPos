import { QueryInterface } from "sequelize";

/**
 * Per-branch default soft-play time.
 *
 * locations.soft_play_default_minutes is NULL for every existing branch, which
 * keeps today's behaviour exactly (a card gets the reader's own setting, else
 * 60 minutes). Only a branch whose manager sets a value gets a new default.
 * Additive and safe to run twice.
 */
export default {
  async up(queryInterface: QueryInterface) {
    const cols = (await queryInterface.describeTable("locations")) as Record<
      string,
      unknown
    >;
    if (!cols.soft_play_default_minutes) {
      await queryInterface.sequelize.query(
        `ALTER TABLE locations ADD COLUMN soft_play_default_minutes INT NULL`,
      );
    }
  },

  async down(queryInterface: QueryInterface) {
    const cols = (await queryInterface.describeTable("locations")) as Record<
      string,
      unknown
    >;
    if (cols.soft_play_default_minutes) {
      await queryInterface.sequelize.query(
        `ALTER TABLE locations DROP COLUMN soft_play_default_minutes`,
      );
    }
  },
};