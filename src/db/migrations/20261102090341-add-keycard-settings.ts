import { QueryInterface } from "sequelize";

// NEW (Reader Key Card). TWO brand-new tables, nothing existing is altered, so
// it is safe to deploy before the feature is used and safe to run twice.
//
//  keycard_settings  one row per branch: what the Key Card of that branch
//      carries (WiFi, init password, server address, port, config window,
//      optional Sign Key). WiFi password, init password and Sign Key are stored
//      ENCRYPTED (same helper as the payment secrets) - never in plain text.
//
//  keycard_issues    one row per card made: which card (UID), which branch,
//      who made it, and where it is in its life (planned -> data_verified ->
//      written, or failed / erased / lost / replaced). It stores a SHA-256
//      fingerprint of the ciphertext, never the card data itself.
//
// No foreign keys on purpose (same as data_purge_archive): the history must
// never block, or be lost with, a branch/user change.
export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS keycard_settings (
        id CHAR(36) NOT NULL,
        tenant_id CHAR(36) NOT NULL,
        location_id CHAR(36) NOT NULL,
        wifi_ssid VARCHAR(16) NOT NULL,
        wifi_password_enc TEXT NULL,
        init_password_enc TEXT NOT NULL,
        server_address VARCHAR(56) NOT NULL,
        port INT UNSIGNED NOT NULL DEFAULT 0,
        config_window_min SMALLINT UNSIGNED NOT NULL DEFAULT 5,
        sign_key_enc TEXT NULL,
        updated_by CHAR(36) NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_keycard_settings_branch (tenant_id, location_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS keycard_issues (
        id CHAR(36) NOT NULL,
        tenant_id CHAR(36) NOT NULL,
        location_id CHAR(36) NOT NULL,
        card_uid VARCHAR(20) NOT NULL,
        status ENUM('planned','data_verified','written','failed','erased','lost','replaced')
          NOT NULL DEFAULT 'planned',
        card_state ENUM('blank','issued') NOT NULL DEFAULT 'blank',
        config_fingerprint CHAR(64) NOT NULL,
        key_set VARCHAR(20) NOT NULL DEFAULT 'production',
        issued_by CHAR(36) NOT NULL,
        issued_by_name VARCHAR(150) NULL,
        note VARCHAR(255) NULL,
        failure_reason VARCHAR(255) NULL,
        verified_at DATETIME NULL,
        written_at DATETIME NULL,
        erased_at DATETIME NULL,
        lost_at DATETIME NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_keycard_issues_branch (tenant_id, location_id, status),
        KEY idx_keycard_issues_uid (tenant_id, card_uid)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS keycard_issues;`);
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS keycard_settings;`);
  },
};