import { QueryInterface } from "sequelize";

// bookings.advance_forfeited: set when a booking is cancelled and the manager
// chose "Keep advance" (customer cancelled late, advance is not returned).
// Reports then keep counting that money as revenue instead of "reversed".
// Idempotent: safe to re-run.
async function hasColumn(qi: QueryInterface, table: string, column: string) {
  const [rows] = (await qi.sequelize.query(
    `SELECT COUNT(*) AS c FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${table}' AND COLUMN_NAME = '${column}'`,
  )) as any;
  return Number(rows[0]?.c ?? 0) > 0;
}

export async function up(queryInterface: QueryInterface) {
  if (await hasColumn(queryInterface, "bookings", "advance_forfeited")) return;
  await queryInterface.sequelize.query(
    `ALTER TABLE bookings ADD COLUMN advance_forfeited TINYINT(1) NOT NULL DEFAULT 0;`,
  );
}
export async function down(queryInterface: QueryInterface) {
  if (!(await hasColumn(queryInterface, "bookings", "advance_forfeited"))) return;
  await queryInterface.sequelize.query(
    `ALTER TABLE bookings DROP COLUMN advance_forfeited;`,
  );
}