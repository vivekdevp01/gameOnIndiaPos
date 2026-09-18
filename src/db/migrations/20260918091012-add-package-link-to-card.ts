// Links a party card to the actual package sale (customer_packages
// row) it was issued for. Nullable - only ever set for party cards.
// Multiple cards can share the same customer_package_id (one birthday
// package with 10 kids = 10 cards, all pointing at the same sale),
// which is what makes "how many cards were given out for this
// package" a simple COUNT query instead of anything more elaborate.
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE cards
      ADD COLUMN customer_package_id CHAR(36) NULL;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE cards
      ADD CONSTRAINT fk_cards_customer_package
        FOREIGN KEY (customer_package_id) REFERENCES customer_packages(id)
        ON DELETE SET NULL ON UPDATE CASCADE;
    `);
    await queryInterface.sequelize.query(`
      CREATE INDEX idx_cards_customer_package ON cards (customer_package_id);
    `);
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE cards DROP FOREIGN KEY fk_cards_customer_package;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE cards DROP COLUMN customer_package_id;
    `);
  },
};
