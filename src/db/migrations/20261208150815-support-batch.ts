import { QueryInterface } from "sequelize";

/**
 * Support Center - Batch 2 (live chat, Support Files, Secure Secret).
 *
 * Everything here is ADDITIVE and safe to re-run:
 *  - support_tickets: two nullable "last seen" times (for the "Seen" tick)
 *  - support_secrets: one-time encrypted secrets (licence keys, passwords...)
 *  - support_audit_log: who downloaded / revoked a file, who revealed a secret
 *
 * The live-access and support_files tables already carry every column Batch 2
 * needs (mode, one_time, is_sensitive, expires_at...), so they do not change.
 */
export default {
  async up(queryInterface: QueryInterface) {
    const q = queryInterface.sequelize;

    const cols = (await queryInterface.describeTable(
      "support_tickets",
    )) as Record<string, unknown>;
    if (!cols.client_last_seen_at) {
      await q.query(
        `ALTER TABLE support_tickets ADD COLUMN client_last_seen_at DATETIME(3) NULL`,
      );
    }
    if (!cols.support_last_seen_at) {
      await q.query(
        `ALTER TABLE support_tickets ADD COLUMN support_last_seen_at DATETIME(3) NULL`,
      );
    }

    await q.query(`
      CREATE TABLE IF NOT EXISTS support_secrets (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        ticket_id CHAR(36) NOT NULL,
        direction ENUM('support_to_client','client_to_support') NOT NULL,
        label VARCHAR(120) NOT NULL,
        ciphertext TEXT NULL,
        iv VARCHAR(48) NULL,
        auth_tag VARCHAR(48) NULL,
        status ENUM('active','revealed','expired','revoked') NOT NULL DEFAULT 'active',
        expires_at DATETIME NOT NULL,
        created_by CHAR(36) NOT NULL,
        created_by_name VARCHAR(120) NOT NULL,
        revealed_at DATETIME NULL,
        revealed_by CHAR(36) NULL,
        revealed_by_name VARCHAR(120) NULL,
        revoked_at DATETIME NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_secret_ticket (ticket_id, created_at),
        INDEX idx_secret_expiry (status, expires_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await q.query(`
      CREATE TABLE IF NOT EXISTS support_audit_log (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        ticket_id CHAR(36) NULL,
        actor_type ENUM('support','client','system') NOT NULL,
        actor_id CHAR(36) NULL,
        actor_name VARCHAR(120) NOT NULL,
        action VARCHAR(40) NOT NULL,
        subject_type VARCHAR(20) NULL,
        subject_id CHAR(36) NULL,
        detail JSON NULL,
        created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        INDEX idx_audit_ticket (ticket_id, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
  },

  async down(queryInterface: QueryInterface) {
    const q = queryInterface.sequelize;
    await q.query(`DROP TABLE IF EXISTS support_audit_log`);
    await q.query(`DROP TABLE IF EXISTS support_secrets`);
    const cols = (await queryInterface.describeTable(
      "support_tickets",
    )) as Record<string, unknown>;
    if (cols.client_last_seen_at)
      await q.query(
        `ALTER TABLE support_tickets DROP COLUMN client_last_seen_at`,
      );
    if (cols.support_last_seen_at)
      await q.query(
        `ALTER TABLE support_tickets DROP COLUMN support_last_seen_at`,
      );
  },
};
