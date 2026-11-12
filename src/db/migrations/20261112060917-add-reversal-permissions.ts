import { QueryInterface } from "sequelize";

// New permission switches: reversals.money, reversals.game, cards.reset.
//
// A tenant that never touched the Permissions screen has no rows in
// role_permissions and automatically gets the defaults (which now include
// these three) - nothing to do for them.
//
// A tenant that HAS saved a Store Manager permission set would otherwise
// silently lose the ability to reverse / reset (the new keys are not in
// their saved list). So every Store Manager who already has saved rows is
// granted the three new keys here: behaviour stays exactly as it is today
// until the Super Admin un-ticks one.
const NEW_KEYS = ["reversals.money", "reversals.game", "cards.reset"];

export default {
  async up(queryInterface: QueryInterface) {
    for (const key of NEW_KEYS) {
      await queryInterface.sequelize.query(
        `INSERT IGNORE INTO role_permissions (id, tenant_id, role, permission_key)
         SELECT UUID(), t.tenant_id, 'location_admin', :key
         FROM (SELECT DISTINCT tenant_id FROM role_permissions WHERE role = 'location_admin') t`,
        { replacements: { key } },
      );
    }
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(
      `DELETE FROM role_permissions WHERE permission_key IN (:keys)`,
      { replacements: { keys: NEW_KEYS } },
    );
  },
};
