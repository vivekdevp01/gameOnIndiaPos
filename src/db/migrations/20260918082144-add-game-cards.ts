// HOUSE STYLE: raw SQL via queryInterface.sequelize.query(), matching
// every other migration in this project (snake_case columns, named
// FK constraints, matching the cards/devices/wallet_transactions
// tables this touches).
//
// Adds the full "Game Card" system: cards can now optionally carry no
// money at all and instead have a list of specific devices/games they
// can play, each with an optional per-game play limit, plus an
// optional card-wide expiry (for party cards, which get reused/reset
// between parties rather than reissued as a new physical card). A
// party card with 2-3 games is just 2-3 rows here, all sharing the
// same card_id, one row per allowed device.
//
// Every Game Card play is logged like a normal transaction but tagged
// so revenue reports can exclude it entirely.
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE cards
      ADD COLUMN card_type ENUM('customer', 'master', 'technician', 'soft_play_exit', 'party')
        NOT NULL DEFAULT 'customer';
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE cards
      ADD COLUMN expires_at TIMESTAMP NULL;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE cards
      ADD COLUMN party_label VARCHAR(150) NULL;
    `);

    await queryInterface.sequelize.query(`
      ALTER TABLE wallet_transactions
      ADD COLUMN card_type ENUM('customer', 'master', 'technician', 'soft_play_exit', 'party')
        NOT NULL DEFAULT 'customer';
    `);

    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS card_game_entitlements (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        card_id CHAR(36) NOT NULL,
        device_id CHAR(36) NULL,
        max_plays INT NULL,
        plays_used INT NOT NULL DEFAULT 0,
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_card_entitlements_tenant
          FOREIGN KEY (tenant_id) REFERENCES tenants(id)
          ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_card_entitlements_card
          FOREIGN KEY (card_id) REFERENCES cards(id)
          ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_card_entitlements_device
          FOREIGN KEY (device_id) REFERENCES devices(id)
          ON DELETE RESTRICT ON UPDATE CASCADE,
        INDEX idx_card_entitlements_card_active (card_id, is_active)
      );
    `);
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      `DROP TABLE IF EXISTS card_game_entitlements;`,
    );
    await queryInterface.sequelize.query(
      `ALTER TABLE wallet_transactions DROP COLUMN card_type;`,
    );
    await queryInterface.sequelize.query(
      `ALTER TABLE cards DROP COLUMN party_label;`,
    );
    await queryInterface.sequelize.query(
      `ALTER TABLE cards DROP COLUMN expires_at;`,
    );
    await queryInterface.sequelize.query(
      `ALTER TABLE cards DROP COLUMN card_type;`,
    );
  },
};
