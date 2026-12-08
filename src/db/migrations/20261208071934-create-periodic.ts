import { QueryInterface } from "sequelize";

/**
 * Automatic Monthly / Quarterly / Yearly sale reports (Phase 3).
 *
 *  - periodic_report_settings : who gets the report, which kinds are on,
 *    what time (IST). One row per branch, plus one row with location_id NULL
 *    for "All branches combined" (scope_key = 'ALL').
 *  - periodic_report_logs     : one row per send attempt, so the app can show
 *    a sent-log and the scheduler never sends the same period twice
 *    (also what makes catch-up after downtime safe).
 *
 * Purely additive - nothing existing is touched. Safe to re-run.
 */
export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS periodic_report_settings (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        location_id CHAR(36) NULL,
        scope_key VARCHAR(40) NOT NULL,
        email_enabled BOOLEAN NOT NULL DEFAULT FALSE,
        email_recipients JSON NULL,
        whatsapp_enabled BOOLEAN NOT NULL DEFAULT FALSE,
        whatsapp_numbers JSON NULL,
        monthly_enabled BOOLEAN NOT NULL DEFAULT FALSE,
        quarterly_enabled BOOLEAN NOT NULL DEFAULT FALSE,
        yearly_enabled BOOLEAN NOT NULL DEFAULT FALSE,
        send_time CHAR(5) NOT NULL DEFAULT '09:00',
        active_since DATE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_periodic_settings_scope (tenant_id, scope_key),
        INDEX idx_periodic_settings_tenant (tenant_id)
      );
    `);
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS periodic_report_logs (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        location_id CHAR(36) NULL,
        scope_key VARCHAR(40) NOT NULL,
        kind ENUM('monthly','quarterly','yearly') NOT NULL,
        period_start DATE NOT NULL,
        period_end DATE NOT NULL,
        channel ENUM('email','whatsapp') NOT NULL,
        status ENUM('sent','failed') NOT NULL,
        trigger_type ENUM('auto','test') NOT NULL DEFAULT 'auto',
        recipients_count INT NOT NULL DEFAULT 0,
        error VARCHAR(500) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_periodic_logs_period (tenant_id, scope_key, kind, period_start),
        INDEX idx_periodic_logs_recent (tenant_id, created_at)
      );
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(
      `DROP TABLE IF EXISTS periodic_report_logs;`,
    );
    await queryInterface.sequelize.query(
      `DROP TABLE IF EXISTS periodic_report_settings;`,
    );
  },
};
