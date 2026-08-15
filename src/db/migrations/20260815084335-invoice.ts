import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      CREATE TABLE invoices (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        invoice_number VARCHAR(30) NOT NULL,
        invoice_date DATE NOT NULL,
        billed_to_name VARCHAR(200) NOT NULL,
        billed_to_address TEXT NULL,
        billed_to_gstin VARCHAR(20) NULL,
        billed_to_pan VARCHAR(20) NULL,
        billed_to_state VARCHAR(100) NULL,
        notes TEXT NULL,
        status ENUM('draft','issued','paid','cancelled') NOT NULL DEFAULT 'issued',
        subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
        cgst_total DECIMAL(12,2) NOT NULL DEFAULT 0,
        sgst_total DECIMAL(12,2) NOT NULL DEFAULT 0,
        round_off DECIMAL(6,2) NOT NULL DEFAULT 0,
        grand_total DECIMAL(12,2) NOT NULL DEFAULT 0,
        created_by CHAR(36) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_invoices_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
        CONSTRAINT uq_invoices_tenant_number UNIQUE (tenant_id, invoice_number),
        INDEX idx_invoices_tenant (tenant_id)
      ) ENGINE=InnoDB;
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS invoices;`);
  },
};
