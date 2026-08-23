// migrations/20260823010000-create-bookings.ts
import { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  // party_rooms - the physical spaces a booking gets assigned to.
  // Deliberately its own small table rather than overloading the
  // existing devices/inventory concepts, since a room isn't a device
  // and doesn't move between branches.
  await queryInterface.sequelize.query(`
    CREATE TABLE party_rooms (
      id CHAR(36) NOT NULL PRIMARY KEY,
      tenant_id CHAR(36) NOT NULL,
      location_id CHAR(36) NOT NULL,
      name VARCHAR(100) NOT NULL,
      capacity INT NOT NULL,
      status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_party_rooms_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
      CONSTRAINT fk_party_rooms_location FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE RESTRICT,
      INDEX idx_party_rooms_tenant_location (tenant_id, location_id)
    );
  `);

  // bookings - the core record. Every field the store manager asked
  // for is here explicitly (date, start time, duration, adult/child
  // counts, price, room, host) rather than folded into a vague
  // "slot" string or a notes blob, so none of it needs a schema
  // change later to become queryable or reportable.
  //
  // package_snapshot: a point-in-time JSON copy of the package's
  // name/guestCount/durationHours/bonusValue at the moment this
  // booking was made. Deliberately NOT just a live join to packages -
  // if that package gets renamed, repriced, or deactivated next
  // month, an old booking's confirmation must keep showing what was
  // actually promised to the customer at booking time, not whatever
  // the package looks like today. JSON rather than rigid columns so
  // it can hold whatever the package model looks like later without
  // another migration.
  //
  // host_id references employees(id), not a separate "party host"
  // table - a host is just an employee doing party duty for a few
  // hours, and the employee directory already tracks name/category/
  // branch. Inventing a second person-table would only duplicate it.
  //
  // customer_id is NOT NULL - every booking traces to a real customer
  // record, in-store or online, matching how the rest of this system
  // never has a card or package floating without an owner.
  //
  // source distinguishes an online request (from the customer app,
  // not built yet) from one a store manager typed in directly. Kept
  // from day one specifically so nothing here needs to change when
  // the app side gets built - it slots into the same table and the
  // same statuses.
  await queryInterface.sequelize.query(`
    CREATE TABLE bookings (
      id CHAR(36) NOT NULL PRIMARY KEY,
      tenant_id CHAR(36) NOT NULL,
      location_id CHAR(36) NOT NULL,
      customer_id CHAR(36) NOT NULL,
      category ENUM(
        'birthday_party',
        'anniversary',
        'corporate_event',
        'reunion',
        'get_together',
        'other'
      ) NOT NULL DEFAULT 'other',
      custom_category VARCHAR(100) NULL,
      event_date DATE NOT NULL,
      start_time TIME NOT NULL,
      duration_hours DECIMAL(4,1) NOT NULL,
      guests_adults INT NOT NULL DEFAULT 0,
      guests_children INT NOT NULL DEFAULT 0,
      package_id CHAR(36) NULL,
      package_snapshot JSON NULL,
      price DECIMAL(10,2) NOT NULL DEFAULT 0,
      room_id CHAR(36) NULL,
      host_id CHAR(36) NULL,
      status ENUM('requested', 'confirmed', 'completed', 'cancelled') NOT NULL DEFAULT 'requested',
      source ENUM('in_store', 'online') NOT NULL DEFAULT 'in_store',
      notes TEXT NULL,
      created_by_user_id CHAR(36) NULL,
      confirmed_by CHAR(36) NULL,
      confirmed_at DATETIME NULL,
      cancelled_by CHAR(36) NULL,
      cancelled_at DATETIME NULL,
      cancelled_reason TEXT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_bookings_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
      CONSTRAINT fk_bookings_location FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE RESTRICT,
      CONSTRAINT fk_bookings_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT,
      CONSTRAINT fk_bookings_package FOREIGN KEY (package_id) REFERENCES packages(id) ON DELETE SET NULL,
      CONSTRAINT fk_bookings_room FOREIGN KEY (room_id) REFERENCES party_rooms(id) ON DELETE SET NULL,
      CONSTRAINT fk_bookings_host FOREIGN KEY (host_id) REFERENCES employees(id) ON DELETE SET NULL,
      CONSTRAINT fk_bookings_created_by FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE SET NULL,
      CONSTRAINT fk_bookings_confirmed_by FOREIGN KEY (confirmed_by) REFERENCES users(id) ON DELETE SET NULL,
      CONSTRAINT fk_bookings_cancelled_by FOREIGN KEY (cancelled_by) REFERENCES users(id) ON DELETE SET NULL,
      INDEX idx_bookings_tenant_location_date (tenant_id, location_id, event_date),
      INDEX idx_bookings_status (status),
      INDEX idx_bookings_customer (customer_id)
    );
  `);

  // booking_payments - a real audit trail of every deposit/payment,
  // not a single overwritable "deposit_paid" number. Total paid and
  // balance due are computed by summing these rows, so the numbers
  // shown anywhere are always reconstructable from source records -
  // the same reasoning behind every other money-audit-trail table in
  // this system (row-level locking on the sum matters here for the
  // same race-condition reason it does everywhere else money moves).
  await queryInterface.sequelize.query(`
    CREATE TABLE booking_payments (
      id CHAR(36) NOT NULL PRIMARY KEY,
      tenant_id CHAR(36) NOT NULL,
      booking_id CHAR(36) NOT NULL,
      amount DECIMAL(10,2) NOT NULL,
      tender ENUM('cash', 'card', 'upi') NOT NULL,
      notes VARCHAR(255) NULL,
      recorded_by CHAR(36) NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_booking_payments_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
      CONSTRAINT fk_booking_payments_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE RESTRICT,
      CONSTRAINT fk_booking_payments_recorded_by FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE RESTRICT,
      INDEX idx_booking_payments_booking (booking_id)
    );
  `);
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`DROP TABLE booking_payments;`);
  await queryInterface.sequelize.query(`DROP TABLE bookings;`);
  await queryInterface.sequelize.query(`DROP TABLE party_rooms;`);
}