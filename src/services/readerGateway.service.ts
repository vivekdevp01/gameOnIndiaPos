// // // // src/services/readerGateway.service.ts
// // // import { Transaction } from "sequelize";
// // // import sequelize from "../db/models/sequelize";
// // // import Device from "../db/models/device";
// // // import SoftPlaySession from "../db/models/softPlaySession";
// // // import Customer from "../db/models/customer";
// // // import cardRepository from "../repositories/card.repository";
// // // import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// // // import { signResponseResult } from "../utils/helpers/sign.helper";
// // // import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";

// // // const DEFAULT_DEVICE_CONFIG = {
// // //   scErrorTxtId0: "OUT OF",
// // //   scErrorTxtId1: "ORDER",
// // //   disableState: 0,
// // //   inputPolarity: 1,
// // //   inputPulseWidth: 50,
// // //   inputSpeed: 4,
// // //   outputPolarity: 1,
// // //   ouputPulseWidth: 40,
// // //   outputSpeed: 4,
// // //   toLastUser: 1,
// // //   hopperTimeout: 40,
// // //   rfidTapDelay: 5000,
// // //   maximumPoints: 10000,
// // // };

// // // const GAME_CARD_DISPLAY: Record<
// // //   "master" | "technician" | "soft_play_exit" | "party",
// // //   { label: string; sub: string; color: string }
// // // > = {
// // //   master: { label: "MASTER CARD", sub: "Unlimited Access", color: "255,215,0" },
// // //   technician: { label: "TECHNICIAN", sub: "Test Mode", color: "0,150,255" },
// // //   soft_play_exit: {
// // //     label: "GATE ACCESS",
// // //     sub: "Have a great time",
// // //     color: "0,255,255",
// // //   },
// // //   party: { label: "PARTY CARD", sub: "Have fun Playing", color: "255,0,255" },
// // // };

// // // function wrap(result: Record<string, unknown>, device: Device) {
// // //   const timestamp = Date.now();
// // //   return {
// // //     return_code: 0,
// // //     return_msg: "",
// // //     result,
// // //     timestamp,
// // //     sign: signResponseResult(result, timestamp, device.secretKey ?? ""),
// // //   };
// // // }

// // // function resolveCardName(card: any): string | undefined {
// // //   return card?.Customer?.name;
// // // }

// // // function effectivePrice(device: Device, isVip: boolean): number {
// // //   if (isVip && device.vipPrice != null) {
// // //     return parseFloat(device.vipPrice);
// // //   }
// // //   return parseFloat(device.price);
// // // }

// // // class ReaderGatewayService {
// // //   getTime() {
// // //     return {
// // //       return_code: 0,
// // //       return_msg: "",
// // //       result: { time: new Date().toISOString().replace("T", " ").slice(0, 19) },
// // //       timestamp: Date.now(),
// // //     };
// // //   }

// // //   getDeviceInfo(device: Device) {
// // //     return wrap(
// // //       {
// // //         ...DEFAULT_DEVICE_CONFIG,
// // //         ...((device.config as Record<string, unknown>) ?? {}),
// // //         disableState: device.status === "active" ? 0 : 1,
// // //       },
// // //       device,
// // //     );
// // //   }

// // //   getBusinessParams(device: Device) {
// // //     if (device.balanceCheckDevice === 1) {
// // //       return wrap(
// // //         {
// // //           balanceCheckDevice: 1,
// // //           scTmpId: "5",
// // //           scTmpTxtId50: "Check your",
// // //           scTmpTxtId51: "balance here",
// // //           ledLightColor: "0,255,0",
// // //         },
// // //         device,
// // //       );
// // //     }
// // //     if (device.balanceCheckDevice === 3) {
// // //       return wrap(
// // //         {
// // //           balanceCheckDevice: 3,
// // //           scTmpId: "0",
// // //           scTmpTxtId00: "Swipe your",
// // //           scTmpTxtId01: "Card to Play",
// // //           ledLightColor: "0,255,0",
// // //         },
// // //         device,
// // //       );
// // //     }

// // //     if (device.vipPrice != null) {
// // //       return wrap(
// // //         {
// // //           balanceCheckDevice: 0,
// // //           scTmpId: "1",
// // //           scTmpTxtId10: "Swipe your Card to Play",
// // //           scTmpTxtId11: `Price:${device.price}`,
// // //           scTmpTxtId13: `VIP:${device.vipPrice}`,
// // //           scTmpTxtId12: "",
// // //           ledLightColor: "0,255,0",
// // //         },
// // //         device,
// // //       );
// // //     }

// // //     return wrap(
// // //       {
// // //         balanceCheckDevice: 0,
// // //         scTmpId: "0",
// // //         scTmpTxtId00: "Swipe your",
// // //         scTmpTxtId01: "Card to Play",
// // //         scTmpTxtId02: `Price: ${device.price}`,
// // //         ledLightColor: "0,255,0",
// // //       },
// // //       device,
// // //     );
// // //   }

// // //   async cardSwipe(device: Device, body: { cardNo: string; requestId: number }) {
// // //     const card = await cardRepository.findByRfidForTenantWithCustomer(
// // //       device.tenantId,
// // //       body.cardNo,
// // //     );

// // //     if (!card) {
// // //       return wrap(
// // //         {
// // //           requestId: body.requestId,
// // //           cardNo: body.cardNo,
// // //           authorisedToPlay: 0,
// // //           scTmpId: "3",
// // //           scTmpTxtId30: "CARD NOT",
// // //           scTmpTxtId31: "FOUND",
// // //           scTmpTxtId32: "",
// // //           ledLightColor: "255,0,0",
// // //           displayTime: 5,
// // //         },
// // //         device,
// // //       );
// // //     }

// // //     // NEW - distinct message for a blocked card, instead of a generic
// // //     // "CARD NOT FOUND" - staff can immediately tell the difference
// // //     // between "no such card" and "this card was deliberately blocked"
// // //     // (e.g. reported lost/stolen). Still scTmpId "3" / red LED, same
// // //     // as every other rejection - just clearer text for this one case.
// // //     if (card.status === "blocked") {
// // //       return wrap(
// // //         {
// // //           deviceId: device.deviceId,
// // //           requestId: body.requestId,
// // //           cardNo: body.cardNo,
// // //           name: resolveCardName(card),
// // //           authorisedToPlay: 0,
// // //           scTmpId: "3",
// // //           scTmpTxtId30: "CARD",
// // //           scTmpTxtId31: "BLOCKED",
// // //           scTmpTxtId32: "",
// // //           ledLightColor: "255,0,0",
// // //           displayTime: 5,
// // //         },
// // //         device,
// // //       );
// // //     }

// // //     if (card.status !== "active") {
// // //       return wrap(
// // //         {
// // //           requestId: body.requestId,
// // //           cardNo: body.cardNo,
// // //           authorisedToPlay: 0,
// // //           scTmpId: "3",
// // //           scTmpTxtId30: "CARD NOT",
// // //           scTmpTxtId31: "FOUND",
// // //           scTmpTxtId32: "",
// // //           ledLightColor: "255,0,0",
// // //           displayTime: 5,
// // //         },
// // //         device,
// // //       );
// // //     }

// // //     const name = resolveCardName(card);

// // //     if (card.cardType !== "customer") {
// // //       if (card.expiresAt && new Date() > new Date(card.expiresAt)) {
// // //         return wrap(
// // //           {
// // //             deviceId: device.deviceId,
// // //             requestId: body.requestId,
// // //             cardNo: body.cardNo,
// // //             name,
// // //             authorisedToPlay: 0,
// // //             scTmpId: "3",
// // //             scTmpTxtId30: "CARD",
// // //             scTmpTxtId31: "EXPIRED",
// // //             scTmpTxtId32: "",
// // //             ledLightColor: "255,0,0",
// // //             displayTime: 5,
// // //           },
// // //           device,
// // //         );
// // //       }

// // //       const entitlement =
// // //         await cardGameEntitlementRepository.findActiveForCardAndDevice(
// // //           device.tenantId,
// // //           card.id,
// // //           device.id,
// // //         );

// // //       if (!entitlement) {
// // //         return wrap(
// // //           {
// // //             deviceId: device.deviceId,
// // //             requestId: body.requestId,
// // //             cardNo: body.cardNo,
// // //             name,
// // //             authorisedToPlay: 0,
// // //             scTmpId: "3",
// // //             scTmpTxtId30: "NOT",
// // //             scTmpTxtId31: "AUTHORISED",
// // //             scTmpTxtId32: "",
// // //             ledLightColor: "255,0,0",
// // //             displayTime: 5,
// // //           },
// // //           device,
// // //         );
// // //       }

// // //       if (
// // //         entitlement.maxPlays != null &&
// // //         entitlement.playsUsed >= entitlement.maxPlays
// // //       ) {
// // //         return wrap(
// // //           {
// // //             deviceId: device.deviceId,
// // //             requestId: body.requestId,
// // //             cardNo: body.cardNo,
// // //             name,
// // //             authorisedToPlay: 0,
// // //             scTmpId: "3",
// // //             scTmpTxtId30: "LIMIT",
// // //             scTmpTxtId31: "REACHED",
// // //             scTmpTxtId32: "",
// // //             ledLightColor: "255,0,0",
// // //             displayTime: 5,
// // //           },
// // //           device,
// // //         );
// // //       }

// // //       const display =
// // //         GAME_CARD_DISPLAY[card.cardType as keyof typeof GAME_CARD_DISPLAY];
// // //       // here, so this can never go negative.
// // //       const playsRemaining =
// // //         entitlement.maxPlays != null
// // //           ? `${entitlement.maxPlays - entitlement.playsUsed - 1} plays left`
// // //           : "Unlimited plays";

// // //       return wrap(
// // //         {
// // //           deviceId: device.deviceId,
// // //           requestId: body.requestId,
// // //           cardNo: body.cardNo,
// // //           name,
// // //           authorisedToPlay: 1,
// // //           scTmpId: "2",
// // //           scTmpTxtId20: display.label,
// // //           scTmpTxtId21: display.sub,
// // //           scTmpTxtId22: playsRemaining,
// // //           ledLightColor: display.color,
// // //           displayTime: 3,
// // //         },
// // //         device,
// // //       );
// // //     }

// // //     if (device.balanceCheckDevice === 1) {
// // //       return wrap(
// // //         {
// // //           deviceId: device.deviceId,
// // //           requestId: body.requestId,
// // //           cardNo: card.rfidUid,
// // //           name,
// // //           scTmpId: "6",
// // //           scTmpTxtId60: "Main Points",
// // //           scTmpTxtId61: `${card.mainBalance}`,
// // //           scTmpTxtId62: "Bonus Points",
// // //           scTmpTxtId63: `${card.bonusBalance}`,
// // //           scTmpTxtId64: "Total Points",
// // //           scTmpTxtId65: `${card.totalBalance}`,
// // //           scTmpTxtId66: "Total Tickets",
// // //           scTmpTxtId67: `${card.ticketBalance ?? 0}`,
// // //           ledLightColor: "0,255,0",
// // //           displayTime: 5,
// // //         },
// // //         device,
// // //       );
// // //     }

// // //     const isVip = (card as any).Customer?.isVip === true;
// // //     const price = effectivePrice(device, isVip);
// // //     const available = parseFloat(card.totalBalance);
// // //     const authorised = available >= price;
// // //     const balanceAfterThisPlay = (available - price).toFixed(2);

// // //     if (!authorised) {
// // //       return wrap(
// // //         {
// // //           deviceId: device.deviceId,
// // //           requestId: body.requestId,
// // //           cardNo: body.cardNo,
// // //           name,
// // //           authorisedToPlay: 0,
// // //           scTmpId: "3",
// // //           scTmpTxtId30: "INSUFFICIENT",
// // //           scTmpTxtId31: "POINTS",
// // //           scTmpTxtId32: `Points: ${available}`,
// // //           ledLightColor: "255,0,0",
// // //           displayTime: 5,
// // //         },
// // //         device,
// // //       );
// // //     }

// // //     return wrap(
// // //       {
// // //         deviceId: device.deviceId,
// // //         requestId: body.requestId,
// // //         cardNo: body.cardNo,
// // //         name,
// // //         authorisedToPlay: 1,
// // //         scTmpId: "2",
// // //         scTmpTxtId20: "Have fun",
// // //         scTmpTxtId21: "Playing",
// // //         scTmpTxtId22: isVip
// // //           ? `VIP Card Balance: ${balanceAfterThisPlay}`
// // //           : `Card Balance: ${balanceAfterThisPlay}`,
// // //         ledLightColor: "0,255,0",
// // //         displayTime: 3,
// // //       },
// // //       device,
// // //     );
// // //   }

// // //   async confirmPlay(
// // //     device: Device,
// // //     body: { cardNo: string; requestId: number; gameStatus: string },
// // //   ) {
// // //     const referenceId = `${device.deviceId}-${body.requestId}-confirm_play`;
// // //     const alreadyProcessed = await walletTransactionRepository.referenceExists(
// // //       device.tenantId,
// // //       referenceId,
// // //     );

// // //     if (!alreadyProcessed && body.gameStatus === "0") {
// // //       const cardRef = await cardRepository.findByRfidForTenant(
// // //         device.tenantId,
// // //         body.cardNo,
// // //       );
// // //       if (cardRef) {
// // //         await sequelize.transaction(async (transaction: Transaction) => {
// // //           const card = await cardRepository.findByIdForUpdate(
// // //             device.tenantId,
// // //             cardRef.id,
// // //             transaction,
// // //           );
// // //           if (!card) return;

// // //           if (card.cardType !== "customer") {
// // //             const entitlement =
// // //               await cardGameEntitlementRepository.findActiveForCardAndDeviceForUpdate(
// // //                 device.tenantId,
// // //                 card.id,
// // //                 device.id,
// // //                 transaction,
// // //               );
// // //             if (!entitlement) return;
// // //             if (
// // //               entitlement.maxPlays != null &&
// // //               entitlement.playsUsed >= entitlement.maxPlays
// // //             ) {
// // //               return;
// // //             }
// // //             await cardGameEntitlementRepository.incrementPlaysUsed(
// // //               entitlement.id,
// // //               transaction,
// // //             );

// // //             await cardRepository.updateForTenant(
// // //               device.tenantId,
// // //               card.id,
// // //               { lastPunchAt: new Date() } as any,
// // //               { transaction },
// // //             );

// // //             await walletTransactionRepository.createWithinTransaction(
// // //               device.tenantId,
// // //               {
// // //                 cardId: card.id,
// // //                 locationId: device.locationId,
// // //                 cashierId: null,
// // //                 type: "deduct",
// // //                 amountMain: "0.00",
// // //                 amountBonus: "0.00",
// // //                 amountTickets: 0,
// // //                 discountPct: "0.00",
// // //                 finalAmount: "0.00",
// // //                 paymentMode: null,
// // //                 packageId: null,
// // //                 referenceId,
// // //                 balanceAfterMain: card.mainBalance,
// // //                 balanceAfterBonus: card.bonusBalance,
// // //                 balanceAfterTickets: card.ticketBalance,
// // //                 cardType: card.cardType,
// // //                 deviceId: device.id, // FIXED - was missing, needed by the Usage Report to show which machine
// // //               },
// // //               transaction,
// // //             );
// // //             return;
// // //           }

// // //           const customerRecord = card.customerId
// // //             ? await Customer.findOne({
// // //                 where: { id: card.customerId, tenantId: device.tenantId },
// // //                 transaction,
// // //               })
// // //             : null;
// // //           const isVip = customerRecord?.isVip === true;
// // //           const price = effectivePrice(device, isVip);
// // //           const currentMain = parseFloat(card.mainBalance);
// // //           const currentBonus = parseFloat(card.bonusBalance);
// // //           const mainUsed = Math.min(currentMain, price);
// // //           const bonusUsed = price - mainUsed;
// // //           const newMain = (currentMain - mainUsed).toFixed(2);
// // //           const newBonus = (currentBonus - bonusUsed).toFixed(2);

// // //           await cardRepository.updateForTenant(
// // //             device.tenantId,
// // //             card.id,
// // //             {
// // //               mainBalance: newMain,
// // //               bonusBalance: newBonus,
// // //               lastPunchAt: new Date(),
// // //             } as any,
// // //             { transaction },
// // //           );

// // //           await walletTransactionRepository.createWithinTransaction(
// // //             device.tenantId,
// // //             {
// // //               cardId: card.id,
// // //               locationId: device.locationId,
// // //               cashierId: null,
// // //               type: "deduct",
// // //               amountMain: mainUsed.toFixed(2),
// // //               amountBonus: bonusUsed.toFixed(2),
// // //               amountTickets: 0,
// // //               discountPct: "0.00",
// // //               finalAmount: price.toFixed(2),
// // //               paymentMode: null,
// // //               packageId: null,
// // //               referenceId,
// // //               balanceAfterMain: newMain,
// // //               balanceAfterBonus: newBonus,
// // //               balanceAfterTickets: card.ticketBalance,
// // //               cardType: card.cardType,
// // //               deviceId: device.id, // FIXED - was missing, needed by the Usage Report to show which machine
// // //             },
// // //             transaction,
// // //           );

// // //           if (device.deviceType === "soft_play") {
// // //             const durationMinutes =
// // //               (device.config as Record<string, unknown> | null)
// // //                 ?.softPlayDurationMinutes ?? 60;
// // //             await SoftPlaySession.create(
// // //               {
// // //                 tenantId: device.tenantId,
// // //                 locationId: device.locationId,
// // //                 deviceId: device.id,
// // //                 cardId: card.id,
// // //                 checkedInAt: new Date(),
// // //                 durationMinutes: Number(durationMinutes),
// // //               } as any,
// // //               { transaction },
// // //             );
// // //           }
// // //         });
// // //       }
// // //     }

// // //     return wrap(
// // //       {
// // //         deviceId: device.deviceId,
// // //         requestId: body.requestId,
// // //         confirmedSucces: 1,
// // //       },
// // //       device,
// // //     );
// // //   }

// // //   async winTickets(
// // //     device: Device,
// // //     body: {
// // //       cardNo: string;
// // //       requestId: number;
// // //       ticketsWon: number;
// // //       ticketType?: number;
// // //     },
// // //   ) {
// // //     const referenceId = `${device.deviceId}-${body.requestId}-win_tickets`;
// // //     const alreadyProcessed = await walletTransactionRepository.referenceExists(
// // //       device.tenantId,
// // //       referenceId,
// // //     );

// // //     const cardRef = body.cardNo
// // //       ? await cardRepository.findByRfidForTenant(device.tenantId, body.cardNo)
// // //       : null;

// // //     if (!alreadyProcessed && cardRef) {
// // //       await sequelize.transaction(async (transaction: Transaction) => {
// // //         const card = await cardRepository.findByIdForUpdate(
// // //           device.tenantId,
// // //           cardRef.id,
// // //           transaction,
// // //         );
// // //         if (!card) return;

// // //         const newTicketBalance = (card.ticketBalance ?? 0) + body.ticketsWon;

// // //         await cardRepository.updateForTenant(
// // //           device.tenantId,
// // //           card.id,
// // //           { ticketBalance: newTicketBalance } as any,
// // //           { transaction },
// // //         );

// // //         await walletTransactionRepository.createWithinTransaction(
// // //           device.tenantId,
// // //           {
// // //             cardId: card.id,
// // //             locationId: device.locationId,
// // //             cashierId: null,
// // //             type: "ticket_credit",
// // //             amountMain: "0.00",
// // //             amountBonus: "0.00",
// // //             amountTickets: body.ticketsWon,
// // //             discountPct: "0.00",
// // //             finalAmount: "0.00",
// // //             paymentMode: null,
// // //             packageId: null,
// // //             referenceId,
// // //             balanceAfterMain: card.mainBalance,
// // //             balanceAfterBonus: card.bonusBalance,
// // //             balanceAfterTickets: newTicketBalance,
// // //             deviceId: device.id, // NEW - consistent device tracking on every wallet transaction
// // //           },
// // //           transaction,
// // //         );
// // //       });
// // //     }

// // //     const cardForResponse = body.cardNo
// // //       ? await cardRepository.findByRfidForTenantWithCustomer(
// // //           device.tenantId,
// // //           body.cardNo,
// // //         )
// // //       : null;

// // //     return wrap(
// // //       {
// // //         deviceId: device.deviceId,
// // //         requestId: body.requestId,
// // //         cardNo: body.cardNo,
// // //         name: resolveCardName(cardForResponse),
// // //         scTmpId: "4",
// // //         scTmpTxtId40: "You Won",
// // //         scTmpTxtId41: `${body.ticketsWon} Tickets`,
// // //         scTmpTxtId42: `Ticket Balance: ${cardForResponse?.ticketBalance ?? 0}`,
// // //         displayTime: 5,
// // //       },
// // //       device,
// // //     );
// // //   }

// // //   async saveTicket(
// // //     device: Device,
// // //     body: { comment?: string; value: number; cardNo: string },
// // //   ) {
// // //     const referenceId = `${device.deviceId}-save-${body.cardNo}-${Date.now()}`;
// // //     const cardRef = await cardRepository.findByRfidForTenant(
// // //       device.tenantId,
// // //       body.cardNo,
// // //     );
// // //     let newTicketBalance = cardRef?.ticketBalance ?? 0;

// // //     if (cardRef) {
// // //       await sequelize.transaction(async (transaction: Transaction) => {
// // //         const card = await cardRepository.findByIdForUpdate(
// // //           device.tenantId,
// // //           cardRef.id,
// // //           transaction,
// // //         );
// // //         if (!card) return;

// // //         newTicketBalance = (card.ticketBalance ?? 0) + body.value;

// // //         await cardRepository.updateForTenant(
// // //           device.tenantId,
// // //           card.id,
// // //           { ticketBalance: newTicketBalance } as any,
// // //           { transaction },
// // //         );

// // //         await walletTransactionRepository.createWithinTransaction(
// // //           device.tenantId,
// // //           {
// // //             cardId: card.id,
// // //             locationId: device.locationId,
// // //             cashierId: null,
// // //             type: "ticket_deposit",
// // //             amountMain: "0.00",
// // //             amountBonus: "0.00",
// // //             amountTickets: body.value,
// // //             discountPct: "0.00",
// // //             finalAmount: "0.00",
// // //             paymentMode: null,
// // //             packageId: null,
// // //             referenceId,
// // //             balanceAfterMain: card.mainBalance,
// // //             balanceAfterBonus: card.bonusBalance,
// // //             balanceAfterTickets: newTicketBalance,
// // //             deviceId: device.id, // NEW
// // //           },
// // //           transaction,
// // //         );
// // //       });
// // //     }

// // //     return wrap({ ticket: newTicketBalance, displayTime: 5 }, device);
// // //   }
// // // }

// // // export default new ReaderGatewayService();

// // // src/services/readerGateway.service.ts
// // import { Transaction } from "sequelize";
// // import sequelize from "../db/models/sequelize";
// // import Device from "../db/models/device";
// // import SoftPlaySession from "../db/models/softPlaySession";
// // import Customer from "../db/models/customer";
// // import DeviceThemeAsset from "../db/models/deviceThemeAsset";
// // import DeviceFirmwareVersion from "../db/models/deviceFirmwareVersion";
// // import cardRepository from "../repositories/card.repository";
// // import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// // import { signResponseResult } from "../utils/helpers/sign.helper";
// // import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";

// // const DEFAULT_DEVICE_CONFIG = {
// //   scErrorTxtId0: "OUT OF",
// //   scErrorTxtId1: "ORDER",
// //   disableState: 0,
// //   inputPolarity: 1,
// //   inputPulseWidth: 50,
// //   inputSpeed: 4,
// //   outputPolarity: 1,
// //   ouputPulseWidth: 40,
// //   outputSpeed: 4,
// //   toLastUser: 1,
// //   hopperTimeout: 40,
// //   rfidTapDelay: 5000,
// //   maximumPoints: 10000,
// // };

// // const GAME_CARD_DISPLAY: Record<
// //   "master" | "technician" | "soft_play_exit" | "party",
// //   { label: string; sub: string; color: string }
// // > = {
// //   master: { label: "MASTER CARD", sub: "Unlimited Access", color: "255,215,0" },
// //   technician: { label: "TECHNICIAN", sub: "Test Mode", color: "0,150,255" },
// //   soft_play_exit: {
// //     label: "GATE ACCESS",
// //     sub: "Have a great time",
// //     color: "0,255,255",
// //   },
// //   party: { label: "PARTY CARD", sub: "Have fun Playing", color: "255,0,255" },
// // };

// // function wrap(result: Record<string, unknown>, device: Device) {
// //   const timestamp = Date.now();
// //   return {
// //     return_code: 0,
// //     return_msg: "",
// //     result,
// //     timestamp,
// //     sign: signResponseResult(result, timestamp, device.secretKey ?? ""),
// //   };
// // }

// // function resolveCardName(card: any): string | undefined {
// //   return card?.Customer?.name;
// // }

// // function effectivePrice(device: Device, isVip: boolean): number {
// //   if (isVip && device.vipPrice != null) {
// //     return parseFloat(device.vipPrice);
// //   }
// //   return parseFloat(device.price);
// // }

// // // §3.2 DEV_INFO's V15/V22 additions (ticketType, DBPInterval,
// // // numberOfPulses), per-device from the columns added in this round -
// // // falls back to sane defaults for devices created before this change.
// // function buildDeviceInfoExtras(device: Device) {
// //   return {
// //     ticketType: device.ticketType ?? 1, // 0: E-ticket, 1: Physical - this tenant's real hardware always dispenses physical
// //     DBPInterval: device.dbpInterval ?? 60,
// //     numberOfPulses: device.numberOfPulses ?? 1,
// //   };
// // }

// // class ReaderGatewayService {
// //   getTime() {
// //     return {
// //       return_code: 0,
// //       return_msg: "",
// //       result: { time: new Date().toISOString().replace("T", " ").slice(0, 19) },
// //       timestamp: Date.now(),
// //     };
// //   }

// //   getDeviceInfo(device: Device) {
// //     return wrap(
// //       {
// //         ...DEFAULT_DEVICE_CONFIG,
// //         ...((device.config as Record<string, unknown>) ?? {}),
// //         ...buildDeviceInfoExtras(device),
// //         disableState: device.status === "active" ? 0 : 1,
// //       },
// //       device,
// //     );
// //   }

// //   getBusinessParams(device: Device) {
// //     if (device.balanceCheckDevice === 1) {
// //       return wrap(
// //         {
// //           balanceCheckDevice: 1,
// //           scTmpId: "5",
// //           scTmpTxtId50: "Check your",
// //           scTmpTxtId51: "balance here",
// //           ledLightColor: "0,255,0",
// //         },
// //         device,
// //       );
// //     }

// //     // "Only Save Ticket" mode (§3.3). Already a valid value per
// //     // device.controller.ts's own Swagger docs, but GET_BPARAM never
// //     // had a branch for it before. The doc gives no dedicated scTmpId
// //     // for this state, so this reuses the plain template (scTmpId
// //     // "0") with save-ticket wording - a judgment call in the absence
// //     // of a specified template.
// //     if (device.balanceCheckDevice === 2) {
// //       return wrap(
// //         {
// //           balanceCheckDevice: 2,
// //           scTmpId: "0",
// //           scTmpTxtId00: "Insert Tickets",
// //           scTmpTxtId01: "to Save",
// //           scTmpTxtId02: "",
// //           ledLightColor: "0,255,0",
// //         },
// //         device,
// //       );
// //     }

// //     if (device.balanceCheckDevice === 3) {
// //       return wrap(
// //         {
// //           balanceCheckDevice: 3,
// //           scTmpId: "0",
// //           scTmpTxtId00: "Swipe your",
// //           scTmpTxtId01: "Card to Play",
// //           ledLightColor: "0,255,0",
// //         },
// //         device,
// //       );
// //     }

// //     if (device.vipPrice != null) {
// //       return wrap(
// //         {
// //           balanceCheckDevice: 0,
// //           scTmpId: "1",
// //           scTmpTxtId10: "Swipe your Card to Play",
// //           scTmpTxtId11: `Price:${device.price}`,
// //           scTmpTxtId13: `VIP:${device.vipPrice}`,
// //           scTmpTxtId12: "",
// //           ledLightColor: "0,255,0",
// //         },
// //         device,
// //       );
// //     }

// //     return wrap(
// //       {
// //         balanceCheckDevice: 0,
// //         scTmpId: "0",
// //         scTmpTxtId00: "Swipe your",
// //         scTmpTxtId01: "Card to Play",
// //         scTmpTxtId02: `Price: ${device.price}`,
// //         ledLightColor: "0,255,0",
// //       },
// //       device,
// //     );
// //   }

// //   async cardSwipe(device: Device, body: { cardNo: string; requestId: number }) {
// //     const card = await cardRepository.findByRfidForTenantWithCustomer(
// //       device.tenantId,
// //       body.cardNo,
// //     );

// //     if (!card) {
// //       return wrap(
// //         {
// //           requestId: body.requestId,
// //           cardNo: body.cardNo,
// //           authorisedToPlay: 0,
// //           scTmpId: "3",
// //           scTmpTxtId30: "CARD NOT",
// //           scTmpTxtId31: "FOUND",
// //           scTmpTxtId32: "",
// //           ledLightColor: "255,0,0",
// //           displayTime: 5,
// //         },
// //         device,
// //       );
// //     }

// //     if (card.status === "blocked") {
// //       return wrap(
// //         {
// //           deviceId: device.deviceId,
// //           requestId: body.requestId,
// //           cardNo: body.cardNo,
// //           name: resolveCardName(card),
// //           authorisedToPlay: 0,
// //           scTmpId: "3",
// //           scTmpTxtId30: "CARD",
// //           scTmpTxtId31: "BLOCKED",
// //           scTmpTxtId32: "",
// //           ledLightColor: "255,0,0",
// //           displayTime: 5,
// //         },
// //         device,
// //       );
// //     }

// //     if (card.status !== "active") {
// //       return wrap(
// //         {
// //           requestId: body.requestId,
// //           cardNo: body.cardNo,
// //           authorisedToPlay: 0,
// //           scTmpId: "3",
// //           scTmpTxtId30: "CARD NOT",
// //           scTmpTxtId31: "FOUND",
// //           scTmpTxtId32: "",
// //           ledLightColor: "255,0,0",
// //           displayTime: 5,
// //         },
// //         device,
// //       );
// //     }

// //     const name = resolveCardName(card);

// //     if (card.cardType !== "customer") {
// //       if (card.expiresAt && new Date() > new Date(card.expiresAt)) {
// //         return wrap(
// //           {
// //             deviceId: device.deviceId,
// //             requestId: body.requestId,
// //             cardNo: body.cardNo,
// //             name,
// //             authorisedToPlay: 0,
// //             scTmpId: "3",
// //             scTmpTxtId30: "CARD",
// //             scTmpTxtId31: "EXPIRED",
// //             scTmpTxtId32: "",
// //             ledLightColor: "255,0,0",
// //             displayTime: 5,
// //           },
// //           device,
// //         );
// //       }

// //       const entitlement =
// //         await cardGameEntitlementRepository.findActiveForCardAndDevice(
// //           device.tenantId,
// //           card.id,
// //           device.id,
// //         );

// //       if (!entitlement) {
// //         return wrap(
// //           {
// //             deviceId: device.deviceId,
// //             requestId: body.requestId,
// //             cardNo: body.cardNo,
// //             name,
// //             authorisedToPlay: 0,
// //             scTmpId: "3",
// //             scTmpTxtId30: "NOT",
// //             scTmpTxtId31: "AUTHORISED",
// //             scTmpTxtId32: "",
// //             ledLightColor: "255,0,0",
// //             displayTime: 5,
// //           },
// //           device,
// //         );
// //       }

// //       if (
// //         entitlement.maxPlays != null &&
// //         entitlement.playsUsed >= entitlement.maxPlays
// //       ) {
// //         return wrap(
// //           {
// //             deviceId: device.deviceId,
// //             requestId: body.requestId,
// //             cardNo: body.cardNo,
// //             name,
// //             authorisedToPlay: 0,
// //             scTmpId: "3",
// //             scTmpTxtId30: "LIMIT",
// //             scTmpTxtId31: "REACHED",
// //             scTmpTxtId32: "",
// //             ledLightColor: "255,0,0",
// //             displayTime: 5,
// //           },
// //           device,
// //         );
// //       }

// //       const display =
// //         GAME_CARD_DISPLAY[card.cardType as keyof typeof GAME_CARD_DISPLAY];
// //       const playsRemaining =
// //         entitlement.maxPlays != null
// //           ? `${entitlement.maxPlays - entitlement.playsUsed - 1} plays left`
// //           : "Unlimited plays";

// //       return wrap(
// //         {
// //           deviceId: device.deviceId,
// //           requestId: body.requestId,
// //           cardNo: body.cardNo,
// //           name,
// //           authorisedToPlay: 1,
// //           scTmpId: "2",
// //           scTmpTxtId20: display.label,
// //           scTmpTxtId21: display.sub,
// //           scTmpTxtId22: playsRemaining,
// //           ledLightColor: display.color,
// //           displayTime: 3,
// //         },
// //         device,
// //       );
// //     }

// //     if (device.balanceCheckDevice === 1) {
// //       return wrap(
// //         {
// //           deviceId: device.deviceId,
// //           requestId: body.requestId,
// //           cardNo: card.rfidUid,
// //           name,
// //           scTmpId: "6",
// //           scTmpTxtId60: "Cash Balance",
// //           scTmpTxtId61: `${card.mainBalance}`,
// //           scTmpTxtId62: "BonusBalance",
// //           scTmpTxtId63: `${card.bonusBalance}`,
// //           scTmpTxtId64: "TimePlay Balance",
// //           scTmpTxtId65: `${card.timePlayBalance ?? 0}`,
// //           scTmpTxtId66: "Ticket Balance",
// //           scTmpTxtId67: `${card.ticketBalance ?? 0}`,
// //           ledLightColor: "0,255,0",
// //           displayTime: 5,
// //         },
// //         device,
// //       );
// //     }

// //     const isVip = (card as any).Customer?.isVip === true;
// //     const price = effectivePrice(device, isVip);
// //     const available = parseFloat(card.totalBalance);
// //     const authorised = available >= price;
// //     const balanceAfterThisPlay = (available - price).toFixed(2);

// //     if (!authorised) {
// //       return wrap(
// //         {
// //           deviceId: device.deviceId,
// //           requestId: body.requestId,
// //           cardNo: body.cardNo,
// //           name,
// //           authorisedToPlay: 0,
// //           scTmpId: "3",
// //           scTmpTxtId30: "INSUFFICIENT",
// //           scTmpTxtId31: "POINTS",
// //           scTmpTxtId32: `Points: ${available}`,
// //           ledLightColor: "255,0,0",
// //           displayTime: 5,
// //         },
// //         device,
// //       );
// //     }

// //     return wrap(
// //       {
// //         deviceId: device.deviceId,
// //         requestId: body.requestId,
// //         cardNo: body.cardNo,
// //         name,
// //         authorisedToPlay: 1,
// //         scTmpId: "2",
// //         scTmpTxtId20: "Have fun",
// //         scTmpTxtId21: "Playing",
// //         scTmpTxtId22: isVip
// //           ? `VIP Card Balance: ${balanceAfterThisPlay}`
// //           : `Card Balance: ${balanceAfterThisPlay}`,
// //         ledLightColor: "0,255,0",
// //         displayTime: 3,
// //       },
// //       device,
// //     );
// //   }

// //   async confirmPlay(
// //     device: Device,
// //     body: { cardNo: string; requestId: number; gameStatus: string },
// //   ) {
// //     const referenceId = `${device.deviceId}-${body.requestId}-confirm_play`;
// //     const alreadyProcessed = await walletTransactionRepository.referenceExists(
// //       device.tenantId,
// //       referenceId,
// //     );

// //     if (!alreadyProcessed && body.gameStatus === "0") {
// //       const cardRef = await cardRepository.findByRfidForTenant(
// //         device.tenantId,
// //         body.cardNo,
// //       );
// //       if (cardRef) {
// //         await sequelize.transaction(async (transaction: Transaction) => {
// //           const card = await cardRepository.findByIdForUpdate(
// //             device.tenantId,
// //             cardRef.id,
// //             transaction,
// //           );
// //           if (!card) return;

// //           if (card.cardType !== "customer") {
// //             const entitlement =
// //               await cardGameEntitlementRepository.findActiveForCardAndDeviceForUpdate(
// //                 device.tenantId,
// //                 card.id,
// //                 device.id,
// //                 transaction,
// //               );
// //             if (!entitlement) return;
// //             if (
// //               entitlement.maxPlays != null &&
// //               entitlement.playsUsed >= entitlement.maxPlays
// //             ) {
// //               return;
// //             }
// //             await cardGameEntitlementRepository.incrementPlaysUsed(
// //               entitlement.id,
// //               transaction,
// //             );

// //             await cardRepository.updateForTenant(
// //               device.tenantId,
// //               card.id,
// //               { lastPunchAt: new Date() } as any,
// //               { transaction },
// //             );

// //             await walletTransactionRepository.createWithinTransaction(
// //               device.tenantId,
// //               {
// //                 cardId: card.id,
// //                 locationId: device.locationId,
// //                 cashierId: null,
// //                 type: "deduct",
// //                 amountMain: "0.00",
// //                 amountBonus: "0.00",
// //                 amountTickets: 0,
// //                 discountPct: "0.00",
// //                 finalAmount: "0.00",
// //                 paymentMode: null,
// //                 packageId: null,
// //                 referenceId,
// //                 balanceAfterMain: card.mainBalance,
// //                 balanceAfterBonus: card.bonusBalance,
// //                 balanceAfterTickets: card.ticketBalance,
// //                 cardType: card.cardType,
// //                 deviceId: device.id,
// //               },
// //               transaction,
// //             );
// //             return;
// //           }

// //           const customerRecord = card.customerId
// //             ? await Customer.findOne({
// //                 where: { id: card.customerId, tenantId: device.tenantId },
// //                 transaction,
// //               })
// //             : null;
// //           const isVip = customerRecord?.isVip === true;
// //           const price = effectivePrice(device, isVip);
// //           const currentMain = parseFloat(card.mainBalance);
// //           const currentBonus = parseFloat(card.bonusBalance);
// //           const mainUsed = Math.min(currentMain, price);
// //           const bonusUsed = price - mainUsed;
// //           const newMain = (currentMain - mainUsed).toFixed(2);
// //           const newBonus = (currentBonus - bonusUsed).toFixed(2);

// //           await cardRepository.updateForTenant(
// //             device.tenantId,
// //             card.id,
// //             {
// //               mainBalance: newMain,
// //               bonusBalance: newBonus,
// //               lastPunchAt: new Date(),
// //             } as any,
// //             { transaction },
// //           );

// //           await walletTransactionRepository.createWithinTransaction(
// //             device.tenantId,
// //             {
// //               cardId: card.id,
// //               locationId: device.locationId,
// //               cashierId: null,
// //               type: "deduct",
// //               amountMain: mainUsed.toFixed(2),
// //               amountBonus: bonusUsed.toFixed(2),
// //               amountTickets: 0,
// //               discountPct: "0.00",
// //               finalAmount: price.toFixed(2),
// //               paymentMode: null,
// //               packageId: null,
// //               referenceId,
// //               balanceAfterMain: newMain,
// //               balanceAfterBonus: newBonus,
// //               balanceAfterTickets: card.ticketBalance,
// //               cardType: card.cardType,
// //               deviceId: device.id,
// //             },
// //             transaction,
// //           );

// //           if (device.deviceType === "soft_play") {
// //             const durationMinutes =
// //               (device.config as Record<string, unknown> | null)
// //                 ?.softPlayDurationMinutes ?? 60;
// //             await SoftPlaySession.create(
// //               {
// //                 tenantId: device.tenantId,
// //                 locationId: device.locationId,
// //                 deviceId: device.id,
// //                 cardId: card.id,
// //                 checkedInAt: new Date(),
// //                 durationMinutes: Number(durationMinutes),
// //               } as any,
// //               { transaction },
// //             );
// //           }
// //         });
// //       }
// //     }

// //     return wrap(
// //       {
// //         deviceId: device.deviceId,
// //         requestId: body.requestId,
// //         confirmedSucces: 1,
// //       },
// //       device,
// //     );
// //   }

// //   async winTickets(
// //     device: Device,
// //     body: {
// //       cardNo: string;
// //       requestId: number;
// //       ticketsWon: number;
// //       ticketType?: number;
// //     },
// //   ) {
// //     const referenceId = `${device.deviceId}-${body.requestId}-win_tickets`;
// //     const alreadyProcessed = await walletTransactionRepository.referenceExists(
// //       device.tenantId,
// //       referenceId,
// //     );

// //     // Per the doc: "When ticketType=1, cardNo is set to """. This
// //     // tenant's hardware always reports ticketType=1 (Physical), so
// //     // cardNo will genuinely always arrive empty here in practice -
// //     // meaning this credit-to-card block never runs for this tenant's
// //     // real machines. That's doc-consistent behavior, not a bug: a
// //     // physical-ticket machine just dispenses tickets; SAVE_TICKET is
// //     // the separate event that actually deposits counted tickets onto
// //     // a card. Left exactly as-is pending explicit confirmation to
// //     // change it.
// //     const cardRef = body.cardNo
// //       ? await cardRepository.findByRfidForTenant(device.tenantId, body.cardNo)
// //       : null;

// //     if (!alreadyProcessed && cardRef) {
// //       await sequelize.transaction(async (transaction: Transaction) => {
// //         const card = await cardRepository.findByIdForUpdate(
// //           device.tenantId,
// //           cardRef.id,
// //           transaction,
// //         );
// //         if (!card) return;

// //         const newTicketBalance = (card.ticketBalance ?? 0) + body.ticketsWon;

// //         await cardRepository.updateForTenant(
// //           device.tenantId,
// //           card.id,
// //           { ticketBalance: newTicketBalance } as any,
// //           { transaction },
// //         );

// //         await walletTransactionRepository.createWithinTransaction(
// //           device.tenantId,
// //           {
// //             cardId: card.id,
// //             locationId: device.locationId,
// //             cashierId: null,
// //             type: "ticket_credit",
// //             amountMain: "0.00",
// //             amountBonus: "0.00",
// //             amountTickets: body.ticketsWon,
// //             discountPct: "0.00",
// //             finalAmount: "0.00",
// //             paymentMode: null,
// //             packageId: null,
// //             referenceId,
// //             balanceAfterMain: card.mainBalance,
// //             balanceAfterBonus: card.bonusBalance,
// //             balanceAfterTickets: newTicketBalance,
// //             deviceId: device.id,
// //             // body.ticketType (0: E-ticket, 1: Physical, sent on
// //             // every WIN_TICKETS call) is now genuinely persisted on
// //             // wallet_transactions.ticket_type. Falls back to 1
// //             // (Physical) to match this tenant's real hardware when
// //             // the reader omits it.
// //             ticketType: (body.ticketType as 0 | 1) ?? 1,
// //           },
// //           transaction,
// //         );
// //       });
// //     }

// //     const cardForResponse = body.cardNo
// //       ? await cardRepository.findByRfidForTenantWithCustomer(
// //           device.tenantId,
// //           body.cardNo,
// //         )
// //       : null;

// //     return wrap(
// //       {
// //         deviceId: device.deviceId,
// //         requestId: body.requestId,
// //         cardNo: body.cardNo,
// //         name: resolveCardName(cardForResponse),
// //         scTmpId: "4",
// //         scTmpTxtId40: "You Won",
// //         scTmpTxtId41: `${body.ticketsWon} Tickets`,
// //         scTmpTxtId42: `Ticket Balance: ${cardForResponse?.ticketBalance ?? 0}`,
// //         displayTime: 5,
// //       },
// //       device,
// //     );
// //   }

// //   async saveTicket(
// //     device: Device,
// //     body: { comment?: string; value: number; cardNo: string },
// //   ) {
// //     const referenceId = `${device.deviceId}-save-${body.cardNo}-${Date.now()}`;
// //     const cardRef = await cardRepository.findByRfidForTenant(
// //       device.tenantId,
// //       body.cardNo,
// //     );
// //     let newTicketBalance = cardRef?.ticketBalance ?? 0;

// //     if (cardRef) {
// //       await sequelize.transaction(async (transaction: Transaction) => {
// //         const card = await cardRepository.findByIdForUpdate(
// //           device.tenantId,
// //           cardRef.id,
// //           transaction,
// //         );
// //         if (!card) return;

// //         newTicketBalance = (card.ticketBalance ?? 0) + body.value;

// //         await cardRepository.updateForTenant(
// //           device.tenantId,
// //           card.id,
// //           { ticketBalance: newTicketBalance } as any,
// //           { transaction },
// //         );

// //         await walletTransactionRepository.createWithinTransaction(
// //           device.tenantId,
// //           {
// //             cardId: card.id,
// //             locationId: device.locationId,
// //             cashierId: null,
// //             type: "ticket_deposit",
// //             amountMain: "0.00",
// //             amountBonus: "0.00",
// //             amountTickets: body.value,
// //             discountPct: "0.00",
// //             finalAmount: "0.00",
// //             paymentMode: null,
// //             packageId: null,
// //             referenceId,
// //             balanceAfterMain: card.mainBalance,
// //             balanceAfterBonus: card.bonusBalance,
// //             balanceAfterTickets: newTicketBalance,
// //             deviceId: device.id,
// //           },
// //           transaction,
// //         );
// //       });
// //     }

// //     return wrap({ ticket: newTicketBalance, displayTime: 5 }, device);
// //   }

// //   // §3.7 getDeviceTheme. Reads device.theme (populated by the
// //   // admin-side theme upload, not by this call) and reformats it into
// //   // the vendor's exact response shape. Also tells the reader whether
// //   // a firmware update is pending by comparing the version it reports
// //   // (ModuleVer, confirmed as the field the vendor's own demo tool
// //   // compares against) to whichever firmware row is currently marked
// //   // isCurrent.
// //   async getDeviceTheme(
// //     device: Device,
// //     body: { deviceId: string; ModuleVer?: string; ReaderVer?: string },
// //   ) {
// //     const theme = (device.theme as Record<string, any>) ?? {};

// //     const currentFirmware = await DeviceFirmwareVersion.findOne({
// //       where: { isCurrent: true },
// //     });
// //     const deviceVersion = body.ModuleVer ?? body.ReaderVer;
// //     const updateFirmware =
// //       currentFirmware &&
// //       deviceVersion &&
// //       deviceVersion !== currentFirmware.version
// //         ? 1
// //         : 0;

// //     // Matches the doc field-for-field. soundTicket/soundCoin/
// //     // idleAdState/idleAdInterval always present with defaults (the
// //     // doc shows them present in every example); shopLogo/back/
// //     // updateFirmware/imageList are OMITTED entirely when there's
// //     // nothing to say ("没有时，无此属性" appears next to each of
// //     // these in the doc).
// //     const result: Record<string, unknown> = {
// //       soundTicket: theme.soundTicket ?? 1,
// //       soundCoin: theme.soundCoin ?? 1,
// //       idleAdState: theme.idleAdState ?? 0,
// //       idleAdInterval: theme.idleAdInterval ?? 3,
// //     };
// //     if (theme.shopLogo) result.shopLogo = theme.shopLogo;
// //     if (theme.backImg || theme.frontColor) {
// //       result.back = {
// //         ...(theme.backImg ? { backImg: theme.backImg } : {}),
// //         ...(theme.frontColor ? { frontColor: theme.frontColor } : {}),
// //       };
// //     }
// //     if (Array.isArray(theme.imageList) && theme.imageList.length > 0) {
// //       // Doc shows imageList as an array of {path: "..."} OBJECTS,
// //       // not plain filename strings.
// //       result.imageList = theme.imageList
// //         .slice(0, 3)
// //         .map((img: any) => ({ path: img.path }));
// //     }
// //     if (updateFirmware) result.updateFirmware = 1;

// //     return wrap(result, device);
// //   }

// //   // §3.8 DownloadImg. Looks the image up by filename ALONE
// //   // (device_theme_assets.filename has a UNIQUE constraint) - the
// //   // vendor protocol's own DownloadImg request carries no deviceId at
// //   // all, so filenames are server-generated UUIDs at upload time
// //   // (see device.service.ts's updateDeviceTheme), making this lookup
// //   // both fast (indexed) and safe (a filename can never be guessed
// //   // across tenants). Images here are always well under the vendor's
// //   // own stated size limits (65-100KB), so this always returns the
// //   // FULL file regardless of the offset/len the reader asked for - no
// //   // chunking needed at this size.
// //   async downloadImg(params: {
// //     name: string;
// //     type: number;
// //   }): Promise<{ buffer: Buffer; contentType: string } | null> {
// //     const asset = await DeviceThemeAsset.findOne({
// //       where: { filename: params.name },
// //     });
// //     if (!asset) return null;

// //     const res = await fetch(asset.cloudinaryUrl);
// //     if (!res.ok) return null;
// //     const arrayBuffer = await res.arrayBuffer();
// //     return {
// //       buffer: Buffer.from(arrayBuffer),
// //       contentType: res.headers.get("content-type") ?? "image/png",
// //     };
// //   }

// //   // §3.9 getUpdateFile. Genuinely chunked, unlike downloadImg -
// //   // firmware files run 1MB+, so offset+len is respected via an HTTP
// //   // Range request against Cloudinary's own CDN URL (Cloudinary
// //   // supports Range on "raw" resources), rather than fetching and
// //   // re-slicing the whole file on every chunk request. deviceId is
// //   // present in the vendor doc's own getUpdateFile example, unlike
// //   // DownloadImg, so no filename-based workaround is needed here.
// //   async getUpdateFile(params: {
// //     deviceId: string;
// //     currver: string;
// //     offset: number;
// //     len: number;
// //   }): Promise<{ buffer: Buffer; totalSize: number } | null> {
// //     const firmware = await DeviceFirmwareVersion.findOne({
// //       where: { isCurrent: true },
// //     });
// //     if (!firmware) return null;

// //     const rangeEnd = params.offset + params.len - 1;
// //     const res = await fetch(firmware.fileUrl, {
// //       headers: { Range: `bytes=${params.offset}-${rangeEnd}` },
// //     });
// //     if (!res.ok && res.status !== 206) return null;
// //     const arrayBuffer = await res.arrayBuffer();
// //     return {
// //       buffer: Buffer.from(arrayBuffer),
// //       totalSize: firmware.fileSizeBytes,
// //     };
// //   }
// // }

// // export default new ReaderGatewayService();

// // src/services/readerGateway.service.ts
// import { Transaction } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import Device from "../db/models/device";
// import SoftPlaySession from "../db/models/softPlaySession";
// import Customer from "../db/models/customer";
// import DeviceThemeAsset from "../db/models/deviceThemeAsset";
// import DeviceFirmwareVersion from "../db/models/deviceFirmwareVersion";
// import cardRepository from "../repositories/card.repository";
// import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// import { signResponseResult } from "../utils/helpers/sign.helper";
// import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";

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
// };

// const GAME_CARD_DISPLAY: Record<
//   "master" | "technician" | "soft_play_exit" | "party",
//   { label: string; sub: string; color: string }
// > = {
//   master: { label: "MASTER CARD", sub: "Unlimited Access", color: "255,215,0" },
//   technician: { label: "TECHNICIAN", sub: "Test Mode", color: "0,150,255" },
//   soft_play_exit: {
//     label: "GATE ACCESS",
//     sub: "Have a great time",
//     color: "0,255,255",
//   },
//   party: { label: "PARTY CARD", sub: "Have fun Playing", color: "255,0,255" },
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

// function resolveCardName(card: any): string | undefined {
//   return card?.Customer?.name;
// }

// function effectivePrice(device: Device, isVip: boolean): number {
//   if (isVip && device.vipPrice != null) {
//     return parseFloat(device.vipPrice);
//   }
//   return parseFloat(device.price);
// }

// // §3.2 DEV_INFO's V15/V22 additions (ticketType, DBPInterval,
// // numberOfPulses), per-device from the columns added in this round -
// // falls back to sane defaults for devices created before this change.
// function buildDeviceInfoExtras(device: Device) {
//   return {
//     ticketType: device.ticketType ?? 1, // 0: E-ticket, 1: Physical - this tenant's real hardware always dispenses physical
//     DBPInterval: device.dbpInterval ?? 60,
//     numberOfPulses: device.numberOfPulses ?? 1,
//   };
// }

// class ReaderGatewayService {
//   getTime() {
//     return {
//       return_code: 0,
//       return_msg: "",
//       result: { time: new Date().toISOString().replace("T", " ").slice(0, 19) },
//       timestamp: Date.now(),
//     };
//   }

//   getDeviceInfo(device: Device) {
//     return wrap(
//       {
//         ...DEFAULT_DEVICE_CONFIG,
//         ...((device.config as Record<string, unknown>) ?? {}),
//         ...buildDeviceInfoExtras(device),
//         disableState: device.status === "active" ? 0 : 1,
//       },
//       device,
//     );
//   }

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

//     // "Only Save Ticket" mode (§3.3). Already a valid value per
//     // device.controller.ts's own Swagger docs, but GET_BPARAM never
//     // had a branch for it before. The doc gives no dedicated scTmpId
//     // for this state, so this reuses the plain template (scTmpId
//     // "0") with save-ticket wording - a judgment call in the absence
//     // of a specified template.
//     if (device.balanceCheckDevice === 2) {
//       return wrap(
//         {
//           balanceCheckDevice: 2,
//           scTmpId: "0",
//           scTmpTxtId00: "Insert Tickets",
//           scTmpTxtId01: "to Save",
//           scTmpTxtId02: "",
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
//           ledLightColor: "0,255,0",
//         },
//         device,
//       );
//     }

//     if (device.vipPrice != null) {
//       return wrap(
//         {
//           balanceCheckDevice: 0,
//           scTmpId: "1",
//           scTmpTxtId10: "Swipe your Card to Play",
//           scTmpTxtId11: `Price:${device.price}`,
//           scTmpTxtId13: `VIP:${device.vipPrice}`,
//           scTmpTxtId12: "",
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
//         scTmpTxtId02: `Price: ${device.price}`,
//         ledLightColor: "0,255,0",
//       },
//       device,
//     );
//   }

//   async cardSwipe(device: Device, body: { cardNo: string; requestId: number }) {
//     const card = await cardRepository.findByRfidForTenantWithCustomer(
//       device.tenantId,
//       body.cardNo,
//     );

//     if (!card) {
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

//     if (card.status === "blocked") {
//       return wrap(
//         {
//           deviceId: device.deviceId,
//           requestId: body.requestId,
//           cardNo: body.cardNo,
//           name: resolveCardName(card),
//           authorisedToPlay: 0,
//           scTmpId: "3",
//           scTmpTxtId30: "CARD",
//           scTmpTxtId31: "BLOCKED",
//           scTmpTxtId32: "",
//           ledLightColor: "255,0,0",
//           displayTime: 5,
//         },
//         device,
//       );
//     }

//     if (card.status !== "active") {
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

//       const display =
//         GAME_CARD_DISPLAY[card.cardType as keyof typeof GAME_CARD_DISPLAY];
//       const playsRemaining =
//         entitlement.maxPlays != null
//           ? `${entitlement.maxPlays - entitlement.playsUsed - 1} plays left`
//           : "Unlimited plays";

//       return wrap(
//         {
//           deviceId: device.deviceId,
//           requestId: body.requestId,
//           cardNo: body.cardNo,
//           name,
//           authorisedToPlay: 1,
//           scTmpId: "2",
//           scTmpTxtId20: display.label,
//           scTmpTxtId21: display.sub,
//           scTmpTxtId22: playsRemaining,
//           ledLightColor: display.color,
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
//           scTmpTxtId62: "BonusBalance",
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

//     const isVip = (card as any).Customer?.isVip === true;
//     const price = effectivePrice(device, isVip);
//     const available = parseFloat(card.totalBalance);
//     const authorised = available >= price;
//     const balanceAfterThisPlay = (available - price).toFixed(2);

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
//           scTmpTxtId31: "POINTS",
//           scTmpTxtId32: `Points: ${available}`,
//           ledLightColor: "255,0,0",
//           displayTime: 5,
//         },
//         device,
//       );
//     }

//     return wrap(
//       {
//         deviceId: device.deviceId,
//         requestId: body.requestId,
//         cardNo: body.cardNo,
//         name,
//         authorisedToPlay: 1,
//         scTmpId: "2",
//         scTmpTxtId20: "Have fun",
//         scTmpTxtId21: "Playing",
//         scTmpTxtId22: isVip
//           ? `VIP Card Balance: ${balanceAfterThisPlay}`
//           : `Card Balance: ${balanceAfterThisPlay}`,
//         ledLightColor: "0,255,0",
//         displayTime: 3,
//       },
//       device,
//     );
//   }

//   async confirmPlay(
//     device: Device,
//     body: { cardNo: string; requestId: number; gameStatus: string },
//   ) {
//     const referenceId = `${device.deviceId}-${body.requestId}-confirm_play`;
//     const alreadyProcessed = await walletTransactionRepository.referenceExists(
//       device.tenantId,
//       referenceId,
//     );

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
//                 deviceId: device.id,
//               },
//               transaction,
//             );
//             return;
//           }

//           const customerRecord = card.customerId
//             ? await Customer.findOne({
//                 where: { id: card.customerId, tenantId: device.tenantId },
//                 transaction,
//               })
//             : null;
//           const isVip = customerRecord?.isVip === true;
//           const price = effectivePrice(device, isVip);
//           const currentMain = parseFloat(card.mainBalance);
//           const currentBonus = parseFloat(card.bonusBalance);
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
//               deviceId: device.id,
//             },
//             transaction,
//           );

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

//     return wrap(
//       {
//         deviceId: device.deviceId,
//         requestId: body.requestId,
//         confirmedSucces: 1,
//       },
//       device,
//     );
//   }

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

//     // Per the doc: "When ticketType=1, cardNo is set to """. This
//     // tenant's hardware always reports ticketType=1 (Physical), so
//     // cardNo will genuinely always arrive empty here in practice -
//     // meaning this credit-to-card block never runs for this tenant's
//     // real machines. That's doc-consistent behavior, not a bug: a
//     // physical-ticket machine just dispenses tickets; SAVE_TICKET is
//     // the separate event that actually deposits counted tickets onto
//     // a card.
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
//             deviceId: device.id,
//             // body.ticketType (0: E-ticket, 1: Physical, sent on
//             // every WIN_TICKETS call) is genuinely persisted on
//             // wallet_transactions.ticket_type. Falls back to 1
//             // (Physical) to match this tenant's real hardware when
//             // the reader omits it.
//             ticketType: (body.ticketType as 0 | 1) ?? 1,
//           },
//           transaction,
//         );
//       });
//     }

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
//             deviceId: device.id,
//           },
//           transaction,
//         );
//       });
//     }

//     return wrap({ ticket: newTicketBalance, displayTime: 5 }, device);
//   }

//   // §3.7 getDeviceTheme. Reads device.theme (populated by the
//   // admin-side theme upload, not by this call) and reformats it into
//   // the vendor's exact response shape. Also tells the reader whether
//   // a firmware update is pending by comparing the version it reports
//   // (ModuleVer, confirmed as the field the vendor's own demo tool
//   // compares against) to whichever firmware row is currently marked
//   // isCurrent.
//   async getDeviceTheme(
//     device: Device,
//     body: { deviceId: string; ModuleVer?: string; ReaderVer?: string },
//   ) {
//     console.log("[DEBUG getDeviceTheme] raw body:", JSON.stringify(body));
//     const theme = (device.theme as Record<string, any>) ?? {};

//     const currentFirmware = await DeviceFirmwareVersion.findOne({
//       where: { isCurrent: true },
//     });
//     const deviceVersion = body.ModuleVer ?? body.ReaderVer;

//     // Persist exactly what THIS physical device reports every time
//     // it calls in - the only place in the system that ever learns
//     // the reader's own live version.
//     if (deviceVersion && deviceVersion !== device.reportedFirmwareVersion) {
//       await device.update({
//         reportedFirmwareVersion: deviceVersion,
//         reportedFirmwareAt: new Date(),
//       } as any);
//     }

//     const updateFirmware =
//       currentFirmware &&
//       deviceVersion &&
//       deviceVersion !== currentFirmware.version
//         ? 1
//         : 0;

//     // Matches the doc field-for-field. soundTicket/soundCoin/
//     // idleAdState/idleAdInterval always present with defaults (the
//     // doc shows them present in every example); shopLogo/back/
//     // updateFirmware/imageList are OMITTED entirely when there's
//     // nothing to say ("没有时，无此属性" appears next to each of
//     // these in the doc).
//     const result: Record<string, unknown> = {
//       soundTicket: theme.soundTicket ?? 1,
//       soundCoin: theme.soundCoin ?? 1,
//       idleAdState: theme.idleAdState ?? 0,
//       idleAdInterval: theme.idleAdInterval ?? 3,
//     };
//     if (theme.shopLogo) result.shopLogo = theme.shopLogo;
//     if (theme.backImg || theme.frontColor) {
//       result.back = {
//         ...(theme.backImg ? { backImg: theme.backImg } : {}),
//         ...(theme.frontColor ? { frontColor: theme.frontColor } : {}),
//       };
//     }
//     if (Array.isArray(theme.imageList) && theme.imageList.length > 0) {
//       // Doc shows imageList as an array of {path: "..."} OBJECTS,
//       // not plain filename strings.
//       result.imageList = theme.imageList
//         .slice(0, 3)
//         .map((img: any) => ({ path: img.path }));
//     }
//     if (updateFirmware) result.updateFirmware = 1;

//     return wrap(result, device);
//   }

//   // §3.8 DownloadImg. Looks the image up by filename ALONE
//   // (device_theme_assets.filename has a UNIQUE constraint) - the
//   // vendor protocol's own DownloadImg request carries no deviceId at
//   // all, so filenames are server-generated UUIDs at upload time
//   // (see device.service.ts's updateDeviceTheme), making this lookup
//   // both fast (indexed) and safe (a filename can never be guessed
//   // across tenants). Images here are always well under the vendor's
//   // own stated size limits (65-100KB), so this always returns the
//   // FULL file regardless of the offset/len the reader asked for - no
//   // chunking needed at this size.
//   async downloadImg(params: {
//     name: string;
//     type: number;
//   }): Promise<{ buffer: Buffer; contentType: string } | null> {
//     const asset = await DeviceThemeAsset.findOne({
//       where: { filename: params.name },
//     });
//     if (!asset) return null;

//     const res = await fetch(asset.cloudinaryUrl);
//     if (!res.ok) return null;
//     const arrayBuffer = await res.arrayBuffer();
//     return {
//       buffer: Buffer.from(arrayBuffer),
//       contentType: res.headers.get("content-type") ?? "image/png",
//     };
//   }

//   // §3.9 getUpdateFile. Genuinely chunked, unlike downloadImg -
//   // firmware files run 1MB+, so offset+len is respected via an HTTP
//   // Range request against Cloudinary's own CDN URL (Cloudinary
//   // supports Range on "raw" resources), rather than fetching and
//   // re-slicing the whole file on every chunk request. deviceId is
//   // present in the vendor doc's own getUpdateFile example, unlike
//   // DownloadImg, so no filename-based workaround is needed here.
//   async getUpdateFile(params: {
//     deviceId: string;
//     currver: string;
//     offset: number;
//     len: number;
//   }): Promise<{ buffer: Buffer; totalSize: number } | null> {
//     const firmware = await DeviceFirmwareVersion.findOne({
//       where: { isCurrent: true },
//     });
//     if (!firmware) return null;

//     const rangeEnd = params.offset + params.len - 1;
//     const res = await fetch(firmware.fileUrl, {
//       headers: { Range: `bytes=${params.offset}-${rangeEnd}` },
//     });
//     if (!res.ok && res.status !== 206) return null;
//     const arrayBuffer = await res.arrayBuffer();
//     return {
//       buffer: Buffer.from(arrayBuffer),
//       totalSize: firmware.fileSizeBytes,
//     };
//   }
// }

// export default new ReaderGatewayService();

// src/services/readerGateway.service.ts
import { Transaction } from "sequelize";
import sequelize from "../db/models/sequelize";
import Device from "../db/models/device";
import SoftPlaySession from "../db/models/softPlaySession";
import Customer from "../db/models/customer";
import DeviceThemeAsset from "../db/models/deviceThemeAsset";
import DeviceFirmwareVersion from "../db/models/deviceFirmwareVersion";
import cardRepository from "../repositories/card.repository";
import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
import { signResponseResult } from "../utils/helpers/sign.helper";
import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import s3Client, { S3_BUCKET } from "../config/s3.config";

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

const GAME_CARD_DISPLAY: Record<
  "master" | "technician" | "soft_play_exit" | "party",
  { label: string; sub: string; color: string }
> = {
  master: { label: "MASTER CARD", sub: "Unlimited Access", color: "255,215,0" },
  technician: { label: "TECHNICIAN", sub: "Test Mode", color: "0,150,255" },
  soft_play_exit: {
    label: "GATE ACCESS",
    sub: "Have a great time",
    color: "0,255,255",
  },
  party: { label: "PARTY CARD", sub: "Have fun Playing", color: "255,0,255" },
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

function resolveCardName(card: any): string | undefined {
  return card?.Customer?.name;
}

function effectivePrice(device: Device, isVip: boolean): number {
  if (isVip && device.vipPrice != null) {
    return parseFloat(device.vipPrice);
  }
  return parseFloat(device.price);
}

function buildDeviceInfoExtras(device: Device) {
  return {
    ticketType: device.ticketType ?? 1,
    DBPInterval: device.dbpInterval ?? 60,
    numberOfPulses: device.numberOfPulses ?? 1,
  };
}

class ReaderGatewayService {
  getTime() {
    return {
      return_code: 0,
      return_msg: "",
      result: { time: new Date().toISOString().replace("T", " ").slice(0, 19) },
      timestamp: Date.now(),
    };
  }

  getDeviceInfo(device: Device) {
    return wrap(
      {
        ...DEFAULT_DEVICE_CONFIG,
        ...((device.config as Record<string, unknown>) ?? {}),
        ...buildDeviceInfoExtras(device),
        disableState: device.status === "active" ? 0 : 1,
      },
      device,
    );
  }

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

    if (device.balanceCheckDevice === 2) {
      return wrap(
        {
          balanceCheckDevice: 2,
          scTmpId: "0",
          scTmpTxtId00: "Insert Tickets",
          scTmpTxtId01: "to Save",
          scTmpTxtId02: "",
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
          ledLightColor: "0,255,0",
        },
        device,
      );
    }

    if (device.vipPrice != null) {
      return wrap(
        {
          balanceCheckDevice: 0,
          scTmpId: "1",
          scTmpTxtId10: "Swipe your Card to Play",
          scTmpTxtId11: `Price:${device.price}`,
          scTmpTxtId13: `VIP:${device.vipPrice}`,
          scTmpTxtId12: "",
          ledLightColor: "0,0,0",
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

  async cardSwipe(device: Device, body: { cardNo: string; requestId: number }) {
    const card = await cardRepository.findByRfidForTenantWithCustomer(
      device.tenantId,
      body.cardNo,
    );

    if (!card) {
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

    if (card.status === "blocked") {
      return wrap(
        {
          deviceId: device.deviceId,
          requestId: body.requestId,
          cardNo: body.cardNo,
          name: resolveCardName(card),
          authorisedToPlay: 0,
          scTmpId: "3",
          scTmpTxtId30: "CARD",
          scTmpTxtId31: "BLOCKED",
          scTmpTxtId32: "",
          ledLightColor: "255,0,0",
          displayTime: 5,
        },
        device,
      );
    }

    if (card.status !== "active") {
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

      const display =
        GAME_CARD_DISPLAY[card.cardType as keyof typeof GAME_CARD_DISPLAY];
      const playsRemaining =
        entitlement.maxPlays != null
          ? `${entitlement.maxPlays - entitlement.playsUsed - 1} plays left`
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

    if (device.balanceCheckDevice === 1) {
      return wrap(
        {
          deviceId: device.deviceId,
          requestId: body.requestId,
          cardNo: card.rfidUid,
          name,
          scTmpId: "6",
          scTmpTxtId60: "Cash Balance",
          scTmpTxtId61: `${card.mainBalance}`,
          scTmpTxtId62: "BonusBalance",
          scTmpTxtId63: `${card.bonusBalance}`,
          scTmpTxtId64: "TimePlay Balance",
          scTmpTxtId65: `${card.timePlayBalance ?? 0}`,
          scTmpTxtId66: "Ticket Balance",
          scTmpTxtId67: `${card.ticketBalance ?? 0}`,
          ledLightColor: "0,255,0",
          displayTime: 5,
        },
        device,
      );
    }

    const isVip = (card as any).Customer?.isVip === true;
    const price = effectivePrice(device, isVip);
    const available = parseFloat(card.totalBalance);
    const authorised = available >= price;
    const balanceAfterThisPlay = (available - price).toFixed(2);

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
        scTmpTxtId22: isVip
          ? `VIP Card Balance: ${balanceAfterThisPlay}`
          : `Card Balance: ${balanceAfterThisPlay}`,
        ledLightColor: "0,255,0",
        displayTime: 3,
      },
      device,
    );
  }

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
                deviceId: device.id,
              },
              transaction,
            );
            return;
          }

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
              deviceId: device.id,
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
            deviceId: device.id,
            ticketType: (body.ticketType as 0 | 1) ?? 1,
          },
          transaction,
        );
      });
    }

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
            deviceId: device.id,
          },
          transaction,
        );
      });
    }

    return wrap({ ticket: newTicketBalance, displayTime: 5 }, device);
  }

  // §3.7 getDeviceTheme. Reads device.theme (populated by the
  // admin-side theme upload, not by this call) and reformats it into
  // the vendor's exact response shape. Also tells the reader whether
  // a firmware update is pending by comparing the version it reports
  // (ModuleVer) to whichever firmware row is currently marked
  // isCurrent.
  async getDeviceTheme(
    device: Device,
    body: { deviceId: string; ModuleVer?: string; ReaderVer?: string },
  ) {
    const theme = (device.theme as Record<string, any>) ?? {};

    const currentFirmware = await DeviceFirmwareVersion.findOne({
      where: { isCurrent: true },
    });
    const deviceVersion = body.ModuleVer ?? body.ReaderVer;

    // Persists exactly what THIS physical device reports every time
    // it calls in - the only place in the system that learns the
    // reader's own live version.
    if (deviceVersion && deviceVersion !== device.reportedFirmwareVersion) {
      await device.update({
        reportedFirmwareVersion: deviceVersion,
        reportedFirmwareAt: new Date(),
      } as any);
    }

    const updateFirmware =
      currentFirmware &&
      deviceVersion &&
      deviceVersion !== currentFirmware.version
        ? 1
        : 0;

    const result: Record<string, unknown> = {
      soundTicket: theme.soundTicket ?? 1,
      soundCoin: theme.soundCoin ?? 1,
      idleAdState: theme.idleAdState ?? 0,
      idleAdInterval: theme.idleAdInterval ?? 3,
    };
    if (theme.shopLogo) result.shopLogo = theme.shopLogo;
    if (theme.backImg || theme.frontColor) {
      result.back = {
        ...(theme.backImg ? { backImg: theme.backImg } : {}),
        ...(theme.frontColor ? { frontColor: theme.frontColor } : {}),
      };
    }
    if (Array.isArray(theme.imageList) && theme.imageList.length > 0) {
      result.imageList = theme.imageList
        .slice(0, 3)
        .map((img: any) => ({ path: img.path }));
    }
    if (updateFirmware) result.updateFirmware = 1;

    return wrap(result, device);
  }

  // §3.8 DownloadImg. UNCHANGED from the Cloudinary-era version - the
  // stored value in device_theme_assets.cloudinaryUrl is now our own
  // "/files/:key" proxy URL (upload.service.ts's uploadImage returns
  // that, not a raw S3 key), so this fetch() still works exactly as
  // before, just pointed at our own proxy instead of Cloudinary's
  // CDN. Not switched to a direct S3 SDK call - images are tiny
  // (under 100KB) so the extra proxy-hop costs nothing meaningful.
  // async downloadImg(params: {
  //   name: string;
  //   type: number;
  // }): Promise<{ buffer: Buffer; contentType: string } | null> {
  //   const asset = await DeviceThemeAsset.findOne({
  //     where: { filename: params.name },
  //   });
  //   if (!asset) return null;

  //   const res = await fetch(asset.cloudinaryUrl);
  //   if (!res.ok) return null;
  //   const arrayBuffer = await res.arrayBuffer();
  //   return {
  //     buffer: Buffer.from(arrayBuffer),
  //     contentType: res.headers.get("content-type") ?? "image/png",
  //   };
  // }
  // §3.8 DownloadImg. UPDATED - now honours the offset/len the reader
  // sends (it was previously ignored, so the full file was always
  // returned regardless of what chunk the device asked for). Still
  // fetches the whole asset once (images are tiny, <100KB, so this
  // costs nothing), then slices the buffer to the requested range and
  // reports totalSize separately so the controller can build a
  // correct Content-Range / X-File-Size for just that chunk.
  // async downloadImg(params: {
  //   name: string;
  //   type: number;
  //   offset: number;
  //   len: number;
  // }): Promise<{ buffer: Buffer; contentType: string; totalSize: number } | null> {
  //   const asset = await DeviceThemeAsset.findOne({
  //     where: { filename: params.name },
  //   });
  //   if (!asset) return null;

  //   const res = await fetch(asset.cloudinaryUrl);
  //   if (!res.ok) return null;

  //   const fullBuffer = Buffer.from(await res.arrayBuffer());
  //   const totalSize = fullBuffer.length;

  //   const offset = params.offset > 0 ? params.offset : 0;
  //   const len = params.len > 0 ? params.len : totalSize - offset;
  //   const end = Math.min(offset + len, totalSize);

  //   return {
  //     buffer: fullBuffer.subarray(offset, end),
  //     contentType: res.headers.get("content-type") ?? "image/png",
  //     totalSize,
  //   };
  // }
  async downloadImg(params: {
    name: string;
    type: number;
    offset: number;
    len: number;
  }): Promise<{
    buffer: Buffer;
    contentType: string;
    totalSize: number;
  } | null> {
    const asset = await DeviceThemeAsset.findOne({
      where: { filename: params.name },
    });

    if (!asset) {
      return null;
    }

    // Reader sends offset + len for segmented image download.
    const offset = Number(params.offset);
    const len = Number(params.len);

    // Validate request values.
    if (
      !Number.isFinite(offset) ||
      !Number.isFinite(len) ||
      offset < 0 ||
      len <= 0
    ) {
      return null;
    }

    // Fetch the stored image.
    const response = await fetch(asset.cloudinaryUrl);

    if (!response.ok) {
      return null;
    }

    const fullBuffer = Buffer.from(await response.arrayBuffer());

    const totalSize = fullBuffer.length;

    // Requested offset is outside the file.
    if (offset >= totalSize) {
      return null;
    }

    /*
     * The reader requests:
     *
     *   offset = starting byte
     *   len    = number of bytes requested
     *
     * We must return ONLY that requested portion.
     *
     * Example:
     *
     * Full file = 1953 bytes
     *
     * Request 1:
     *   offset = 0
     *   len = 1024
     *
     * Response:
     *   1024 bytes
     *
     * Request 2:
     *   offset = 1024
     *   len = 1024
     *
     * Response:
     *   remaining 929 bytes
     */

    const end = Math.min(offset + len, totalSize);

    const chunk = fullBuffer.subarray(offset, end);

    return {
      buffer: chunk,
      contentType: response.headers.get("content-type") ?? "image/png",
      totalSize,
    };
  }
  // §3.9 getUpdateFile. FIXED - now fetches directly from S3 via the
  // SDK's GetObjectCommand, with Range passed straight through for
  // chunked reads - firmware.fileUrl now holds the raw S3 KEY (see
  // deviceFirmware.service.ts), not a fetchable URL like it did under
  // Cloudinary, so a plain fetch() would no longer work here.
  async getUpdateFile(params: {
    deviceId: string;
    currver: string;
    offset: number;
    len: number;
  }): Promise<{ buffer: Buffer; totalSize: number } | null> {
    const firmware = await DeviceFirmwareVersion.findOne({
      where: { isCurrent: true },
    });
    if (!firmware) return null;

    const rangeEnd = params.offset + params.len - 1;
    try {
      const result = await s3Client.send(
        new GetObjectCommand({
          Bucket: S3_BUCKET,
          Key: firmware.fileUrl, // holds the S3 key, not a URL
          Range: `bytes=${params.offset}-${rangeEnd}`,
        }),
      );
      const stream = result.Body as any;
      const chunks: Buffer[] = [];
      for await (const chunk of stream) chunks.push(chunk);
      return {
        buffer: Buffer.concat(chunks),
        totalSize: firmware.fileSizeBytes,
      };
    } catch {
      return null;
    }
  }
}

export default new ReaderGatewayService();
