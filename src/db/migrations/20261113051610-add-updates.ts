// src/db/migrations/20261113120000-app-updates.ts
//
// POS auto-update system (Electron + Cloudflare R2). Six NEW tables, no
// existing table is touched:
//
//   app_releases          one row per installer version (draft/published/deleted)
//   app_update_policies   which version a tenant (or one branch) should be on,
//                         hold, minimum required version, rollback flag
//   app_devices           one row per POS PC that has checked in (version, last seen)
//   app_update_events     download/install/failure reports from the POS
//   app_release_audit     who did what in the admin screen (survives deletions)
//   app_update_settings   single row: global "pause all updates" switch
//
// Safety notes
//  * tenant_id / location_id foreign keys use ON DELETE CASCADE so the existing
//    "hard delete an empty tenant" flow keeps working.
//  * actor columns (created_by, updated_by...) are plain columns, not FKs, so
//    deleting a user never blocks and the audit trail survives.
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    const q = (sql: string) => queryInterface.sequelize.query(sql);

    await q(`
      CREATE TABLE app_releases (
        id CHAR(36) NOT NULL PRIMARY KEY,
        version VARCHAR(32) NOT NULL,
        channel ENUM('stable','beta') NOT NULL DEFAULT 'stable',
        platform VARCHAR(16) NOT NULL DEFAULT 'win',
        file_name VARCHAR(200) NOT NULL,
        r2_key VARCHAR(400) NOT NULL,
        size_bytes BIGINT UNSIGNED NOT NULL,
        sha512 VARCHAR(128) NOT NULL,
        release_notes TEXT NULL,
        is_db_change TINYINT(1) NOT NULL DEFAULT 0,
        hash_verified TINYINT(1) NOT NULL DEFAULT 0,
        status ENUM('draft','published','deleted') NOT NULL DEFAULT 'draft',
        built_at DATETIME NULL,
        created_by CHAR(36) NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        published_at DATETIME NULL,
        published_by CHAR(36) NULL,
        deleted_at DATETIME NULL,
        deleted_by CHAR(36) NULL,
        r2_deleted_at DATETIME NULL,
        UNIQUE KEY uniq_app_release_version (version),
        KEY idx_app_release_status (status)
      );
    `);

    await q(`
      CREATE TABLE app_update_policies (
        id CHAR(36) NOT NULL PRIMARY KEY,
        scope_key VARCHAR(80) NOT NULL,
        tenant_id CHAR(36) NOT NULL,
        location_id CHAR(36) NULL,
        allowed_release_id CHAR(36) NULL,
        hold TINYINT(1) NOT NULL DEFAULT 0,
        min_required_version VARCHAR(32) NULL,
        allow_downgrade TINYINT(1) NOT NULL DEFAULT 0,
        note VARCHAR(300) NULL,
        updated_by CHAR(36) NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_app_policy_scope (scope_key),
        KEY idx_app_policy_tenant (tenant_id),
        KEY idx_app_policy_release (allowed_release_id),
        CONSTRAINT fk_aup_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
        CONSTRAINT fk_aup_location FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE CASCADE,
        CONSTRAINT fk_aup_release FOREIGN KEY (allowed_release_id) REFERENCES app_releases(id)
      );
    `);

    await q(`
      CREATE TABLE app_devices (
        tenant_id CHAR(36) NOT NULL,
        device_id VARCHAR(64) NOT NULL,
        location_id CHAR(36) NULL,
        app_version VARCHAR(32) NOT NULL,
        platform VARCHAR(16) NULL,
        arch VARCHAR(16) NULL,
        os_version VARCHAR(80) NULL,
        update_status VARCHAR(16) NOT NULL DEFAULT 'idle',
        last_error VARCHAR(300) NULL,
        last_user_id CHAR(36) NULL,
        first_seen_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        last_seen_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (tenant_id, device_id),
        KEY idx_app_dev_version (app_version),
        KEY idx_app_dev_seen (last_seen_at),
        KEY idx_app_dev_location (location_id),
        CONSTRAINT fk_ad_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
      );
    `);

    await q(`
      CREATE TABLE app_update_events (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        location_id CHAR(36) NULL,
        device_id VARCHAR(64) NOT NULL,
        event VARCHAR(24) NOT NULL,
        from_version VARCHAR(32) NULL,
        to_version VARCHAR(32) NULL,
        message VARCHAR(400) NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        KEY idx_aue_tenant_time (tenant_id, created_at),
        KEY idx_aue_device (device_id),
        KEY idx_aue_time (created_at),
        CONSTRAINT fk_aue_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
      );
    `);

    await q(`
      CREATE TABLE app_release_audit (
        id CHAR(36) NOT NULL PRIMARY KEY,
        actor_id CHAR(36) NULL,
        action VARCHAR(40) NOT NULL,
        release_id CHAR(36) NULL,
        tenant_id CHAR(36) NULL,
        location_id CHAR(36) NULL,
        details JSON NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        KEY idx_ara_time (created_at),
        KEY idx_ara_tenant (tenant_id)
      );
    `);

    await q(`
      CREATE TABLE app_update_settings (
        id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
        paused TINYINT(1) NOT NULL DEFAULT 0,
        paused_reason VARCHAR(300) NULL,
        updated_by CHAR(36) NULL,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      );
    `);
    await q(`INSERT INTO app_update_settings (id, paused) VALUES (1, 0);`);
  },

  down: async (queryInterface: QueryInterface) => {
    const q = (sql: string) => queryInterface.sequelize.query(sql);
    await q(`DROP TABLE IF EXISTS app_update_settings;`);
    await q(`DROP TABLE IF EXISTS app_release_audit;`);
    await q(`DROP TABLE IF EXISTS app_update_events;`);
    await q(`DROP TABLE IF EXISTS app_devices;`);
    await q(`DROP TABLE IF EXISTS app_update_policies;`);
    await q(`DROP TABLE IF EXISTS app_releases;`);
  },
};
