import { QueryInterface } from "sequelize";

// Branch-wise invoices.
//   invoices.location_id  NULL = tenant level / head office
// Existing invoices keep NULL (nothing is moved or rewritten), so the Super
// Admin sees them exactly as before. A Store Manager sees invoices of their
// own branch(es) plus the ones they created themselves.
// Additive + idempotent: safe to re-run, no FK constraint (no lock risk).
async function hasColumn(qi: QueryInterface, table: string, column: string) {
  const [rows] = (await qi.sequelize.query(
    `SELECT COUNT(*) AS c FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${table}' AND COLUMN_NAME = '${column}'`,
  )) as any;
  return Number(rows[0]?.c ?? 0) > 0;
}

async function hasIndex(qi: QueryInterface, table: string, index: string) {
  const [rows] = (await qi.sequelize.query(
    `SELECT COUNT(*) AS c FROM information_schema.STATISTICS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${table}' AND INDEX_NAME = '${index}'`,
  )) as any;
  return Number(rows[0]?.c ?? 0) > 0;
}

export async function up(queryInterface: QueryInterface) {
  if (!(await hasColumn(queryInterface, "invoices", "location_id"))) {
    await queryInterface.sequelize.query(
      `ALTER TABLE invoices ADD COLUMN location_id CHAR(36) NULL`,
    );
  }
  if (!(await hasIndex(queryInterface, "invoices", "idx_invoices_tenant_location"))) {
    await queryInterface.sequelize.query(
      `CREATE INDEX idx_invoices_tenant_location ON invoices (tenant_id, location_id)`,
    );
  }
}

export async function down(queryInterface: QueryInterface) {
  if (await hasIndex(queryInterface, "invoices", "idx_invoices_tenant_location")) {
    await queryInterface.sequelize.query(
      `DROP INDEX idx_invoices_tenant_location ON invoices`,
    );
  }
  if (await hasColumn(queryInterface, "invoices", "location_id")) {
    await queryInterface.sequelize.query(
      `ALTER TABLE invoices DROP COLUMN location_id`,
    );
  }
}