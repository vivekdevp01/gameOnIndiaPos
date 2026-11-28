import { QueryInterface } from "sequelize";

// Phase 1 of the booking / party money clean-up.
//
//   booking_payments.kind                  'payment' (default) | 'refund'
//   booking_payments.refund_of_payment_id  the payment a refund row undoes
//   booking_payments.client_request_id     per-attempt key from the screen, so
//                                          a double tap can never record twice
//
// A refund is a NEW row with a NEGATIVE amount - nothing is ever deleted or
// edited, so every sum that already adds up `amount` (booking balance, EOD,
// payment report, dashboard) automatically nets it off.
// Idempotent: safe to re-run.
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
  const q = (sql: string) => queryInterface.sequelize.query(sql);
  if (!(await hasColumn(queryInterface, "booking_payments", "kind"))) {
    await q(
      `ALTER TABLE booking_payments ADD COLUMN kind VARCHAR(10) NOT NULL DEFAULT 'payment';`,
    );
  }
  if (
    !(await hasColumn(
      queryInterface,
      "booking_payments",
      "refund_of_payment_id",
    ))
  ) {
    await q(
      `ALTER TABLE booking_payments ADD COLUMN refund_of_payment_id CHAR(36) NULL;`,
    );
  }
  if (
    !(await hasColumn(queryInterface, "booking_payments", "client_request_id"))
  ) {
    await q(
      `ALTER TABLE booking_payments ADD COLUMN client_request_id VARCHAR(64) NULL;`,
    );
  }
  if (
    !(await hasIndex(
      queryInterface,
      "booking_payments",
      "uq_booking_payments_request",
    ))
  ) {
    await q(
      `CREATE UNIQUE INDEX uq_booking_payments_request ON booking_payments (tenant_id, client_request_id);`,
    );
  }
  if (
    !(await hasIndex(
      queryInterface,
      "booking_payments",
      "idx_booking_payments_refund_of",
    ))
  ) {
    await q(
      `CREATE INDEX idx_booking_payments_refund_of ON booking_payments (refund_of_payment_id);`,
    );
  }
}

export async function down(queryInterface: QueryInterface) {
  const q = (sql: string) => queryInterface.sequelize.query(sql);
  if (
    await hasIndex(
      queryInterface,
      "booking_payments",
      "uq_booking_payments_request",
    )
  ) {
    await q(`DROP INDEX uq_booking_payments_request ON booking_payments;`);
  }
  if (
    await hasIndex(
      queryInterface,
      "booking_payments",
      "idx_booking_payments_refund_of",
    )
  ) {
    await q(`DROP INDEX idx_booking_payments_refund_of ON booking_payments;`);
  }
  for (const c of ["client_request_id", "refund_of_payment_id", "kind"]) {
    if (await hasColumn(queryInterface, "booking_payments", c)) {
      await q(`ALTER TABLE booking_payments DROP COLUMN ${c};`);
    }
  }
}
