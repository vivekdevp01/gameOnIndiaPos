// migrations/20260825010000-create-offline-sync-logs.ts
//
// One row per offline action ever synced, keyed by the CLIENT's own
// locally-generated id - not a server-generated one. This is what
// makes sync idempotent: if a batch gets sent twice (a network
// hiccup during sync itself, or the cashier app retries before
// getting a response), checking "does this id already exist here"
// is enough to skip re-applying something that already happened,
// without needing any other coordination.
import { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`
    CREATE TABLE offline_sync_logs (
      id CHAR(36) NOT NULL PRIMARY KEY,
      tenant_id CHAR(36) NOT NULL,
      location_id CHAR(36) NOT NULL,
      card_id CHAR(36) NOT NULL,
      action_type ENUM('recharge', 'deduct') NOT NULL,
      amount DECIMAL(10,2) NOT NULL,
      -- 'flagged' means this deduction pushed the card past its
      -- floor-limit buffer - applied anyway (the gameplay already
      -- happened at the store, it can't be undone), but surfaced for
      -- manual review rather than silently accepted.
      status ENUM('applied', 'flagged') NOT NULL DEFAULT 'applied',
      balance_after DECIMAL(10,2) NOT NULL,
      client_recorded_at DATETIME NOT NULL,
      applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      applied_by CHAR(36) NOT NULL,

      CONSTRAINT fk_offline_sync_logs_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
      CONSTRAINT fk_offline_sync_logs_location FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE RESTRICT,
      CONSTRAINT fk_offline_sync_logs_card FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE RESTRICT,
      CONSTRAINT fk_offline_sync_logs_applied_by FOREIGN KEY (applied_by) REFERENCES users(id) ON DELETE RESTRICT,
      INDEX idx_offline_sync_logs_status (tenant_id, status),
      INDEX idx_offline_sync_logs_card (card_id)
    );
  `);
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`DROP TABLE offline_sync_logs;`);
}
