// // import Card from "../db/models/card";
// // import TenantScopedRepository from "./tenant.scoped.repository";
// // import { LOCK, Transaction } from "sequelize";

// // class CardRepository extends TenantScopedRepository<Card> {
// //   constructor() {
// //     super(Card);
// //   }

// //   async findByRfidForTenant(tenantId: string, rfidUid: string) {
// //     return this.findOneForTenant(tenantId, { rfidUid } as any);
// //   }

// //   async isRfidTaken(tenantId: string, rfidUid: string): Promise<boolean> {
// //     return this.existsForTenant(tenantId, { rfidUid } as any);
// //   }

// //   // Row-locked read - this is what any future wallet-debit transaction
// //   // MUST use instead of findByIdForTenant, so two simultaneous taps on
// //   // the same card can't both read the same starting balance.
// //   async findByIdForUpdate(
// //     tenantId: string,
// //     cardId: string,
// //     transaction: Transaction,
// //   ) {
// //     return this.findByIdForTenant(tenantId, cardId, {
// //       transaction,
// //       lock: LOCK.UPDATE,
// //     });
// //   }

// //   async touchLastPunch(
// //     tenantId: string,
// //     cardId: string,
// //     transaction?: Transaction,
// //   ) {
// //     return this.updateForTenant(
// //       tenantId,
// //       cardId,
// //       { lastPunchAt: new Date() } as any,
// //       { transaction },
// //     );
// //   }
// // }

// // export default new CardRepository();

// import Card from "../db/models/card";
// import TenantScopedRepository from "./tenant.scoped.repository";
// import { LOCK, Transaction } from "sequelize";

// class CardRepository extends TenantScopedRepository<Card> {
//   constructor() {
//     super(Card);
//   }

//   async findByRfidForTenant(tenantId: string, rfidUid: string) {
//     return this.findOneForTenant(tenantId, { rfidUid } as any);
//   }

//   async isRfidTaken(tenantId: string, rfidUid: string): Promise<boolean> {
//     return this.existsForTenant(tenantId, { rfidUid } as any);
//   }

//   // Row-locked read - this is what any future wallet-debit transaction
//   // MUST use instead of findByIdForTenant, so two simultaneous taps on
//   // the same card can't both read the same starting balance.
//   async findByIdForUpdate(
//     tenantId: string,
//     cardId: string,
//     transaction: Transaction,
//   ) {
//     return this.findByIdForTenant(tenantId, cardId, {
//       transaction,
//       lock: LOCK.UPDATE,
//     });
//   }

//   async touchLastPunch(
//     tenantId: string,
//     cardId: string,
//     transaction?: Transaction,
//   ) {
//     return this.updateForTenant(
//       tenantId,
//       cardId,
//       { lastPunchAt: new Date() } as any,
//       { transaction },
//     );
//   }
// }

// export default new CardRepository();

import Card from "../db/models/card";
import Customer from "../db/models/customer";
import TenantScopedRepository from "./tenant.scoped.repository";
import { Transaction } from "sequelize";

class CardRepository extends TenantScopedRepository<Card> {
  constructor() {
    super(Card);
  }

  async findByRfidForTenant(tenantId: string, rfidUid: string) {
    return this.findOneForTenant(tenantId, { rfidUid } as any);
  }

 async findByRfidForTenantWithCustomer(tenantId: string, rfidUid: string) {
  return this.findOneForTenant(
    tenantId,
    { rfidUid } as any,
    { include: [{ model: Customer }] },
  );
}
  async isRfidTaken(tenantId: string, rfidUid: string): Promise<boolean> {
    return this.existsForTenant(tenantId, { rfidUid } as any);
  }

  // Row-locked read - this is what any future wallet-debit transaction
  // MUST use instead of findByIdForTenant, so two simultaneous taps on
  // the same card can't both read the same starting balance.
  async findByIdForUpdate(
    tenantId: string,
    cardId: string,
    transaction: Transaction,
  ) {
    return this.findByIdForTenant(tenantId, cardId, {
      transaction,
      lock: Transaction.LOCK.UPDATE,
    });
  }

  async touchLastPunch(
    tenantId: string,
    cardId: string,
    transaction?: Transaction,
  ) {
    return this.updateForTenant(
      tenantId,
      cardId,
      { lastPunchAt: new Date() } as any,
      { transaction },
    );
  }
}

export default new CardRepository();
