import { QueryInterface } from "sequelize";

// Phase 1B+ - new permission keys a Store Manager already effectively had
// (the routes allowed Store Managers before):
//   expenses.edit, cash_drawer.view, cash_drawer.manage, cards.manage,
//   staff.deactivate
//
// A tenant that never touched the Permissions screen has no saved rows and
// gets the defaults from code (a Store Manager already has all five), so
// nothing changes for them.
//
// A tenant that HAS saved a Store Manager list would otherwise lose the new
// routes the moment this ships (their saved list does not contain the new
// keys). To keep everyone's access exactly as it is today, the new keys are
// added to every saved Store Manager list. The Owner can untick them later.
//
// ADDITIVE ONLY and idempotent: only inserts missing rows. down() removes the
// rows this migration is responsible for.

const NEW_KEYS = [
  "expenses.edit",
  "cash_drawer.view",
  "cash_drawer.manage",
  "cards.manage",
  "staff.deactivate",
];

export async function up(queryInterface: QueryInterface) {
  const q = queryInterface.sequelize;
  for (const key of NEW_KEYS) {
    await q.query(
      `INSERT INTO role_permissions (id, tenant_id, role, permission_key, created_at)
       SELECT UUID(), t.tenant_id, 'location_admin', :key, NOW()
         FROM (SELECT DISTINCT tenant_id FROM role_permissions
                WHERE role = 'location_admin') t
        WHERE NOT EXISTS (
          SELECT 1 FROM role_permissions rp
           WHERE rp.tenant_id = t.tenant_id
             AND rp.role = 'location_admin'
             AND rp.permission_key = :key)`,
      { replacements: { key } },
    );
  }
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(
    `DELETE FROM role_permissions
      WHERE role = 'location_admin' AND permission_key IN (:keys)`,
    { replacements: { keys: NEW_KEYS } },
  );
}
