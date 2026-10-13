import { QueryInterface } from "sequelize";

// Multi-branch audit - card_reset_logs had no record of WHICH branch a
// reset was actually performed at, only the card's own home branch
// (cards.issued_location_id). That made getCardResetHistory()
// impossible to scope correctly for a non-super-admin: a branch where
// a cross-branch card was reset had no way to see it in their own
// history, and the card's home branch saw it even if the reset never
// happened there. Nullable because every existing row predates this
// column and that history can't be reconstructed - null means
// "unknown, from before this field existed," not "head office."
export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE card_reset_logs
      ADD COLUMN location_id CHAR(36) NULL,
      ADD CONSTRAINT fk_card_reset_logs_location
        FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE RESTRICT;
    `);
    await queryInterface.sequelize.query(`
      CREATE INDEX idx_card_reset_logs_location ON card_reset_logs (location_id);
    `);
  },
  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE card_reset_logs
      DROP FOREIGN KEY fk_card_reset_logs_location,
      DROP COLUMN location_id;
    `);
  },
};
