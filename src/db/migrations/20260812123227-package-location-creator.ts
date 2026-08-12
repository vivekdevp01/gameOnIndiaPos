import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE packages
      ADD COLUMN location_id CHAR(36) NULL AFTER tenant_id,
      ADD COLUMN created_by CHAR(36) NULL AFTER status,
      ADD CONSTRAINT fk_packages_location
        FOREIGN KEY (location_id) REFERENCES locations(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
      ADD CONSTRAINT fk_packages_creator
        FOREIGN KEY (created_by) REFERENCES users(id)
        ON DELETE SET NULL ON UPDATE CASCADE,
      ADD INDEX idx_packages_location (tenant_id, location_id, status);
    `);
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE packages
      DROP FOREIGN KEY fk_packages_location,
      DROP FOREIGN KEY fk_packages_creator,
      DROP INDEX idx_packages_location,
      DROP COLUMN location_id,
      DROP COLUMN created_by;
    `);
  },
};