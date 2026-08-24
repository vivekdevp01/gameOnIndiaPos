// migrations/20260824010000-create-price-schedules.ts
//
// ASSUMPTION FLAGGED: I don't have your real Device model, so
// devices/id and devices.price_per_play here are inferred from your
// mockup's own usage (d.id, d.name, d.category, d.price_per_play).
// If your actual table/column names differ, this FK and the
// service's UPDATE statement are the two places to fix.
import { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  // One row per schedule RULE, not per device - device_ids is stored
  // as JSON so a single "drop bowling to happy-hour pricing" action
  // covers every targeted device without spawning N duplicate rows,
  // matching how the mockup's create form already thinks about this
  // (pick devices, pick a rule, submit once).
  await queryInterface.sequelize.query(`
    CREATE TABLE price_schedules (
      id CHAR(36) NOT NULL PRIMARY KEY,
      tenant_id CHAR(36) NOT NULL,
      location_id CHAR(36) NOT NULL,
      device_ids JSON NOT NULL,
      rule_type ENUM('one_off', 'recurring') NOT NULL,
      new_price DECIMAL(10,2) NOT NULL,
      note VARCHAR(255) NULL,

      -- one_off fields
      effective_at DATETIME NULL,
      revert_at DATETIME NULL,

      -- recurring fields - days_of_week is JSON array of 0-6 (Mon-Sun,
      -- matching the mockup's own DAYS constant ordering)
      days_of_week JSON NULL,
      start_time TIME NULL,
      end_time TIME NULL,

      -- Snapshot of each device's price at the moment this schedule
      -- was created, keyed by device id - JSON because a multi-device
      -- schedule can span devices with different original prices, and
      -- reverting needs to know each one's own "before" value, not a
      -- single shared number.
      original_prices JSON NOT NULL,

      status ENUM('pending', 'active', 'applied', 'reverted', 'cancelled') NOT NULL DEFAULT 'pending',
      -- Explicit state for the cron tick to check, rather than
      -- inferring "is this rule's price currently applied" by
      -- comparing a device's live price to new_price - that would
      -- misfire if someone manually set the same price outside this
      -- rule's window. Meaningful for both rule types: one_off flips
      -- true on apply, false on revert; recurring flips true entering
      -- today's window, false leaving it, every single day.
      currently_active BOOLEAN NOT NULL DEFAULT FALSE,
      created_by CHAR(36) NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

      CONSTRAINT fk_price_schedules_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
      CONSTRAINT fk_price_schedules_location FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE RESTRICT,
      CONSTRAINT fk_price_schedules_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,
      INDEX idx_price_schedules_tenant_status (tenant_id, status),
      INDEX idx_price_schedules_rule_type (rule_type)
    );
  `);
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`DROP TABLE price_schedules;`);
}
