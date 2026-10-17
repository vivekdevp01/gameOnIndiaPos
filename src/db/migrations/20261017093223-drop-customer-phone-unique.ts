import { QueryInterface } from "sequelize";

// NEW - this is the actual cause of "500 Internal Server Error /
// Something went wrong" on POST /cards/register-with-customer when
// issuing a second card against a phone number that already has one.
//
// 20260801125642-update-phone-unique.ts added a DB-level UNIQUE
// constraint `uq_customers_tenant_phone` on (tenant_id, phone). That
// constraint was never dropped - but the team's actual decision since
// then (confirmed directly in two places already in this codebase)
// is the opposite: multiple customer profiles ARE allowed to share
// one phone number (family sharing a number, re-issued cards, a
// parent registering several kids under their own number):
//
//   - 20260914115249-added-indexing.ts's own comment: "customers.phone
//     is intentionally NOT unique here - confirmed directly: one phone
//     number can have multiple cards... this is a plain index for
//     fast lookup, never a unique constraint."
//   - customer.repository.ts's findAllByPhoneForTenant/
//     findByPhoneForTenant comments: "Now that duplicate phones are
//     allowed tenant-wide..."
//
// So the application layer (card.service.ts's
// registerCustomerWithCard, customer.repository.ts) was already
// built assuming this constraint didn't exist. It does, silently,
// at the DB layer - the second INSERT throws a raw Sequelize unique-
// constraint error that the generic error handler turns into an
// unhelpful 500 instead of a real validation message. This migration
// finally drops it, making the DB match what the app has assumed for
// over a month.
export default {
  async up(queryInterface: QueryInterface) {
    // FIXED - made idempotent. On a database where this constraint
    // was never actually created in the first place (e.g. a fresh
    // Railway DB whose schema came from a different path than this
    // migration history), a bare DROP INDEX throws "check that
    // column/key exists" and halts the whole `npm run migrate` run.
    // Checking INFORMATION_SCHEMA first means this migration is safe
    // to run on ANY database - old ones that actually have the
    // constraint, and new ones that never did.
    const [rows] = await queryInterface.sequelize.query(`
      SELECT COUNT(*) AS cnt
      FROM information_schema.STATISTICS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'customers'
        AND INDEX_NAME = 'uq_customers_tenant_phone';
    `);
    const exists = Number((rows as any)[0]?.cnt) > 0;
    if (exists) {
      await queryInterface.sequelize.query(`
        ALTER TABLE customers
        DROP INDEX uq_customers_tenant_phone;
      `);
    }
  },

  async down(queryInterface: QueryInterface) {
    // Re-adding this would immediately break multi-card-per-phone,
    // which is the documented, intended behavior - only here for
    // migration-tooling symmetry, not because rolling back is safe.
    await queryInterface.sequelize.query(`
      ALTER TABLE customers
      ADD CONSTRAINT uq_customers_tenant_phone UNIQUE (tenant_id, phone);
    `);
  },
};
