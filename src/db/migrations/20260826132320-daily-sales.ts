// migrations/20260826030000-create-direct-sales.ts
//
// Direct Sale = paying real money for something instead of the usual
// path - a prize item sold for cash instead of tickets (kid insists
// on a toy they don't have enough tickets for), or a plain inventory
// item sold outright (water bottles, snacks) that was never part of
// the prize/redemption system at all. Deliberately NOT tied to a
// card balance - this is cash/card/UPI changing hands directly, same
// as a booking payment, not a wallet deduction. customer_id is
// nullable on purpose: a walk-up sale might have no tapped card at
// all.
//
// FIXED - originally used queryInterface.createTable() with
// Sequelize's DataTypes.UUID builder. That generates a column type
// MySQL considered incompatible with the existing CHAR(36) id
// columns on tenants/locations/etc, causing every foreign key here
// to fail at deploy time ("...are incompatible"). Raw SQL with
// explicit CHAR(36) matches every other migration in this codebase
// and is what actually works against the real schema.
import { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`
    CREATE TABLE direct_sales (
      id CHAR(36) NOT NULL PRIMARY KEY,
      tenant_id CHAR(36) NOT NULL,
      location_id CHAR(36) NOT NULL,
      customer_id CHAR(36) NULL,
      total_amount DECIMAL(10, 2) NOT NULL,
      payment_mode ENUM('CASH', 'CARD', 'UPI', 'MIXED') NOT NULL,
      cashier_id CHAR(36) NOT NULL,
      receipt_number VARCHAR(20) NULL,
      notes TEXT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_direct_sales_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id),
      CONSTRAINT fk_direct_sales_location FOREIGN KEY (location_id) REFERENCES locations(id),
      CONSTRAINT fk_direct_sales_customer FOREIGN KEY (customer_id) REFERENCES customers(id),
      CONSTRAINT fk_direct_sales_cashier FOREIGN KEY (cashier_id) REFERENCES users(id)
    );
  `);

  await queryInterface.sequelize.query(`
    CREATE TABLE direct_sale_items (
      id CHAR(36) NOT NULL PRIMARY KEY,
      direct_sale_id CHAR(36) NOT NULL,
      prize_id CHAR(36) NULL,
      inventory_item_id CHAR(36) NULL,
      item_name VARCHAR(200) NOT NULL,
      qty INT NOT NULL,
      unit_price DECIMAL(10, 2) NOT NULL,
      line_total DECIMAL(10, 2) NOT NULL,
      CONSTRAINT fk_direct_sale_items_sale FOREIGN KEY (direct_sale_id) REFERENCES direct_sales(id),
      CONSTRAINT fk_direct_sale_items_prize FOREIGN KEY (prize_id) REFERENCES prizes(id),
      CONSTRAINT fk_direct_sale_items_inventory FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id)
    );
  `);
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`DROP TABLE direct_sale_items;`);
  await queryInterface.sequelize.query(`DROP TABLE direct_sales;`);
}