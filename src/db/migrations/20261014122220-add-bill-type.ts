import { QueryInterface } from "sequelize";

// NEW - lets an uploaded bill be tagged as a GST bill or a Non-GST
// bill (e.g. tiles purchase with a proper GST invoice vs. a local
// vendor's kaccha bill). Nullable, same reasoning as every other
// additive column in this project: every existing expense stays NULL
// after this runs - nothing already working changes. NULL also covers
// the genuinely-no-bill case (chai/tea, no receipt uploaded at all) -
// the service layer (expense.service.ts) is what actually enforces
// that bill_type only ever gets set when receipt_url is also set, so
// the DB itself doesn't need a CHECK constraint for that.
export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE expenses
      ADD COLUMN bill_type ENUM('gst','non_gst') NULL AFTER receipt_url;
    `);
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE expenses
      DROP COLUMN bill_type;
    `);
  },
};
