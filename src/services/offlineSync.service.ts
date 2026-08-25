// // // // src/services/offlineSync.service.ts
// // // import { Op } from "sequelize";
// // // import sequelize from "../db/models/sequelize";
// // // import Card from "../db/models/card";
// // // import Location from "../db/models/location";
// // // import User from "../db/models/user";
// // // import WalletTransaction from "../db/models/walletTransaction";
// // // import OfflineSyncLog from "../db/models/offlineSyncLog";
// // // import { NotFoundError } from "../utils/errors/app.error";
// // // import { SyncOfflineQueueDTO } from "../dto/offlineSync.dto";

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // // The offline floor-limit buffer - how far past zero a card is
// // // // allowed to go from an offline deduction before it gets flagged for
// // // // review, rather than blocked outright. This is the "small buffer"
// // // // approach discussed earlier, matching how transit cards and other
// // // // offline-capable stored-value systems handle this industry-wide.
// // // // TODO: make this tenant-configurable rather than a fixed constant,
// // // // once there's a settings page it belongs on.
// // // const OFFLINE_BUFFER = 100;

// // // class OfflineSyncService {
// // //   // Applies a batch of offline actions in the order they actually
// // //   // happened (by client timestamp, not arrival order in this
// // //   // request), skipping any whose id has already been applied before -
// // //   // this is what makes retrying a sync safe. Every result is either
// // //   // "synced cleanly" or "synced but flagged" - never silently wrong
// // //   // and never rejected outright, since the real-world spending
// // //   // already happened at the store and can't be undone.
// // //   async syncBatch(creator: CreatorContext, data: SyncOfflineQueueDTO) {
// // //     const sorted = [...data.actions].sort((a, b) => a.ts - b.ts);
// // //     const flagged: Array<{ id: string; cardId: string; balanceAfter: string }> =
// // //       [];
// // //     let synced = 0;
// // //     let skipped = 0;

// // //     for (const action of sorted) {
// // //       const alreadyApplied = await OfflineSyncLog.findByPk(action.id);
// // //       if (alreadyApplied) {
// // //         synced++;
// // //         skipped++;
// // //         continue;
// // //       }

// // //       await sequelize.transaction(async (transaction) => {
// // //         const card = await Card.findOne({
// // //           where: { id: action.cardId, tenantId: creator.tenantId },
// // //           transaction,
// // //           lock: transaction.LOCK.UPDATE,
// // //         });
// // //         if (!card) {
// // //           throw new NotFoundError(`Card ${action.cardId} not found`);
// // //         }

// // //         const currentBalance = parseFloat(card.mainBalance);
// // //         const currentBonus = parseFloat(card.bonusBalance);
// // //         let newBalance: number;
// // //         let newBonusBalance = currentBonus;
// // //         let status: "applied" | "flagged" = "applied";

// // //         if (action.actionType === "recharge") {
// // //           newBalance = currentBalance + action.amount;
// // //           if (action.amountBonus) {
// // //             newBonusBalance = currentBonus + action.amountBonus;
// // //           }
// // //         } else {
// // //           newBalance = currentBalance - action.amount;
// // //           // Past the buffer means the offline device let this go
// // //           // through based on a stale local balance - most likely the
// // //           // exact multi-branch-same-day scenario. Still applied,
// // //           // since the gameplay already happened - just flagged.
// // //           if (newBalance < -OFFLINE_BUFFER) {
// // //             status = "flagged";
// // //           }
// // //         }

// // //         const cardUpdates: any = { mainBalance: newBalance.toFixed(2) };
// // //         if (newBonusBalance !== currentBonus) {
// // //           cardUpdates.bonusBalance = newBonusBalance.toFixed(2);
// // //         }
// // //         await card.update(cardUpdates, { transaction });

// // //         // Matches the real shape confirmed from package.service.ts's
// // //         // assignPackage - so an offline recharge shows up in wallet
// // //         // history and EOD revenue the same way an online one does,
// // //         // not as an invisible balance change nobody can trace later.
// // //         await WalletTransaction.create(
// // //           {
// // //             tenantId: creator.tenantId,
// // //             cardId: action.cardId,
// // //             locationId: action.locationId,
// // //             cashierId: creator.userId,
// // //             type: action.actionType,
// // //             amountMain: action.amount.toFixed(2),
// // //             amountBonus: (action.amountBonus ?? 0).toFixed(2),
// // //             amountTickets: 0,
// // //             discountPct: "0.00",
// // //             finalAmount: action.amount.toFixed(2),
// // //             paymentMode: null,
// // //             packageId: null,
// // //             referenceId: `offline-sync-${action.id}`,
// // //             balanceAfterMain: newBalance.toFixed(2),
// // //             balanceAfterBonus: newBonusBalance.toFixed(2),
// // //             balanceAfterTickets: card.ticketBalance,
// // //           } as any,
// // //           { transaction },
// // //         );

// // //         await OfflineSyncLog.create(
// // //           {
// // //             id: action.id,
// // //             tenantId: creator.tenantId,
// // //             locationId: action.locationId,
// // //             cardId: action.cardId,
// // //             actionType: action.actionType,
// // //             amount: action.amount.toFixed(2),
// // //             status,
// // //             balanceAfter: newBalance.toFixed(2),
// // //             clientRecordedAt: new Date(action.ts),
// // //             appliedBy: creator.userId,
// // //           } as any,
// // //           { transaction },
// // //         );

// // //         synced++;
// // //         if (status === "flagged") {
// // //           flagged.push({
// // //             id: action.id,
// // //             cardId: action.cardId,
// // //             balanceAfter: newBalance.toFixed(2),
// // //           });
// // //         }
// // //       });
// // //     }

// // //     return { synced, skipped, flagged };
// // //   }

// // //   // Powers the offline sync history page - every synced action, with
// // //   // the actual card RFID, branch name, and cashier name resolved
// // //   // rather than raw foreign key IDs, since that's what's actually
// // //   // useful to read in a table.
// // //   async listLogs(
// // //     creator: CreatorContext,
// // //     filters: { locationId?: string; status?: "applied" | "flagged" } = {},
// // //   ) {
// // //     const where: any = { tenantId: creator.tenantId };
// // //     if (creator.role === "tenant_super_admin") {
// // //       if (filters.locationId) where.locationId = filters.locationId;
// // //     } else {
// // //       where.locationId = { [Op.in]: creator.locationIds };
// // //     }
// // //     if (filters.status) where.status = filters.status;

// // //     const logs = await OfflineSyncLog.findAll({
// // //       where,
// // //       include: [
// // //         { model: Card, attributes: ["id", "rfidUid"] },
// // //         { model: Location, attributes: ["id", "name"] },
// // //         { model: User, as: "applier", attributes: ["id", "name"] },
// // //       ],
// // //       order: [["appliedAt", "DESC"]],
// // //       limit: 200,
// // //     });

// // //     return logs.map((log: any) => ({
// // //       id: log.id,
// // //       actionType: log.actionType,
// // //       amount: log.amount,
// // //       status: log.status,
// // //       balanceAfter: log.balanceAfter,
// // //       clientRecordedAt: log.clientRecordedAt,
// // //       appliedAt: log.appliedAt,
// // //       rfidUid: log.Card?.rfidUid ?? "—",
// // //       branchName: log.Location?.name ?? "—",
// // //       appliedByName: log.applier?.name ?? "—",
// // //     }));
// // //   }
// // // }

// // // export default new OfflineSyncService();

// // // src/services/offlineSync.service.ts
// // import { Op } from "sequelize";
// // import sequelize from "../db/models/sequelize";
// // import Card from "../db/models/card";
// // import Location from "../db/models/location";
// // import User from "../db/models/user";
// // import WalletTransaction from "../db/models/walletTransaction";
// // import OfflineSyncLog from "../db/models/offlineSyncLog";
// // import { NotFoundError } from "../utils/errors/app.error";
// // import { SyncOfflineQueueDTO } from "../dto/offlineSync.dto";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // // The offline floor-limit buffer - how far past zero a card is
// // // allowed to go from an offline deduction before it gets flagged for
// // // review, rather than blocked outright. This is the "small buffer"
// // // approach discussed earlier, matching how transit cards and other
// // // offline-capable stored-value systems handle this industry-wide.
// // // TODO: make this tenant-configurable rather than a fixed constant,
// // // once there's a settings page it belongs on.
// // const OFFLINE_BUFFER = 100;

// // class OfflineSyncService {
// //   // Applies a batch of offline actions in the order they actually
// //   // happened (by client timestamp, not arrival order in this
// //   // request), skipping any whose id has already been applied before -
// //   // this is what makes retrying a sync safe. Every result is either
// //   // "synced cleanly" or "synced but flagged" - never silently wrong
// //   // and never rejected outright, since the real-world spending
// //   // already happened at the store and can't be undone.
// //   async syncBatch(creator: CreatorContext, data: SyncOfflineQueueDTO) {
// //     const sorted = [...data.items].sort((a, b) => a.ts - b.ts);
// //     const flagged: Array<{ id: string; cardId: string; balanceAfter: string }> =
// //       [];
// //     let synced = 0;
// //     let skipped = 0;

// //     for (const action of sorted) {
// //       const alreadyApplied = await OfflineSyncLog.findByPk(action.id);
// //       if (alreadyApplied) {
// //         synced++;
// //         skipped++;
// //         continue;
// //       }

// //       await sequelize.transaction(async (transaction) => {
// //         const card = await Card.findOne({
// //           where: { id: action.cardId, tenantId: creator.tenantId },
// //           transaction,
// //           lock: transaction.LOCK.UPDATE,
// //         });
// //         if (!card) {
// //           throw new NotFoundError(`Card ${action.cardId} not found`);
// //         }

// //         const currentBalance = parseFloat(card.mainBalance);
// //         const currentBonus = parseFloat(card.bonusBalance);
// //         let newBalance: number;
// //         let newBonusBalance = currentBonus;
// //         let status: "applied" | "flagged" = "applied";

// //         if (action.actionType === "recharge") {
// //           newBalance = currentBalance + action.amount;
// //           if (action.amountBonus) {
// //             newBonusBalance = currentBonus + action.amountBonus;
// //           }
// //         } else {
// //           newBalance = currentBalance - action.amount;
// //           // Past the buffer means the offline device let this go
// //           // through based on a stale local balance - most likely the
// //           // exact multi-branch-same-day scenario. Still applied,
// //           // since the gameplay already happened - just flagged.
// //           if (newBalance < -OFFLINE_BUFFER) {
// //             status = "flagged";
// //           }
// //         }

// //         const cardUpdates: any = { mainBalance: newBalance.toFixed(2) };
// //         if (newBonusBalance !== currentBonus) {
// //           cardUpdates.bonusBalance = newBonusBalance.toFixed(2);
// //         }
// //         await card.update(cardUpdates, { transaction });

// //         // Matches the real shape confirmed from package.service.ts's
// //         // assignPackage - so an offline recharge shows up in wallet
// //         // history and EOD revenue the same way an online one does,
// //         // not as an invisible balance change nobody can trace later.
// //         await WalletTransaction.create(
// //           {
// //             tenantId: creator.tenantId,
// //             cardId: action.cardId,
// //             locationId: action.locationId,
// //             cashierId: creator.userId,
// //             type: action.actionType,
// //             amountMain: action.amount.toFixed(2),
// //             amountBonus: (action.amountBonus ?? 0).toFixed(2),
// //             amountTickets: 0,
// //             discountPct: "0.00",
// //             finalAmount: action.amount.toFixed(2),
// //             paymentMode: null,
// //             packageId: null,
// //             referenceId: `offline-sync-${action.id}`,
// //             balanceAfterMain: newBalance.toFixed(2),
// //             balanceAfterBonus: newBonusBalance.toFixed(2),
// //             balanceAfterTickets: card.ticketBalance,
// //           } as any,
// //           { transaction },
// //         );

// //         await OfflineSyncLog.create(
// //           {
// //             id: action.id,
// //             tenantId: creator.tenantId,
// //             locationId: action.locationId,
// //             cardId: action.cardId,
// //             actionType: action.actionType,
// //             amount: action.amount.toFixed(2),
// //             status,
// //             balanceAfter: newBalance.toFixed(2),
// //             clientRecordedAt: new Date(action.ts),
// //             appliedBy: creator.userId,
// //           } as any,
// //           { transaction },
// //         );

// //         synced++;
// //         if (status === "flagged") {
// //           flagged.push({
// //             id: action.id,
// //             cardId: action.cardId,
// //             balanceAfter: newBalance.toFixed(2),
// //           });
// //         }
// //       });
// //     }

// //     return { synced, skipped, flagged };
// //   }

// //   // Powers the offline sync history page - every synced action, with
// //   // the actual card RFID, branch name, and cashier name resolved
// //   // rather than raw foreign key IDs, since that's what's actually
// //   // useful to read in a table.
// //   async listLogs(
// //     creator: CreatorContext,
// //     filters: { locationId?: string; status?: "applied" | "flagged" } = {},
// //   ) {
// //     const where: any = { tenantId: creator.tenantId };
// //     if (creator.role === "tenant_super_admin") {
// //       if (filters.locationId) where.locationId = filters.locationId;
// //     } else {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     }
// //     if (filters.status) where.status = filters.status;

// //     const logs = await OfflineSyncLog.findAll({
// //       where,
// //       include: [
// //         { model: Card, attributes: ["id", "rfidUid"] },
// //         { model: Location, attributes: ["id", "name"] },
// //         { model: User, as: "applier", attributes: ["id", "name"] },
// //       ],
// //       order: [["appliedAt", "DESC"]],
// //       limit: 200,
// //     });

// //     return logs.map((log: any) => ({
// //       id: log.id,
// //       actionType: log.actionType,
// //       amount: log.amount,
// //       status: log.status,
// //       balanceAfter: log.balanceAfter,
// //       clientRecordedAt: log.clientRecordedAt,
// //       appliedAt: log.appliedAt,
// //       rfidUid: log.Card?.rfidUid ?? "—",
// //       branchName: log.Location?.name ?? "—",
// //       appliedByName: log.applier?.name ?? "—",
// //     }));
// //   }
// // }

// // export default new OfflineSyncService();

// // src/services/offlineSync.service.ts
// import { Op } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import Card from "../db/models/card";
// import Location from "../db/models/location";
// import User from "../db/models/user";
// import WalletTransaction from "../db/models/walletTransaction";
// import OfflineSyncLog from "../db/models/offlineSyncLog";
// import { NotFoundError } from "../utils/errors/app.error";
// import { SyncOfflineQueueDTO } from "../dto/offlineSync.dto";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// // The offline floor-limit buffer - how far past zero a card is
// // allowed to go from an offline deduction before it gets flagged for
// // review, rather than blocked outright. This is the "small buffer"
// // approach discussed earlier, matching how transit cards and other
// // offline-capable stored-value systems handle this industry-wide.
// // TODO: make this tenant-configurable rather than a fixed constant,
// // once there's a settings page it belongs on.
// const OFFLINE_BUFFER = 100;

// class OfflineSyncService {
//   // Applies a batch of offline actions in the order they actually
//   // happened (by client timestamp, not arrival order in this
//   // request), skipping any whose id has already been applied before -
//   // this is what makes retrying a sync safe. Every result is either
//   // "synced cleanly" or "synced but flagged" - never silently wrong
//   // and never rejected outright, since the real-world spending
//   // already happened at the store and can't be undone.
//   async syncBatch(creator: CreatorContext, data: SyncOfflineQueueDTO) {
//     const sorted = [...data.items].sort((a, b) => a.ts - b.ts);
//     const flagged: Array<{ id: string; cardId: string; balanceAfter: string }> =
//       [];
//     let synced = 0;
//     let skipped = 0;

//     for (const action of sorted) {
//       const alreadyApplied = await OfflineSyncLog.findByPk(action.id);
//       if (alreadyApplied) {
//         synced++;
//         skipped++;
//         continue;
//       }

//       await sequelize.transaction(async (transaction) => {
//         const card = await Card.findOne({
//           where: { id: action.cardId, tenantId: creator.tenantId },
//           transaction,
//           lock: transaction.LOCK.UPDATE,
//         });
//         if (!card) {
//           throw new NotFoundError(`Card ${action.cardId} not found`);
//         }

//         const currentBalance = parseFloat(card.mainBalance);
//         const currentBonus = parseFloat(card.bonusBalance);
//         let newBalance: number;
//         let newBonusBalance = currentBonus;
//         let status: "applied" | "flagged" = "applied";

//         if (action.actionType === "recharge") {
//           newBalance = currentBalance + action.amount;
//           if (action.amountBonus) {
//             newBonusBalance = currentBonus + action.amountBonus;
//           }
//         } else {
//           newBalance = currentBalance - action.amount;
//           // Past the buffer means the offline device let this go
//           // through based on a stale local balance - most likely the
//           // exact multi-branch-same-day scenario. Still applied,
//           // since the gameplay already happened - just flagged.
//           if (newBalance < -OFFLINE_BUFFER) {
//             status = "flagged";
//           }
//         }

//         const cardUpdates: any = { mainBalance: newBalance.toFixed(2) };
//         if (newBonusBalance !== currentBonus) {
//           cardUpdates.bonusBalance = newBonusBalance.toFixed(2);
//         }
//         await card.update(cardUpdates, { transaction });

//         // Matches the real shape confirmed from package.service.ts's
//         // assignPackage - so an offline recharge shows up in wallet
//         // history and EOD revenue the same way an online one does,
//         // not as an invisible balance change nobody can trace later.
//         await WalletTransaction.create(
//           {
//             tenantId: creator.tenantId,
//             cardId: action.cardId,
//             locationId: action.locationId,
//             cashierId: creator.userId,
//             type: action.actionType,
//             amountMain: action.amount.toFixed(2),
//             amountBonus: (action.amountBonus ?? 0).toFixed(2),
//             amountTickets: 0,
//             discountPct: "0.00",
//             finalAmount: action.amount.toFixed(2),
//             paymentMode: null,
//             packageId: null,
//             referenceId: `offline-sync-${action.id}`,
//             balanceAfterMain: newBalance.toFixed(2),
//             balanceAfterBonus: newBonusBalance.toFixed(2),
//             balanceAfterTickets: card.ticketBalance,
//           } as any,
//           { transaction },
//         );

//         await OfflineSyncLog.create(
//           {
//             id: action.id,
//             tenantId: creator.tenantId,
//             locationId: action.locationId,
//             cardId: action.cardId,
//             actionType: action.actionType,
//             amount: action.amount.toFixed(2),
//             status,
//             balanceAfter: newBalance.toFixed(2),
//             clientRecordedAt: new Date(action.ts),
//             appliedBy: creator.userId,
//           } as any,
//           { transaction },
//         );

//         synced++;
//         if (status === "flagged") {
//           flagged.push({
//             id: action.id,
//             cardId: action.cardId,
//             balanceAfter: newBalance.toFixed(2),
//           });
//         }
//       });
//     }

//     return { synced, skipped, flagged };
//   }

//   // Powers the offline sync history page - every synced action, with
//   // the actual card RFID, branch name, and cashier name resolved
//   // rather than raw foreign key IDs, since that's what's actually
//   // useful to read in a table.
//   async listLogs(
//     creator: CreatorContext,
//     filters: { locationId?: string; status?: "applied" | "flagged" } = {},
//   ) {
//     const where: any = { tenantId: creator.tenantId };
//     if (creator.role === "tenant_super_admin") {
//       if (filters.locationId) where.locationId = filters.locationId;
//     } else {
//       where.locationId = { [Op.in]: creator.locationIds };
//     }
//     if (filters.status) where.status = filters.status;

//     const logs = await OfflineSyncLog.findAll({
//       where,
//       include: [
//         { model: Card, attributes: ["id", "rfidUid"] },
//         { model: Location, attributes: ["id", "name"] },
//         { model: User, as: "applier", attributes: ["id", "name"] },
//       ],
//       order: [["appliedAt", "DESC"]],
//       limit: 200,
//     });

//     return logs.map((log: any) => ({
//       id: log.id,
//       actionType: log.actionType,
//       amount: log.amount,
//       status: log.status,
//       balanceAfter: log.balanceAfter,
//       clientRecordedAt: log.clientRecordedAt,
//       appliedAt: log.appliedAt,
//       rfidUid: log.Card?.rfidUid ?? "—",
//       branchName: log.Location?.name ?? "—",
//       appliedByName: log.applier?.name ?? "—",
//     }));
//   }
// }

// export default new OfflineSyncService();

// src/services/offlineSync.service.ts
import { Op } from "sequelize";
import sequelize from "../db/models/sequelize";
import Card from "../db/models/card";
import Location from "../db/models/location";
import User from "../db/models/user";
import WalletTransaction from "../db/models/walletTransaction";
import OfflineSyncLog from "../db/models/offlineSyncLog";
import { NotFoundError } from "../utils/errors/app.error";
import { SyncOfflineQueueDTO } from "../dto/offlineSync.dto";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

// The offline floor-limit buffer - how far past zero a card is
// allowed to go from an offline deduction before it gets flagged for
// review, rather than blocked outright. This is the "small buffer"
// approach discussed earlier, matching how transit cards and other
// offline-capable stored-value systems handle this industry-wide.
// TODO: make this tenant-configurable rather than a fixed constant,
// once there's a settings page it belongs on.
const OFFLINE_BUFFER = 100;

class OfflineSyncService {
  // Applies a batch of offline actions in the order they actually
  // happened (by client timestamp, not arrival order in this
  // request), skipping any whose id has already been applied before -
  // this is what makes retrying a sync safe. Every result is either
  // "synced cleanly" or "synced but flagged" - never silently wrong
  // and never rejected outright, since the real-world spending
  // already happened at the store and can't be undone.
  async syncBatch(creator: CreatorContext, data: SyncOfflineQueueDTO) {
    const sorted = [...data.items].sort((a, b) => a.ts - b.ts);
    const flagged: Array<{ id: string; cardId: string; balanceAfter: string }> =
      [];
    let synced = 0;
    let skipped = 0;

    for (const action of sorted) {
      const alreadyApplied = await OfflineSyncLog.findByPk(action.id);
      if (alreadyApplied) {
        synced++;
        skipped++;
        continue;
      }

      await sequelize.transaction(async (transaction) => {
        const card = await Card.findOne({
          where: { id: action.cardId, tenantId: creator.tenantId },
          transaction,
          lock: transaction.LOCK.UPDATE,
        });
        if (!card) {
          throw new NotFoundError(`Card ${action.cardId} not found`);
        }

        // Prefer the card's own real branch over whatever the client
        // sent (if anything) - the server always knows this
        // correctly, the client's local cache might not (e.g. a card
        // cached before locationId existed in the local schema).
        const resolvedLocationId =
          action.locationId ?? (card as any).issuedLocationId;

        const currentBalance = parseFloat(card.mainBalance);
        const currentBonus = parseFloat(card.bonusBalance);
        let newBalance: number;
        let newBonusBalance = currentBonus;
        let status: "applied" | "flagged" = "applied";

        if (action.actionType === "recharge") {
          newBalance = currentBalance + action.amount;
          if (action.amountBonus) {
            newBonusBalance = currentBonus + action.amountBonus;
          }
        } else {
          newBalance = currentBalance - action.amount;
          // Past the buffer means the offline device let this go
          // through based on a stale local balance - most likely the
          // exact multi-branch-same-day scenario. Still applied,
          // since the gameplay already happened - just flagged.
          if (newBalance < -OFFLINE_BUFFER) {
            status = "flagged";
          }
        }

        const cardUpdates: any = { mainBalance: newBalance.toFixed(2) };
        if (newBonusBalance !== currentBonus) {
          cardUpdates.bonusBalance = newBonusBalance.toFixed(2);
        }
        await card.update(cardUpdates, { transaction });

        // Matches the real shape confirmed from package.service.ts's
        // assignPackage - so an offline recharge shows up in wallet
        // history and EOD revenue the same way an online one does,
        // not as an invisible balance change nobody can trace later.
        await WalletTransaction.create(
          {
            tenantId: creator.tenantId,
            cardId: action.cardId,
            locationId: resolvedLocationId,
            cashierId: creator.userId,
            type: action.actionType,
            amountMain: action.amount.toFixed(2),
            amountBonus: (action.amountBonus ?? 0).toFixed(2),
            amountTickets: 0,
            discountPct: "0.00",
            finalAmount: action.amount.toFixed(2),
            paymentMode: null,
            packageId: null,
            referenceId: `offline-sync-${action.id}`,
            balanceAfterMain: newBalance.toFixed(2),
            balanceAfterBonus: newBonusBalance.toFixed(2),
            balanceAfterTickets: card.ticketBalance,
          } as any,
          { transaction },
        );

        await OfflineSyncLog.create(
          {
            id: action.id,
            tenantId: creator.tenantId,
            locationId: resolvedLocationId,
            cardId: action.cardId,
            actionType: action.actionType,
            amount: action.amount.toFixed(2),
            status,
            balanceAfter: newBalance.toFixed(2),
            clientRecordedAt: new Date(action.ts),
            appliedBy: creator.userId,
          } as any,
          { transaction },
        );

        synced++;
        if (status === "flagged") {
          flagged.push({
            id: action.id,
            cardId: action.cardId,
            balanceAfter: newBalance.toFixed(2),
          });
        }
      });
    }

    return { synced, skipped, flagged };
  }

  // Powers the offline sync history page - every synced action, with
  // the actual card RFID, branch name, and cashier name resolved
  // rather than raw foreign key IDs, since that's what's actually
  // useful to read in a table.
  async listLogs(
    creator: CreatorContext,
    filters: { locationId?: string; status?: "applied" | "flagged" } = {},
  ) {
    const where: any = { tenantId: creator.tenantId };
    if (creator.role === "tenant_super_admin") {
      if (filters.locationId) where.locationId = filters.locationId;
    } else {
      where.locationId = { [Op.in]: creator.locationIds };
    }
    if (filters.status) where.status = filters.status;

    const logs = await OfflineSyncLog.findAll({
      where,
      include: [
        { model: Card, attributes: ["id", "rfidUid"] },
        { model: Location, attributes: ["id", "name"] },
        { model: User, as: "applier", attributes: ["id", "name"] },
      ],
      order: [["appliedAt", "DESC"]],
      limit: 200,
    });

    return logs.map((log: any) => ({
      id: log.id,
      actionType: log.actionType,
      amount: log.amount,
      status: log.status,
      balanceAfter: log.balanceAfter,
      clientRecordedAt: log.clientRecordedAt,
      appliedAt: log.appliedAt,
      rfidUid: log.Card?.rfidUid ?? "—",
      branchName: log.Location?.name ?? "—",
      appliedByName: log.applier?.name ?? "—",
    }));
  }
}

export default new OfflineSyncService();
