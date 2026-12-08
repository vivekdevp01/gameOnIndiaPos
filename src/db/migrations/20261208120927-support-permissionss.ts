import { QueryInterface } from "sequelize";

/**
 * Support Center permissions - keep every existing Store Manager working.
 *
 * New permission keys: support.create, support.view_all.
 * A tenant that has NEVER edited its Permissions page falls back to the
 * built-in defaults (which already include them for Store Manager). A tenant
 * that HAS saved its Permissions page has explicit rows, so the new keys
 * would be missing - this gives every such saved Store Manager role the two
 * Support keys so nobody is locked out of Help & Support on deploy day.
 * Cashier is deliberately NOT given them (an owner can switch them on, per
 * role or per person, from the Permissions page).
 *
 * Safe to re-run: every INSERT is guarded with NOT EXISTS.
 */
export async function up(queryInterface: QueryInterface) {
  const q = queryInterface.sequelize;
  for (const newKey of ["support.create", "support.view_all"]) {
    await q.query(
      `INSERT INTO role_permissions (id, tenant_id, role, permission_key, created_at)
       SELECT UUID(), t.tenant_id, 'location_admin', :newKey, NOW()
         FROM (SELECT DISTINCT tenant_id FROM role_permissions
                WHERE role = 'location_admin') t
        WHERE NOT EXISTS (
          SELECT 1 FROM role_permissions rp
           WHERE rp.tenant_id = t.tenant_id
             AND rp.role = 'location_admin'
             AND rp.permission_key = :newKey)`,
      { replacements: { newKey } },
    );
  }
}

export async function down(queryInterface: QueryInterface) {
  void queryInterface;
}
