import { QueryInterface } from "sequelize";

// Ver24 vendor doc: GET_BPARAM can carry "reboot": 1 to restart a card reader.
// Two nullable timestamps drive it (no data is touched, both default NULL so
// every existing reader keeps getting reboot:0 exactly as before):
//   - reboot_requested_at: set when an admin presses "Reboot reader".
//   - reboot_sent_at: stamped the first time reboot:1 is handed to the reader;
//     the reader's next DEV_INFO (start-up call) clears both columns.
export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE devices
      ADD COLUMN reboot_requested_at DATETIME NULL,
      ADD COLUMN reboot_sent_at DATETIME NULL;
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE devices
      DROP COLUMN reboot_requested_at,
      DROP COLUMN reboot_sent_at;
    `);
  },
};