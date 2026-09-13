// migrations/20260913220000-payment-history-and-audit-log.ts
//
// HOUSE STYLE: raw SQL via queryInterface.sequelize.query().
//
// Two new tables:
// - subscription_payments: a real record of "this tenant paid for N
//   months, on this date, recorded by this platform admin" - answers
//   "since when has this tenant been paying us, and for how long".
//   Recording a payment also extends subscriptionExpiresAt by the
//   paid period, same underlying mechanism as the existing
//   extendSubscription() endpoint - a payment record IS an extension,
//   just one that's also logged as a proper payment for history.
// - tenant_audit_logs: "who did what to this tenant, when" - every
//   suspend, reactivate, plan change, subscription extension, and
//   hard-delete gets logged here going forward. Nothing here can be
//   retroactively backfilled for past actions, same limitation as
//   the MRR trend snapshots would have.
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      CREATE TABLE subscription_payments (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        amount DECIMAL(10, 2) NOT NULL,
        months_paid INT NOT NULL,
        period_start DATE NOT NULL,
        period_end DATE NOT NULL,
        payment_method VARCHAR(50) NULL,
        notes TEXT NULL,
        recorded_by CHAR(36) NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_subscription_payments_tenant
          FOREIGN KEY (tenant_id) REFERENCES tenants(id)
          ON DELETE CASCADE,
        CONSTRAINT fk_subscription_payments_recorded_by
          FOREIGN KEY (recorded_by) REFERENCES users(id)
          ON DELETE SET NULL
      ) ENGINE=InnoDB;
    `);

    await queryInterface.sequelize.query(`
      CREATE INDEX idx_subscription_payments_tenant
      ON subscription_payments (tenant_id, created_at);
    `);

    await queryInterface.sequelize.query(`
      CREATE TABLE tenant_audit_logs (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        action VARCHAR(50) NOT NULL,
        details JSON NULL,
        performed_by CHAR(36) NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_tenant_audit_logs_tenant
          FOREIGN KEY (tenant_id) REFERENCES tenants(id)
          ON DELETE CASCADE,
        CONSTRAINT fk_tenant_audit_logs_performed_by
          FOREIGN KEY (performed_by) REFERENCES users(id)
          ON DELETE SET NULL
      ) ENGINE=InnoDB;
    `);

    await queryInterface.sequelize.query(`
      CREATE INDEX idx_tenant_audit_logs_tenant
      ON tenant_audit_logs (tenant_id, created_at);
    `);
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      `DROP TABLE IF EXISTS tenant_audit_logs;`,
    );
    await queryInterface.sequelize.query(
      `DROP TABLE IF EXISTS subscription_payments;`,
    );
  },
};
