// migrations/20260911000000-add-migration-credit-transaction-type.ts
//
// Adds "migration_credit" as a valid wallet_transactions.type value -
// the dedicated type for a legacy customer's old balance being
// manually entered onto their new card, kept separate from "recharge"
// specifically so it never gets counted as real revenue in
// getRevenue() or any report that sums recharges.
//
// HOUSE STYLE: raw SQL via queryInterface.sequelize.query() with
// MODIFY COLUMN, per project convention for migrations on populated
// tables.
//
// IMPORTANT - VERIFY BEFORE RUNNING: MODIFY COLUMN redefines the
// ENTIRE enum, not just adds one value. The 9 existing values below
// are reconstructed from frontend label maps (TX_LABEL in
// CashierPOS.jsx/CustomerDetail.jsx), not read directly from your
// actual wallet_transaction.ts model file. Please confirm this list
// exactly matches your model's real enum before running this - if
// even one existing value is missing here, any row already using
// that value could fail validation or behave unexpectedly after this
// runs. If your model has additional types beyond what's listed
// here, add them to both arrays below before running.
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
        'migration_credit'
      ) NOT NULL;
    `);
  },

  down: async (queryInterface: QueryInterface) => {
    // Reverting only makes sense if no row has actually used
    // migration_credit yet - if any row does, this rollback will fail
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
        'reissue_fee'
      ) NOT NULL;
    `);
  },
};