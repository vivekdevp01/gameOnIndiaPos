// migrations/20260824000000-add-card-recycle-reason.ts
//
// Adds one new value to card_reset_logs.reason: "card_recycled_after_reissue".
// The three existing reasons (customer_relocated, card_abandoned,
// customer_lost_card_permanently) all describe the customer relationship
// itself being over, which is why resetCard's existing behavior also
// soft-deletes the customer alongside the card - correct for those cases.
// This new reason is for a genuinely different situation: the customer
// already got a replacement card via reissueCard and is still active -
// only the old, now-dead physical card is being wiped so it can be
// reused for someone new. Reusing the existing table rather than adding
// a whole second one, since the shape of what's being logged (which
// card, whose it was, who did it, why, balance at the time) is
// identical either way.
import { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`
    ALTER TABLE card_reset_logs
    MODIFY COLUMN reason ENUM(
      'customer_relocated',
      'card_abandoned',
      'customer_lost_card_permanently',
      'card_recycled_after_reissue',
      'other'
    ) NOT NULL;
  `);
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`
    ALTER TABLE card_reset_logs
    MODIFY COLUMN reason ENUM(
      'customer_relocated',
      'card_abandoned',
      'customer_lost_card_permanently',
      'other'
    ) NOT NULL;
  `);
}