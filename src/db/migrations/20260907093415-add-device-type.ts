import { QueryInterface } from "sequelize";

// Distinguishes a soft-play entrance reader from a regular game
// machine reader, on the SAME physical device row, using the SAME
// confirm_play event the reader already sends - no new hardware
// integration, no new protocol event. Every existing device defaults
// to 'game', so nothing about current machines changes.
export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`
    ALTER TABLE devices
    ADD COLUMN device_type ENUM('game', 'soft_play') NOT NULL DEFAULT 'game' AFTER balance_check_device;
  `);
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`
    ALTER TABLE devices DROP COLUMN device_type;
  `);
}