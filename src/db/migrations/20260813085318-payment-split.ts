import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions
      MODIFY COLUMN payment_mode ENUM('CASH', 'CARD', 'UPI', 'MIXED') NULL;
    `);

    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS payment_splits (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        transaction_id CHAR(36) NOT NULL,
        payment_mode ENUM('CASH', 'CARD', 'UPI') NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_paysplit_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_paysplit_txn FOREIGN KEY (transaction_id) REFERENCES wallet_transactions(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        INDEX idx_paysplit_txn (transaction_id)
      );
    `);
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(
      `DROP TABLE IF EXISTS payment_splits;`,
    );
    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions MODIFY COLUMN payment_mode ENUM('CASH', 'CARD', 'UPI') NULL;
    `);
  },
};
