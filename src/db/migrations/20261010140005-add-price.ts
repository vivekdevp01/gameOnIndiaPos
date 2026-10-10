// Phase 1 (Instant Scheduler + VIP pricing) - a price schedule could
// only ever change a device's regular `price`, never its `vipPrice`,
// even though many devices DO carry a separate VIP rate. This adds an
// optional `new_vip_price` column so a schedule can change the normal
// price, the VIP price, or both - nullable, so every existing row
// (which only ever touched the regular price) keeps working exactly
// as before with this column simply left NULL.
import { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`
    ALTER TABLE price_schedules
    ADD COLUMN new_vip_price DECIMAL(10,2) NULL;
  `);

  // FIXED (Phase 1) - new_price was NOT NULL, which made sense when a
  // schedule could ONLY ever change the regular price. Now that a
  // schedule can target VIP price only (leaving the regular price
  // untouched), new_price has to be nullable too - the DTO-level
  // validation (createPriceScheduleSchema) is what actually enforces
  // "at least one of newPrice/newVipPrice must be given", not the
  // column constraint.
  await queryInterface.sequelize.query(`
    ALTER TABLE price_schedules
    MODIFY COLUMN new_price DECIMAL(10,2) NULL;
  `);
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`
    ALTER TABLE price_schedules
    MODIFY COLUMN new_price DECIMAL(10,2) NOT NULL;
  `);
  await queryInterface.sequelize.query(`
    ALTER TABLE price_schedules
    DROP COLUMN new_vip_price;
  `);
}
