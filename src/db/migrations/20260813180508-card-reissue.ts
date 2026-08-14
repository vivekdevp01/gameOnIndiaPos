import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE tenants
      ADD COLUMN card_reissue_fee DECIMAL(10,2) NOT NULL DEFAULT 50.00;
    `);

    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions
      MODIFY COLUMN type ENUM('recharge', 'deduct', 'adjustment', 'refund', 'ticket_credit', 'ticket_deposit', 'reversal', 'reissue_fee') NOT NULL;
    `);

    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS card_reissues (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        old_card_id CHAR(36) NOT NULL,
        new_card_id CHAR(36) NOT NULL,
        customer_id CHAR(36) NOT NULL,
        location_id CHAR(36) NOT NULL,
        reissued_by CHAR(36) NOT NULL,
        reason ENUM('lost', 'damaged', 'stolen', 'other') NOT NULL,
        remarks TEXT NULL,
        fee_transaction_id CHAR(36) NULL,
        main_balance_carried DECIMAL(10,2) NOT NULL,
        bonus_balance_carried DECIMAL(10,2) NOT NULL,
        ticket_balance_carried INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_reissue_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_reissue_oldcard FOREIGN KEY (old_card_id) REFERENCES cards(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_reissue_newcard FOREIGN KEY (new_card_id) REFERENCES cards(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_reissue_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_reissue_location FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_reissue_user FOREIGN KEY (reissued_by) REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_reissue_txn FOREIGN KEY (fee_transaction_id) REFERENCES wallet_transactions(id) ON DELETE SET NULL ON UPDATE CASCADE,
        INDEX idx_reissue_lookup (tenant_id, location_id, created_at)
      );
    `);
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS card_reissues;`);
    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions
      MODIFY COLUMN type ENUM('recharge', 'deduct', 'adjustment', 'refund', 'ticket_credit', 'ticket_deposit', 'reversal') NOT NULL;
    `);
    await queryInterface.sequelize.query(`ALTER TABLE tenants DROP COLUMN card_reissue_fee;`);
  },
};