import { QueryInterface } from "sequelize";

/**
 * Two additive columns on tenants:
 *
 *  gst_in_payment_report  TINYINT(1) NOT NULL DEFAULT 0
 *  gst_report_lines       JSON NULL   (null = recharges, online, party, card fees)
 *
 * DEFAULT 0 = the Payment Report looks exactly as it does today. The super
 * admin can switch the CGST / SGST split on in Settings > Tax & Support Details.
 *
 * Safe to run twice. RUN THIS BEFORE DEPLOYING the new backend code.
 */
export default {
  async up(queryInterface: QueryInterface) {
    const t = (await queryInterface.describeTable("tenants")) as Record<
      string,
      unknown
    >;
    if (!t.gst_in_payment_report) {
      await queryInterface.sequelize.query(
        `ALTER TABLE tenants ADD COLUMN gst_in_payment_report TINYINT(1) NOT NULL DEFAULT 0`,
      );
    }
    if (!t.gst_report_lines) {
      await queryInterface.sequelize.query(
        `ALTER TABLE tenants ADD COLUMN gst_report_lines JSON NULL`,
      );
    }
  },
  async down(queryInterface: QueryInterface) {
    const t = (await queryInterface.describeTable("tenants")) as Record<
      string,
      unknown
    >;
    if (t.gst_report_lines) {
      await queryInterface.sequelize.query(
        `ALTER TABLE tenants DROP COLUMN gst_report_lines`,
      );
    }
    if (t.gst_in_payment_report) {
      await queryInterface.sequelize.query(
        `ALTER TABLE tenants DROP COLUMN gst_in_payment_report`,
      );
    }
  },
};
