import { QueryInterface } from "sequelize";

/**
 * Card balance refunds + ticket / bonus / main conversions.
 *
 * 100% ADDITIVE - nothing existing is changed or removed:
 *   1. wallet_transactions.type gets two NEW values at the END of the list
 *      ('balance_refund', 'conversion'). Same pattern the earlier
 *      'merge_credit' migration used. Existing rows and every existing
 *      report are untouched - they filter by explicit type, so the new
 *      types are simply ignored by them until the new code reads them.
 *   2. card_refunds           - one row per refund / cash pay-back (the proof).
 *   3. card_refund_settings   - optional per-branch refund limit.
 *   4. conversion_rates       - the rate table (tenant default + branch override).
 *   5. card_conversions       - one row per conversion (the proof).
 *
 * Safe to re-run: every CREATE uses IF NOT EXISTS and the ENUM change is
 * a plain MODIFY to the full list.
 */
export async function up(queryInterface: QueryInterface) {
  const q = queryInterface.sequelize;

  await q.query(`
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
      'merge_credit',
      'balance_refund',
      'conversion'
    ) NOT NULL;
  `);

  await q.query(`
    CREATE TABLE IF NOT EXISTS card_refunds (
      id CHAR(36) NOT NULL PRIMARY KEY,
      tenant_id CHAR(36) NOT NULL,
      location_id CHAR(36) NOT NULL,
      card_id CHAR(36) NOT NULL,
      customer_id CHAR(36) NULL,
      kind ENUM('balance', 'reversal_payout') NOT NULL,
      refund_number VARCHAR(30) NOT NULL,
      client_request_id VARCHAR(64) NULL,
      amount DECIMAL(12,2) NOT NULL,
      refund_mode ENUM('CASH', 'UPI', 'CARD', 'BANK', 'NONE') NOT NULL,
      paid_via VARCHAR(160) NULL,
      cash_against_digital DECIMAL(12,2) NOT NULL DEFAULT 0.00,
      cash_kept DECIMAL(12,2) NOT NULL DEFAULT 0.00,
      reference_no VARCHAR(100) NULL,
      reason_code VARCHAR(40) NOT NULL,
      remarks VARCHAR(500) NULL,
      wallet_transaction_id CHAR(36) NULL,
      original_transaction_id CHAR(36) NULL,
      balance_before DECIMAL(12,2) NULL,
      balance_after DECIMAL(12,2) NULL,
      drawer_posted TINYINT(1) NOT NULL DEFAULT 0,
      business_date DATE NOT NULL,
      created_by CHAR(36) NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_refund_number (tenant_id, refund_number),
      UNIQUE KEY uniq_refund_client_req (tenant_id, client_request_id),
      KEY idx_refund_loc_date (tenant_id, location_id, created_at),
      KEY idx_refund_card (card_id),
      KEY idx_refund_orig_txn (original_transaction_id),
      CONSTRAINT fk_refund_location FOREIGN KEY (location_id) REFERENCES locations(id),
      CONSTRAINT fk_refund_card FOREIGN KEY (card_id) REFERENCES cards(id)
    );
  `);

  await q.query(`
    CREATE TABLE IF NOT EXISTS card_refund_settings (
      id CHAR(36) NOT NULL PRIMARY KEY,
      tenant_id CHAR(36) NOT NULL,
      scope_key VARCHAR(40) NOT NULL,
      location_id CHAR(36) NULL,
      max_refund_amount DECIMAL(12,2) NULL,
      updated_by CHAR(36) NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_refund_setting (tenant_id, scope_key)
    );
  `);

  await q.query(`
    CREATE TABLE IF NOT EXISTS conversion_rates (
      id CHAR(36) NOT NULL PRIMARY KEY,
      tenant_id CHAR(36) NOT NULL,
      scope_key VARCHAR(40) NOT NULL,
      location_id CHAR(36) NULL,
      from_bucket ENUM('ticket', 'bonus', 'main') NOT NULL,
      to_bucket ENUM('ticket', 'bonus', 'main') NOT NULL,
      from_units DECIMAL(12,2) NOT NULL,
      to_units DECIMAL(12,2) NOT NULL,
      is_enabled TINYINT(1) NOT NULL DEFAULT 1,
      min_from DECIMAL(12,2) NOT NULL DEFAULT 0.00,
      max_from_per_txn DECIMAL(12,2) NULL,
      max_from_per_card_day DECIMAL(12,2) NULL,
      updated_by CHAR(36) NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_conv_rate (tenant_id, scope_key, from_bucket, to_bucket)
    );
  `);

  await q.query(`
    CREATE TABLE IF NOT EXISTS card_conversions (
      id CHAR(36) NOT NULL PRIMARY KEY,
      tenant_id CHAR(36) NOT NULL,
      location_id CHAR(36) NOT NULL,
      card_id CHAR(36) NOT NULL,
      customer_id CHAR(36) NULL,
      conversion_number VARCHAR(30) NOT NULL,
      client_request_id VARCHAR(64) NULL,
      to_bucket ENUM('ticket', 'bonus', 'main') NOT NULL,
      total_to DECIMAL(12,2) NOT NULL,
      parts TEXT NOT NULL,
      wallet_transaction_id CHAR(36) NULL,
      performed_by CHAR(36) NULL,
      business_date DATE NOT NULL,
      reversed_at DATETIME NULL,
      reversed_by CHAR(36) NULL,
      reversal_reason VARCHAR(300) NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_conv_number (tenant_id, conversion_number),
      UNIQUE KEY uniq_conv_client_req (tenant_id, client_request_id),
      KEY idx_conv_card (card_id, created_at),
      KEY idx_conv_loc_date (tenant_id, location_id, created_at),
      CONSTRAINT fk_conv_location FOREIGN KEY (location_id) REFERENCES locations(id),
      CONSTRAINT fk_conv_card FOREIGN KEY (card_id) REFERENCES cards(id)
    );
  `);
}

export async function down(queryInterface: QueryInterface) {
  const q = queryInterface.sequelize;
  await q.query(`DROP TABLE IF EXISTS card_conversions;`);
  await q.query(`DROP TABLE IF EXISTS conversion_rates;`);
  await q.query(`DROP TABLE IF EXISTS card_refund_settings;`);
  await q.query(`DROP TABLE IF EXISTS card_refunds;`);
  // Reverting the ENUM only works while no row uses the two new values -
  // otherwise MySQL refuses, which is the safe outcome (no silent data loss).
  await q.query(`
    ALTER TABLE wallet_transactions
    MODIFY COLUMN type ENUM(
      'recharge','deduct','adjustment','refund','ticket_credit',
      'ticket_deposit','ticket_redeem','reversal','reissue_fee',
      'migration_credit','merge_credit'
    ) NOT NULL;
  `);
}