// Deliberately GLOBAL, not per-tenant - firmware is a hardware-model
// concern (T12A/P08A), not tenant business data. Never deleted, only
// superseded: a new upload flips the old row's is_current to false
// and inserts a new current row, so history stays intact (same
// pattern as wallet_transactions.isReversed - never delete, flip a
// flag).
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      CREATE TABLE device_firmware_versions (
        id CHAR(36) NOT NULL PRIMARY KEY,
        version VARCHAR(50) NOT NULL,
        file_url VARCHAR(500) NOT NULL,
        file_size_bytes INT NOT NULL,
        is_current BOOLEAN NOT NULL DEFAULT false,
        uploaded_by CHAR(36) NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_firmware_uploaded_by FOREIGN KEY (uploaded_by) REFERENCES users(id)
      );
    `);
    await queryInterface.sequelize.query(`
      CREATE INDEX idx_firmware_is_current ON device_firmware_versions (is_current);
    `);
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      `DROP TABLE device_firmware_versions;`,
    );
  },
};
