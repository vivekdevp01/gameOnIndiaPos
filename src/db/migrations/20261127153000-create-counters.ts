// src/db/migrations/20261127153000-create-counters.ts
//
// Phase A (counter / device mapping). ADDITIVE and safe on a live database:
// it only creates NEW tables. No existing table or column is touched, so
// nothing that works today can change because of this migration. Idempotent -
// running it twice does nothing the second time.
//
//   counters                one row per registered cashier computer
//   counter_pairings        the short-lived "activation code" requests
//   tenant_counter_settings per-company mode (off / monitor / enforce), limits
//   counter_plan_limits     default counter limits per subscription plan
//   user_pins               a cashier's 6-digit PIN (hashed) + lockout state
//   session_counters        which sign-in session was opened on which counter
//
// Like user_sessions / user_trusted_devices there is deliberately NO foreign
// key: the app cleans these rows itself, and a missing FK can never block a
// user / branch delete or fail on a collation mismatch in production.
//
// Everything defaults to "off": until the platform admin switches a company to
// "monitor" or "enforce", no sign-in and no request behaves differently.
import { QueryInterface } from "sequelize";

async function hasTable(qi: QueryInterface, table: string) {
  const [rows] = (await qi.sequelize.query(
    `SELECT COUNT(*) AS c FROM information_schema.TABLES
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${table}'`,
  )) as any;
  return Number(rows[0]?.c ?? 0) > 0;
}

export default {
  async up(queryInterface: QueryInterface) {
    const q = (sql: string) => queryInterface.sequelize.query(sql);

    if (!(await hasTable(queryInterface, "counters"))) {
      await q(`
        CREATE TABLE counters (
          id CHAR(36) NOT NULL PRIMARY KEY,
          tenant_id CHAR(36) NOT NULL,
          location_id CHAR(36) NOT NULL,
          name VARCHAR(80) NOT NULL,
          public_key TEXT NOT NULL,
          key_thumb CHAR(64) NOT NULL,
          status VARCHAR(10) NOT NULL DEFAULT 'active',
          hostname VARCHAR(120) NULL,
          os_info VARCHAR(120) NULL,
          app_version VARCHAR(30) NULL,
          last_ip VARCHAR(64) NULL,
          last_seen_at DATETIME NULL,
          created_by CHAR(36) NULL,
          approved_via VARCHAR(20) NOT NULL DEFAULT 'code',
          replaced_counter_id CHAR(36) NULL,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          revoked_at DATETIME NULL,
          revoked_by CHAR(36) NULL,
          revoked_reason VARCHAR(40) NULL,
          UNIQUE KEY uq_counters_key_thumb (key_thumb),
          INDEX idx_counters_tenant_status (tenant_id, status),
          INDEX idx_counters_location_status (location_id, status)
        );
      `);
    }

    if (!(await hasTable(queryInterface, "counter_pairings"))) {
      await q(`
        CREATE TABLE counter_pairings (
          id CHAR(36) NOT NULL PRIMARY KEY,
          device_code_hash CHAR(64) NOT NULL,
          user_code CHAR(8) NOT NULL,
          public_key TEXT NOT NULL,
          key_thumb CHAR(64) NOT NULL,
          match_number TINYINT UNSIGNED NOT NULL,
          hostname VARCHAR(120) NULL,
          os_info VARCHAR(120) NULL,
          app_version VARCHAR(30) NULL,
          ip VARCHAR(64) NULL,
          status VARCHAR(10) NOT NULL DEFAULT 'pending',
          wrong_attempts INT NOT NULL DEFAULT 0,
          expires_at DATETIME NOT NULL,
          counter_id CHAR(36) NULL,
          approved_by CHAR(36) NULL,
          approved_at DATETIME NULL,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          UNIQUE KEY uq_counter_pairings_device (device_code_hash),
          INDEX idx_counter_pairings_code (user_code, status),
          INDEX idx_counter_pairings_expires (expires_at)
        );
      `);
    }

    if (!(await hasTable(queryInterface, "tenant_counter_settings"))) {
      await q(`
        CREATE TABLE tenant_counter_settings (
          tenant_id CHAR(36) NOT NULL PRIMARY KEY,
          device_mode VARCHAR(10) NOT NULL DEFAULT 'off',
          enforce_from DATETIME NULL,
          cashier_web_login TINYINT(1) NOT NULL DEFAULT 1,
          max_per_branch INT NULL,
          max_total INT NULL,
          updated_by CHAR(36) NULL,
          updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
      `);
    }

    if (!(await hasTable(queryInterface, "counter_plan_limits"))) {
      await q(`
        CREATE TABLE counter_plan_limits (
          plan_id VARCHAR(50) NOT NULL PRIMARY KEY,
          max_per_branch INT NULL,
          max_total INT NULL,
          updated_by CHAR(36) NULL,
          updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
      `);
    }

    if (!(await hasTable(queryInterface, "user_pins"))) {
      await q(`
        CREATE TABLE user_pins (
          user_id CHAR(36) NOT NULL PRIMARY KEY,
          pin_hash VARCHAR(100) NOT NULL,
          set_by CHAR(36) NULL,
          set_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          failed_count INT NOT NULL DEFAULT 0,
          lock_level INT NOT NULL DEFAULT 0,
          locked_until DATETIME NULL,
          last_used_at DATETIME NULL
        );
      `);
    }

    if (!(await hasTable(queryInterface, "session_counters"))) {
      await q(`
        CREATE TABLE session_counters (
          session_id CHAR(36) NOT NULL PRIMARY KEY,
          counter_id CHAR(36) NOT NULL,
          INDEX idx_session_counters_counter (counter_id)
        );
      `);
    }
  },

  async down(queryInterface: QueryInterface) {
    for (const t of [
      "session_counters",
      "user_pins",
      "counter_plan_limits",
      "tenant_counter_settings",
      "counter_pairings",
      "counters",
    ]) {
      await queryInterface.sequelize.query(`DROP TABLE IF EXISTS ${t};`);
    }
  },
};
