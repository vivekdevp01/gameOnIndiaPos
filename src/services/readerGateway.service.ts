// // / src/services/readerGateway.service.ts
// import { Transaction } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import Device from "../db/models/device";
// import SoftPlaySession from "../db/models/softPlaySession";
// import cardRepository from "../repositories/card.repository";
// import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// import { signResponseResult } from "../utils/helpers/sign.helper";
// import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";

// // Doc §3.2 DEV_INFO response - default values, applied device.config on top.
// // "ouputPulseWidth" (missing "t") is the vendor's own typo - kept as-is.
// const DEFAULT_DEVICE_CONFIG = {
//   scErrorTxtId0: "OUT OF",
//   scErrorTxtId1: "ORDER",
//   disableState: 0,
//   inputPolarity: 1,
//   inputPulseWidth: 50,
//   inputSpeed: 4,
//   outputPolarity: 1,
//   ouputPulseWidth: 40,
//   outputSpeed: 4,
//   toLastUser: 1,
//   hopperTimeout: 40,
//   rfidTapDelay: 5000,
//   maximumPoints: 10000,
//   ticketType: 0,
//   DBPInterval: 60,
//   numberOfPulses: 1,
// };

// function wrap(result: Record<string, unknown>, device: Device) {
//   const timestamp = Date.now();
//   return {
//     return_code: 0,
//     return_msg: "",
//     result,
//     timestamp,
//     sign: signResponseResult(result, timestamp, device.secretKey ?? ""),
//   };
// }

// // cards has no `name` column - it belongs to customer_id. Card.belongsTo(Customer)
// // has no `as:` alias, so Sequelize's default alias is the model name
// // itself: "Customer" (capital C). Only populated when the card was
// // fetched via findByRfidForTenantWithCustomer (not the plain, unlocked one).
// function resolveCardName(card: any): string | undefined {
//   return card?.Customer?.name;
// }

// class ReaderGatewayService {
//   // Doc §3.1 - no package, no sign, on request or response.
//   getTime() {
//     return {
//       return_code: 0,
//       return_msg: "",
//       result: { time: new Date().toISOString().replace("T", " ").slice(0, 19) },
//       timestamp: Date.now(),
//     };
//   }

//   // Doc §3.2
//   getDeviceInfo(device: Device) {
//     return wrap(
//       {
//         ...DEFAULT_DEVICE_CONFIG,
//         ...((device.config as Record<string, unknown>) ?? {}),
//         disableState: device.status === "active" ? 0 : 1,
//       },
//       device,
//     );
//   }

//   // Doc §3.3 - modes 0/1/3 implemented; mode 2 (ticket-deposit-machine)
//   // has no sample in the doc, deferred until you have that hardware.
//   getBusinessParams(device: Device) {
//     if (device.balanceCheckDevice === 1) {
//       return wrap(
//         {
//           balanceCheckDevice: 1,
//           scTmpId: "5",
//           scTmpTxtId50: "Check your",
//           scTmpTxtId51: "balance here",
//           ledLightColor: "0,255,0",
//         },
//         device,
//       );
//     }
//     if (device.balanceCheckDevice === 3) {
//       return wrap(
//         {
//           balanceCheckDevice: 3,
//           scTmpId: "0",
//           scTmpTxtId00: "Swipe your",
//           scTmpTxtId01: "Card to Play",
//           // scTmpTxtId02 omitted - reserved for button placement per doc
//           ledLightColor: "0,255,0",
//         },
//         device,
//       );
//     }
//     return wrap(
//       {
//         balanceCheckDevice: 0,
//         scTmpId: "0",
//         scTmpTxtId00: "Swipe your",
//         scTmpTxtId01: "Card to Play",
//         scTmpTxtId02: `${device.price}`,
//         ledLightColor: "0,255,0",
//       },
//       device,
//     );
//   }

//   // Doc §3.4 - authorization check only, no deduction. Uses the
//   // Customer-eager-loaded lookup since both branches display `name`.
//   // async cardSwipe(device: Device, body: { cardNo: string; requestId: number }) {
//   //   const card = await cardRepository.findByRfidForTenantWithCustomer(
//   //     device.tenantId,
//   //     body.cardNo,
//   //   );

//   //   if (!card || card.status !== "active") {
//   //     return wrap(
//   //       {
//   //         requestId: body.requestId,
//   //         cardNo: body.cardNo,
//   //         authorisedToPlay: 0,
//   //         scTmpId: "3",
//   //         scTmpTxtId30: "CARD NOT",
//   //         scTmpTxtId31: "FOUND",
//   //         scTmpTxtId32: "",
//   //         ledLightColor: "255,0,0",
//   //         displayTime: 5,
//   //       },
//   //       device,
//   //     );
//   //   }

//   //   const name = resolveCardName(card);

//   //   if (device.balanceCheckDevice === 1) {
//   //     return wrap(
//   //       {
//   //         deviceId: device.deviceId,
//   //         requestId: body.requestId,
//   //         cardNo: card.rfidUid,
//   //         name,
//   //         scTmpId: "6",
//   //         scTmpTxtId60: "Cash Balance",
//   //         scTmpTxtId61: `${card.mainBalance}€`,
//   //         scTmpTxtId62: "Bonus Balance",
//   //         scTmpTxtId63: `${card.bonusBalance}€`,
//   //         scTmpTxtId64: "TimePlay Balance",
//   //         scTmpTxtId65: `${card.timePlayBalance ?? 0}`,
//   //         scTmpTxtId66: "Ticket Balance",
//   //         scTmpTxtId67: `${card.ticketBalance ?? 0}`,
//   //         ledLightColor: "0,255,0",
//   //         displayTime: 5,
//   //       },
//   //       device,
//   //     );
//   //   }

//   //   const price = parseFloat(device.price);
//   //   const available = parseFloat(card.totalBalance); // main + bonus, via VIRTUAL on the model
//   //   const authorised = available >= price;

//   //   return wrap(
//   //     {
//   //       deviceId: device.deviceId,
//   //       requestId: body.requestId,
//   //       cardNo: body.cardNo,
//   //       name,
//   //       authorisedToPlay: authorised ? 1 : 0,
//   //       scTmpId: authorised ? "2" : "3",
//   //       scTmpTxtId20: authorised ? "Have fun" : "INSUFFICIENT",
//   //       scTmpTxtId21: authorised ? "Playing" : "FUNDS",
//   //       scTmpTxtId22: authorised
//   //         ? `Card Balance: ${available}€`
//   //         : `${available}€`,
//   //       ledLightColor: "0,255,0",
//   //       displayTime: authorised ? 3 : 5,
//   //     },
//   //     device,
//   //   );
//   // }
//   async cardSwipe(device: Device, body: { cardNo: string; requestId: number }) {
//     const card = await cardRepository.findByRfidForTenantWithCustomer(
//       device.tenantId,
//       body.cardNo,
//     );

//     if (!card || card.status !== "active") {
//       return wrap(
//         {
//           requestId: body.requestId,
//           cardNo: body.cardNo,
//           authorisedToPlay: 0,
//           scTmpId: "3",
//           scTmpTxtId30: "CARD NOT",
//           scTmpTxtId31: "FOUND",
//           scTmpTxtId32: "",
//           ledLightColor: "255,0,0",
//           displayTime: 5,
//         },
//         device,
//       );
//     }

//     const name = resolveCardName(card);

//     // NEW - Game Card path (master/technician/soft_play_exit/party).
//     // Skips all money logic entirely - governed purely by
//     // card_game_entitlements rows and (for party cards) expiresAt.
//     // Returns in the exact same response shape the reader expects,
//     // nothing added or removed from the protocol fields themselves.
//     if (card.cardType !== "customer") {
//       if (card.expiresAt && new Date() > new Date(card.expiresAt)) {
//         return wrap(
//           {
//             deviceId: device.deviceId,
//             requestId: body.requestId,
//             cardNo: body.cardNo,
//             name,
//             authorisedToPlay: 0,
//             scTmpId: "3",
//             scTmpTxtId30: "CARD",
//             scTmpTxtId31: "EXPIRED",
//             scTmpTxtId32: "",
//             ledLightColor: "255,0,0",
//             displayTime: 5,
//           },
//           device,
//         );
//       }

//       const entitlement =
//         await cardGameEntitlementRepository.findActiveForCardAndDevice(
//           device.tenantId,
//           card.id,
//           device.id,
//         );

//       if (!entitlement) {
//         return wrap(
//           {
//             deviceId: device.deviceId,
//             requestId: body.requestId,
//             cardNo: body.cardNo,
//             name,
//             authorisedToPlay: 0,
//             scTmpId: "3",
//             scTmpTxtId30: "NOT",
//             scTmpTxtId31: "AUTHORISED",
//             scTmpTxtId32: "",
//             ledLightColor: "255,0,0",
//             displayTime: 5,
//           },
//           device,
//         );
//       }

//       if (
//         entitlement.maxPlays != null &&
//         entitlement.playsUsed >= entitlement.maxPlays
//       ) {
//         return wrap(
//           {
//             deviceId: device.deviceId,
//             requestId: body.requestId,
//             cardNo: body.cardNo,
//             name,
//             authorisedToPlay: 0,
//             scTmpId: "3",
//             scTmpTxtId30: "LIMIT",
//             scTmpTxtId31: "REACHED",
//             scTmpTxtId32: "",
//             ledLightColor: "255,0,0",
//             displayTime: 5,
//           },
//           device,
//         );
//       }

//       return wrap(
//         {
//           deviceId: device.deviceId,
//           requestId: body.requestId,
//           cardNo: body.cardNo,
//           name,
//           authorisedToPlay: 1,
//           scTmpId: "2",
//           scTmpTxtId20: "Have fun",
//           scTmpTxtId21: "Playing",
//           scTmpTxtId22: `${card.cardType.replace("_", " ")} card`,
//           ledLightColor: "0,255,0",
//           displayTime: 3,
//         },
//         device,
//       );
//     }

//     if (device.balanceCheckDevice === 1) {
//       return wrap(
//         {
//           deviceId: device.deviceId,
//           requestId: body.requestId,
//           cardNo: card.rfidUid,
//           name,
//           scTmpId: "6",
//           scTmpTxtId60: "Cash Balance",
//           scTmpTxtId61: `${card.mainBalance}`,
//           scTmpTxtId62: "Bonus Balance",
//           scTmpTxtId63: `${card.bonusBalance}`,
//           scTmpTxtId64: "TimePlay Balance",
//           scTmpTxtId65: `${card.timePlayBalance ?? 0}`,
//           scTmpTxtId66: "Ticket Balance",
//           scTmpTxtId67: `${card.ticketBalance ?? 0}`,
//           ledLightColor: "0,255,0",
//           displayTime: 5,
//         },
//         device,
//       );
//     }

//     const price = parseFloat(device.price);
//     const available = parseFloat(card.totalBalance); // main + bonus, via VIRTUAL on the model
//     const authorised = available >= price;

//     const balanceAfterThisPlay = (available - price).toFixed(2);
//      // FIXED - the confirmed bug (screenshot showed "no scTmpTxtId30").
//     // Insufficient funds uses scTmpId "3" (error state), which the
//     // device reads from scTmpTxtId30/31/32 - NOT scTmpTxtId20/21/22
//     // (those are the scTmpId "2"/success fields). Sending the wrong
//     // pair for the "3" state left the device with nothing to show for
//     // that slot. Also shows the customer's ACTUAL current balance
//     // here (not a post-play preview, which would be negative and
//     // meaningless when the card can't afford to play), and turns the
//     // LED genuinely red for this case instead of staying green.
//     if (!authorised) {
//       return wrap(
//         {
//           deviceId: device.deviceId,
//           requestId: body.requestId,
//           cardNo: body.cardNo,
//           name,
//           authorisedToPlay: 0,
//           scTmpId: "3",
//           scTmpTxtId30: "INSUFFICIENT",
//           scTmpTxtId31: "FUNDS",
//           scTmpTxtId32: `Balance: ${available}`,
//           ledLightColor: "255,0,0",
//           displayTime: 5,
//         },
//         device,
//       );
//     }
//     console.log(`Card ${body.cardNo} authorised to play on device ${device.deviceId}. Price: ${price}, Available: ${available}, Balance after play: ${balanceAfterThisPlay}`);
//     return wrap(
//       {
//         deviceId: device.deviceId,
//         requestId: body.requestId,
//         cardNo: body.cardNo,
//         name,
//         authorisedToPlay: authorised ? 1 : 0,
//         scTmpId: authorised ? "2" : "3",
//         scTmpTxtId20: authorised ? "Have fun" : "INSUFFICIENT",
//         scTmpTxtId21: authorised ? "Playing" : "FUNDS",
//         // scTmpTxtId22: authorised
//         //   ? `Card Balance: ${available}`
//         //   : `${available}`,
//         scTmpTxtId22: authorised
//           ? `Card Balance: ${balanceAfterThisPlay}`
//           : `${available}`,
//         ledLightColor: "0,255,0",
//         displayTime: authorised ? 3 : 5,
//       },
//       device,
//     );
//   }

//   // Doc §3.5 - only fires if CARD_SWIPE returned scTmpId=2. Idempotent
//   // on (deviceId, requestId). Row-locks the card inside the transaction
//   // (findByIdForUpdate) so two near-simultaneous confirms on the same
//   // card can't both read the same starting balance.
//   // async confirmPlay(
//   //   device: Device,
//   //   body: { cardNo: string; requestId: number; gameStatus: string },
//   // ) {
//   //   const referenceId = `${device.deviceId}-${body.requestId}-confirm_play`;
//   //   const alreadyProcessed = await walletTransactionRepository.referenceExists(
//   //     device.tenantId,
//   //     referenceId,
//   //   );

//   //   if (!alreadyProcessed && body.gameStatus === "0") {
//   //     const cardRef = await cardRepository.findByRfidForTenant(
//   //       device.tenantId,
//   //       body.cardNo,
//   //     );
//   //     if (cardRef) {
//   //       await sequelize.transaction(async (transaction: Transaction) => {
//   //         const card = await cardRepository.findByIdForUpdate(
//   //           device.tenantId,
//   //           cardRef.id,
//   //           transaction,
//   //         );
//   //         if (!card) return;

//   //         // const price = parseFloat(device.price);
//   //         // const currentMain = parseFloat(card.mainBalance);
//   //         // const currentBonus = parseFloat(card.bonusBalance);
//   //         // const bonusUsed = Math.min(currentBonus, price);
//   //         // const mainUsed = price - bonusUsed;
//   //         // const newBonus = (currentBonus - bonusUsed).toFixed(2);
//   //         // const newMain = (currentMain - mainUsed).toFixed(2);
//   //         const price = parseFloat(device.price);
//   //         const currentMain = parseFloat(card.mainBalance);
//   //         const currentBonus = parseFloat(card.bonusBalance);
//   //         // FIXED - main balance drains FIRST, bonus only covers
//   //         // whatever's left over. Was previously the other way
//   //         // around (bonus drained first) - this is the actual
//   //         // deduction-priority fix.
//   //         const mainUsed = Math.min(currentMain, price);
//   //         const bonusUsed = price - mainUsed;
//   //         const newMain = (currentMain - mainUsed).toFixed(2);
//   //         const newBonus = (currentBonus - bonusUsed).toFixed(2);

//   //         await cardRepository.updateForTenant(
//   //           device.tenantId,
//   //           card.id,
//   //           {
//   //             mainBalance: newMain,
//   //             bonusBalance: newBonus,
//   //             lastPunchAt: new Date(),
//   //           } as any,
//   //           { transaction },
//   //         );

//   //         await walletTransactionRepository.createWithinTransaction(
//   //           device.tenantId,
//   //           {
//   //             cardId: card.id,
//   //             locationId: device.locationId,
//   //             cashierId: null,
//   //             type: "deduct",
//   //             amountMain: mainUsed.toFixed(2),
//   //             amountBonus: bonusUsed.toFixed(2),
//   //             amountTickets: 0,
//   //             discountPct: "0.00",
//   //             finalAmount: price.toFixed(2),
//   //             paymentMode: null,
//   //             packageId: null,
//   //             referenceId,
//   //             balanceAfterMain: newMain,
//   //             balanceAfterBonus: newBonus,
//   //             balanceAfterTickets: card.ticketBalance,
//   //           },
//   //           transaction,
//   //         );

//   //         // NEW - soft-play check-in. Only runs for a device
//   //         // explicitly marked deviceType: 'soft_play' - every regular
//   //         // game machine (deviceType: 'game', the default) is
//   //         // completely unaffected, since this whole block is skipped
//   //         // for them. Same tap, same confirm_play event the reader
//   //         // already sends for a normal game - deduction and check-in
//   //         // happen together, in this same transaction, so they can
//   //         // never end up out of sync with each other.
//   //         if (device.deviceType === "soft_play") {
//   //           const durationMinutes =
//   //             (device.config as Record<string, unknown> | null)
//   //               ?.softPlayDurationMinutes ?? 60;
//   //           await SoftPlaySession.create(
//   //             {
//   //               tenantId: device.tenantId,
//   //               locationId: device.locationId,
//   //               deviceId: device.id,
//   //               cardId: card.id,
//   //               checkedInAt: new Date(),
//   //               durationMinutes: Number(durationMinutes),
//   //             } as any,
//   //             { transaction },
//   //           );
//   //         }
//   //       });
//   //     }
//   //   }

//   //   return wrap(
//   //     {
//   //       deviceId: device.deviceId,
//   //       requestId: body.requestId,
//   //       confirmedSucces: 1,
//   //       displayTime: 5,
//   //     },
//   //     device,
//   //   );
//   // }

//   async confirmPlay(
//     device: Device,
//     body: { cardNo: string; requestId: number; gameStatus: string },
//   ) {
//     const referenceId = `${device.deviceId}-${body.requestId}-confirm_play`;
//     const alreadyProcessed = await walletTransactionRepository.referenceExists(
//       device.tenantId,
//       referenceId,
//     );

//     let updatedMain: string | null = null;
//     let updatedBonus: string | null = null;
//     let updatedTickets: number | null = null;

//     if (!alreadyProcessed && body.gameStatus === "0") {
//       const cardRef = await cardRepository.findByRfidForTenant(
//         device.tenantId,
//         body.cardNo,
//       );
//       if (cardRef) {
//         await sequelize.transaction(async (transaction: Transaction) => {
//           const card = await cardRepository.findByIdForUpdate(
//             device.tenantId,
//             cardRef.id,
//             transaction,
//           );
//           if (!card) return;

//           // NEW - Game Card path: no money touched at all, so no
//           // balance to update - just increment the entitlement's
//           // play count. Customer cards fall through to the money
//           // logic below, unchanged.
//           if (card.cardType !== "customer") {
//             const entitlement =
//               await cardGameEntitlementRepository.findActiveForCardAndDeviceForUpdate(
//                 device.tenantId,
//                 card.id,
//                 device.id,
//                 transaction,
//               );
//             if (!entitlement) return;
//             if (
//               entitlement.maxPlays != null &&
//               entitlement.playsUsed >= entitlement.maxPlays
//             ) {
//               return;
//             }
//             await cardGameEntitlementRepository.incrementPlaysUsed(
//               entitlement.id,
//               transaction,
//             );

//             await cardRepository.updateForTenant(
//               device.tenantId,
//               card.id,
//               { lastPunchAt: new Date() } as any,
//               { transaction },
//             );

//             await walletTransactionRepository.createWithinTransaction(
//               device.tenantId,
//               {
//                 cardId: card.id,
//                 locationId: device.locationId,
//                 cashierId: null,
//                 type: "deduct",
//                 amountMain: "0.00",
//                 amountBonus: "0.00",
//                 amountTickets: 0,
//                 discountPct: "0.00",
//                 finalAmount: "0.00",
//                 paymentMode: null,
//                 packageId: null,
//                 referenceId,
//                 balanceAfterMain: card.mainBalance,
//                 balanceAfterBonus: card.bonusBalance,
//                 balanceAfterTickets: card.ticketBalance,
//                 cardType: card.cardType,
//               },
//               transaction,
//             );

//             updatedMain = card.mainBalance;
//             updatedBonus = card.bonusBalance;
//             updatedTickets = card.ticketBalance;
//             return;
//           }

//           const price = parseFloat(device.price);
//           const currentMain = parseFloat(card.mainBalance);
//           const currentBonus = parseFloat(card.bonusBalance);
//           // FIXED - main balance drains FIRST, bonus only covers
//           // whatever's left over.
//           const mainUsed = Math.min(currentMain, price);
//           const bonusUsed = price - mainUsed;
//           const newMain = (currentMain - mainUsed).toFixed(2);
//           const newBonus = (currentBonus - bonusUsed).toFixed(2);

//           await cardRepository.updateForTenant(
//             device.tenantId,
//             card.id,
//             {
//               mainBalance: newMain,
//               bonusBalance: newBonus,
//               lastPunchAt: new Date(),
//             } as any,
//             { transaction },
//           );

//           await walletTransactionRepository.createWithinTransaction(
//             device.tenantId,
//             {
//               cardId: card.id,
//               locationId: device.locationId,
//               cashierId: null,
//               type: "deduct",
//               amountMain: mainUsed.toFixed(2),
//               amountBonus: bonusUsed.toFixed(2),
//               amountTickets: 0,
//               discountPct: "0.00",
//               finalAmount: price.toFixed(2),
//               paymentMode: null,
//               packageId: null,
//               referenceId,
//               balanceAfterMain: newMain,
//               balanceAfterBonus: newBonus,
//               balanceAfterTickets: card.ticketBalance,
//               cardType: card.cardType,
//             },
//             transaction,
//           );

//           // NEW - captured for the response, sent below.
//           updatedMain = newMain;
//           updatedBonus = newBonus;
//           updatedTickets = card.ticketBalance;

//           if (device.deviceType === "soft_play") {
//             const durationMinutes =
//               (device.config as Record<string, unknown> | null)
//                 ?.softPlayDurationMinutes ?? 60;
//             await SoftPlaySession.create(
//               {
//                 tenantId: device.tenantId,
//                 locationId: device.locationId,
//                 deviceId: device.id,
//                 cardId: card.id,
//                 checkedInAt: new Date(),
//                 durationMinutes: Number(durationMinutes),
//               } as any,
//               { transaction },
//             );
//           }
//         });
//       }
//     }

//     if (updatedMain === null) {
//       const freshCard = await cardRepository.findByRfidForTenant(
//         device.tenantId,
//         body.cardNo,
//       );
//       if (freshCard) {
//         updatedMain = freshCard.mainBalance;
//         updatedBonus = freshCard.bonusBalance;
//         updatedTickets = freshCard.ticketBalance;
//       }
//     }

//     return wrap(
//       {
//         deviceId: device.deviceId,
//         requestId: body.requestId,
//         confirmedSucces: 1,
//         displayTime: 5,
//         // NEW - the actual fix: tell the device the CURRENT balance
//         // right in this response, instead of leaving it to find out
//         // some other way.
//         newMainBalance: updatedMain,
//         newBonusBalance: updatedBonus,
//         newTicketBalance: updatedTickets,
//       },
//       device,
//     );
//   }
//   // Doc §3.6 - requestId is spec-mandated for dedup (direct quote from
//   // the doc). ticketType=1 sends cardNo="". Row-locked, and uses the
//   // "ticket_credit" type/amountTickets/balanceAfterTickets fields that
//   // actually exist on your wallet_transactions table - "credit" isn't
//   // a valid ENUM value there and would fail the insert outright.
//   async winTickets(
//     device: Device,
//     body: {
//       cardNo: string;
//       requestId: number;
//       ticketsWon: number;
//       ticketType?: number;
//     },
//   ) {
//     const referenceId = `${device.deviceId}-${body.requestId}-win_tickets`;
//     const alreadyProcessed = await walletTransactionRepository.referenceExists(
//       device.tenantId,
//       referenceId,
//     );

//     const cardRef = body.cardNo
//       ? await cardRepository.findByRfidForTenant(device.tenantId, body.cardNo)
//       : null;

//     if (!alreadyProcessed && cardRef) {
//       await sequelize.transaction(async (transaction: Transaction) => {
//         const card = await cardRepository.findByIdForUpdate(
//           device.tenantId,
//           cardRef.id,
//           transaction,
//         );
//         if (!card) return;

//         const newTicketBalance = (card.ticketBalance ?? 0) + body.ticketsWon;

//         await cardRepository.updateForTenant(
//           device.tenantId,
//           card.id,
//           { ticketBalance: newTicketBalance } as any,
//           { transaction },
//         );

//         await walletTransactionRepository.createWithinTransaction(
//           device.tenantId,
//           {
//             cardId: card.id,
//             locationId: device.locationId,
//             cashierId: null,
//             type: "ticket_credit",
//             amountMain: "0.00",
//             amountBonus: "0.00",
//             amountTickets: body.ticketsWon,
//             discountPct: "0.00",
//             finalAmount: "0.00",
//             paymentMode: null,
//             packageId: null,
//             referenceId,
//             balanceAfterMain: card.mainBalance,
//             balanceAfterBonus: card.bonusBalance,
//             balanceAfterTickets: newTicketBalance,
//           },
//           transaction,
//         );
//       });
//     }

//     // Re-fetch with Customer for the response - cardRef above has no
//     // name loaded, and may be stale (pre-lock) or null (ticketType=1).
//     const cardForResponse = body.cardNo
//       ? await cardRepository.findByRfidForTenantWithCustomer(
//           device.tenantId,
//           body.cardNo,
//         )
//       : null;

//     return wrap(
//       {
//         deviceId: device.deviceId,
//         requestId: body.requestId,
//         cardNo: body.cardNo,
//         name: resolveCardName(cardForResponse),
//         scTmpId: "4",
//         scTmpTxtId40: "You Won",
//         scTmpTxtId41: `${body.ticketsWon} Tickets`,
//         scTmpTxtId42: `Ticket Balance: ${cardForResponse?.ticketBalance ?? 0}`,
//         displayTime: 5,
//       },
//       device,
//     );
//   }

//   // Doc §5.2 - ticket-deposit machines. Not testable without that
//   // hardware yet, but wired up correctly. Row-locked, uses "ticket_deposit"
//   // type. No requestId on this endpoint per the doc - referenceId is a
//   // best-effort substitute, see the earlier note about asking the vendor
//   // whether a real dedup id exists for this event.
//   async saveTicket(
//     device: Device,
//     body: { comment?: string; value: number; cardNo: string },
//   ) {
//     const referenceId = `${device.deviceId}-save-${body.cardNo}-${Date.now()}`;
//     const cardRef = await cardRepository.findByRfidForTenant(
//       device.tenantId,
//       body.cardNo,
//     );
//     let newTicketBalance = cardRef?.ticketBalance ?? 0;

//     if (cardRef) {
//       await sequelize.transaction(async (transaction: Transaction) => {
//         const card = await cardRepository.findByIdForUpdate(
//           device.tenantId,
//           cardRef.id,
//           transaction,
//         );
//         if (!card) return;

//         newTicketBalance = (card.ticketBalance ?? 0) + body.value;

//         await cardRepository.updateForTenant(
//           device.tenantId,
//           card.id,
//           { ticketBalance: newTicketBalance } as any,
//           { transaction },
//         );

//         await walletTransactionRepository.createWithinTransaction(
//           device.tenantId,
//           {
//             cardId: card.id,
//             locationId: device.locationId,
//             cashierId: null,
//             type: "ticket_deposit",
//             amountMain: "0.00",
//             amountBonus: "0.00",
//             amountTickets: body.value,
//             discountPct: "0.00",
//             finalAmount: "0.00",
//             paymentMode: null,
//             packageId: null,
//             referenceId,
//             balanceAfterMain: card.mainBalance,
//             balanceAfterBonus: card.bonusBalance,
//             balanceAfterTickets: newTicketBalance,
//           },
//           transaction,
//         );
//       });
//     }

//     return wrap({ ticket: newTicketBalance, displayTime: 5 }, device);
//   }
// }

// export default new ReaderGatewayService();

// src/services/readerGateway.service.ts
import { Transaction } from "sequelize";
import sequelize from "../db/models/sequelize";
import Device from "../db/models/device";
import SoftPlaySession from "../db/models/softPlaySession";
import Customer from "../db/models/customer";
import cardRepository from "../repositories/card.repository";
import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
import { signResponseResult } from "../utils/helpers/sign.helper";
import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";

// Doc §3.2 DEV_INFO response - default values, applied device.config on top.
// "ouputPulseWidth" (missing "t") is the vendor's own typo - kept as-is.
const DEFAULT_DEVICE_CONFIG = {
  scErrorTxtId0: "OUT OF",
  scErrorTxtId1: "ORDER",
  disableState: 0,
  inputPolarity: 1,
  inputPulseWidth: 50,
  inputSpeed: 4,
  outputPolarity: 1,
  ouputPulseWidth: 40,
  outputSpeed: 4,
  toLastUser: 1,
  hopperTimeout: 40,
  rfidTapDelay: 5000,
  maximumPoints: 10000,
};

// One place defining how each Game Card type looks on screen. Every
// type still uses the exact same scTmpId "2" / scTmpTxtId20-22
// template the doc defines for an authorized play - only the label
// text and LED color change per type, nothing about the protocol
// shape itself.
const GAME_CARD_DISPLAY: Record<
  "master" | "technician" | "soft_play_exit" | "party",
  { label: string; sub: string; color: string }
> = {
  master: { label: "MASTER CARD", sub: "Unlimited Access", color: "255,215,0" }, // gold
  technician: { label: "TECHNICIAN", sub: "Test Mode", color: "0,150,255" }, // blue
  soft_play_exit: {
    label: "GATE ACCESS",
    sub: "Have a great time",
    color: "0,255,255",
  }, // cyan
  party: { label: "PARTY CARD", sub: "Have fun Playing", color: "255,0,255" }, // pink/magenta
};

function wrap(result: Record<string, unknown>, device: Device) {
  const timestamp = Date.now();
  return {
    return_code: 0,
    return_msg: "",
    result,
    timestamp,
    sign: signResponseResult(result, timestamp, device.secretKey ?? ""),
  };
}

// cards has no `name` column - it belongs to customer_id. Card.belongsTo(Customer)
// has no `as:` alias, so Sequelize's default alias is the model name
// itself: "Customer" (capital C). Only populated when the card was
// fetched via findByRfidForTenantWithCustomer (not the plain, unlocked one).
// `card: any` here (and the `as any` used below on cardSwipe's card) is
// deliberate - Customer is never `declare`d on the Card model's TS type,
// even though Sequelize populates it at runtime via that eager-load.
function resolveCardName(card: any): string | undefined {
  return card?.Customer?.name;
}

// A customer card's applicable price. VIP customers pay
// device.vipPrice if the device has one set; everyone else (and any
// device with no vipPrice configured) pays the normal price. Never
// applies to a Game Card - those never touch money at all.
function effectivePrice(device: Device, isVip: boolean): number {
  if (isVip && device.vipPrice != null) {
    return parseFloat(device.vipPrice);
  }
  return parseFloat(device.price);
}

class ReaderGatewayService {
  // Doc §3.1 - no package, no sign, on request or response.
  getTime() {
    return {
      return_code: 0,
      return_msg: "",
      result: { time: new Date().toISOString().replace("T", " ").slice(0, 19) },
      timestamp: Date.now(),
    };
  }

  // Doc §3.2
  getDeviceInfo(device: Device) {
    return wrap(
      {
        ...DEFAULT_DEVICE_CONFIG,
        ...((device.config as Record<string, unknown>) ?? {}),
        disableState: device.status === "active" ? 0 : 1,
      },
      device,
    );
  }

  // Doc §3.3 - modes 0/1/3 implemented; mode 2 (ticket-deposit-machine)
  // has no sample in the doc, deferred until you have that hardware.
  //
  // scTmpId "1" is the doc's OWN mechanism for a second price display
  // (its own example shows "Happy Hour / 50% OFF / 1.25€" using this
  // exact template) - used here for VIP pricing on the idle screen
  // when a device has a vipPrice configured, not something invented.
  getBusinessParams(device: Device) {
    if (device.balanceCheckDevice === 1) {
      return wrap(
        {
          balanceCheckDevice: 1,
          scTmpId: "5",
          scTmpTxtId50: "Check your",
          scTmpTxtId51: "balance here",
          ledLightColor: "0,255,0",
        },
        device,
      );
    }
    if (device.balanceCheckDevice === 3) {
      return wrap(
        {
          balanceCheckDevice: 3,
          scTmpId: "0",
          scTmpTxtId00: "Swipe your",
          scTmpTxtId01: "Card to Play",
          // scTmpTxtId02 omitted - reserved for button placement per doc
          ledLightColor: "0,255,0",
        },
        device,
      );
    }

    // VIP dual-price idle screen (doc's own 4-slot "Happy Hour"
    // template). Only appears when this device has a vipPrice
    // configured - a device with vipPrice left null falls through to
    // the plain single-price screen below, exactly as before.
    if (device.vipPrice != null) {
      return wrap(
        {
          balanceCheckDevice: 0,
          scTmpId: "1",
          scTmpTxtId10: "Swipe your Card to Play",
          scTmpTxtId11: `Price:${device.price}`,
          scTmpTxtId13: `VIP:${device.vipPrice}`,
          scTmpTxtId12: "",
          ledLightColor: "0,255,0",
        },
        device,
      );
    }

    return wrap(
      {
        balanceCheckDevice: 0,
        scTmpId: "0",
        scTmpTxtId00: "Swipe your",
        scTmpTxtId01: "Card to Play",
        scTmpTxtId02: `Price: ${device.price}`,
        ledLightColor: "0,255,0",
      },
      device,
    );
  }

  // Doc §3.4 - authorization check only, no deduction. Uses the
  // Customer-eager-loaded lookup since all branches display `name`.
  async cardSwipe(device: Device, body: { cardNo: string; requestId: number }) {
    const card = await cardRepository.findByRfidForTenantWithCustomer(
      device.tenantId,
      body.cardNo,
    );

    if (!card || card.status !== "active") {
      return wrap(
        {
          requestId: body.requestId,
          cardNo: body.cardNo,
          authorisedToPlay: 0,
          scTmpId: "3",
          scTmpTxtId30: "CARD NOT",
          scTmpTxtId31: "FOUND",
          scTmpTxtId32: "",
          ledLightColor: "255,0,0",
          displayTime: 5,
        },
        device,
      );
    }

    const name = resolveCardName(card);

    // Game Card path (master/technician/soft_play_exit/party). Skips
    // all money logic entirely - governed purely by
    // card_game_entitlements rows and (for party cards) expiresAt.
    // Untouched by VIP pricing - Game Cards never involve money.
    if (card.cardType !== "customer") {
      if (card.expiresAt && new Date() > new Date(card.expiresAt)) {
        return wrap(
          {
            deviceId: device.deviceId,
            requestId: body.requestId,
            cardNo: body.cardNo,
            name,
            authorisedToPlay: 0,
            scTmpId: "3",
            scTmpTxtId30: "CARD",
            scTmpTxtId31: "EXPIRED",
            scTmpTxtId32: "",
            ledLightColor: "255,0,0",
            displayTime: 5,
          },
          device,
        );
      }

      const entitlement =
        await cardGameEntitlementRepository.findActiveForCardAndDevice(
          device.tenantId,
          card.id,
          device.id,
        );

      if (!entitlement) {
        return wrap(
          {
            deviceId: device.deviceId,
            requestId: body.requestId,
            cardNo: body.cardNo,
            name,
            authorisedToPlay: 0,
            scTmpId: "3",
            scTmpTxtId30: "NOT",
            scTmpTxtId31: "AUTHORISED",
            scTmpTxtId32: "",
            ledLightColor: "255,0,0",
            displayTime: 5,
          },
          device,
        );
      }

      if (
        entitlement.maxPlays != null &&
        entitlement.playsUsed >= entitlement.maxPlays
      ) {
        return wrap(
          {
            deviceId: device.deviceId,
            requestId: body.requestId,
            cardNo: body.cardNo,
            name,
            authorisedToPlay: 0,
            scTmpId: "3",
            scTmpTxtId30: "LIMIT",
            scTmpTxtId31: "REACHED",
            scTmpTxtId32: "",
            ledLightColor: "255,0,0",
            displayTime: 5,
          },
          device,
        );
      }

      // Distinct label + color per Game Card type, and (for a party
      // card with a play limit) how many plays are left. Still the
      // exact same scTmpId "2" / 20-22 template every authorized play
      // uses - just different text/color content in it.
      // card.cardType's TS type is wrapped by Sequelize's
      // CreationOptional<> brand, so it needs this cast to index
      // GAME_CARD_DISPLAY - the runtime value is always exactly one
      // of the 4 keys here, since we're inside the
      // `card.cardType !== "customer"` branch.
      const display =
        GAME_CARD_DISPLAY[card.cardType as keyof typeof GAME_CARD_DISPLAY];
      const playsRemaining =
        entitlement.maxPlays != null
          ? `${entitlement.maxPlays - entitlement.playsUsed} plays left`
          : "Unlimited plays";

      return wrap(
        {
          deviceId: device.deviceId,
          requestId: body.requestId,
          cardNo: body.cardNo,
          name,
          authorisedToPlay: 1,
          scTmpId: "2",
          scTmpTxtId20: display.label,
          scTmpTxtId21: display.sub,
          scTmpTxtId22: playsRemaining,
          ledLightColor: display.color,
          displayTime: 3,
        },
        device,
      );
    }

    // if (device.balanceCheckDevice === 1) {
    //   return wrap(
    //     {
    //       deviceId: device.deviceId,
    //       requestId: body.requestId,
    //       cardNo: card.rfidUid,
    //       name,
    //       scTmpId: "6",
    //       scTmpTxtId60: "Cash Balance",
    //       scTmpTxtId61: `${card.mainBalance}`,
    //       scTmpTxtId62: "Bonus Balance",
    //       scTmpTxtId63: `${card.bonusBalance}`,
    //       scTmpTxtId64: "TimePlay Balance",
    //       scTmpTxtId65: `${card.timePlayBalance ?? 0}`,
    //       scTmpTxtId66: "Ticket Balance",
    //       scTmpTxtId67: `${card.ticketBalance ?? 0}`,
    //       ledLightColor: "0,255,0",
    //       displayTime: 5,
    //     },
    //     device,
    //   );
    // }
    if (device.balanceCheckDevice === 1) {
      return wrap(
        {
          deviceId: device.deviceId,
          requestId: body.requestId,
          cardNo: card.rfidUid,
          name,
          scTmpId: "6",
          scTmpTxtId60: "Main Points",
          scTmpTxtId61: `${card.mainBalance}`,
          scTmpTxtId62: "Bonus Points",
          scTmpTxtId63: `${card.bonusBalance}`,
          scTmpTxtId64: "Total Points",
          scTmpTxtId65: `${card.totalBalance}`, // VIRTUAL - main + bonus, no TimePlay
          scTmpTxtId66: "Total Tickets",
          scTmpTxtId67: `${card.ticketBalance ?? 0}`,
          ledLightColor: "0,255,0",
          displayTime: 5,
        },
        device,
      );
    }

    // VIP pricing. card.Customer is eager-loaded here (that's what
    // findByRfidForTenantWithCustomer is for), so isVip is already
    // available with no extra query. (card as any) - see the comment
    // on resolveCardName above for why the cast is needed.
    const isVip = (card as any).Customer?.isVip === true;
    const price = effectivePrice(device, isVip);
    const available = parseFloat(card.totalBalance); // main + bonus, via VIRTUAL on the model
    const authorised = available >= price;
    // Shows the balance AFTER this play's price is deducted, right
    // at swipe time - a preview of what confirmPlay will actually
    // apply. This is the documented mechanism for showing an updated
    // number without a second tap - CONFIRM_PLAY's own response
    // carries no display data at all (see confirmPlay below), so the
    // screen only ever refreshes from a CARD_SWIPE/GET_BPARAM
    // response, never from CONFIRM_PLAY's.
    const balanceAfterThisPlay = (available - price).toFixed(2);

    // Doc-confirmed shape: scTmpId "3" reads from
    // scTmpTxtId30/31/32, NOT 20/21/22 (those belong to scTmpId "2").
    if (!authorised) {
      return wrap(
        {
          deviceId: device.deviceId,
          requestId: body.requestId,
          cardNo: body.cardNo,
          name,
          authorisedToPlay: 0,
          scTmpId: "3",
          scTmpTxtId30: "INSUFFICIENT",
          scTmpTxtId31: "POINTS",
          scTmpTxtId32: `Points: ${available}`,
          ledLightColor: "255,0,0",
          displayTime: 5,
        },
        device,
      );
    }

    return wrap(
      {
        deviceId: device.deviceId,
        requestId: body.requestId,
        cardNo: body.cardNo,
        name,
        authorisedToPlay: 1,
        scTmpId: "2",
        scTmpTxtId20: "Have fun",
        scTmpTxtId21: "Playing",
        // Labels the balance as VIP when the VIP rate actually
        // applied, so the customer can see the discount took effect.
        scTmpTxtId22: isVip
          ? `VIP Card Balance: ${balanceAfterThisPlay}`
          : `Card Balance: ${balanceAfterThisPlay}`,
        ledLightColor: "0,255,0",
        displayTime: 3,
      },
      device,
    );
  }

  // Doc §3.5 - only fires if CARD_SWIPE returned scTmpId=2. Idempotent
  // on (deviceId, requestId). Row-locks the card inside the transaction
  // (findByIdForUpdate) so two near-simultaneous confirms on the same
  // card can't both read the same starting balance.
  //
  // Response shape is doc-exact: {deviceId, requestId, confirmedSucces}
  // ONLY - no balance fields. The doc's own diagram confirms the
  // screen updates from CARD_SWIPE/GET_BPARAM, never from this
  // response.
  async confirmPlay(
    device: Device,
    body: { cardNo: string; requestId: number; gameStatus: string },
  ) {
    const referenceId = `${device.deviceId}-${body.requestId}-confirm_play`;
    const alreadyProcessed = await walletTransactionRepository.referenceExists(
      device.tenantId,
      referenceId,
    );

    if (!alreadyProcessed && body.gameStatus === "0") {
      const cardRef = await cardRepository.findByRfidForTenant(
        device.tenantId,
        body.cardNo,
      );
      if (cardRef) {
        await sequelize.transaction(async (transaction: Transaction) => {
          const card = await cardRepository.findByIdForUpdate(
            device.tenantId,
            cardRef.id,
            transaction,
          );
          if (!card) return;

          // Game Card path: no money touched at all, so no balance to
          // update - just increment the entitlement's play count.
          // Customer cards fall through to the money logic below.
          if (card.cardType !== "customer") {
            const entitlement =
              await cardGameEntitlementRepository.findActiveForCardAndDeviceForUpdate(
                device.tenantId,
                card.id,
                device.id,
                transaction,
              );
            if (!entitlement) return;
            if (
              entitlement.maxPlays != null &&
              entitlement.playsUsed >= entitlement.maxPlays
            ) {
              return;
            }
            await cardGameEntitlementRepository.incrementPlaysUsed(
              entitlement.id,
              transaction,
            );

            await cardRepository.updateForTenant(
              device.tenantId,
              card.id,
              { lastPunchAt: new Date() } as any,
              { transaction },
            );

            await walletTransactionRepository.createWithinTransaction(
              device.tenantId,
              {
                cardId: card.id,
                locationId: device.locationId,
                cashierId: null,
                type: "deduct",
                amountMain: "0.00",
                amountBonus: "0.00",
                amountTickets: 0,
                discountPct: "0.00",
                finalAmount: "0.00",
                paymentMode: null,
                packageId: null,
                referenceId,
                balanceAfterMain: card.mainBalance,
                balanceAfterBonus: card.bonusBalance,
                balanceAfterTickets: card.ticketBalance,
                cardType: card.cardType,
              },
              transaction,
            );
            return;
          }

          // VIP pricing, matching cardSwipe's calculation exactly.
          // findByIdForUpdate (used for `card` here) doesn't
          // eager-load Customer, so isVip needs its own small lookup
          // - a plain read, no lock needed, since VIP status isn't
          // something this transaction is changing.
          const customerRecord = card.customerId
            ? await Customer.findOne({
                where: { id: card.customerId, tenantId: device.tenantId },
                transaction,
              })
            : null;
          const isVip = customerRecord?.isVip === true;
          const price = effectivePrice(device, isVip);
          const currentMain = parseFloat(card.mainBalance);
          const currentBonus = parseFloat(card.bonusBalance);
          // FIXED - main balance drains FIRST, bonus only covers
          // whatever's left over.
          const mainUsed = Math.min(currentMain, price);
          const bonusUsed = price - mainUsed;
          const newMain = (currentMain - mainUsed).toFixed(2);
          const newBonus = (currentBonus - bonusUsed).toFixed(2);

          await cardRepository.updateForTenant(
            device.tenantId,
            card.id,
            {
              mainBalance: newMain,
              bonusBalance: newBonus,
              lastPunchAt: new Date(),
            } as any,
            { transaction },
          );

          await walletTransactionRepository.createWithinTransaction(
            device.tenantId,
            {
              cardId: card.id,
              locationId: device.locationId,
              cashierId: null,
              type: "deduct",
              amountMain: mainUsed.toFixed(2),
              amountBonus: bonusUsed.toFixed(2),
              amountTickets: 0,
              discountPct: "0.00",
              finalAmount: price.toFixed(2),
              paymentMode: null,
              packageId: null,
              referenceId,
              balanceAfterMain: newMain,
              balanceAfterBonus: newBonus,
              balanceAfterTickets: card.ticketBalance,
              cardType: card.cardType,
            },
            transaction,
          );

          if (device.deviceType === "soft_play") {
            const durationMinutes =
              (device.config as Record<string, unknown> | null)
                ?.softPlayDurationMinutes ?? 60;
            await SoftPlaySession.create(
              {
                tenantId: device.tenantId,
                locationId: device.locationId,
                deviceId: device.id,
                cardId: card.id,
                checkedInAt: new Date(),
                durationMinutes: Number(durationMinutes),
              } as any,
              { transaction },
            );
          }
        });
      }
    }

    return wrap(
      {
        deviceId: device.deviceId,
        requestId: body.requestId,
        confirmedSucces: 1,
      },
      device,
    );
  }

  // Doc §3.6 - requestId is spec-mandated for dedup (direct quote from
  // the doc). ticketType=1 sends cardNo="". Row-locked, and uses the
  // "ticket_credit" type/amountTickets/balanceAfterTickets fields that
  // actually exist on your wallet_transactions table - "credit" isn't
  // a valid ENUM value there and would fail the insert outright.
  async winTickets(
    device: Device,
    body: {
      cardNo: string;
      requestId: number;
      ticketsWon: number;
      ticketType?: number;
    },
  ) {
    const referenceId = `${device.deviceId}-${body.requestId}-win_tickets`;
    const alreadyProcessed = await walletTransactionRepository.referenceExists(
      device.tenantId,
      referenceId,
    );

    const cardRef = body.cardNo
      ? await cardRepository.findByRfidForTenant(device.tenantId, body.cardNo)
      : null;

    if (!alreadyProcessed && cardRef) {
      await sequelize.transaction(async (transaction: Transaction) => {
        const card = await cardRepository.findByIdForUpdate(
          device.tenantId,
          cardRef.id,
          transaction,
        );
        if (!card) return;

        const newTicketBalance = (card.ticketBalance ?? 0) + body.ticketsWon;

        await cardRepository.updateForTenant(
          device.tenantId,
          card.id,
          { ticketBalance: newTicketBalance } as any,
          { transaction },
        );

        await walletTransactionRepository.createWithinTransaction(
          device.tenantId,
          {
            cardId: card.id,
            locationId: device.locationId,
            cashierId: null,
            type: "ticket_credit",
            amountMain: "0.00",
            amountBonus: "0.00",
            amountTickets: body.ticketsWon,
            discountPct: "0.00",
            finalAmount: "0.00",
            paymentMode: null,
            packageId: null,
            referenceId,
            balanceAfterMain: card.mainBalance,
            balanceAfterBonus: card.bonusBalance,
            balanceAfterTickets: newTicketBalance,
          },
          transaction,
        );
      });
    }

    // Re-fetch with Customer for the response - cardRef above has no
    // name loaded, and may be stale (pre-lock) or null (ticketType=1).
    const cardForResponse = body.cardNo
      ? await cardRepository.findByRfidForTenantWithCustomer(
          device.tenantId,
          body.cardNo,
        )
      : null;

    return wrap(
      {
        deviceId: device.deviceId,
        requestId: body.requestId,
        cardNo: body.cardNo,
        name: resolveCardName(cardForResponse),
        scTmpId: "4",
        scTmpTxtId40: "You Won",
        scTmpTxtId41: `${body.ticketsWon} Tickets`,
        scTmpTxtId42: `Ticket Balance: ${cardForResponse?.ticketBalance ?? 0}`,
        displayTime: 5,
      },
      device,
    );
  }

  // Doc §5.2 - ticket-deposit machines. Not testable without that
  // hardware yet, but wired up correctly. Row-locked, uses "ticket_deposit"
  // type. No requestId on this endpoint per the doc - referenceId is a
  // best-effort substitute, worth asking the vendor whether a real dedup
  // id exists for this event.
  async saveTicket(
    device: Device,
    body: { comment?: string; value: number; cardNo: string },
  ) {
    const referenceId = `${device.deviceId}-save-${body.cardNo}-${Date.now()}`;
    const cardRef = await cardRepository.findByRfidForTenant(
      device.tenantId,
      body.cardNo,
    );
    let newTicketBalance = cardRef?.ticketBalance ?? 0;

    if (cardRef) {
      await sequelize.transaction(async (transaction: Transaction) => {
        const card = await cardRepository.findByIdForUpdate(
          device.tenantId,
          cardRef.id,
          transaction,
        );
        if (!card) return;

        newTicketBalance = (card.ticketBalance ?? 0) + body.value;

        await cardRepository.updateForTenant(
          device.tenantId,
          card.id,
          { ticketBalance: newTicketBalance } as any,
          { transaction },
        );

        await walletTransactionRepository.createWithinTransaction(
          device.tenantId,
          {
            cardId: card.id,
            locationId: device.locationId,
            cashierId: null,
            type: "ticket_deposit",
            amountMain: "0.00",
            amountBonus: "0.00",
            amountTickets: body.value,
            discountPct: "0.00",
            finalAmount: "0.00",
            paymentMode: null,
            packageId: null,
            referenceId,
            balanceAfterMain: card.mainBalance,
            balanceAfterBonus: card.bonusBalance,
            balanceAfterTickets: newTicketBalance,
          },
          transaction,
        );
      });
    }

    return wrap({ ticket: newTicketBalance, displayTime: 5 }, device);
  }
}

export default new ReaderGatewayService();
