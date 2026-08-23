// migrations/20260823020000-bookings-guest-and-nullable-customer.ts
//
// Two independent changes bundled in one migration since they land
// together: customer_id becomes nullable (a booking no longer HAS to
// trace to a saved Customer record), and guest_name/guest_phone are
// added for the walk-in/one-off case - someone booked in purely for
// this event, never registered with a card, never searchable again.
// The existing bookings table already has live rows, so this is an
// ALTER, not a rewrite of the original CREATE TABLE migration.
import { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`
    ALTER TABLE bookings
    DROP FOREIGN KEY fk_bookings_customer;
  `);
  await queryInterface.sequelize.query(`
    ALTER TABLE bookings
    MODIFY COLUMN customer_id CHAR(36) NULL,
    ADD COLUMN guest_name VARCHAR(150) NULL,
    ADD COLUMN guest_phone VARCHAR(20) NULL;
  `);
  await queryInterface.sequelize.query(`
    ALTER TABLE bookings
    ADD CONSTRAINT fk_bookings_customer
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT;
  `);
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`
    ALTER TABLE bookings
    DROP FOREIGN KEY fk_bookings_customer;
  `);
  await queryInterface.sequelize.query(`
    ALTER TABLE bookings
    DROP COLUMN guest_name,
    DROP COLUMN guest_phone,
    MODIFY COLUMN customer_id CHAR(36) NOT NULL;
  `);
  await queryInterface.sequelize.query(`
    ALTER TABLE bookings
    ADD CONSTRAINT fk_bookings_customer
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT;
  `);
}