import { QueryInterface } from "sequelize";

// Two things in one migration since nothing's been applied yet:
//
// 1. Widens packages.type to cover every event category
//    bookings.category already uses (anniversary, corporate_event,
//    reunion, get_together) alongside birthday_party - so a "Silver
//    Jubilee" package gets a real type instead of "other". Existing
//    wallet-purpose types (recharge_bonus, punch_card, combo, vip,
//    complimentary) are untouched.
//
// 2. Adds customer-facing detail columns so a package can carry a
//    Markdown description, an image, structured inclusions/terms,
//    and per-head vs flat pricing. Every one of these is nullable or
//    defaults to today's behavior - a recharge_bonus package (or any
//    package) can be created with just name/type/price exactly like
//    before. Nothing here is required.
export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE packages
        MODIFY COLUMN type ENUM(
          'recharge_bonus',
          'birthday_party',
          'anniversary',
          'corporate_event',
          'reunion',
          'get_together',
          'punch_card',
          'combo',
          'vip',
          'complimentary',
          'other'
        ) NOT NULL,
        ADD COLUMN description TEXT NULL AFTER name,
        ADD COLUMN image_url VARCHAR(500) NULL AFTER description,
        ADD COLUMN pricing_type ENUM('flat', 'per_head') NOT NULL DEFAULT 'flat' AFTER base_price,
        ADD COLUMN min_guests INT NULL AFTER guest_count,
        ADD COLUMN max_guests INT NULL AFTER min_guests,
        ADD COLUMN inclusions JSON NULL AFTER validity_hours,
        ADD COLUMN terms JSON NULL AFTER inclusions,
        ADD COLUMN highlight_tag VARCHAR(50) NULL AFTER terms,
        ADD COLUMN display_order INT NOT NULL DEFAULT 0 AFTER highlight_tag;
    `);
  },

  async down(queryInterface: QueryInterface) {
    // Reverting the type ENUM would fail if any row already uses one
    // of the newly added event values - reassign/remove those rows
    // first if you ever actually need to roll this back.
    await queryInterface.sequelize.query(`
      ALTER TABLE packages
        DROP COLUMN description,
        DROP COLUMN image_url,
        DROP COLUMN pricing_type,
        DROP COLUMN min_guests,
        DROP COLUMN max_guests,
        DROP COLUMN inclusions,
        DROP COLUMN terms,
        DROP COLUMN highlight_tag,
        DROP COLUMN display_order,
        MODIFY COLUMN type ENUM(
          'recharge_bonus',
          'birthday_party',
          'punch_card',
          'combo',
          'vip',
          'complimentary',
          'other'
        ) NOT NULL;
    `);
  },
};