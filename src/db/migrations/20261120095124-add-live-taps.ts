// NEW FILE - src/db/migrations/20261120083000-live-tap-indexes.ts
//
// Speed only - adds 3 indexes so the Live Tap Feed (refreshing every
// 2 seconds) stays fast as the tables grow. No column, no data and no
// existing index is changed. Each index is created only if it is not
// there yet, so running this twice is harmless.
//
//   wallet_transactions (tenant_id, type, created_at)
//        "latest taps of this tenant" - walks the newest rows only
//   wallet_transactions (device_id, created_at)
//        "latest taps of ONE game" + matching a ticket to the play before it
//   device_ticket_events (tenant_id, created_at)
//        "latest ticket / gift payouts" across all games (the existing
//        index starts with device_id, so it cannot serve this)
import { QueryInterface } from "sequelize";

async function hasIndex(qi: QueryInterface, table: string, name: string) {
  const [rows] = (await qi.sequelize.query(
    `SELECT COUNT(*) AS c FROM information_schema.STATISTICS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${table}' AND INDEX_NAME = '${name}'`,
  )) as any;
  return Number(rows[0]?.c ?? 0) > 0;
}

const INDEXES = [
  {
    table: "wallet_transactions",
    name: "idx_wallet_tx_tenant_type_created",
    cols: "tenant_id, type, created_at",
  },
  {
    table: "wallet_transactions",
    name: "idx_wallet_tx_device_created",
    cols: "device_id, created_at",
  },
  {
    table: "device_ticket_events",
    name: "idx_dte_tenant_created",
    cols: "tenant_id, created_at",
  },
];

export async function up(queryInterface: QueryInterface) {
  for (const ix of INDEXES) {
    if (!(await hasIndex(queryInterface, ix.table, ix.name))) {
      await queryInterface.sequelize.query(
        `CREATE INDEX ${ix.name} ON ${ix.table} (${ix.cols})`,
      );
    }
  }
}

export async function down(queryInterface: QueryInterface) {
  for (const ix of INDEXES) {
    if (!(await hasIndex(queryInterface, ix.table, ix.name))) continue;
    try {
      await queryInterface.sequelize.query(
        `DROP INDEX ${ix.name} ON ${ix.table}`,
      );
    } catch (err: any) {
      // MySQL may refuse to drop an index that a foreign key (here
      // wallet_transactions.device_id) has started to rely on. These are
      // speed-only indexes, so leaving one behind is harmless.
      console.warn(`[live-tap-indexes] kept ${ix.name}: ${err?.message}`);
    }
  }
}
