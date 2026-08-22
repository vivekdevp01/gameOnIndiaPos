// migrations/20260822000000-add-reset-reissue-fields-to-cards.ts
import { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  // assigned_at - "when was this card last linked to its CURRENT
  // customer." Powers the reset-leak protection: a card that's been
  // reset and reused stops showing the previous owner's history the
  // moment this gets set fresh for the new owner.
  await queryInterface.sequelize.query(`
    ALTER TABLE cards
    ADD COLUMN assigned_at DATETIME NULL;
  `);

  // Backfill: treat every existing assigned card's creation time as
  // its assignment time. Without this, every current customer would
  // suddenly see zero transaction history the moment this ships -
  // which would look like a new bug, not a fix.
  await queryInterface.sequelize.query(`
    UPDATE cards SET assigned_at = created_at WHERE customer_id IS NOT NULL;
  `);

  // previous_card_id - the link that makes reissue history-continuity
  // possible. Points to the card THIS one replaced, if any.
  await queryInterface.sequelize.query(`
    ALTER TABLE cards
    ADD COLUMN previous_card_id CHAR(36) NULL,
    ADD CONSTRAINT fk_cards_previous_card
      FOREIGN KEY (previous_card_id) REFERENCES cards(id) ON DELETE SET NULL;
  `);
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`
    ALTER TABLE cards DROP FOREIGN KEY fk_cards_previous_card;
  `);
  await queryInterface.sequelize.query(`
    ALTER TABLE cards DROP COLUMN previous_card_id;
  `);
  await queryInterface.sequelize.query(`
    ALTER TABLE cards DROP COLUMN assigned_at;
  `);
}