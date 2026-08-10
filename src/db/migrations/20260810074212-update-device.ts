// src/db/migrations/20260811-01-add-reader-protocol-fields-to-devices.ts
import { QueryInterface } from "sequelize";

// Maps to: doc §3.2 DEV_INFO request (deviceId, machineNo), §1.2 signing
// (secretKey = APIKEY), §3.3 GET_BPARAM (balanceCheckDevice 0-3).
export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE devices
        ADD COLUMN device_id VARCHAR(50) NULL UNIQUE AFTER status,
        ADD COLUMN machine_no VARCHAR(20) NULL AFTER device_id,
        ADD COLUMN secret_key VARCHAR(255) NULL AFTER machine_no,
        ADD COLUMN soft_version VARCHAR(20) NULL AFTER secret_key,
        ADD COLUMN config JSON NULL AFTER soft_version,
        ADD COLUMN balance_check_device TINYINT NOT NULL DEFAULT 0 AFTER config;
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE devices
        DROP COLUMN device_id, DROP COLUMN machine_no, DROP COLUMN secret_key,
        DROP COLUMN soft_version, DROP COLUMN config, DROP COLUMN balance_check_device;
    `);
  },
};