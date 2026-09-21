import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE devices ADD COLUMN reported_firmware_version VARCHAR(50) NULL;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE devices ADD COLUMN reported_firmware_at DATETIME NULL;
    `);
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      `ALTER TABLE devices DROP COLUMN reported_firmware_at;`,
    );
    await queryInterface.sequelize.query(
      `ALTER TABLE devices DROP COLUMN reported_firmware_version;`,
    );
  },
};
