import { QueryInterface } from "sequelize";

/**
 * Merge + Replace-faulty-card proof tables.
 *
 * 100% ADDITIVE - nothing existing is changed. Two NEW tables, safe to re-run.
 *   card_merge_logs   - one row per card merged away (the source-side proof the
 *                       old merge never kept)
 *   card_replacements - one row per faulty game/party card replaced
 */
export async function up(queryInterface: QueryInterface) {
  const q = queryInterface.sequelize;

  await q.query(`
    CREATE TABLE IF NOT EXISTS card_merge_logs (
      id CHAR(36) NOT NULL PRIMARY KEY,
      merge_group_id CHAR(36) NOT NULL,
      tenant_id CHAR(36) NOT NULL,
      location_id CHAR(36) NOT NULL,
      target_card_id CHAR(36) NOT NULL,
      target_rfid VARCHAR(64) NOT NULL,
      target_customer_id CHAR(36) NULL,
      source_card_id CHAR(36) NOT NULL,
      source_rfid VARCHAR(64) NOT NULL,
      source_customer_id CHAR(36) NULL,
      source_customer_name VARCHAR(255) NULL,
      source_customer_phone VARCHAR(32) NULL,
      moved_main DECIMAL(12,2) NOT NULL DEFAULT 0,
      moved_bonus DECIMAL(12,2) NOT NULL DEFAULT 0,
      moved_tickets INT NOT NULL DEFAULT 0,
      moved_time_play DECIMAL(12,2) NOT NULL DEFAULT 0,
      cross_customer TINYINT(1) NOT NULL DEFAULT 0,
      different_phone TINYINT(1) NOT NULL DEFAULT 0,
      into_new_card TINYINT(1) NOT NULL DEFAULT 0,
      fee_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
      reason VARCHAR(255) NULL,
      merged_by CHAR(36) NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_cml_tenant_target (tenant_id, target_card_id),
      INDEX idx_cml_tenant_source (tenant_id, source_card_id),
      INDEX idx_cml_group (merge_group_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await q.query(`
    CREATE TABLE IF NOT EXISTS card_replacements (
      id CHAR(36) NOT NULL PRIMARY KEY,
      tenant_id CHAR(36) NOT NULL,
      location_id CHAR(36) NOT NULL,
      old_card_id CHAR(36) NOT NULL,
      old_rfid VARCHAR(64) NOT NULL,
      new_card_id CHAR(36) NOT NULL,
      new_rfid VARCHAR(64) NOT NULL,
      card_type VARCHAR(32) NOT NULL,
      party_id CHAR(36) NULL,
      party_label VARCHAR(255) NULL,
      reason ENUM('faulty','damaged','not_reading','other') NOT NULL,
      remarks VARCHAR(255) NULL,
      plays_used_total INT NOT NULL DEFAULT 0,
      replaced_by CHAR(36) NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_cr_tenant_old (tenant_id, old_card_id),
      INDEX idx_cr_tenant_new (tenant_id, new_card_id),
      INDEX idx_cr_party (tenant_id, party_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
}

export async function down(queryInterface: QueryInterface) {
  const q = queryInterface.sequelize;
  await q.query(`DROP TABLE IF EXISTS card_replacements;`);
  await q.query(`DROP TABLE IF EXISTS card_merge_logs;`);
}
