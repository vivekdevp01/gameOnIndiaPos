// HOUSE STYLE: raw SQL via queryInterface.sequelize.query().
//
// A dedicated lookup table for DownloadImg (§3.8) - the vendor
// protocol's DownloadImg request carries only "name" and "type", no
// deviceId at all (confirmed against the doc's own example URL), so
// a fast, SAFE lookup needs the filename itself to be the unique key
// - not a scan across every device's theme JSON. Filenames are
// server-generated UUIDs (see deviceTheme.service.ts), never
// vendor-supplied or user-supplied, so a collision is practically
// impossible and a filename can never leak another tenant's asset by
// guessing.
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      CREATE TABLE device_theme_assets (
        id CHAR(36) NOT NULL PRIMARY KEY,
        device_id CHAR(36) NOT NULL,
        filename VARCHAR(100) NOT NULL,
        asset_type ENUM('logo', 'background', 'ad') NOT NULL,
        cloudinary_url VARCHAR(500) NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_theme_asset_device FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE,
        CONSTRAINT uq_theme_asset_filename UNIQUE (filename)
      );
    `);
    await queryInterface.sequelize.query(`
      CREATE INDEX idx_theme_asset_device ON device_theme_assets (device_id);
    `);
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`DROP TABLE device_theme_assets;`);
  },
};
