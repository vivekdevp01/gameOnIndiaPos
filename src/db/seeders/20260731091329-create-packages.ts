import Tenant from "../models/tenant";
import Package from "../models/package";

export default {
  async up() {
    const tenant = await Tenant.findOne({ where: { slug: "gameon" } });
    if (!tenant) {
      throw new Error(
        'Tenant "gameon" not found - run the initial-data seeder first',
      );
    }

    await Package.bulkCreate([
      {
        tenantId: tenant.id,
        name: "Recharge 5000 + 2000 Bonus",
        type: "recharge_bonus",
        basePrice: "5000.00",
        bonusValue: "2000.00",
      },
      {
        tenantId: tenant.id,
        name: "Birthday Package 1000Rs",
        type: "birthday_party",
        basePrice: "1000.00",
        bonusValue: "0.00",
        guestCount: 10,
      },
      {
        tenantId: tenant.id,
        name: "Birthday Package 2 Hours",
        type: "birthday_party",
        basePrice: "1300.00",
        bonusValue: "0.00",
        guestCount: 15,
      },
    ] as any);
  },

  async down() {
    await Package.destroy({
      where: {
        name: [
          "Recharge 5000 + 2000 Bonus",
          "Birthday Package 1000Rs",
          "Birthday Package 2 Hours",
        ],
      },
    });
  },
};
