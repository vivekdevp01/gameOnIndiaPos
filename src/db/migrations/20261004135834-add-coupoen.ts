// Phase A - links a coupon-discounted sale directly to its coupon,
// instead of guessing the link afterwards from timing. Two things
// were true before this migration:
//   1. A recharge/signup only ever stored discountPct (a percentage)
//      - never WHICH coupon caused it, and never the exact rupee
//        amount taken off.
//   2. A coupon's use (coupon_redemptions) was recorded as a
//      SEPARATE API call, with no link back to the sale it belonged
//      to - so a report could only pair the two by matching times,
//      which is an estimate, not a fact.
// Both gaps are closed here: wallet_transactions gets its own
// coupon_id + discount_amount, and coupon_redemptions gets a pointer
// to the exact wallet_transaction it was used on. All three new
// columns are nullable - every existing row (which never had any of
// this) stays valid with no backfill required, and keeps reading as
// "no coupon was involved", which is the truth for those old rows.
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions
      ADD COLUMN coupon_id CHAR(36) NULL,
      ADD COLUMN discount_amount DECIMAL(10,2) NULL;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions
      ADD CONSTRAINT fk_wallet_tx_coupon
        FOREIGN KEY (coupon_id) REFERENCES coupons(id)
        ON DELETE SET NULL ON UPDATE CASCADE;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions
      ADD INDEX idx_wallet_tx_coupon (coupon_id);
    `);

    await queryInterface.sequelize.query(`
      ALTER TABLE coupon_redemptions
      ADD COLUMN wallet_transaction_id CHAR(36) NULL;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE coupon_redemptions
      ADD CONSTRAINT fk_couponred_wallet_tx
        FOREIGN KEY (wallet_transaction_id) REFERENCES wallet_transactions(id)
        ON DELETE SET NULL ON UPDATE CASCADE;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE coupon_redemptions
      ADD UNIQUE KEY uq_couponred_wallet_tx (wallet_transaction_id);
    `);
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE coupon_redemptions DROP FOREIGN KEY fk_couponred_wallet_tx;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE coupon_redemptions DROP KEY uq_couponred_wallet_tx;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE coupon_redemptions DROP COLUMN wallet_transaction_id;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions DROP FOREIGN KEY fk_wallet_tx_coupon;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions DROP KEY idx_wallet_tx_coupon;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions
      DROP COLUMN coupon_id,
      DROP COLUMN discount_amount;
    `);
  },
};