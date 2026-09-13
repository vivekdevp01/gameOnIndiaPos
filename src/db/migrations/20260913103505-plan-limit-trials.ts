// migrations/20260913000000-plan-limits-and-trials.ts
//
// HOUSE STYLE: raw SQL via queryInterface.sequelize.query(), matching
// every other migration in this project.
//
// Adds the columns needed for real plan controls, not just a price
// and a feature list:
// - plans.trialDays: how many days a new tenant on this plan gets
//   free before billing starts. 0 = no trial.
// - plans.maxBranches / plans.maxUsers: NULL means unlimited -
//   deliberately nullable rather than 0, since 0 branches/users
//   would mean the plan is unusable, which is never the intent.
// - tenants.trialEndsAt: set once, at tenant creation, based on
//   whatever plan.trialDays was AT THAT MOMENT. This is intentionally
//   NOT recalculated if the plan's trialDays changes later - a
//   tenant's trial length shouldn't silently change because someone
//   edited the plan's trial policy after the fact.
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE plans
      ADD COLUMN trialDays INT NOT NULL DEFAULT 0,
      ADD COLUMN maxBranches INT NULL,
      ADD COLUMN maxUsers INT NULL;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE tenants
      ADD COLUMN trialEndsAt DATETIME NULL;
    `);
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE plans
      DROP COLUMN trialDays,
      DROP COLUMN maxBranches,
      DROP COLUMN maxUsers;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE tenants
      DROP COLUMN trialEndsAt;
    `);
  },
};