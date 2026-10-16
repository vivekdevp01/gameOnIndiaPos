import { QueryInterface } from "sequelize";

// NEW (Soft-play chime per branch) - lets each branch's own store
// manager upload a custom sound for the soft-play display's "timer's
// up" alert (instead of every branch sharing one hardcoded file).
// Nullable - a branch that hasn't uploaded anything just gets the
// built-in generated beep on the display (see SoftPlayDisplay.jsx's
// playTimeUpChime fallback), so this never breaks an existing branch.
export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE locations
      ADD COLUMN soft_play_chime_url VARCHAR(500) NULL;
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE locations
      DROP COLUMN soft_play_chime_url;
    `);
  },
};