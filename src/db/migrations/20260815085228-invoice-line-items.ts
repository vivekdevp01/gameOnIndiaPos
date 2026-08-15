import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      CREATE TABLE invoice_line_items (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        invoice_id CHAR(36) NOT NULL,
        description VARCHAR(255) NOT NULL,
        hsn_sac VARCHAR(20) NULL,
        quantity DECIMAL(10,2) NOT NULL DEFAULT 1,
        rate DECIMAL(12,2) NOT NULL,
        gst_rate DECIMAL(5,2) NOT NULL DEFAULT 0,
        amount DECIMAL(12,2) NOT NULL,
        cgst_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
        sgst_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
        line_total DECIMAL(12,2) NOT NULL,
        sort_order INT NOT NULL DEFAULT 0,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_invoice_line_items_invoice FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
        CONSTRAINT fk_invoice_line_items_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
        INDEX idx_invoice_line_items_invoice (invoice_id),
        INDEX idx_invoice_line_items_tenant (tenant_id)
      ) ENGINE=InnoDB;
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS invoice_line_items;`);
  },
};