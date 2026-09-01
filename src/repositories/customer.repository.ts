// // import Customer from "../db/models/customer";
// // import Card from "../db/models/card";
// // import TenantScopedRepository from "./tenant.scoped.repository";
// // import { Op } from "sequelize";

// // class CustomerRepository extends TenantScopedRepository<Customer> {
// //   constructor() {
// //     super(Customer);
// //   }

// //   async findByPhoneForTenant(tenantId: string, phone: string) {
// //     return this.findOneForTenant(tenantId, { phone } as any);
// //   }

// //   // Powers the cashier's "search by name or phone" lookup - partial
// //   // match on either field, scoped to the tenant as always.
// //   async searchForTenant(tenantId: string, query: string) {
// //     return this.findAllForTenant(tenantId, {
// //       where: {
// //         [Op.or]: [
// //           { name: { [Op.like]: `%${query}%` } },
// //           { phone: { [Op.like]: `%${query}%` } },
// //         ],
// //       } as any,
// //       include: [{ model: Card }],
// //       limit: 20,
// //     });
// //   }
// // }

// // export default new CustomerRepository();

// import Customer from "../db/models/customer";
// import Card from "../db/models/card";
// import TenantScopedRepository from "./tenant.scoped.repository";
// import { Op } from "sequelize";

// class CustomerRepository extends TenantScopedRepository<Customer> {
//   constructor() {
//     super(Customer);
//   }

//   // Kept for anywhere that genuinely wants "the" customer on a phone
//   // (e.g. an exact single-match convenience). Now that duplicate
//   // phones are allowed tenant-wide, this returns whichever matching
//   // row comes back first from the DB - NOT necessarily the most
//   // relevant one. Prefer findAllByPhoneForTenant below for anything
//   // user-facing (login, cashier lookup) where multiple profiles under
//   // one number is the expected, supported case.
//   async findByPhoneForTenant(tenantId: string, phone: string) {
//     return this.findOneForTenant(tenantId, { phone } as any);
//   }

//   // NEW - the real fix for shared-number households. Returns every
//   // customer profile registered under this phone at this tenant (a
//   // parent registering multiple kids on their own number), each with
//   // their card(s) included so a picker UI has everything it needs in
//   // one call.
//   async findAllByPhoneForTenant(tenantId: string, phone: string) {
//     return this.findAllForTenant(tenantId, {
//       where: { phone } as any,
//       include: [{ model: Card }],
//       order: [["createdAt", "ASC"]],
//     });
//   }

//   // Powers the cashier's "search by name or phone" lookup - partial
//   // match on either field, scoped to the tenant as always.
//   async searchForTenant(tenantId: string, query: string) {
//     return this.findAllForTenant(tenantId, {
//       where: {
//         [Op.or]: [
//           { name: { [Op.like]: `%${query}%` } },
//           { phone: { [Op.like]: `%${query}%` } },
//         ],
//       } as any,
//       include: [{ model: Card }],
//       limit: 20,
//     });
//   }
// }

// export default new CustomerRepository();

import Customer from "../db/models/customer";
import Card from "../db/models/card";
import TenantScopedRepository from "./tenant.scoped.repository";
import { Op } from "sequelize";

class CustomerRepository extends TenantScopedRepository<Customer> {
  constructor() {
    super(Customer);
  }

  // Kept for anywhere that genuinely wants "the" customer on a phone
  // (e.g. an exact single-match convenience). Now that duplicate
  // phones are allowed tenant-wide, this returns whichever matching
  // row comes back first from the DB - NOT necessarily the most
  // relevant one. Prefer findAllByPhoneForTenant below for anything
  // user-facing (login, cashier lookup) where multiple profiles under
  // one number is the expected, supported case.
  async findByPhoneForTenant(tenantId: string, phone: string) {
    return this.findOneForTenant(tenantId, { phone } as any);
  }

  // NEW - the real fix for shared-number households. Returns every
  // customer profile registered under this phone at this tenant (a
  // parent registering multiple kids on their own number), each with
  // their card(s) included so a picker UI has everything it needs in
  // one call.
  //
  // FIXED - distinct:true added. Card is a hasMany on Customer, so
  // without this a customer with two cards (e.g. active + a lost one
  // from a reissue) could come back as two separate array entries
  // here, both wrapping the same customer - the same bug class fixed
  // in listCustomers().
  async findAllByPhoneForTenant(tenantId: string, phone: string) {
    return this.findAllForTenant(tenantId, {
      where: { phone } as any,
      include: [{ model: Card }],
      order: [["createdAt", "ASC"]],
      distinct: true,
    } as any);
  }

  // Powers the cashier's "search by name or phone" lookup - partial
  // match on either field, scoped to the tenant as always.
  //
  // FIXED - same distinct:true fix, same reason. limit:20 here made
  // this look safer than it was - Sequelize's automatic subquery
  // handling for a limited hasMany-include query isn't guaranteed
  // across versions/configs, so this stays explicit rather than
  // relying on it.
  async searchForTenant(tenantId: string, query: string) {
    return this.findAllForTenant(tenantId, {
      where: {
        [Op.or]: [
          { name: { [Op.like]: `%${query}%` } },
          { phone: { [Op.like]: `%${query}%` } },
        ],
      } as any,
      include: [{ model: Card }],
      limit: 20,
      distinct: true,
    } as any);
  }
}

export default new CustomerRepository();
