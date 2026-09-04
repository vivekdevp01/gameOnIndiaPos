import { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  // Same locationId-nullable pattern as announcements - null means
  // "shows at every branch," a specific id means one branch only.
  // display_order is a plain number staff set directly (1, 2, 3...)
  // rather than a full drag-and-drop reorder system for now - simple
  // and enough to control the sequence without extra machinery.
  await queryInterface.sequelize.query(`
    CREATE TABLE promo_slides (
      id CHAR(36) NOT NULL PRIMARY KEY,
      tenant_id CHAR(36) NOT NULL,
      location_id CHAR(36) NULL,
      title VARCHAR(150) NOT NULL,
      subtitle VARCHAR(255) NULL,
      image_url VARCHAR(500) NOT NULL,
      display_order INT NOT NULL DEFAULT 0,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      created_by CHAR(36) NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_promo_slides_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
      CONSTRAINT fk_promo_slides_location FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE RESTRICT,
      CONSTRAINT fk_promo_slides_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
      INDEX idx_promo_slides_tenant_active (tenant_id, is_active, display_order)
    );
  `);
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`DROP TABLE IF EXISTS promo_slides;`);
}
