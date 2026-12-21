/**
 * Creates the fake "performed by" user the cash-drawer tests use.
 * The ledger's performed_by column points at users.id, so on a database that
 * enforces foreign keys (a normal MySQL) the row has to exist.
 * Throw-away DB only.
 */
import sequelize from "../src/db/models/sequelize";
import User from "../src/db/models/user";

export const TEST_USER_ID = "00000000-0000-4000-8000-000000000001";

export async function ensureTestUser(tenantId: string): Promise<void> {
  if (await User.findByPk(TEST_USER_ID)) return;
  // one connection only: relax the role/tenant FK just for this single insert, then restore
  await sequelize.transaction(async (t) => {
    await sequelize.query("SET FOREIGN_KEY_CHECKS=0", { transaction: t });
    await User.create(
      {
        id: TEST_USER_ID,
        tenantId,
        roleId: "00000000-0000-4000-8000-0000000000aa",
        name: "Test User",
        username: "test_user_" + Date.now(),
        passwordHash: "x",
        isActive: true,
      } as any,
      { transaction: t },
    );
    await sequelize.query("SET FOREIGN_KEY_CHECKS=1", { transaction: t });
  });
}
