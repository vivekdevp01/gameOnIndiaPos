import { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  // locationId nullable on purpose - null means "visible at every
  // branch," a specific id means "this branch only." A superadmin
  // can post either kind; a location_admin can only ever post to
  // their own branch (enforced in the service, not here).
  await queryInterface.sequelize.query(`
    CREATE TABLE announcements (
      id CHAR(36) NOT NULL PRIMARY KEY,
      tenant_id CHAR(36) NOT NULL,
      location_id CHAR(36) NULL,
      title VARCHAR(150) NOT NULL,
      body TEXT NOT NULL,
      type ENUM('new_store', 'event', 'offer') NOT NULL DEFAULT 'offer',
      image_url VARCHAR(500) NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      published_at DATETIME NOT NULL,
      created_by CHAR(36) NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_announcements_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
      CONSTRAINT fk_announcements_location FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE RESTRICT,
      CONSTRAINT fk_announcements_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
      INDEX idx_announcements_tenant_active (tenant_id, is_active, published_at)
    );
  `);
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`DROP TABLE IF EXISTS announcements;`);
}
