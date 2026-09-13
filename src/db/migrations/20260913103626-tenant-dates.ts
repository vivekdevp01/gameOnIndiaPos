// migrations/20260913010000-tenant-subscription-tracking.ts
//
// HOUSE STYLE: raw SQL via queryInterface.sequelize.query(), matching
// every other migration in this project.
//
// This is separate from trialEndsAt (added in the previous
// migration) on purpose:
// - trialEndsAt is calculated ONCE at tenant creation from the plan's
//   trialDays at that moment, and is never touched again.
// - subscriptionExpiresAt is the general renewal/billing date for
//   EVERY tenant, trial or paid - this is the one a platform admin
//   actively extends every time a payment comes in (there's no
//   integrated payment gateway with automatic renewal here, so this
//   is deliberately a manually-managed date, not a computed one).
//
// Also adds:
// - isInternal: marks a tenant as the platform owner's own company
//   (confirmed this is your actual use case - you're running your
//   own arcade business on this same platform, on an Enterprise
//   plan, but shouldn't get billed or nagged with expiry reminders
//   like a real paying customer).
// - lastReminderSentAt: prevents sending the same "expiring soon"
//   email over and over every time the daily cron job runs while a
//   tenant sits in the reminder window.
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE tenants
      ADD COLUMN subscriptionExpiresAt DATETIME NULL,
      ADD COLUMN isInternal BOOLEAN NOT NULL DEFAULT false,
      ADD COLUMN lastReminderSentAt DATETIME NULL;
    `);

    // Mark your own GameOn tenant as internal, so it's excluded from
    // billing/expiry reminders from day one. Safe to run even if this
    // matches zero rows (e.g. on a fresh database) - it's just a
    // no-op UPDATE in that case.
    await queryInterface.sequelize.query(`
      UPDATE tenants SET isInternal = true WHERE slug = 'gameon';
    `);
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE tenants
      DROP COLUMN subscriptionExpiresAt,
      DROP COLUMN isInternal,
      DROP COLUMN lastReminderSentAt;
    `);
  },
};
