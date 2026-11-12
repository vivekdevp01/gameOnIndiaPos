// src/db/migrations/20261113100000-cash-handover.ts
//
// Store-to-store cash handover (Super Admin moves cash from branch A to
// branch B). Three steps, each touching exactly ONE branch's drawer:
//   create  -> handover_out    on the sending branch   (cash is "in transit")
//   receive -> handover_in     on the receiving branch (actual counted cash)
//   cancel  -> handover_cancel on the sending branch   (cash came back)
//
//   1. cash_drawer_ledger.movement_type  + handover_out / handover_in / handover_cancel
//   2. cash_drawer_ledger.source_type    + handover
//   3. cash_handovers table (one row per handover, never deleted)
//   4. new permission switch  cash_handover.receive  (Store Manager may
//      confirm cash received at THEIR branch). Tenants that already saved a
//      Store Manager permission set keep today's behaviour: they are granted
//      the key here (un-tick it from the Permissions screen to switch it off).
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE cash_drawer_ledger
      MODIFY COLUMN movement_type ENUM(
        'opening_balance', 'cash_sale', 'cash_sale_reversal',
        'expense', 'expense_reversal',
        'transfer_out', 'transfer_in', 'manual_adjustment',
        'handover_out', 'handover_in', 'handover_cancel'
      ) NOT NULL;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE cash_drawer_ledger
      MODIFY COLUMN source_type ENUM(
        'wallet_transaction', 'expense', 'transfer', 'manual', 'opening',
        'direct_sale', 'booking_payment', 'handover'
      ) NOT NULL;
    `);

    await queryInterface.sequelize.query(`
      CREATE TABLE cash_handovers (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        from_location_id CHAR(36) NOT NULL,
        to_location_id CHAR(36) NOT NULL,
        amount DECIMAL(12,2) NOT NULL,
        status ENUM('pending', 'received', 'cancelled') NOT NULL DEFAULT 'pending',
        note VARCHAR(500) NOT NULL,
        created_by CHAR(36) NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        received_amount DECIMAL(12,2) NULL,
        shortfall DECIMAL(12,2) NULL,
        receive_note VARCHAR(500) NULL,
        received_by CHAR(36) NULL,
        received_at DATETIME NULL,
        cancel_reason VARCHAR(500) NULL,
        cancelled_by CHAR(36) NULL,
        cancelled_at DATETIME NULL,
        idempotency_key VARCHAR(64) NULL,
        out_ledger_id CHAR(36) NULL,
        in_ledger_id CHAR(36) NULL,
        cancel_ledger_id CHAR(36) NULL,
        UNIQUE KEY uniq_handover_idem (tenant_id, idempotency_key),
        KEY idx_handover_status (tenant_id, status),
        KEY idx_handover_from (tenant_id, from_location_id),
        KEY idx_handover_to (tenant_id, to_location_id),
        CONSTRAINT fk_ch_from FOREIGN KEY (from_location_id) REFERENCES locations(id),
        CONSTRAINT fk_ch_to FOREIGN KEY (to_location_id) REFERENCES locations(id),
        CONSTRAINT fk_ch_created_by FOREIGN KEY (created_by) REFERENCES users(id),
        CONSTRAINT fk_ch_received_by FOREIGN KEY (received_by) REFERENCES users(id),
        CONSTRAINT fk_ch_cancelled_by FOREIGN KEY (cancelled_by) REFERENCES users(id)
      );
    `);

    await queryInterface.sequelize.query(
      `INSERT IGNORE INTO role_permissions (id, tenant_id, role, permission_key)
       SELECT UUID(), t.tenant_id, 'location_admin', 'cash_handover.receive'
       FROM (SELECT DISTINCT tenant_id FROM role_permissions WHERE role = 'location_admin') t`,
    );
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      `DELETE FROM role_permissions WHERE permission_key = 'cash_handover.receive'`,
    );
    await queryInterface.sequelize.query(
      `DROP TABLE IF EXISTS cash_handovers;`,
    );
    // rows using the new values must go before the enums can shrink back
    await queryInterface.sequelize.query(
      `DELETE FROM cash_drawer_ledger WHERE movement_type IN ('handover_out','handover_in','handover_cancel')`,
    );
    await queryInterface.sequelize.query(`
      ALTER TABLE cash_drawer_ledger
      MODIFY COLUMN source_type ENUM('wallet_transaction', 'expense', 'transfer', 'manual', 'opening', 'direct_sale', 'booking_payment') NOT NULL;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE cash_drawer_ledger
      MODIFY COLUMN movement_type ENUM(
        'opening_balance', 'cash_sale', 'cash_sale_reversal',
        'expense', 'expense_reversal',
        'transfer_out', 'transfer_in', 'manual_adjustment'
      ) NOT NULL;
    `);
  },
};
