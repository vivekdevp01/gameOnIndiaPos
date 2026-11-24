import { QueryInterface } from "sequelize";

// Phase 1B - adds the new role ROWS: support_l2, support_l1 (platform scope)
// and controller (location scope, can hold several stores).
//
// ADDITIVE ONLY, inserts rows that don't exist yet. The four original roles
// are untouched. Adding rows does not give anyone access: no user has these
// roles, and the create/update-user API still only accepts location_admin and
// cashier. roles.name is a plain VARCHAR(50), so no schema change is needed.
//
// The other registry roles (onboarding, billing, engineer, platform_auditor,
// auditor) get their row from a later migration, when they are switched on.
//
// Idempotent: safe to re-run.

const NEW_ROLES: { name: string; scope: "platform" | "tenant" | "location" }[] =
  [
    { name: "support_l2", scope: "platform" },
    { name: "support_l1", scope: "platform" },
    { name: "controller", scope: "location" },
  ];

export async function up(queryInterface: QueryInterface) {
  for (const role of NEW_ROLES) {
    const [rows] = (await queryInterface.sequelize.query(
      `SELECT COUNT(*) AS c FROM roles WHERE name = :name`,
      { replacements: { name: role.name } },
    )) as any;
    if (Number(rows[0]?.c ?? 0) > 0) continue;
    await queryInterface.sequelize.query(
      `INSERT INTO roles (id, name, scope_level, created_at, updated_at)
       VALUES (UUID(), :name, :scope, NOW(), NOW())`,
      { replacements: { name: role.name, scope: role.scope } },
    );
  }
}

export async function down(queryInterface: QueryInterface) {
  // Only remove a role row nobody is using; never orphan a user.
  for (const role of NEW_ROLES) {
    await queryInterface.sequelize.query(
      `DELETE FROM roles
        WHERE name = :name
          AND id NOT IN (SELECT role_id FROM users)`,
      { replacements: { name: role.name } },
    );
  }
}
