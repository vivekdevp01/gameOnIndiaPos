import { QueryInterface } from "sequelize";

// Phase 2 of the booking / party money clean-up - the bill gets "charges".
//
//   party_charges            one row per extra line on a party bill:
//                              kind 'lost_card' (cards not handed back, one row
//                              per party, qty x fee) or 'extra' (any manual
//                              line). A waive never edits `amount` - it is
//                              recorded in waived_amount (+ reason + who), so
//                              what was waived stays visible in reports.
//   parties.cards_returned   the ONE number the cashier types at the end:
//                              "how many cards came back". Missing = issued -
//                              returned, worked out by the system.
//   tenants.party_lost_card_fee  default fee per missing card (editable in
//                              Settings), starts at 50.
// Idempotent: safe to re-run.
async function hasColumn(qi: QueryInterface, table: string, column: string) {
  const [rows] = (await qi.sequelize.query(
    `SELECT COUNT(*) AS c FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${table}' AND COLUMN_NAME = '${column}'`,
  )) as any;
  return Number(rows[0]?.c ?? 0) > 0;
}
async function hasTable(qi: QueryInterface, table: string) {
  const [rows] = (await qi.sequelize.query(
    `SELECT COUNT(*) AS c FROM information_schema.TABLES
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${table}'`,
  )) as any;
  return Number(rows[0]?.c ?? 0) > 0;
}

export async function up(queryInterface: QueryInterface) {
  const q = (sql: string) => queryInterface.sequelize.query(sql);

  if (!(await hasTable(queryInterface, "party_charges"))) {
    await q(`
      CREATE TABLE party_charges (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        location_id CHAR(36) NOT NULL,
        party_id CHAR(36) NOT NULL,
        kind VARCHAR(20) NOT NULL,
        label VARCHAR(150) NOT NULL,
        qty INT NOT NULL DEFAULT 1,
        unit_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
        amount DECIMAL(10,2) NOT NULL DEFAULT 0,
        waived_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
        waive_reason VARCHAR(250) NULL,
        waived_by CHAR(36) NULL,
        waived_at DATETIME NULL,
        created_by CHAR(36) NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_party_charges_party (tenant_id, party_id),
        INDEX idx_party_charges_loc_date (tenant_id, location_id, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
  }
  if (!(await hasColumn(queryInterface, "parties", "cards_returned"))) {
    await q(`ALTER TABLE parties ADD COLUMN cards_returned INT NULL;`);
  }
  if (!(await hasColumn(queryInterface, "tenants", "party_lost_card_fee"))) {
    await q(
      `ALTER TABLE tenants ADD COLUMN party_lost_card_fee DECIMAL(10,2) NOT NULL DEFAULT 50.00;`,
    );
  }
}

export async function down(queryInterface: QueryInterface) {
  const q = (sql: string) => queryInterface.sequelize.query(sql);
  await q(`DROP TABLE IF EXISTS party_charges;`);
  if (await hasColumn(queryInterface, "parties", "cards_returned")) {
    await q(`ALTER TABLE parties DROP COLUMN cards_returned;`);
  }
  if (await hasColumn(queryInterface, "tenants", "party_lost_card_fee")) {
    await q(`ALTER TABLE tenants DROP COLUMN party_lost_card_fee;`);
  }
}
