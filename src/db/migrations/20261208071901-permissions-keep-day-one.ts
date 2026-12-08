import { QueryInterface } from "sequelize";

/**
 * Permissions clean-up (Phase 1, part 2) - keep every existing role working.
 *
 * redemption.redeem and eod.run used to be switches that controlled nothing;
 * the server now checks them. So that no existing cashier / manager is locked
 * out on deploy day:
 *   - a saved role that can already open Redemption (redemption.view_prizes)
 *     gets redemption.redeem
 *   - a saved role that can already open End-of-Day (eod.view)
 *     gets eod.run (editing EOD report email / WhatsApp settings)
 * A Super Admin can still switch either off later from the Permissions page.
 *
 * Safe to re-run: every INSERT is guarded with NOT EXISTS.
 */
export async function up(queryInterface: QueryInterface) {
  const q = queryInterface.sequelize;

  const keepDayOne = (newKey: string, existingKey: string) =>
    q.query(
      `INSERT INTO role_permissions (id, tenant_id, role, permission_key, created_at)
       SELECT UUID(), t.tenant_id, t.role, :newKey, NOW()
         FROM (SELECT DISTINCT tenant_id, role FROM role_permissions
                WHERE permission_key = :existingKey) t
        WHERE NOT EXISTS (
          SELECT 1 FROM role_permissions rp
           WHERE rp.tenant_id = t.tenant_id
             AND rp.role = t.role
             AND rp.permission_key = :newKey)`,
      { replacements: { newKey, existingKey } },
    );

  await keepDayOne("redemption.redeem", "redemption.view_prizes");
  await keepDayOne("eod.run", "eod.view");
}

export async function down(queryInterface: QueryInterface) {
  // Granted rows are indistinguishable from ones ticked by hand; nothing safe to undo.
  void queryInterface;
}