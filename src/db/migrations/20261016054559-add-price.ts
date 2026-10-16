import { QueryInterface } from "sequelize";

// NEW (Prize catalog disable/enable) - prizes had no way to be taken
// off the redemption counter without either deleting them outright
// (which fails once they've ever been redeemed - deletePrize already
// blocks that with a FK error) or quietly zeroing their stock (which
// looks identical to "genuinely out of stock" to a cashier, not "this
// one's retired"). Adding a dedicated is_active flag: a store
// manager/super admin can disable a prize to pull it from the Counter
// tab's catalog immediately while keeping its full stock/redemption
// history intact, and re-enable it later. Defaults true so every
// existing prize stays visible exactly as before this migration runs.
export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE prizes
      ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE prizes
      DROP COLUMN is_active;
    `);
  },
};
