// Switches payment_gateway_configs / payment_orders from PhonePe to
// Razorpay. PhonePe was never actually used in production - this
// migration DROPS merchant_id/client_version entirely (PhonePe-only
// columns) and narrows the gateway ENUM to 'razorpay' only.
//
// DEFENSIVE BY DESIGN - every step below checks the table's ACTUAL
// current columns (via describeTable) before adding or dropping
// anything, rather than assuming a specific starting state. This is
// deliberate, not just caution for its own sake: a local dev database
// that's been migrated and rolled back a few times while this file
// itself was still being edited can easily end up in a state that
// doesn't exactly match EITHER the pre- or post-migration shape
// (e.g. a column already dropped by a stale earlier version of up(),
// then a newer down() tries to re-add a column that's already gone,
// or a newer up() tries to drop a column an older up() already
// dropped). Checking first makes this migration safe to run from
// ANY starting state, not just the one exact sequence it was
// originally written against.
import { QueryInterface } from "sequelize";

async function hasColumn(
  queryInterface: QueryInterface,
  table: string,
  column: string,
): Promise<boolean> {
  const description = await queryInterface.describeTable(table);
  return column in description;
}

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // The textbook-safe way to SHRINK a MySQL ENUM, in three steps -
    // guaranteed to never throw "Data truncated", regardless of what
    // is actually sitting in the column right now (a stray 'phonepe'
    // row from earlier PAYMENT_MOCK_MODE=true testing, or even an
    // empty-string '' that a PREVIOUS non-strict/partial attempt at
    // this same narrowing may have already left behind - either way,
    // this sequence corrects it):
    //
    //   1. WIDEN the ENUM to allow both old and new values. This step
    //      can NEVER truncate anything - every value that was already
    //      legal under the OLD definition is still legal here too.
    //   2. UPDATE every row to the new value. Now safe to do with a
    //      plain string literal, since the column can currently hold
    //      it either way.
    //   3. NARROW the ENUM down to just the new value. Guaranteed
    //      safe NOW, because step 2 already made every single row
    //      hold exactly 'razorpay' - there is nothing left for MySQL
    //      to reject.
    // VARCHAR, not a wider ENUM - this is the actually-bulletproof
    // version. Any ENUM value, whatever it happens to be ('phonepe',
    // 'razorpay', even a stray '' from some earlier partial attempt),
    // ALWAYS fits into a VARCHAR with room to spare - there is no
    // enum-to-enum edge case left to get wrong, because this step
    // cannot truncate ANY string short enough to fit 20 characters.
    await queryInterface.sequelize.query(`
      ALTER TABLE payment_gateway_configs
      MODIFY COLUMN gateway VARCHAR(20) NOT NULL DEFAULT 'razorpay';
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE payment_orders
      MODIFY COLUMN gateway VARCHAR(20) NOT NULL DEFAULT 'razorpay';
    `);

    await queryInterface.sequelize.query(`
      UPDATE payment_gateway_configs SET gateway = 'razorpay' WHERE gateway <> 'razorpay';
    `);
    await queryInterface.sequelize.query(`
      UPDATE payment_orders SET gateway = 'razorpay' WHERE gateway <> 'razorpay';
    `);

    await queryInterface.sequelize.query(`
      ALTER TABLE payment_gateway_configs
      MODIFY COLUMN gateway ENUM('razorpay') NOT NULL DEFAULT 'razorpay';
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE payment_orders
      MODIFY COLUMN gateway ENUM('razorpay') NOT NULL DEFAULT 'razorpay';
    `);

    // merchant_id / client_version were PhonePe-only columns - dropped
    // only if actually still present.
    if (
      await hasColumn(queryInterface, "payment_gateway_configs", "merchant_id")
    ) {
      await queryInterface.sequelize.query(`
        ALTER TABLE payment_gateway_configs DROP COLUMN merchant_id;
      `);
    }
    if (
      await hasColumn(
        queryInterface,
        "payment_gateway_configs",
        "client_version",
      )
    ) {
      await queryInterface.sequelize.query(`
        ALTER TABLE payment_gateway_configs DROP COLUMN client_version;
      `);
    }

    // Razorpay webhooks are signed with their OWN separate secret
    // (generated in Razorpay Dashboard -> Settings -> Webhooks, NOT
    // the same as key_secret) - needs its own encrypted column,
    // following the exact same "encrypted at the app layer, never
    // plaintext in this table" rule client_secret_encrypted already
    // follows.
    if (
      !(await hasColumn(
        queryInterface,
        "payment_gateway_configs",
        "webhook_secret_encrypted",
      ))
    ) {
      await queryInterface.sequelize.query(`
        ALTER TABLE payment_gateway_configs
        ADD COLUMN webhook_secret_encrypted TEXT NULL AFTER client_secret_encrypted;
      `);
    }

    // Razorpay's OWN id for this order BEFORE payment completes -
    // its Payment Link id ("plink_..."), assigned the moment the
    // link is created - stored here so a reconciliation job can ask
    // Razorpay directly "what's the status of plink_xxx" without
    // re-deriving it from anywhere.
    if (
      !(await hasColumn(queryInterface, "payment_orders", "gateway_order_id"))
    ) {
      await queryInterface.sequelize.query(`
        ALTER TABLE payment_orders
        ADD COLUMN gateway_order_id VARCHAR(128) NULL AFTER merchant_order_id;
      `);
    }

    // WORST-CASE FIX - without this, retrying createRechargeOrder
    // with the SAME clientOrderId (the whole point of the
    // idempotency design) returns the existing DB row with NO
    // checkout_url on it, because that url was only ever computed in
    // memory on the FIRST call and never saved. A Payment Link's
    // short_url never changes for its whole lifetime, so storing it
    // once and reusing it on every retry is both correct and safe.
    if (!(await hasColumn(queryInterface, "payment_orders", "checkout_url"))) {
      await queryInterface.sequelize.query(`
        ALTER TABLE payment_orders
        ADD COLUMN checkout_url VARCHAR(512) NULL AFTER gateway_order_id;
      `);
    }
  },

  down: async (queryInterface: QueryInterface) => {
    if (await hasColumn(queryInterface, "payment_orders", "checkout_url")) {
      await queryInterface.sequelize.query(`
        ALTER TABLE payment_orders DROP COLUMN checkout_url;
      `);
    }
    if (await hasColumn(queryInterface, "payment_orders", "gateway_order_id")) {
      await queryInterface.sequelize.query(`
        ALTER TABLE payment_orders DROP COLUMN gateway_order_id;
      `);
    }
    if (
      await hasColumn(
        queryInterface,
        "payment_gateway_configs",
        "webhook_secret_encrypted",
      )
    ) {
      await queryInterface.sequelize.query(`
        ALTER TABLE payment_gateway_configs DROP COLUMN webhook_secret_encrypted;
      `);
    }

    // Restores the original (PhonePe-era) columns, nullable - a
    // genuine rollback has no PhonePe data to backfill them with
    // either, so NOT NULL would be wrong here regardless.
    if (
      !(await hasColumn(
        queryInterface,
        "payment_gateway_configs",
        "merchant_id",
      ))
    ) {
      await queryInterface.sequelize.query(`
        ALTER TABLE payment_gateway_configs ADD COLUMN merchant_id VARCHAR(255) NULL;
      `);
    }
    if (
      !(await hasColumn(
        queryInterface,
        "payment_gateway_configs",
        "client_version",
      ))
    ) {
      await queryInterface.sequelize.query(`
        ALTER TABLE payment_gateway_configs ADD COLUMN client_version VARCHAR(20) NULL DEFAULT '1';
      `);
    }

    // Same VARCHAR-intermediate technique as up() above, mirrored -
    // by the time down() runs, every row says 'razorpay', which does
    // NOT fit into ENUM('phonepe') any more than 'phonepe' fit into
    // ENUM('razorpay') going the other way. Converting to a string
    // relabels every row to 'phonepe' (a rollback has no real PhonePe
    // data to restore anyway, so this is just "pick the old default"
    // rather than any genuine data recovery) before the ENUM is
    // narrowed back down.
    await queryInterface.sequelize.query(`
      ALTER TABLE payment_orders MODIFY COLUMN gateway VARCHAR(20) NOT NULL DEFAULT 'phonepe';
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE payment_gateway_configs MODIFY COLUMN gateway VARCHAR(20) NOT NULL DEFAULT 'phonepe';
    `);
    await queryInterface.sequelize.query(`
      UPDATE payment_orders SET gateway = 'phonepe' WHERE gateway <> 'phonepe';
    `);
    await queryInterface.sequelize.query(`
      UPDATE payment_gateway_configs SET gateway = 'phonepe' WHERE gateway <> 'phonepe';
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE payment_orders
      MODIFY COLUMN gateway ENUM('phonepe') NOT NULL DEFAULT 'phonepe';
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE payment_gateway_configs
      MODIFY COLUMN gateway ENUM('phonepe') NOT NULL DEFAULT 'phonepe';
    `);
  },
};
