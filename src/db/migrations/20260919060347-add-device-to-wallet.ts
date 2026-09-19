// Tracks WHICH physical machine each wallet transaction happened on -
// needed for the Game Card Usage Report to show device name + machine
// number per use. Nullable - old rows and non-device transactions
// (recharge at counter, reissue fee, etc.) never had a device.
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions
      ADD COLUMN device_id CHAR(36) NULL;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions
      ADD CONSTRAINT fk_wallet_tx_device
        FOREIGN KEY (device_id) REFERENCES devices(id)
        ON DELETE SET NULL ON UPDATE CASCADE;
    `);
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions DROP FOREIGN KEY fk_wallet_tx_device;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions DROP COLUMN device_id;
    `);
  },
};
