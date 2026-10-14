import { QueryInterface } from "sequelize";

// NEW - coupons were tenant-wide only, with no way to scope one to a
// single branch (confirmed by reading coupon.router.ts - both
// tenant_super_admin and location_admin create/edit coupons through
// the exact same unscoped endpoint today). Nullable, same pattern as
// packages.location_id (20260812123227-package-location-creator.ts):
// NULL keeps meaning exactly what it means right now - "valid at
// every branch in this tenant" - and every existing coupon stays NULL
// after this migration runs, so nothing that works today changes. A
// real location_id means "valid only at that one branch".
export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE coupons
      ADD COLUMN location_id CHAR(36) NULL AFTER tenant_id,
      ADD CONSTRAINT fk_coupons_location
        FOREIGN KEY (location_id) REFERENCES locations(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
      ADD INDEX idx_coupons_location (tenant_id, location_id, status);
    `);
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE coupons
      DROP FOREIGN KEY fk_coupons_location,
      DROP INDEX idx_coupons_location,
      DROP COLUMN location_id;
    `);
  },
};
