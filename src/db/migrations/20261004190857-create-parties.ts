// src/db/migrations/20261004180000-create-parties.ts
//
// Phase C: a party (birthday, anniversary, corporate event, reunion,
// get-together - any of booking.category's existing values, not
// hardcoded to birthday) as a real, reportable record instead of a
// loose text label. Before this, "how many cards for this party" and
// "what package was it, what was actually charged" lived nowhere -
// party_card_assignments only ever carried a free-text partyLabel.
//
//   1. parties - one row per party: which booking/package it's for,
//      how many cards, the list price, any manual discount (with a
//      mandatory reason), the final agreed price, and the game/soft-
//      play settings every card in this party shares.
//   2. cards.party_id - links each physical card back to the party it
//      was issued for. Nullable - every existing card (and every
//      non-party card going forward) simply has NULL here.
//   3. party_card_assignments.party_id - same link on the existing
//      append-only assignment log, so a historical assignment row can
//      be traced to its formal party record. The existing partyLabel
//      text column is untouched - old, label-only rows (and any
//      future ad-hoc assignment with no formal party) keep working
//      exactly as before.
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      CREATE TABLE parties (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        location_id CHAR(36) NOT NULL,
        booking_id CHAR(36) NULL,
        package_id CHAR(36) NULL,
        customer_package_id CHAR(36) NULL,
        label VARCHAR(100) NOT NULL,
        category ENUM('birthday_party', 'anniversary', 'corporate_event', 'reunion', 'get_together', 'other') NOT NULL DEFAULT 'other',
        card_count INT NOT NULL,
        unit_price DECIMAL(10,2) NOT NULL,
        list_total DECIMAL(10,2) NOT NULL,
        discount_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
        discount_reason TEXT NULL,
        final_total DECIMAL(10,2) NOT NULL,
        soft_play_minutes INT NULL,
        game_entitlements JSON NULL,
        status ENUM('active', 'voided') NOT NULL DEFAULT 'active',
        created_by CHAR(36) NOT NULL,
        voided_at DATETIME NULL,
        voided_by CHAR(36) NULL,
        void_reason VARCHAR(300) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_parties_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_parties_location FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_parties_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE SET NULL ON UPDATE CASCADE,
        CONSTRAINT fk_parties_package FOREIGN KEY (package_id) REFERENCES packages(id) ON DELETE SET NULL ON UPDATE CASCADE,
        CONSTRAINT fk_parties_customer_package FOREIGN KEY (customer_package_id) REFERENCES customer_packages(id) ON DELETE SET NULL ON UPDATE CASCADE,
        CONSTRAINT fk_parties_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_parties_voided_by FOREIGN KEY (voided_by) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE,
        INDEX idx_parties_tenant_location_created (tenant_id, location_id, created_at),
        INDEX idx_parties_booking (booking_id)
      );
    `);

    await queryInterface.sequelize.query(`
      ALTER TABLE cards
      ADD COLUMN party_id CHAR(36) NULL AFTER customer_package_id,
      ADD CONSTRAINT fk_cards_party FOREIGN KEY (party_id) REFERENCES parties(id) ON DELETE SET NULL ON UPDATE CASCADE;
    `);
    await queryInterface.sequelize.query(`
      CREATE INDEX idx_cards_party ON cards (party_id);
    `);

    await queryInterface.sequelize.query(`
      ALTER TABLE party_card_assignments
      ADD COLUMN party_id CHAR(36) NULL AFTER card_id,
      ADD CONSTRAINT fk_pca_party FOREIGN KEY (party_id) REFERENCES parties(id) ON DELETE SET NULL ON UPDATE CASCADE;
    `);
    await queryInterface.sequelize.query(`
      CREATE INDEX idx_pca_party ON party_card_assignments (party_id);
    `);
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE party_card_assignments
      DROP FOREIGN KEY fk_pca_party,
      DROP COLUMN party_id;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE cards
      DROP FOREIGN KEY fk_cards_party,
      DROP COLUMN party_id;
    `);
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS parties;`);
  },
};