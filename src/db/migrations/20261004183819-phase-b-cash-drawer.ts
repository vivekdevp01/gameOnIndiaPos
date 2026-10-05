// src/db/migrations/20261004150000-phase-b-cash-drawer-coverage.ts
//
// Phase B: lets the cash drawer actually capture every cash movement
// in the app, not just plain-mode card recharges.
//
//   1. payment_splits.source_type - a split row's transaction_id used
//      to be FK-locked to wallet_transactions ONLY, which meant any
//      SPLIT-PAYMENT direct sale genuinely crashed with a foreign key
//      error the moment it tried to save its splits (confirmed live
//      against a real database before writing this migration -
//      direct_sale.service.ts has been calling
//      paymentSplitRepository.createManyWithinTransaction(tenantId,
//      sale.id, ...) with a DirectSale id, which was never a valid
//      wallet_transactions id). source_type makes transaction_id
//      genuinely polymorphic - same pattern cash_drawer_ledger
//      already uses for its own source_id/source_type pair below -
//      and the old single-target foreign key is dropped since a
//      polymorphic column can't be FK-constrained to one table.
//   2. cash_drawer_ledger.source_type - adds 'direct_sale' and
//      'booking_payment' as valid origins for a ledger entry,
//      alongside the existing 'wallet_transaction' / 'expense' /
//      'transfer' / 'manual' / 'opening'.
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE payment_splits
      ADD COLUMN source_type ENUM('wallet_transaction', 'direct_sale') NOT NULL DEFAULT 'wallet_transaction' AFTER transaction_id;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE payment_splits DROP FOREIGN KEY fk_paysplit_txn;
    `);
    await queryInterface.sequelize.query(`
      CREATE INDEX idx_paysplit_source ON payment_splits (source_type, transaction_id);
    `);

    await queryInterface.sequelize.query(`
      ALTER TABLE cash_drawer_ledger
      MODIFY COLUMN source_type ENUM('wallet_transaction', 'expense', 'transfer', 'manual', 'opening', 'direct_sale', 'booking_payment') NOT NULL;
    `);
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE cash_drawer_ledger
      MODIFY COLUMN source_type ENUM('wallet_transaction', 'expense', 'transfer', 'manual', 'opening') NOT NULL;
    `);

    await queryInterface.sequelize.query(`
      DROP INDEX idx_paysplit_source ON payment_splits;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE payment_splits
      ADD CONSTRAINT fk_paysplit_txn FOREIGN KEY (transaction_id) REFERENCES wallet_transactions(id) ON DELETE RESTRICT ON UPDATE CASCADE;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE payment_splits DROP COLUMN source_type;
    `);
  },
};
