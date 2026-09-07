// // src/services/readerGateway.service.ts
// import { Transaction } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import Device from "../db/models/device";
// import cardRepository from "../repositories/card.repository";
// import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// import { signResponseResult } from "../utils/helpers/sign.helper";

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
//         scTmpTxtId02: `${device.price}€`,
//         ledLightColor: "0,255,0",
//       },
//       device,
//     );
//   }

//   // Doc §3.4 - authorization check only, no deduction. Uses the
//   // Customer-eager-loaded lookup since both branches display `name`.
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

//     if (device.balanceCheckDevice === 1) {
//       return wrap(
//         {
//           deviceId: device.deviceId,
//           requestId: body.requestId,
//           cardNo: card.rfidUid,
//           name,
//           scTmpId: "6",
//           scTmpTxtId60: "Cash Balance",
//           scTmpTxtId61: `${card.mainBalance}€`,
//           scTmpTxtId62: "Bonus Balance",
//           scTmpTxtId63: `${card.bonusBalance}€`,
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
//         scTmpTxtId22: authorised
//           ? `Card Balance: ${available}€`
//           : `${available}€`,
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

//           const price = parseFloat(device.price);
//           const currentMain = parseFloat(card.mainBalance);
//           const currentBonus = parseFloat(card.bonusBalance);
//           const bonusUsed = Math.min(currentBonus, price);
//           const mainUsed = price - bonusUsed;
//           const newBonus = (currentBonus - bonusUsed).toFixed(2);
//           const newMain = (currentMain - mainUsed).toFixed(2);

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
//             },
//             transaction,
//           );
//         });
//       }
//     }

//     return wrap(
//       {
//         deviceId: device.deviceId,
//         requestId: body.requestId,
//         confirmedSucces: 1,
//         displayTime: 5,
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

// / src/services/readerGateway.service.ts
import { Transaction } from "sequelize";
import sequelize from "../db/models/sequelize";
import Device from "../db/models/device";
import SoftPlaySession from "../db/models/softPlaySession";
import cardRepository from "../repositories/card.repository";
import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
import { signResponseResult } from "../utils/helpers/sign.helper";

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
  ticketType: 0,
  DBPInterval: 60,
  numberOfPulses: 1,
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
function resolveCardName(card: any): string | undefined {
  return card?.Customer?.name;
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
    return wrap(
      {
        balanceCheckDevice: 0,
        scTmpId: "0",
        scTmpTxtId00: "Swipe your",
        scTmpTxtId01: "Card to Play",
        scTmpTxtId02: `${device.price}€`,
        ledLightColor: "0,255,0",
      },
      device,
    );
  }

  // Doc §3.4 - authorization check only, no deduction. Uses the
  // Customer-eager-loaded lookup since both branches display `name`.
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

    if (device.balanceCheckDevice === 1) {
      return wrap(
        {
          deviceId: device.deviceId,
          requestId: body.requestId,
          cardNo: card.rfidUid,
          name,
          scTmpId: "6",
          scTmpTxtId60: "Cash Balance",
          scTmpTxtId61: `${card.mainBalance}€`,
          scTmpTxtId62: "Bonus Balance",
          scTmpTxtId63: `${card.bonusBalance}€`,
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

    const price = parseFloat(device.price);
    const available = parseFloat(card.totalBalance); // main + bonus, via VIRTUAL on the model
    const authorised = available >= price;

    return wrap(
      {
        deviceId: device.deviceId,
        requestId: body.requestId,
        cardNo: body.cardNo,
        name,
        authorisedToPlay: authorised ? 1 : 0,
        scTmpId: authorised ? "2" : "3",
        scTmpTxtId20: authorised ? "Have fun" : "INSUFFICIENT",
        scTmpTxtId21: authorised ? "Playing" : "FUNDS",
        scTmpTxtId22: authorised
          ? `Card Balance: ${available}€`
          : `${available}€`,
        ledLightColor: "0,255,0",
        displayTime: authorised ? 3 : 5,
      },
      device,
    );
  }

  // Doc §3.5 - only fires if CARD_SWIPE returned scTmpId=2. Idempotent
  // on (deviceId, requestId). Row-locks the card inside the transaction
  // (findByIdForUpdate) so two near-simultaneous confirms on the same
  // card can't both read the same starting balance.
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

          const price = parseFloat(device.price);
          const currentMain = parseFloat(card.mainBalance);
          const currentBonus = parseFloat(card.bonusBalance);
          const bonusUsed = Math.min(currentBonus, price);
          const mainUsed = price - bonusUsed;
          const newBonus = (currentBonus - bonusUsed).toFixed(2);
          const newMain = (currentMain - mainUsed).toFixed(2);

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
            },
            transaction,
          );

          // NEW - soft-play check-in. Only runs for a device
          // explicitly marked deviceType: 'soft_play' - every regular
          // game machine (deviceType: 'game', the default) is
          // completely unaffected, since this whole block is skipped
          // for them. Same tap, same confirm_play event the reader
          // already sends for a normal game - deduction and check-in
          // happen together, in this same transaction, so they can
          // never end up out of sync with each other.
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
        displayTime: 5,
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
  // best-effort substitute, see the earlier note about asking the vendor
  // whether a real dedup id exists for this event.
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
