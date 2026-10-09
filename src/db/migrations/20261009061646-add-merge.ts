// migrations/20261009090000-add-merge-credit-transaction.ts
//
// Adds "merge_credit" as a valid wallet_transactions.type value - the
// dedicated type for the new Card Merge feature: a customer with
// several cards gets them combined onto one surviving card, and this
// is the audit-trail entry for the balance that moved onto the
// surviving card as a result. Kept separate from "recharge" for
// exactly the same reason "migration_credit" is separate - no new
// money changed hands today, so it must never be counted as revenue
// in getRevenue() or any report that sums recharges.
//
// HOUSE STYLE: raw SQL via queryInterface.sequelize.query() with
// MODIFY COLUMN, per project convention for migrations on populated
// tables.
//
// IMPORTANT - VERIFY BEFORE RUNNING: MODIFY COLUMN redefines the
// ENTIRE enum, not just adds one value. The 10 existing values below
// are copied directly from this repo's current wallet_transaction.ts
// model (src/db/models/walletTransaction.ts, the `type` column), which
// was re-read fresh for this migration rather than reconstructed from
// memory - please still confirm this list exactly matches your actual
// deployed schema before running this. If even one existing value is
// missing here, any row already using that value could fail
// validation or behave unexpectedly after this runs.
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions
      MODIFY COLUMN type ENUM(
        'recharge',
        'deduct',
        'adjustment',
        'refund',
        'ticket_credit',
        'ticket_deposit',
        'ticket_redeem',
        'reversal',
        'reissue_fee',
        'migration_credit',
        'merge_credit'
      ) NOT NULL;
    `);
  },

  down: async (queryInterface: QueryInterface) => {
    // Reverting only makes sense if no row has actually used
    // merge_credit yet - if any row does, this rollback will fail
    // (which is the correct, safe behavior rather than silently
    // corrupting that row's type).
    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions
      MODIFY COLUMN type ENUM(
        'recharge',
        'deduct',
        'adjustment',
        'refund',
        'ticket_credit',
        'ticket_deposit',
        'ticket_redeem',
        'reversal',
        'reissue_fee',
        'migration_credit'
      ) NOT NULL;
    `);
  },
};