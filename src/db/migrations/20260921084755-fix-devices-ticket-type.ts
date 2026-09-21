import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // FIXED - the earlier migration defaulted this to 0 (E-ticket),
    // but this tenant's hardware always dispenses physical tickets
    // in practice. Existing rows are updated too, not just the
    // column default, so every device already created reflects
    // reality without needing a manual per-device edit.
    await queryInterface.sequelize.query(`
      ALTER TABLE devices ALTER COLUMN ticket_type SET DEFAULT 1;
    `);
    await queryInterface.sequelize.query(`
      UPDATE devices SET ticket_type = 1;
    `);
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE devices ALTER COLUMN ticket_type SET DEFAULT 0;
    `);
  },
};
