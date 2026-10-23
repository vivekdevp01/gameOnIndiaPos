import { QueryInterface } from "sequelize";

// NEW (Secure legacy migration) - three brand-new tables, nothing existing
// is altered, so this is safe to deploy with the feature OFF (default).
//
//  1. legacy_migration_settings   - one row per tenant: mode (off/shadow/
//     enforce), the (encrypted) signing secret shared with the legacy
//     lookup app, value tiers, uid patterns, limits. NO row = feature off.
//     The three general tiers (otp/approval/id_check) default to NULL =
//     disabled: a customer who brings the old card migrates instantly. The
//     separate no_card_* / dormant_* rules only apply when the customer did
//     NOT bring the card (found by phone) - the risky path.
//  2. legacy_migration_claims     - one row per OLD card that has been
//     migrated. UNIQUE (tenant, source, record_key) is the final guard
//     against migrating the same old card twice, even under concurrency.
//  3. legacy_migration_challenges - purpose-scoped OTP / manager-approval
//     challenges (kept apart from the customer-portal OTP store on purpose,
//     so a portal login OTP can never unlock a migration or vice versa).
//
// Idempotent: each CREATE uses IF NOT EXISTS so a half-applied run can be
// re-run safely.
export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS legacy_migration_settings (
        id CHAR(36) NOT NULL,
        tenant_id CHAR(36) NOT NULL,
        mode ENUM('off','shadow','enforce') NOT NULL DEFAULT 'off',
        secret_encrypted TEXT NULL,
        source_label VARCHAR(60) NOT NULL DEFAULT 'legacy',
        code_ttl_min INT NOT NULL DEFAULT 15,
        max_cards_per_migration INT NOT NULL DEFAULT 5,
        require_phone_match TINYINT(1) NOT NULL DEFAULT 1,
        old_uid_pattern VARCHAR(120) NULL,
        new_uid_pattern VARCHAR(120) NULL,
        otp_above_value DECIMAL(10,2) NULL DEFAULT NULL,
        approval_above_value DECIMAL(10,2) NULL DEFAULT NULL,
        id_check_above_value DECIMAL(10,2) NULL DEFAULT NULL,
        no_card_approval_above DECIMAL(10,2) NULL DEFAULT 5000.00,
        no_card_id_check_above DECIMAL(10,2) NULL DEFAULT 10000.00,
        dormant_days INT NOT NULL DEFAULT 365,
        dormant_above_value DECIMAL(10,2) NULL DEFAULT 2000.00,
        manual_override_max DECIMAL(10,2) NULL DEFAULT 20000.00,
        manual_override_roles JSON NULL,
        otp_template_name VARCHAR(100) NULL,
        velocity_per_hour INT NOT NULL DEFAULT 5,
        velocity_per_day INT NOT NULL DEFAULT 25,
        updated_by CHAR(36) NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_legacy_mig_settings_tenant (tenant_id),
        CONSTRAINT fk_legacy_mig_settings_tenant FOREIGN KEY (tenant_id)
          REFERENCES tenants (id) ON DELETE CASCADE
      );
    `);

    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS legacy_migration_claims (
        id CHAR(36) NOT NULL,
        tenant_id CHAR(36) NOT NULL,
        location_id CHAR(36) NULL,
        source_label VARCHAR(60) NOT NULL,
        record_key VARCHAR(100) NOT NULL,
        old_rfid VARCHAR(50) NULL,
        jti VARCHAR(64) NULL,
        kind ENUM('verified','manual') NOT NULL DEFAULT 'verified',
        amount_main DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        amount_bonus DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        amount_tickets INT NOT NULL DEFAULT 0,
        customer_id CHAR(36) NULL,
        card_id CHAR(36) NULL,
        wallet_transaction_id CHAR(36) NULL,
        group_id CHAR(36) NOT NULL,
        claimed_by CHAR(36) NOT NULL,
        approved_by CHAR(36) NULL,
        claimed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        reason TEXT NULL,
        status ENUM('active','voided') NOT NULL DEFAULT 'active',
        meta JSON NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_legacy_claim_record (tenant_id, source_label, record_key),
        KEY idx_legacy_claim_group (group_id),
        KEY idx_legacy_claim_customer (customer_id),
        KEY idx_legacy_claim_card (card_id),
        KEY idx_legacy_claim_tx (wallet_transaction_id),
        KEY idx_legacy_claim_user_time (tenant_id, claimed_by, claimed_at),
        CONSTRAINT fk_legacy_claim_tenant FOREIGN KEY (tenant_id)
          REFERENCES tenants (id) ON DELETE CASCADE
      );
    `);

    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS legacy_migration_challenges (
        id CHAR(36) NOT NULL,
        tenant_id CHAR(36) NOT NULL,
        purpose ENUM('otp','approval','approval_fail') NOT NULL,
        phone VARCHAR(20) NULL,
        code_hash VARCHAR(64) NULL,
        attempts INT NOT NULL DEFAULT 0,
        subject_hash VARCHAR(64) NULL,
        acting_user_id CHAR(36) NULL,
        approver_id CHAR(36) NULL,
        location_id CHAR(36) NULL,
        ref VARCHAR(150) NULL,
        reason TEXT NULL,
        expires_at DATETIME NOT NULL,
        verified_at DATETIME NULL,
        consumed_at DATETIME NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_legacy_chal_lookup (tenant_id, purpose, created_at),
        KEY idx_legacy_chal_phone (tenant_id, phone, created_at),
        KEY idx_legacy_chal_actor (tenant_id, acting_user_id, created_at),
        CONSTRAINT fk_legacy_chal_tenant FOREIGN KEY (tenant_id)
          REFERENCES tenants (id) ON DELETE CASCADE
      );
    `);
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(
      `DROP TABLE IF EXISTS legacy_migration_challenges;`,
    );
    await queryInterface.sequelize.query(
      `DROP TABLE IF EXISTS legacy_migration_claims;`,
    );
    await queryInterface.sequelize.query(
      `DROP TABLE IF EXISTS legacy_migration_settings;`,
    );
  },
};
