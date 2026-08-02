import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS wallet_transactions (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        card_id CHAR(36) NOT NULL,
        location_id CHAR(36) NOT NULL,
        cashier_id CHAR(36) NULL,
        type ENUM('recharge', 'deduct', 'adjustment', 'refund') NOT NULL,
        amount_main DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        amount_bonus DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        discount_pct DECIMAL(5,2) NOT NULL DEFAULT 0.00,
        final_amount DECIMAL(10,2) NOT NULL,
        payment_mode ENUM('CASH', 'CARD', 'UPI') NULL,
        package_id CHAR(36) NULL,
        reference_id VARCHAR(100) NOT NULL,
        balance_after_main DECIMAL(10,2) NOT NULL,
        balance_after_bonus DECIMAL(10,2) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_wallet_tx_tenant
          FOREIGN KEY (tenant_id) REFERENCES tenants(id)
          ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_wallet_tx_card
          FOREIGN KEY (card_id) REFERENCES cards(id)
          ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_wallet_tx_location
          FOREIGN KEY (location_id) REFERENCES locations(id)
          ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_wallet_tx_cashier
          FOREIGN KEY (cashier_id) REFERENCES users(id)
          ON DELETE SET NULL ON UPDATE CASCADE,
        CONSTRAINT fk_wallet_tx_package
          FOREIGN KEY (package_id) REFERENCES packages(id)
          ON DELETE SET NULL ON UPDATE CASCADE,
        UNIQUE KEY uq_wallet_tx_reference (tenant_id, reference_id),
        INDEX idx_wallet_tx_card (card_id, created_at),
        INDEX idx_wallet_tx_location_date (location_id, created_at)
      );
    `);
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS wallet_transactions;`);
  },
};