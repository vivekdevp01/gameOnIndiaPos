import { QueryInterface } from "sequelize";

/**
 * Two additive, default-OFF columns:
 *
 *  - locations.customers_private   BOOLEAN NOT NULL DEFAULT 0
 *      When ON, that branch's customers are visible ONLY to that branch's staff
 *      and the super admin, and that branch's staff see only their own customers.
 *      Every existing branch stays 0, so nothing changes until the super admin
 *      switches it on.
 *
 *  - customers.is_system_account   BOOLEAN NOT NULL DEFAULT 0
 *      Marks the one "Walk-in Sales" account a branch can have (used by Quick
 *      Sale). Excluded from wallet-liability totals and customer segments.
 *      Every existing customer stays 0.
 *
 * Safe to run twice.
 */
export default {
  async up(queryInterface: QueryInterface) {
    const loc = (await queryInterface.describeTable("locations")) as Record<
      string,
      unknown
    >;
    if (!loc.customers_private) {
      await queryInterface.sequelize.query(
        `ALTER TABLE locations ADD COLUMN customers_private TINYINT(1) NOT NULL DEFAULT 0`,
      );
    }
    const cust = (await queryInterface.describeTable("customers")) as Record<
      string,
      unknown
    >;
    if (!cust.is_system_account) {
      await queryInterface.sequelize.query(
        `ALTER TABLE customers ADD COLUMN is_system_account TINYINT(1) NOT NULL DEFAULT 0`,
      );
    }
  },

  async down(queryInterface: QueryInterface) {
    const loc = (await queryInterface.describeTable("locations")) as Record<
      string,
      unknown
    >;
    if (loc.customers_private) {
      await queryInterface.sequelize.query(
        `ALTER TABLE locations DROP COLUMN customers_private`,
      );
    }
    const cust = (await queryInterface.describeTable("customers")) as Record<
      string,
      unknown
    >;
    if (cust.is_system_account) {
      await queryInterface.sequelize.query(
        `ALTER TABLE customers DROP COLUMN is_system_account`,
      );
    }
  },
};
