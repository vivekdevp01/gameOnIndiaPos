// src/db/migrations/20261013060000-card-categories-per-location.ts
//
// FIXED - card_categories (created two days ago by
// 20261011191844-create-card-categories.ts) was tenant-wide: ONE
// category row shared across every branch under a tenant. A
// superadmin creating "VIP" while working on Jalandhar saw it appear
// in Amritsar's dropdown too (0 stock there, but listed as an
// "available option"), because createCategory bulk-seeded a 0-stock
// row at EVERY location for that single shared category id. There was
// no way for one branch to have its own category list independent of
// another.
//
// This migration makes card_categories genuinely per-location: each
// row now belongs to exactly ONE location (location_id, NOT NULL),
// so Jalandhar and Amritsar can each build their own completely
// independent set of categories (own names, own recharge ranges, own
// fallback order) - a superadmin still does the creating (see
// cardCategory.service.ts's assertTenantAdmin, unchanged), but now
// picks WHICH branch each category belongs to at creation time.
//
// Confirmed with the project owner that card_categories/
// card_category_stock currently hold only test data (the feature is
// 2 days old, nothing live depends on it yet) - so this is a clean
// reset rather than a data-preserving split/clone migration: existing
// test categories are wiped and every location gets a fresh
// "Standard" category of its own (same zero-config bootstrap the
// original migration gave each TENANT, now given to each LOCATION
// instead). cards.category_id / packages.default_category_id are
// nulled first (both nullable, both ON DELETE SET NULL per the
// original migration) so the wipe never violates an FK - no actual
// card or package row is deleted, only their category link resets to
// "uncategorized" until re-assigned under the new per-location model.
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // 1. Clear the only two FK references INTO card_categories so the
    //    reset below never hits a foreign-key violation. Test data
    //    only (confirmed) - no real card/package is deleted, just its
    //    category pointer.
    await queryInterface.sequelize.query(
      `UPDATE cards SET category_id = NULL WHERE category_id IS NOT NULL;`,
    );
    await queryInterface.sequelize.query(
      `UPDATE packages SET default_category_id = NULL WHERE default_category_id IS NOT NULL;`,
    );

    // 2. Wipe the old tenant-wide test rows.
    await queryInterface.sequelize.query(`DELETE FROM card_category_stock;`);
    await queryInterface.sequelize.query(`DELETE FROM card_categories;`);

    // 3. card_categories becomes genuinely per-location.
    await queryInterface.sequelize.query(`
      ALTER TABLE card_categories
      ADD COLUMN location_id CHAR(36) NOT NULL AFTER tenant_id,
      ADD CONSTRAINT fk_card_categories_location FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE RESTRICT ON UPDATE CASCADE,
      ADD INDEX idx_card_categories_location (location_id),
      ADD UNIQUE INDEX uniq_card_categories_location_name (location_id, name);
    `);

    // 4. Re-seed "Standard" per LOCATION (was per tenant before) - a
    //    single-card-type branch keeps its zero-dropdown experience,
    //    unchanged; a branch that wants Bronze/Silver/Gold instead
    //    adds those itself and can deactivate "Standard".
    await queryInterface.sequelize.query(`
      INSERT INTO card_categories (id, tenant_id, location_id, name, recharge_min, recharge_max, fallback_priority, is_active, created_at, updated_at)
      SELECT UUID(), l.tenant_id, l.id, 'Standard', NULL, NULL, NULL, true, NOW(), NOW() FROM locations l;
    `);

    // 5. One matching 0-stock row per new per-location "Standard"
    //    category - same bootstrap purpose as before (setStock/
    //    adjustStock always have a row to act on).
    await queryInterface.sequelize.query(`
      INSERT INTO card_category_stock (id, tenant_id, location_id, category_id, stock_qty, created_at, updated_at)
      SELECT UUID(), cc.tenant_id, cc.location_id, cc.id, 0, NOW(), NOW()
      FROM card_categories cc WHERE cc.name = 'Standard';
    `);
  },

  down: async (queryInterface: QueryInterface) => {
    // Best-effort reverse: test data only, so this drops back to the
    // tenant-wide shape without trying to re-merge per-location rows.
    await queryInterface.sequelize.query(`DELETE FROM card_category_stock;`);
    await queryInterface.sequelize.query(`DELETE FROM card_categories;`);
    await queryInterface.sequelize.query(`
      ALTER TABLE card_categories
      DROP INDEX uniq_card_categories_location_name,
      DROP INDEX idx_card_categories_location,
      DROP FOREIGN KEY fk_card_categories_location,
      DROP COLUMN location_id;
    `);
    await queryInterface.sequelize.query(`
      INSERT INTO card_categories (id, tenant_id, name, recharge_min, recharge_max, fallback_priority, is_active, created_at, updated_at)
      SELECT UUID(), id, 'Standard', NULL, NULL, NULL, true, NOW(), NOW() FROM tenants;
    `);
    await queryInterface.sequelize.query(`
      INSERT INTO card_category_stock (id, tenant_id, location_id, category_id, stock_qty, created_at, updated_at)
      SELECT UUID(), l.tenant_id, l.id, cc.id, 0, NOW(), NOW()
      FROM locations l
      JOIN card_categories cc ON cc.tenant_id = l.tenant_id AND cc.name = 'Standard';
    `);
  },
};
