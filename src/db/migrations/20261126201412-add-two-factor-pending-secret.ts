// src/db/migrations/20261128110000-add-two-factor-pending-secret.ts
//
// Phase 3b ("change my phone"). ADDITIVE and idempotent: ONE new optional
// column on `users`. While a person is switching to a new phone, the NEW
// secret waits here; the old one keeps working until the new one is proved
// with a code, so abandoning half-way can never lock anybody out.
import { QueryInterface } from "sequelize";

async function hasColumn(qi: QueryInterface, table: string, column: string) {
  const [rows] = (await qi.sequelize.query(
    `SELECT COUNT(*) AS c FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${table}'
        AND COLUMN_NAME = '${column}'`,
  )) as any;
  return Number(rows[0]?.c ?? 0) > 0;
}

export default {
  async up(queryInterface: QueryInterface) {
    if (await hasColumn(queryInterface, "users", "twofa_pending_secret")) return;
    await queryInterface.sequelize.query(
      `ALTER TABLE users ADD COLUMN twofa_pending_secret VARCHAR(255) NULL`,
    );
  },

  async down(queryInterface: QueryInterface) {
    if (await hasColumn(queryInterface, "users", "twofa_pending_secret")) {
      await queryInterface.sequelize.query(
        `ALTER TABLE users DROP COLUMN twofa_pending_secret`,
      );
    }
  },
};