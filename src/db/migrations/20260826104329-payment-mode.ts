// migrations/20260826010000-add-payment-mode-edit-tracking.ts
//
// wallet_transactions and booking_payments were both designed
// append-only on purpose (booking_payments' own comment says so
// directly) - a real, deliberate choice for financial records. But
// "cashier picked Cash instead of UPI by mistake, needs fixing" is a
// genuine, common operational need, not a request to make these
// freely mutable. This adds explicit EDIT TRACKING rather than
// silent mutation: what it originally was, who changed it, when,
// and why - the same audit-trail pattern already used everywhere
// else in this codebase (card reset, attendance edits, invoice
// status changes).
import { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`
    ALTER TABLE wallet_transactions
      ADD COLUMN original_payment_mode ENUM('CASH', 'CARD', 'UPI', 'MIXED') NULL,
      ADD COLUMN payment_mode_edited_by CHAR(36) NULL,
      ADD COLUMN payment_mode_edited_at DATETIME NULL,
      ADD COLUMN payment_mode_edit_reason TEXT NULL,
      ADD CONSTRAINT fk_wallet_tx_payment_mode_editor
        FOREIGN KEY (payment_mode_edited_by) REFERENCES users(id) ON DELETE RESTRICT;
  `);

  await queryInterface.sequelize.query(`
    ALTER TABLE booking_payments
      ADD COLUMN original_tender ENUM('cash', 'card', 'upi') NULL,
      ADD COLUMN tender_edited_by CHAR(36) NULL,
      ADD COLUMN tender_edited_at DATETIME NULL,
      ADD COLUMN tender_edit_reason TEXT NULL,
      ADD CONSTRAINT fk_booking_payments_tender_editor
        FOREIGN KEY (tender_edited_by) REFERENCES users(id) ON DELETE RESTRICT;
  `);
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`
    ALTER TABLE wallet_transactions
      DROP FOREIGN KEY fk_wallet_tx_payment_mode_editor,
      DROP COLUMN original_payment_mode,
      DROP COLUMN payment_mode_edited_by,
      DROP COLUMN payment_mode_edited_at,
      DROP COLUMN payment_mode_edit_reason;
  `);
  await queryInterface.sequelize.query(`
    ALTER TABLE booking_payments
      DROP FOREIGN KEY fk_booking_payments_tender_editor,
      DROP COLUMN original_tender,
      DROP COLUMN tender_edited_by,
      DROP COLUMN tender_edited_at,
      DROP COLUMN tender_edit_reason;
  `);
}
