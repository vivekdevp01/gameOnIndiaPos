import { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.sequelize.query(`
    ALTER TABLE payment_orders
      ADD COLUMN package_id CHAR(36) NULL AFTER card_id,
      ADD CONSTRAINT fk_payment_orders_package
        FOREIGN KEY (package_id) REFERENCES packages(id)
        ON DELETE SET NULL;
  `);
}

export async function down(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.sequelize.query(`
    ALTER TABLE payment_orders
      DROP FOREIGN KEY fk_payment_orders_package,
      DROP COLUMN package_id;
  `);
}
