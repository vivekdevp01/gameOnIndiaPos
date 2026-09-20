// HOUSE STYLE: raw SQL via queryInterface.sequelize.query(), matching
// every other migration in this project.
//
// A party_card_assignment row is never deleted - matching how
// wallet_transactions.is_reversed already works in this codebase
// (reverseLastTransaction never deletes the original row either).
// This adds the same pattern here: a mistaken assignment (extra card
// made by a double-tap, wrong count typed in) gets marked voided
// instead of removed, so the full correction history stays auditable
// while getCardsByPartyLabel/EOD's party count naturally excludes it.
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE party_card_assignments
      ADD COLUMN is_voided BOOLEAN NOT NULL DEFAULT false;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE party_card_assignments
      ADD COLUMN voided_at TIMESTAMP NULL;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE party_card_assignments
      ADD COLUMN voided_by CHAR(36) NULL;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE party_card_assignments
      ADD COLUMN void_reason VARCHAR(300) NULL;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE party_card_assignments
      ADD CONSTRAINT fk_party_assignments_voided_by
        FOREIGN KEY (voided_by) REFERENCES users(id)
        ON DELETE SET NULL ON UPDATE CASCADE;
    `);
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE party_card_assignments
      DROP FOREIGN KEY fk_party_assignments_voided_by;
    `);
    await queryInterface.sequelize.query(
      `ALTER TABLE party_card_assignments DROP COLUMN void_reason;`,
    );
    await queryInterface.sequelize.query(
      `ALTER TABLE party_card_assignments DROP COLUMN voided_by;`,
    );
    await queryInterface.sequelize.query(
      `ALTER TABLE party_card_assignments DROP COLUMN voided_at;`,
    );
    await queryInterface.sequelize.query(
      `ALTER TABLE party_card_assignments DROP COLUMN is_voided;`,
    );
  },
};
