import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS coupon_redemptions (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        coupon_id CHAR(36) NOT NULL,
        customer_id CHAR(36) NOT NULL,
        card_id CHAR(36) NULL,
        reference_id VARCHAR(255) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_couponred_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_couponred_coupon FOREIGN KEY (coupon_id) REFERENCES coupons(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_couponred_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_couponred_card FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE SET NULL ON UPDATE CASCADE,
        INDEX idx_couponred_lookup (tenant_id, coupon_id, customer_id)
      );
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS coupon_redemptions;`);
  },
};