import { QueryInterface } from "sequelize";

// NEW (Party open-bill + package default games). ADDITIVE ONLY - three new
// nullable columns, nothing is dropped or rewritten, so it is safe to deploy
// while the old code is still running.
//
//  packages.default_devices        NULL  -> optional preset list of games
//      (deviceId + maxPlays) that a party created from this package starts
//      with. NULL = old behaviour (pick games by hand).
//  parties.settled_at / settled_by NULL  -> NULL = the party's bill is still
//      open (editable). Existing parties stay open, i.e. they behave exactly
//      as they do today until someone presses "Settle".
//
// Written to be re-runnable: each column is only added if it is missing.
async function hasColumn(
  qi: QueryInterface,
  table: string,
  column: string,
): Promise<boolean> {
  const desc: Record<string, unknown> = await qi.describeTable(table);
  return Object.prototype.hasOwnProperty.call(desc, column);
}

export default {
  async up(queryInterface: QueryInterface) {
    if (!(await hasColumn(queryInterface, "packages", "default_devices"))) {
      await queryInterface.sequelize.query(
        `ALTER TABLE packages ADD COLUMN default_devices JSON NULL`,
      );
    }
    if (!(await hasColumn(queryInterface, "parties", "settled_at"))) {
      await queryInterface.sequelize.query(
        `ALTER TABLE parties ADD COLUMN settled_at DATETIME NULL`,
      );
    }
    if (!(await hasColumn(queryInterface, "parties", "settled_by"))) {
      await queryInterface.sequelize.query(
        `ALTER TABLE parties ADD COLUMN settled_by CHAR(36) NULL`,
      );
    }
  },

  async down(queryInterface: QueryInterface) {
    for (const [table, col] of [
      ["parties", "settled_by"],
      ["parties", "settled_at"],
      ["packages", "default_devices"],
    ] as const) {
      if (await hasColumn(queryInterface, table, col)) {
        await queryInterface.sequelize.query(
          `ALTER TABLE ${table} DROP COLUMN ${col}`,
        );
      }
    }
  },
};
