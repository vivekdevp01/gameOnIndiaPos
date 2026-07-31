import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS cards (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        customer_id CHAR(36) NOT NULL,
        issued_location_id CHAR(36) NOT NULL,
        rfid_uid VARCHAR(64) NOT NULL,
        main_balance DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        bonus_balance DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        points INT NOT NULL DEFAULT 0,
        status ENUM('active', 'blocked', 'expired', 'lost') NOT NULL DEFAULT 'active',
        expire_date DATE NULL,
        last_punch_at TIMESTAMP NULL,
        legacy_guid VARCHAR(100) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        deleted_at TIMESTAMP NULL,
        CONSTRAINT fk_cards_tenant
          FOREIGN KEY (tenant_id) REFERENCES tenants(id)
          ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_cards_customer
          FOREIGN KEY (customer_id) REFERENCES customers(id)
          ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_cards_location
          FOREIGN KEY (issued_location_id) REFERENCES locations(id)
          ON DELETE RESTRICT ON UPDATE CASCADE,
        UNIQUE KEY uq_cards_rfid_per_tenant (tenant_id, rfid_uid),
        UNIQUE KEY uq_cards_legacy_guid (tenant_id, legacy_guid),
        INDEX idx_cards_customer (customer_id),
        INDEX idx_cards_status (tenant_id, status)
      );
    `);
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS cards;`);
  },
};