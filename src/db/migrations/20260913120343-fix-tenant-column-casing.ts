// migrations/20260913200000-fix-tenant-column-casing.ts
//
// FIXES A REAL BUG in the previous migration
// (20260913010000-tenant-subscription-tracking.ts): it created
// trialEndsAt, subscriptionExpiresAt, isInternal, and
// lastReminderSentAt as camelCase columns. But Tenant.init() has
// `underscored: true`, which makes Sequelize automatically translate
// every model attribute to snake_case for its actual SQL - so
// tenant.subscriptionExpiresAt was silently being queried against a
// column called subscription_expires_at, which never existed. Every
// other column on this table (billing_email, card_reissue_fee, etc.)
// is already snake_case for exactly this reason - the new columns
// just didn't follow the same convention this table already uses.
//
// This renames the columns in place - no data loss, since RENAME
// COLUMN preserves existing values.
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE tenants
      RENAME COLUMN trialEndsAt TO trial_ends_at;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE tenants
      RENAME COLUMN subscriptionExpiresAt TO subscription_expires_at;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE tenants
      RENAME COLUMN isInternal TO is_internal;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE tenants
      RENAME COLUMN lastReminderSentAt TO last_reminder_sent_at;
    `);
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE tenants
      RENAME COLUMN trial_ends_at TO trialEndsAt;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE tenants
      RENAME COLUMN subscription_expires_at TO subscriptionExpiresAt;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE tenants
      RENAME COLUMN is_internal TO isInternal;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE tenants
      RENAME COLUMN last_reminder_sent_at TO lastReminderSentAt;
    `);
  },
};