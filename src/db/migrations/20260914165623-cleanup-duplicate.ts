// migrations/20260916000000-cleanup-duplicate-indexes.ts
//
// HOUSE STYLE: raw SQL via queryInterface.sequelize.query().
//
// Cleans up indexes confirmed duplicate/redundant by directly
// querying information_schema.STATISTICS on the live database. Two
// separate indexing efforts landed on this database at different
// times (an earlier, differently-named migration, plus a later one)
// - most of the result was complementary, not conflicting, but a
// handful of exact or near-exact duplicates slipped through.
//
// Every index dropped here has a confirmed equivalent or superset
// already covering the same queries - nothing here removes coverage,
// it only removes the redundant, extra copy of it. Dropping an
// index is always safe for data (never touches rows), the only
// effect is that specific redundant lookup path goes away - and a
// query that used it falls back to the other, equivalent index that
// remains.
import { QueryInterface } from "sequelize";

async function dropIndexIfExists(queryInterface: QueryInterface, sql: string) {
  try {
    await queryInterface.sequelize.query(sql);
  } catch (err: any) {
    if (
      err?.original?.code === "ER_CANT_DROP_FIELD_OR_KEY" ||
      /check that column\/key exists/i.test(err?.message ?? "")
    ) {
      console.log(`[migration] index already gone, skipping: ${sql.trim()}`);
      return;
    }
    throw err;
  }
}

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // Exact duplicates - same table, same columns, different name.
    // Keeping the original (pre-existing) name in each case.
    await dropIndexIfExists(
      queryInterface,
      `DROP INDEX idx_wallet_tx_card_created ON wallet_transactions;`,
    );
    await dropIndexIfExists(
      queryInterface,
      `DROP INDEX idx_pr_order ON payment_refunds;`,
    );
    await dropIndexIfExists(
      queryInterface,
      `DROP INDEX idx_paysplit_txn ON payment_splits;`,
    );

    // Redundant - a shorter index whose columns are a prefix of a
    // longer composite index already on the same table, so the
    // longer one already serves every query the shorter one would.
    await dropIndexIfExists(
      queryInterface,
      `DROP INDEX idx_expenses_tenant_location ON expenses;`,
    );
    await dropIndexIfExists(
      queryInterface,
      `DROP INDEX idx_prizes_tenant ON prizes;`,
    );
    await dropIndexIfExists(
      queryInterface,
      `DROP INDEX idx_offline_sync_logs_tenant ON offline_sync_logs;`,
    );
    await dropIndexIfExists(
      queryInterface,
      `DROP INDEX idx_coupon_redemptions_tenant ON coupon_redemptions;`,
    );
    await dropIndexIfExists(
      queryInterface,
      `DROP INDEX idx_employee_attendance_tenant_location ON employee_attendance;`,
    );
  },

  down: async (queryInterface: QueryInterface) => {
    // Recreates each dropped index exactly as it was, in case this
    // needs reverting.
    await queryInterface.sequelize.query(
      `CREATE INDEX idx_wallet_tx_card_created ON wallet_transactions (card_id, created_at);`,
    );
    await queryInterface.sequelize.query(
      `CREATE INDEX idx_pr_order ON payment_refunds (payment_order_id);`,
    );
    await queryInterface.sequelize.query(
      `CREATE INDEX idx_paysplit_txn ON payment_splits (transaction_id);`,
    );
    await queryInterface.sequelize.query(
      `CREATE INDEX idx_expenses_tenant_location ON expenses (tenant_id, location_id);`,
    );
    await queryInterface.sequelize.query(
      `CREATE INDEX idx_prizes_tenant ON prizes (tenant_id);`,
    );
    await queryInterface.sequelize.query(
      `CREATE INDEX idx_offline_sync_logs_tenant ON offline_sync_logs (tenant_id);`,
    );
    await queryInterface.sequelize.query(
      `CREATE INDEX idx_coupon_redemptions_tenant ON coupon_redemptions (tenant_id);`,
    );
    await queryInterface.sequelize.query(
      `CREATE INDEX idx_employee_attendance_tenant_location ON employee_attendance (tenant_id, location_id);`,
    );
  },
};
