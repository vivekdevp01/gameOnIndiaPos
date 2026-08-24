// migrations/20260824020000-create-automation-rules.ts
//
// The generic engine for the four simpler job types (EOD report,
// booking reminder, attendance nag, package activate/deactivate) -
// deliberately kept separate from price_schedules, which has its own
// device-targeting and revert-pair shape that doesn't generalize
// cleanly into "run this job at this time."
//
// package activate/deactivate is modeled as TWO separate one_off
// rules (package_activate + package_deactivate), not one row with
// both dates - keeps every rule here doing exactly one thing, which
// is what the cron runner actually needs to reason about. The
// service layer creates both rows together from a single "auto
// schedule this package" request, so nothing about that pairing
// leaks into the frontend UX.
import { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`
    CREATE TABLE automation_rules (
      id CHAR(36) NOT NULL PRIMARY KEY,
      tenant_id CHAR(36) NOT NULL,
      -- NULL means tenant-wide (e.g. one EOD report job covering
      -- every branch) rather than one row per branch.
      location_id CHAR(36) NULL,
      job_type ENUM(
        'eod_report',
        'booking_reminder',
        'attendance_nag',
        'package_activate',
        'package_deactivate'
      ) NOT NULL,
      -- Job-specific payload. attendance_nag: {cutoffTime}.
      -- package_activate/deactivate: {packageId}. eod_report and
      -- booking_reminder currently need nothing beyond tenant/location
      -- scope, so {} is valid.
      config JSON NOT NULL,
      schedule_type ENUM('recurring', 'one_off') NOT NULL,
      -- Standard 5-field cron syntax, e.g. "0 23 * * *" for 11pm daily.
      cron_expression VARCHAR(50) NULL,
      run_at DATETIME NULL,
      status ENUM('active', 'paused', 'completed', 'cancelled') NOT NULL DEFAULT 'active',
      last_run_at DATETIME NULL,
      created_by CHAR(36) NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

      CONSTRAINT fk_automation_rules_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
      CONSTRAINT fk_automation_rules_location FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE RESTRICT,
      CONSTRAINT fk_automation_rules_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,
      INDEX idx_automation_rules_tenant_status (tenant_id, status),
      INDEX idx_automation_rules_job_type (job_type)
    );
  `);

  // Every execution, success or failure - the audit trail that lets
  // a store manager see "did last night's EOD report actually go
  // out" without digging through server logs.
  await queryInterface.sequelize.query(`
    CREATE TABLE automation_run_logs (
      id CHAR(36) NOT NULL PRIMARY KEY,
      tenant_id CHAR(36) NOT NULL,
      rule_id CHAR(36) NOT NULL,
      status ENUM('success', 'failed') NOT NULL,
      message TEXT NULL,
      ran_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      duration_ms INT NULL,

      CONSTRAINT fk_automation_run_logs_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
      CONSTRAINT fk_automation_run_logs_rule FOREIGN KEY (rule_id) REFERENCES automation_rules(id) ON DELETE RESTRICT,
      INDEX idx_automation_run_logs_rule (rule_id)
    );
  `);
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`DROP TABLE automation_run_logs;`);
  await queryInterface.sequelize.query(`DROP TABLE automation_rules;`);
}
