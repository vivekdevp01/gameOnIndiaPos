import { QueryInterface } from "sequelize";

// NEW (Super-admin "Remove test data") - one brand-new table, nothing
// existing is altered, so it is safe to deploy before the feature is used.
//
// data_purge_archive keeps a full JSON snapshot of everything a super admin
// removed (the customer, cards, wallet transactions, payment splits, cash
// drawer entries ...), who did it, when and why. The removed data no longer
// shows in any report, but it is never lost: it can be read back from here.
//
// No foreign keys on purpose: the archive must never block a purge and must
// survive even if the tenant / user rows change later.
export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS data_purge_archive (
        id CHAR(36) NOT NULL,
        tenant_id CHAR(36) NOT NULL,
        entity_type VARCHAR(40) NOT NULL,
        entity_id CHAR(36) NOT NULL,
        entity_label VARCHAR(200) NULL,
        location_id CHAR(36) NULL,
        reason VARCHAR(500) NOT NULL,
        purged_by CHAR(36) NOT NULL,
        purged_by_name VARCHAR(150) NULL,
        summary LONGTEXT NULL,
        snapshot LONGTEXT NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_data_purge_archive_tenant (tenant_id, created_at),
        KEY idx_data_purge_archive_entity (entity_type, entity_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(
      `DROP TABLE IF EXISTS data_purge_archive;`,
    );
  },
};
