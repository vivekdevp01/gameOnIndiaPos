import { QueryInterface } from "sequelize";

/**
 * Permissions clean-up (Phase 1).
 *
 * 1. reports.export is now a real switch (it hides PDF / Excel / print
 *    buttons). Until today every person who could open a report could also
 *    export it, so nobody must lose that on deploy day: grant reports.export
 *    to every saved role that can already see reports, EOD, the cash drawer
 *    or expenses.
 * 2. redemption.redeem and eod.run were switches that controlled nothing
 *    until today; the server now checks them. A saved role that can already
 *    open Redemption (redemption.view_prizes) keeps redeeming, and a saved
 *    role that can open End-of-Day (eod.view) keeps managing its report
 *    settings, so no existing cashier / manager is locked out on deploy day.
 *    (A Super Admin can still switch them off later.)
 * 3. Delete the retired switches (cash_shifts.*, expenses.approve,
 *    branches.*, branding.edit). They never controlled anything.
 *
 * Safe to re-run: every INSERT is guarded with NOT EXISTS.
 */
const RETIRED = [
  "cash_shifts.open",
  "cash_shifts.close",
  "cash_shifts.view_all",
  "expenses.approve",
  "branches.view",
  "branches.create",
  "branches.edit",
  "branding.edit",
];

export async function up(queryInterface: QueryInterface) {
  const q = queryInterface.sequelize;

  await q.query(
    `INSERT INTO role_permissions (id, tenant_id, role, permission_key, created_at)
     SELECT UUID(), t.tenant_id, t.role, 'reports.export', NOW()
       FROM (SELECT DISTINCT tenant_id, role FROM role_permissions
              WHERE permission_key IN
                    ('reports.view','eod.view','cash_drawer.view','expenses.view')) t
      WHERE NOT EXISTS (
        SELECT 1 FROM role_permissions rp
         WHERE rp.tenant_id = t.tenant_id
           AND rp.role = t.role
           AND rp.permission_key = 'reports.export')`,
  );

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

  await q.query(
    `DELETE FROM role_permissions WHERE permission_key IN (:keys)`,
    { replacements: { keys: RETIRED } },
  );
  await q.query(
    `DELETE FROM user_permissions WHERE permission_key IN (:keys)`,
    { replacements: { keys: RETIRED } },
  );
}

export async function down(queryInterface: QueryInterface) {
  // The granted reports.export rows are indistinguishable from ones a
  // Super Admin ticked by hand, and the retired switches did nothing, so
  // there is nothing safe to undo.
  void queryInterface;
}