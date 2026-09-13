// migrations/20260912000000-platform-plans.ts
//
// HOUSE STYLE: raw SQL via queryInterface.sequelize.query() throughout
// - including the CREATE TABLE itself, not Sequelize's generic
// createTable() builder - to match every other migration in this
// project exactly (MySQL-specific DDL, not database-agnostic
// abstractions).
//
// Two things happen here:
// 1. A real `plans` table is created - previously plans didn't exist
//    anywhere in the database at all; the entire Platform Admin
//    console (PlatformTenants.jsx) was calling /platform/plans and
//    /platform/tenants endpoints that were never actually built.
// 2. tenants.plan changes from a fixed ENUM('trial','basic','pro',
//    'enterprise') to a plain VARCHAR. The whole point of a platform
//    admin being able to add/edit/remove packages is that plan IDs
//    aren't fixed at deploy time - an ENUM defeats that entirely,
//    since adding a new package would require a schema migration
//    every time. Existing tenant rows are remapped to the new
//    starter/growth/enterprise IDs the frontend's PLAN_STYLES object
//    already expects (confirmed directly in PlatformTenants.jsx)
//    rather than leaving mismatched old values that would never
//    resolve to a real plan.
//
// IMPORTANT - VERIFY BEFORE RUNNING: the trial->starter, basic->starter,
// pro->growth mapping below is a reasonable default, not a business
// decision I can make for you - if any real tenant is already on
// "basic" or "pro" in production, confirm this mapping matches what
// you actually want before running this against production data.
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      CREATE TABLE plans (
        id VARCHAR(50) NOT NULL PRIMARY KEY,
        label VARCHAR(100) NOT NULL,
        price DECIMAL(10, 2) NOT NULL DEFAULT 0,
        features JSON NOT NULL,
        isActive BOOLEAN NOT NULL DEFAULT true,
        displayOrder INT NOT NULL DEFAULT 0,
        createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // Seed the 3 default packages the frontend already assumes exist
    // (PLAN_STYLES in PlatformTenants.jsx keys off exactly these 3 IDs).
    await queryInterface.sequelize.query(`
      INSERT INTO plans (id, label, price, features, isActive, displayOrder, createdAt, updatedAt)
      VALUES
        (
          'starter',
          'Starter',
          1999,
          '["1 branch", "Up to 5 staff accounts", "Wallet & RFID cards", "Basic reports"]',
          true,
          1,
          NOW(),
          NOW()
        ),
        (
          'growth',
          'Growth',
          4999,
          '["Up to 5 branches", "Unlimited staff accounts", "Wallet & RFID cards", "Bookings & party requests", "Automation rules & scheduling", "Advanced reports & exports"]',
          true,
          2,
          NOW(),
          NOW()
        ),
        (
          'enterprise',
          'Enterprise',
          9999,
          '["Unlimited branches", "Unlimited staff accounts", "Everything in Growth", "Multi-GSTIN invoicing", "Priority support", "Custom branding"]',
          true,
          3,
          NOW(),
          NOW()
        );
    `);

    // Convert the fixed ENUM to a plain string, and remap existing
    // tenant rows to the new plan IDs.
    await queryInterface.sequelize.query(`
      ALTER TABLE tenants
      MODIFY COLUMN plan VARCHAR(50) NOT NULL DEFAULT 'starter';
    `);
    await queryInterface.sequelize.query(`
      UPDATE tenants SET plan = 'starter' WHERE plan IN ('trial', 'basic');
    `);
    await queryInterface.sequelize.query(`
      UPDATE tenants SET plan = 'growth' WHERE plan = 'pro';
    `);
    // plan = 'enterprise' already matches the new ID, no row change needed.
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      UPDATE tenants SET plan = 'basic' WHERE plan = 'starter';
    `);
    await queryInterface.sequelize.query(`
      UPDATE tenants SET plan = 'pro' WHERE plan = 'growth';
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE tenants
      MODIFY COLUMN plan ENUM('trial','basic','pro','enterprise') NOT NULL DEFAULT 'trial';
    `);
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS plans;`);
  },
};