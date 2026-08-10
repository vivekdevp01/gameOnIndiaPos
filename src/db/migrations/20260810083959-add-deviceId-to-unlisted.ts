// src/db/migrations/20260812-03-add-device-id-to-unlisted-devices.ts
import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE unlisted_devices ADD COLUMN device_id VARCHAR(50) NULL AFTER mac_address;
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`ALTER TABLE unlisted_devices DROP COLUMN device_id;`);
  },
};