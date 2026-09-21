import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE devices ADD COLUMN theme JSON NULL;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE devices ADD COLUMN ticket_type TINYINT NOT NULL DEFAULT 0;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE devices ADD COLUMN dbp_interval INT NOT NULL DEFAULT 60;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE devices ADD COLUMN number_of_pulses INT NOT NULL DEFAULT 1;
    `);
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      `ALTER TABLE devices DROP COLUMN number_of_pulses;`,
    );
    await queryInterface.sequelize.query(
      `ALTER TABLE devices DROP COLUMN dbp_interval;`,
    );
    await queryInterface.sequelize.query(
      `ALTER TABLE devices DROP COLUMN ticket_type;`,
    );
    await queryInterface.sequelize.query(
      `ALTER TABLE devices DROP COLUMN theme;`,
    );
  },
};
