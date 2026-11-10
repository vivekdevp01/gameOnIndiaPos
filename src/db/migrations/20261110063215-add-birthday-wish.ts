import { QueryInterface } from "sequelize";

// Birthday wish automation (WhatsApp, "party invite" message sent N days
// before a customer's birthday).
//  1) customers.marketing_opt_out - a customer who must NOT get marketing
//     messages (default 0 = may receive).
//  2) birthday_wish_settings - one row per tenant: master ON/OFF switch
//     (default OFF), how many days before the birthday to send, and how
//     recently a customer must have been active.
//  3) birthday_wish_log - one row per (customer, birthday year). The UNIQUE
//     key is what guarantees nobody is ever messaged twice for the same
//     birthday, even across server restarts or two running instances.
export default {
  async up(queryInterface: QueryInterface) {
    const [cols]: any = await queryInterface.sequelize.query(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'customers'
         AND COLUMN_NAME = 'marketing_opt_out'`,
    );
    if (!cols || cols.length === 0) {
      await queryInterface.sequelize.query(
        `ALTER TABLE customers ADD COLUMN marketing_opt_out BOOLEAN NOT NULL DEFAULT false`,
      );
    }

    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS birthday_wish_settings (
        id CHAR(36) NOT NULL,
        tenant_id CHAR(36) NOT NULL,
        enabled BOOLEAN NOT NULL DEFAULT false,
        days_before SMALLINT UNSIGNED NOT NULL DEFAULT 3,
        active_months SMALLINT UNSIGNED NOT NULL DEFAULT 12,
        updated_by CHAR(36) NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_birthday_wish_settings_tenant (tenant_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS birthday_wish_log (
        id CHAR(36) NOT NULL,
        tenant_id CHAR(36) NOT NULL,
        location_id CHAR(36) NOT NULL,
        customer_id CHAR(36) NOT NULL,
        birthday_year SMALLINT UNSIGNED NOT NULL,
        birthday_date DATE NOT NULL,
        phone VARCHAR(20) NOT NULL,
        status ENUM('sending','sent','failed','skipped') NOT NULL DEFAULT 'sending',
        attempts TINYINT UNSIGNED NOT NULL DEFAULT 1,
        trigger_type ENUM('auto','manual') NOT NULL DEFAULT 'auto',
        error VARCHAR(255) NULL,
        sent_at DATETIME NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_birthday_wish_customer_year (customer_id, birthday_year),
        KEY idx_birthday_wish_tenant (tenant_id, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(
      `DROP TABLE IF EXISTS birthday_wish_log;`,
    );
    await queryInterface.sequelize.query(
      `DROP TABLE IF EXISTS birthday_wish_settings;`,
    );
    await queryInterface.sequelize.query(
      `ALTER TABLE customers DROP COLUMN marketing_opt_out`,
    );
  },
};
