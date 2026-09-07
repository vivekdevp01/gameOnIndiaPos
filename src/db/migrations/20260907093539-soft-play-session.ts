import { QueryInterface } from "sequelize";

// duration_minutes is a SNAPSHOT taken at check-in time, not a live
// lookup of the device's current setting - so changing the soft-play
// duration later (e.g. 60 -> 45 minutes) never retroactively changes
// a session that's already in progress, exactly the same reasoning
// package_snapshot already uses on bookings for the same class of
// problem.
//
// status is intentionally minimal (active/checked_out) - "expired"
// is deliberately NOT a stored status. Whether a session has run out
// of time is computed live from checked_in_at + duration_minutes on
// every read (see soft-play.service.ts), so there is no background
// job that can silently fail to run and leave stale data behind.
export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`
    CREATE TABLE soft_play_sessions (
      id CHAR(36) NOT NULL PRIMARY KEY,
      tenant_id CHAR(36) NOT NULL,
      location_id CHAR(36) NOT NULL,
      device_id CHAR(36) NOT NULL,
      card_id CHAR(36) NOT NULL,
      checked_in_at DATETIME NOT NULL,
      duration_minutes INT NOT NULL,
      status ENUM('active', 'checked_out') NOT NULL DEFAULT 'active',
      checked_out_at DATETIME NULL,
      checked_out_by CHAR(36) NULL COMMENT 'user id if staff manually ended it early, null if never checked out',
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_softplay_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
      CONSTRAINT fk_softplay_location FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE RESTRICT,
      CONSTRAINT fk_softplay_device FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE RESTRICT,
      CONSTRAINT fk_softplay_card FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE RESTRICT,
      CONSTRAINT fk_softplay_checked_out_by FOREIGN KEY (checked_out_by) REFERENCES users(id) ON DELETE SET NULL,
      INDEX idx_softplay_active_lookup (tenant_id, location_id, status, checked_in_at)
    );
  `);
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`DROP TABLE IF EXISTS soft_play_sessions;`);
}