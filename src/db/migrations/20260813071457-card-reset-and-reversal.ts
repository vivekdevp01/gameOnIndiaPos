import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    // customer_id must become nullable - a reset card genuinely has no
    // owner until someone new claims it. status gets a real new value
    // for exactly that state, since none of the existing four fit.
    await queryInterface.sequelize.query(`
      ALTER TABLE cards
      MODIFY COLUMN customer_id CHAR(36) NULL,
      MODIFY COLUMN status ENUM('active', 'blocked', 'expired', 'lost', 'unassigned') NOT NULL DEFAULT 'active';
    `);

    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS card_reset_logs (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        card_id CHAR(36) NOT NULL,
        previous_customer_id CHAR(36) NOT NULL,
        reset_by CHAR(36) NOT NULL,
        reason ENUM('customer_relocated', 'card_abandoned', 'customer_lost_card_permanently', 'other') NOT NULL,
        remarks TEXT NULL,
        main_balance_at_reset DECIMAL(10,2) NOT NULL,
        bonus_balance_at_reset DECIMAL(10,2) NOT NULL,
        ticket_balance_at_reset INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_cardreset_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_cardreset_card FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_cardreset_customer FOREIGN KEY (previous_customer_id) REFERENCES customers(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_cardreset_user FOREIGN KEY (reset_by) REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE
      );
    `);

    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions
      ADD COLUMN is_reversed BOOLEAN NOT NULL DEFAULT FALSE,
      ADD COLUMN reversed_at TIMESTAMP NULL,
      ADD COLUMN reversed_by CHAR(36) NULL,
      ADD COLUMN reversal_reason ENUM('wrong_package', 'cashier_error', 'customer_changed_mind', 'duplicate_charge', 'other') NULL,
      ADD COLUMN reversal_remarks TEXT NULL,
      ADD CONSTRAINT fk_wallettxn_reversedby FOREIGN KEY (reversed_by) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE;
    `);
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(
      `DROP TABLE IF EXISTS card_reset_logs;`,
    );
    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions
      DROP FOREIGN KEY fk_wallettxn_reversedby,
      DROP COLUMN is_reversed, DROP COLUMN reversed_at, DROP COLUMN reversed_by,
      DROP COLUMN reversal_reason, DROP COLUMN reversal_remarks;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE cards MODIFY COLUMN status ENUM('active', 'blocked', 'expired', 'lost') NOT NULL DEFAULT 'active';
    `);
    // customer_id intentionally left nullable on rollback - reverting it
    // to NOT NULL could fail if any reset cards exist with a null value.
  },
};
