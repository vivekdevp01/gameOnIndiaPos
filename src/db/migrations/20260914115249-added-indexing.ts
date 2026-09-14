// migrations/20260915000000-production-performance-indexes.ts
//
// HOUSE STYLE: raw SQL via queryInterface.sequelize.query().
//
// Built from a full sweep of every model file in this project, not
// just the tables that showed up in production logs - confirming
// exact table names, foreign-key-shaped columns, and which
// relationships are actually queried in the app's real code paths.
// Sized for the confirmed real-world scale: tenants running up to
// ~50,000 customers, with one existing store already carrying
// ~250,000 wallet transaction / activity rows.
//
// MOST CRITICAL: cards(tenant_id, rfid_uid) - confirmed directly from
// cardRepository.findByRfidForTenant(), the exact query run on every
// single customer tap and every cashier balance check. Balance itself
// is already a direct column on the cards row, not summed from
// wallet_transactions - this composite index is what makes "customer
// taps, balance shows instantly" hold true at 50k customers, not just
// at today's smaller scale.
//
// customers.phone is intentionally NOT unique here - confirmed
// directly: one phone number can have multiple cards (family sharing
// a number, re-issued cards over time), so this is a plain index for
// fast lookup, never a unique constraint.
//
// This migration ONLY ADDS indexes - it does not touch existing data
// or change what any query returns, only how fast it's found. Safe
// to run without downtime. Building an index on a large table can
// take a few seconds to a couple minutes depending on current DB
// load - expected, not a failure.
import { QueryInterface } from "sequelize";

// NEW - makes this migration safe to re-run. MySQL's CREATE INDEX
// auto-commits immediately, one statement at a time - it can't be
// rolled back as a group if a later statement in this same migration
// fails. That means a partial failure leaves some indexes already
// created in the database, but Sequelize never marks the migration
// itself as complete (since the overall run threw). Re-running from
// scratch then fails on "duplicate key name" for whichever indexes
// already succeeded the first time. This helper skips exactly that
// case - an index that already exists - while still throwing (and
// stopping the migration) for any other, genuine error like a
// mistyped table or column name.
async function createIndexIfMissing(
  queryInterface: QueryInterface,
  sql: string,
) {
  try {
    await queryInterface.sequelize.query(sql);
  } catch (err: any) {
    if (
      err?.original?.code === "ER_DUP_KEYNAME" ||
      /Duplicate key name/i.test(err?.message ?? "")
    ) {
      console.log(
        `[migration] index already exists, skipping: ${sql.trim().slice(0, 60)}...`,
      );
      return;
    }
    throw err;
  }
}

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // ═══════════════════════════════════════════════════════════
    // MOST URGENT - the tap-to-play / balance-check path
    // ═══════════════════════════════════════════════════════════
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_cards_tenant_rfid ON cards (tenant_id, rfid_uid);
    `,
    );

    // ═══════════════════════════════════════════════════════════
    // Customer lookup - card-reissue search (rare, but confirmed
    // real flow), OTP login. Plain index, NOT unique - one phone
    // number can legitimately have multiple cards.
    // ═══════════════════════════════════════════════════════════
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_customers_tenant ON customers (tenant_id);
    `,
    );
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_customers_phone ON customers (phone);
    `,
    );

    // ═══════════════════════════════════════════════════════════
    // Card reissue flow - directly the case you described: customer
    // arrives without their card, gets a replacement issued
    // ═══════════════════════════════════════════════════════════
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_card_reissues_customer ON card_reissues (customer_id);
    `,
    );
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_card_reset_logs_card ON card_reset_logs (card_id);
    `,
    );

    // ═══════════════════════════════════════════════════════════
    // Wallet transaction history - CustomerDetail page, receipt
    // reprint search. This is the 250k-row table.
    // ═══════════════════════════════════════════════════════════
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_wallet_tx_card_created ON wallet_transactions (card_id, created_at);
    `,
    );
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_wallet_tx_tenant ON wallet_transactions (tenant_id);
    `,
    );

    // ═══════════════════════════════════════════════════════════
    // Bookings & payments
    // ═══════════════════════════════════════════════════════════
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_bookings_tenant_status ON bookings (tenant_id, status);
    `,
    );
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_booking_payments_booking ON booking_payments (booking_id);
    `,
    );
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_party_rooms_tenant_location ON party_rooms (tenant_id, location_id);
    `,
    );

    // ═══════════════════════════════════════════════════════════
    // POS transaction line items - redemption and direct sale, the
    // core cashier checkout flows
    // ═══════════════════════════════════════════════════════════
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_redemption_items_redemption ON redemption_items (redemption_id);
    `,
    );
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_direct_sale_items_sale ON direct_sale_items (direct_sale_id);
    `,
    );

    // ═══════════════════════════════════════════════════════════
    // Payment orders, refunds, splits, invoice line items
    // ═══════════════════════════════════════════════════════════
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_payment_orders_tenant_customer ON payment_orders (tenant_id, customer_id);
    `,
    );
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_payment_orders_tenant_card ON payment_orders (tenant_id, card_id);
    `,
    );
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_payment_refunds_order ON payment_refunds (payment_order_id);
    `,
    );
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_payment_splits_transaction ON payment_splits (transaction_id);
    `,
    );
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_invoice_line_items_invoice ON invoice_line_items (invoice_id);
    `,
    );

    // ═══════════════════════════════════════════════════════════
    // Expense report - confirmed exact query pattern from production
    // logs (tenant + location + date range filter)
    // ═══════════════════════════════════════════════════════════
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_expenses_tenant_location_created ON expenses (tenant_id, location_id, created_at);
    `,
    );

    // ═══════════════════════════════════════════════════════════
    // Customer packages - confirmed exact query from dashboard logs
    // ═══════════════════════════════════════════════════════════
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_customer_packages_tenant_created ON customer_packages (tenant_id, created_at);
    `,
    );

    // ═══════════════════════════════════════════════════════════
    // Cron jobs - run every single minute, forever. Compounds the
    // most of anything on this list over the life of the system.
    // ═══════════════════════════════════════════════════════════
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_price_schedules_status_type_revert ON price_schedules (status, rule_type, revert_at);
    `,
    );
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_price_schedules_status_type_effective ON price_schedules (status, rule_type, effective_at);
    `,
    );
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_automation_rules_status_type_run ON automation_rules (status, schedule_type, run_at);
    `,
    );

    // ═══════════════════════════════════════════════════════════
    // Staff, access scope, sessions
    // ═══════════════════════════════════════════════════════════
    // Runs on EVERY login for location-scoped staff (cashiers, store
    // managers) - resolveLocationIds() looks this up to determine
    // which branches that user can access.
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_user_locations_user ON user_locations (user_id);
    `,
    );
    await createIndexIfMissing(
      queryInterface,
      `CREATE INDEX idx_users_tenant ON users (tenant_id);`,
    );
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_employees_tenant_location ON employees (tenant_id, location_id);
    `,
    );
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_employee_attendance_tenant_location ON employee_attendance (tenant_id, location_id);
    `,
    );
    await createIndexIfMissing(
      queryInterface,
      `
      CREATE INDEX idx_soft_play_sessions_card ON soft_play_sessions (card_id);
    `,
    );

    // ═══════════════════════════════════════════════════════════
    // Everything else genuinely tenant-scoped and worth it
    // ═══════════════════════════════════════════════════════════
    await createIndexIfMissing(
      queryInterface,
      `CREATE INDEX idx_prizes_tenant ON prizes (tenant_id);`,
    );
    await createIndexIfMissing(
      queryInterface,
      `CREATE INDEX idx_devices_tenant ON devices (tenant_id);`,
    );
    await createIndexIfMissing(
      queryInterface,
      `CREATE INDEX idx_invoices_tenant ON invoices (tenant_id);`,
    );
    await createIndexIfMissing(
      queryInterface,
      `CREATE INDEX idx_coupons_tenant ON coupons (tenant_id);`,
    );
    await createIndexIfMissing(
      queryInterface,
      `CREATE INDEX idx_coupon_redemptions_tenant ON coupon_redemptions (tenant_id);`,
    );
    await createIndexIfMissing(
      queryInterface,
      `CREATE INDEX idx_redemptions_tenant ON redemptions (tenant_id);`,
    );
    await createIndexIfMissing(
      queryInterface,
      `CREATE INDEX idx_locations_tenant ON locations (tenant_id);`,
    );
    await createIndexIfMissing(
      queryInterface,
      `CREATE INDEX idx_offline_sync_logs_tenant ON offline_sync_logs (tenant_id);`,
    );
    await createIndexIfMissing(
      queryInterface,
      `CREATE INDEX idx_inventory_movements_tenant ON inventory_movements (tenant_id);`,
    );
  },

  down: async (queryInterface: QueryInterface) => {
    const drops = [
      "DROP INDEX idx_cards_tenant_rfid ON cards",
      "DROP INDEX idx_customers_tenant ON customers",
      "DROP INDEX idx_customers_phone ON customers",
      "DROP INDEX idx_card_reissues_customer ON card_reissues",
      "DROP INDEX idx_card_reset_logs_card ON card_reset_logs",
      "DROP INDEX idx_wallet_tx_card_created ON wallet_transactions",
      "DROP INDEX idx_wallet_tx_tenant ON wallet_transactions",
      "DROP INDEX idx_bookings_tenant_status ON bookings",
      "DROP INDEX idx_booking_payments_booking ON booking_payments",
      "DROP INDEX idx_party_rooms_tenant_location ON party_rooms",
      "DROP INDEX idx_redemption_items_redemption ON redemption_items",
      "DROP INDEX idx_direct_sale_items_sale ON direct_sale_items",
      "DROP INDEX idx_payment_orders_tenant_customer ON payment_orders",
      "DROP INDEX idx_payment_orders_tenant_card ON payment_orders",
      "DROP INDEX idx_payment_refunds_order ON payment_refunds",
      "DROP INDEX idx_payment_splits_transaction ON payment_splits",
      "DROP INDEX idx_invoice_line_items_invoice ON invoice_line_items",
      "DROP INDEX idx_expenses_tenant_location_created ON expenses",
      "DROP INDEX idx_customer_packages_tenant_created ON customer_packages",
      "DROP INDEX idx_price_schedules_status_type_revert ON price_schedules",
      "DROP INDEX idx_price_schedules_status_type_effective ON price_schedules",
      "DROP INDEX idx_automation_rules_status_type_run ON automation_rules",
      "DROP INDEX idx_user_locations_user ON user_locations",
      "DROP INDEX idx_users_tenant ON users",
      "DROP INDEX idx_employees_tenant_location ON employees",
      "DROP INDEX idx_employee_attendance_tenant_location ON employee_attendance",
      "DROP INDEX idx_soft_play_sessions_card ON soft_play_sessions",
      "DROP INDEX idx_prizes_tenant ON prizes",
      "DROP INDEX idx_devices_tenant ON devices",
      "DROP INDEX idx_invoices_tenant ON invoices",
      "DROP INDEX idx_coupons_tenant ON coupons",
      "DROP INDEX idx_coupon_redemptions_tenant ON coupon_redemptions",
      "DROP INDEX idx_redemptions_tenant ON redemptions",
      "DROP INDEX idx_locations_tenant ON locations",
      "DROP INDEX idx_offline_sync_logs_tenant ON offline_sync_logs",
      "DROP INDEX idx_inventory_movements_tenant ON inventory_movements",
    ];
    for (const sql of drops) {
      await queryInterface.sequelize.query(`${sql};`);
    }
  },
};
