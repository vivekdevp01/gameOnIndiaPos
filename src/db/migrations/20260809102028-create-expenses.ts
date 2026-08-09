import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS expenses (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        location_id CHAR(36) NOT NULL,
        category ENUM('rent','utilities','salaries','maintenance','inventory','marketing','other') NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        description TEXT NULL,
        expense_date DATE NOT NULL,
        payment_mode ENUM('CASH','CARD','UPI') NULL,
        receipt_url VARCHAR(500) NULL,
        created_by CHAR(36) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        deleted_at TIMESTAMP NULL,
        CONSTRAINT fk_expenses_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
        CONSTRAINT fk_expenses_location FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE RESTRICT,
        CONSTRAINT fk_expenses_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
        INDEX idx_expenses_tenant_location (tenant_id, location_id),
        INDEX idx_expenses_date (expense_date)
      );
    `);

    // A permanent audit trail, separate from the expense row itself -
    // every edit is appended here, never overwritten. This is what makes
    // "who changed what, and why" answerable months later, the same
    // principle as never hard-deleting a reissued card's transaction
    // history.
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS expense_audit_logs (
        id CHAR(36) NOT NULL PRIMARY KEY,
        expense_id CHAR(36) NOT NULL,
        tenant_id CHAR(36) NOT NULL,
        edited_by CHAR(36) NULL,
        remarks TEXT NOT NULL,
        previous_data JSON NOT NULL,
        new_data JSON NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_expense_audit_expense FOREIGN KEY (expense_id) REFERENCES expenses(id) ON DELETE RESTRICT,
        CONSTRAINT fk_expense_audit_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
        CONSTRAINT fk_expense_audit_editor FOREIGN KEY (edited_by) REFERENCES users(id) ON DELETE SET NULL,
        INDEX idx_expense_audit_expense (expense_id)
      );
    `);
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(
      `DROP TABLE IF EXISTS expense_audit_logs;`,
    );
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS expenses;`);
  },
};
