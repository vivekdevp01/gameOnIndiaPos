import { QueryInterface } from "sequelize";

export default {
  async up(queryInterface: QueryInterface) {
    // Defense-in-depth, not just the application-layer check in
    // customerService - a DB-level constraint is what actually
    // guarantees uniqueness under concurrent requests (two cashiers
    // submitting the same new customer's phone at the same instant).
    // Without this, the app-layer check alone has a real race window:
    // both requests can read "no existing customer" before either
    // finishes writing.
    await queryInterface.sequelize.query(`
      ALTER TABLE customers
      ADD CONSTRAINT uq_customers_tenant_phone UNIQUE (tenant_id, phone);
    `);
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE customers DROP INDEX uq_customers_tenant_phone;
    `);
  },
};