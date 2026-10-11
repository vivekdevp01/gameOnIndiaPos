// src/db/migrations/20261012010000-create-card-categories.ts
//
// Flexible, per-tenant card categories (Bronze/Silver/Gold/VIP, or
// just one "Standard" category for a single-card-type store) with
// their own physical stock, independent of the old
// inventory_items.is_card_stock single generic pool.
//
//   1. card_categories - the category list itself. Dynamic, not a
//      hardcoded enum - a tenant adds/renames/deactivates rows from
//      their own admin panel, no deploy needed. recharge_min/max is
//      the optional auto-assign-by-amount range; fallback_priority is
//      an ordered JSON array of category ids to try when this
//      category's own stock runs out (e.g. Gold -> [Silver, Bronze]).
//   2. card_category_stock - the REAL physical count, one row per
//      (tenant, location, category). This is the only place a stock
//      number is actually stored - how many of a category have been
//      ISSUED is deliberately never stored here, it's always derived
//      live from cards.category_id + cards.status at query time, so
//      it can never drift out of sync the way the old
//      inventory_items single pool's bugs did (see cardService's
//      resetCard/reissueCard fixes in this same phase).
//   3. cards.category_id - which category a given physical card is
//      (fixed forever at creation time, never recalculated on later
//      recharges). Nullable - every existing card gets backfilled to
//      the auto-created "Standard" category below, so nothing is left
//      in a broken state.
//   4. packages.default_category_id - optional. A fixed-price package
//      can pin its own category directly (highest priority in the
//      resolution order: Package -> Amount Range -> Manual), so a
//      store with discrete packages doesn't need amount ranges at all.
//
// Deliberately NOT migrating inventory_items.is_card_stock's current
// stockQty number into card_category_stock here - card-issuance stops
// reading is_card_stock after this phase (see cardService changes),
// and the column itself is left in place, untouched, rather than
// dropped - zero risk, nothing references it going forward. Every
// new "Standard" row starts at stock_qty 0; whoever owns this branch
// enters the real count once from the new Card Stock screen.
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      CREATE TABLE card_categories (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        name VARCHAR(100) NOT NULL,
        recharge_min DECIMAL(10,2) NULL,
        recharge_max DECIMAL(10,2) NULL,
        fallback_priority JSON NULL,
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_card_categories_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        INDEX idx_card_categories_tenant (tenant_id)
      );
    `);

    await queryInterface.sequelize.query(`
      CREATE TABLE card_category_stock (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        location_id CHAR(36) NOT NULL,
        category_id CHAR(36) NOT NULL,
        stock_qty INT NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_ccs_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_ccs_location FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_ccs_category FOREIGN KEY (category_id) REFERENCES card_categories(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        UNIQUE INDEX uniq_ccs_tenant_location_category (tenant_id, location_id, category_id)
      );
    `);

    await queryInterface.sequelize.query(`
      ALTER TABLE cards
      ADD COLUMN category_id CHAR(36) NULL AFTER party_id,
      ADD CONSTRAINT fk_cards_category FOREIGN KEY (category_id) REFERENCES card_categories(id) ON DELETE SET NULL ON UPDATE CASCADE;
    `);
    await queryInterface.sequelize.query(`
      CREATE INDEX idx_cards_category ON cards (category_id);
    `);

    await queryInterface.sequelize.query(`
      ALTER TABLE packages
      ADD COLUMN default_category_id CHAR(36) NULL AFTER highlight_tag,
      ADD CONSTRAINT fk_packages_default_category FOREIGN KEY (default_category_id) REFERENCES card_categories(id) ON DELETE SET NULL ON UPDATE CASCADE;
    `);
    await queryInterface.sequelize.query(`
      CREATE INDEX idx_packages_default_category ON packages (default_category_id);
    `);

    // Backfill - every existing tenant gets a "Standard" category so
    // a single-card-type store's experience is unchanged (no
    // dropdown, one category, auto-assigned every time). A tenant
    // that wants Bronze/Silver/Gold instead adds those themselves
    // from the admin panel and can deactivate "Standard" once they do.
    await queryInterface.sequelize.query(`
      INSERT INTO card_categories (id, tenant_id, name, recharge_min, recharge_max, fallback_priority, is_active, created_at, updated_at)
      SELECT UUID(), id, 'Standard', NULL, NULL, NULL, true, NOW(), NOW() FROM tenants;
    `);

    // One stock row per (tenant, location) under that tenant's new
    // "Standard" category, starting at 0 - see the file header for
    // why this intentionally doesn't copy the old is_card_stock
    // number across.
    await queryInterface.sequelize.query(`
      INSERT INTO card_category_stock (id, tenant_id, location_id, category_id, stock_qty, created_at, updated_at)
      SELECT UUID(), l.tenant_id, l.id, cc.id, 0, NOW(), NOW()
      FROM locations l
      JOIN card_categories cc ON cc.tenant_id = l.tenant_id AND cc.name = 'Standard';
    `);
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE packages
      DROP FOREIGN KEY fk_packages_default_category,
      DROP COLUMN default_category_id;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE cards
      DROP FOREIGN KEY fk_cards_category,
      DROP COLUMN category_id;
    `);
    await queryInterface.sequelize.query(
      `DROP TABLE IF EXISTS card_category_stock;`,
    );
    await queryInterface.sequelize.query(
      `DROP TABLE IF EXISTS card_categories;`,
    );
  },
};
