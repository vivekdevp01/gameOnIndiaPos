import { QueryInterface } from "sequelize";

// Expense categories the owner can manage (add / rename / merge / delete).
//
// Design note: the expenses table itself is NOT changed. A custom category is
// still stored on each expense exactly the way it already is today
// (category = "other" + custom_category_label = the name), so reports, PDFs,
// the cash-drawer ledger and the edit history all keep working untouched.
// This table is only the tenant's list of names (plus show/hide for the six
// built-in categories) that the Expenses screen offers in its dropdown.
export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS expense_categories (
        id CHAR(36) NOT NULL,
        tenant_id CHAR(36) NOT NULL,
        category_key VARCHAR(20) NOT NULL,
        name VARCHAR(60) NOT NULL,
        kind ENUM('system','custom') NOT NULL DEFAULT 'custom',
        is_active BOOLEAN NOT NULL DEFAULT true,
        sort_order INT NOT NULL DEFAULT 0,
        created_by CHAR(36) NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_expense_category_name (tenant_id, name),
        KEY idx_expense_category_tenant (tenant_id, kind)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(
      `DROP TABLE IF EXISTS expense_categories`,
    );
  },
};
