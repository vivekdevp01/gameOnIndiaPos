// src/db/migrations/20261126150000-users-unique-username-per-tenant.ts
//
// ADDITIVE and safe on a live database. It only ADDS a unique index on
// (tenant_id, username). The old global unique index on username stays, so
// nothing changes for anyone yet; it just prepares the table for the day two
// companies need the same username. Because usernames are already globally
// unique today, this index cannot fail on existing data.
//
// Idempotent - running it twice does nothing the second time.
//
// Dropping the old global index is a separate, later step (see the rollout
// notes) and is deliberately NOT done here.
import { QueryInterface } from "sequelize";

const INDEX = "uq_users_tenant_username";

async function indexExists(q: QueryInterface): Promise<boolean> {
  const [rows] = await q.sequelize.query(
    `SELECT 1 FROM information_schema.statistics
      WHERE table_schema = DATABASE() AND table_name = 'users'
        AND index_name = '${INDEX}' LIMIT 1`,
  );
  return (rows as unknown[]).length > 0;
}

export default {
  async up(queryInterface: QueryInterface) {
    if (await indexExists(queryInterface)) return;
    await queryInterface.sequelize.query(
      `ALTER TABLE users ADD UNIQUE INDEX ${INDEX} (tenant_id, username)`,
    );
  },

  async down(queryInterface: QueryInterface) {
    if (!(await indexExists(queryInterface))) return;
    await queryInterface.sequelize.query(
      `ALTER TABLE users DROP INDEX ${INDEX}`,
    );
  },
};
