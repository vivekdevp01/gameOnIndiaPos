import { QueryInterface } from "sequelize";

// NEW (Soft-play pause/resume) - staff needed a way to freeze a
// SPECIFIC child's countdown (e.g. they step out for a washroom
// break or a quick snack) without checking them out entirely and
// without it costing them play time. Two columns do this:
//   - paused_at: set the moment staff hits Pause, NULL while running.
//   - paused_seconds: running total of every past pause, in seconds.
// remainingSeconds is recalculated as
//   durationMinutes*60 - (elapsed since checkedInAt - pausedSeconds)
// using paused_at INSTEAD of "now" while paused, so the countdown
// genuinely freezes rather than just hiding the ticking number, and
// resuming picks up exactly where it left off rather than losing or
// gaining time.
export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE soft_play_sessions
      ADD COLUMN paused_at DATETIME NULL,
      ADD COLUMN paused_seconds INT NOT NULL DEFAULT 0;
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE soft_play_sessions
      DROP COLUMN paused_at,
      DROP COLUMN paused_seconds;
    `);
  },
};