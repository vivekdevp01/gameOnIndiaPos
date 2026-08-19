// migrations/20260819010000-add-marketing-fields-to-locations.ts
import { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`
    ALTER TABLE locations
    ADD COLUMN image_url VARCHAR(500) NULL,
    ADD COLUMN latitude DECIMAL(10,7) NULL,
    ADD COLUMN longitude DECIMAL(10,7) NULL,
    ADD COLUMN marketing_status ENUM('open', 'coming_soon') NOT NULL DEFAULT 'open',
    ADD COLUMN opening_date DATE NULL;
  `);
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`
    ALTER TABLE locations
    DROP COLUMN image_url,
    DROP COLUMN latitude,
    DROP COLUMN longitude,
    DROP COLUMN marketing_status,
    DROP COLUMN opening_date;
  `);
}
