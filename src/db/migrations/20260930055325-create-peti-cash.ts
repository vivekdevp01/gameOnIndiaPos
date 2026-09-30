// src/db/migrations/20260930140000-create-cash-drawer-system.ts
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // The ONLY table where a live balance number physically exists.
    // Locked via SELECT...FOR UPDATE on every mutation - this is what
    // makes concurrent expenses/transfers safe (two cashiers hitting
    // "add expense" at the same second can never both read a stale
    // balance and overwrite each other).
    await queryInterface.sequelize.query(`
      CREATE TABLE cash_drawer_balances (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        location_id CHAR(36) NOT NULL,
        account ENUM('main', 'petty') NOT NULL,
        current_balance DECIMAL(12,2) NOT NULL DEFAULT 0.00,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_drawer_account (tenant_id, location_id, account),
        CONSTRAINT fk_cdb_location FOREIGN KEY (location_id) REFERENCES locations(id)
      );
    `);

    // Append-only audit trail. Genuinely NEVER updated or deleted by
    // any application code after insert - a correction is always a
    // NEW row (a reversal), never an edit to an old one.
    await queryInterface.sequelize.query(`
      CREATE TABLE cash_drawer_ledger (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        location_id CHAR(36) NOT NULL,
        entry_date DATE NOT NULL,
        account ENUM('main', 'petty') NOT NULL,
        movement_type ENUM(
          'opening_balance', 'cash_sale', 'cash_sale_reversal',
          'expense', 'expense_reversal',
          'transfer_out', 'transfer_in', 'manual_adjustment'
        ) NOT NULL,
        amount DECIMAL(12,2) NOT NULL,
        balance_after DECIMAL(12,2) NOT NULL,
        source_type ENUM('wallet_transaction', 'expense', 'transfer', 'manual', 'opening') NOT NULL,
        source_id CHAR(36) NULL,
        performed_by CHAR(36) NULL,
        note VARCHAR(500) NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_cdl_location FOREIGN KEY (location_id) REFERENCES locations(id),
        CONSTRAINT fk_cdl_user FOREIGN KEY (performed_by) REFERENCES users(id)
      );
    `);
    await queryInterface.sequelize.query(`
      CREATE INDEX idx_cdl_location_date ON cash_drawer_ledger (location_id, entry_date);
    `);
    await queryInterface.sequelize.query(`
      CREATE INDEX idx_cdl_source ON cash_drawer_ledger (source_type, source_id);
    `);

    // The daily open/close/reconcile ritual - purely a checkpoint and
    // audit record, NOT a balance store (the real balance always
    // lives in cash_drawer_balances / is derived from the ledger).
    await queryInterface.sequelize.query(`
      CREATE TABLE cash_drawer_days (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        location_id CHAR(36) NOT NULL,
        drawer_date DATE NOT NULL,
        opening_main DECIMAL(12,2) NOT NULL,
        opening_petty DECIMAL(12,2) NOT NULL,
        status ENUM('open', 'closed') NOT NULL DEFAULT 'open',
        system_closing_main DECIMAL(12,2) NULL,
        system_closing_petty DECIMAL(12,2) NULL,
        counted_main DECIMAL(12,2) NULL,
        counted_petty DECIMAL(12,2) NULL,
        variance_main DECIMAL(12,2) NULL,
        variance_petty DECIMAL(12,2) NULL,
        variance_note VARCHAR(500) NULL,
        closed_by CHAR(36) NULL,
        closed_at DATETIME NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_drawer_day (tenant_id, location_id, drawer_date),
        CONSTRAINT fk_cdd_location FOREIGN KEY (location_id) REFERENCES locations(id),
        CONSTRAINT fk_cdd_user FOREIGN KEY (closed_by) REFERENCES users(id)
      );
    `);

    // Expense gets exactly 1 new column - which bucket it came from.
    await queryInterface.sequelize.query(`
      ALTER TABLE expenses ADD COLUMN fund_source ENUM('main', 'petty') NOT NULL DEFAULT 'petty';
    `);
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      `ALTER TABLE expenses DROP COLUMN fund_source;`,
    );
    await queryInterface.sequelize.query(`DROP TABLE cash_drawer_days;`);
    await queryInterface.sequelize.query(`DROP TABLE cash_drawer_ledger;`);
    await queryInterface.sequelize.query(`DROP TABLE cash_drawer_balances;`);
  },
};
