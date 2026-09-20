// HOUSE STYLE: raw SQL via queryInterface.sequelize.query(), matching
// every other migration in this project (snake_case columns, named FK
// constraints, CHAR(36) for UUID primary/foreign keys).
//
// A permanent, append-only log of every Party Card assignment - one
// row per issue AND one row per reset-for-new-party. The live cards
// table's own party_label gets overwritten on reuse and wiped on
// decommission (see card.service.ts's issueGameCard/resetPartyCard/
// decommissionGameCard) - this table exists specifically so "how many
// cards were made for Sharma's birthday" stays answerable forever,
// even after that same physical card gets reused for a completely
// different party tomorrow or is later decommissioned.
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS party_card_assignments (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        card_id CHAR(36) NOT NULL,
        rfid_uid VARCHAR(100) NOT NULL,
        party_label VARCHAR(200) NULL,
        location_id CHAR(36) NOT NULL,
        assigned_by CHAR(36) NULL,
        expires_at TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_party_assignments_tenant
          FOREIGN KEY (tenant_id) REFERENCES tenants(id)
          ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_party_assignments_card
          FOREIGN KEY (card_id) REFERENCES cards(id)
          ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_party_assignments_location
          FOREIGN KEY (location_id) REFERENCES locations(id)
          ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_party_assignments_user
          FOREIGN KEY (assigned_by) REFERENCES users(id)
          ON DELETE SET NULL ON UPDATE CASCADE,
        INDEX idx_party_assignments_label (tenant_id, party_label),
        INDEX idx_party_assignments_created (tenant_id, created_at)
      );
    `);
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      `DROP TABLE IF EXISTS party_card_assignments;`,
    );
  },
};
