// // src/services/bookingRefund.service.ts
// //
// // NEW (Phase 1) - the ONE place money is taken back off a booking.
// //
// // A refund is a new booking_payments row with a NEGATIVE amount (kind =
// // 'refund', pointing at the payment it undoes). Nothing is deleted or edited,
// // so every sum of `amount` (booking balance, EOD, payment report, dashboard)
// // nets it off by itself.
// //
// // For a CASH payment the money also leaves the cash drawer. That movement is
// // posted INSIDE the same database transaction as the refund row:
// //   * if the drawer can't take it (the day is closed), the refund fails and
// //     nothing is saved - books and drawer can never disagree;
// //   * it is booked against the ORIGINAL payment's id, so a later cancel /
// //     tender-correction (cashDrawerService.reverseMovementsForSource) only ever
// //     reverses what is still left - never the same money twice.
// import { randomUUID } from "crypto";
// import { Transaction } from "sequelize";
// import Booking from "../db/models/booking";
// import BookingPayment from "../db/models/bookingPayment";
// import cashDrawerService from "./cashDrawer.service";
// import { BadRequestError } from "../utils/errors/app.error";

// const r2 = (n: number) => Math.round(n * 100) / 100;

// // What is still refundable on one payment (its amount minus refunds so far).
// export async function refundableOnPayment(
//   tenantId: string,
//   payment: BookingPayment,
//   t: Transaction,
// ): Promise<number> {
//   const refunds = await BookingPayment.findAll({
//     where: { tenantId, refundOfPaymentId: payment.id },
//     attributes: ["amount"],
//     transaction: t,
//   });
//   const refunded = refunds.reduce((s, r) => s + Math.abs(Number(r.amount)), 0);
//   return r2(Number(payment.amount) - refunded);
// }

// export async function refundPaymentInTx(
//   p: {
//     tenantId: string;
//     booking: Booking;
//     payment: BookingPayment;
//     amount?: number; // omit = everything still refundable
//     reason: string;
//     actorId: string;
//     clientRequestId?: string | null;
//   },
//   t: Transaction,
// ): Promise<BookingPayment> {
//   const { tenantId, booking, payment } = p;
//   if (payment.kind === "refund") {
//     throw new BadRequestError("A refund entry can't be refunded again");
//   }
//   const left = await refundableOnPayment(tenantId, payment, t);
//   if (left <= 0.004) {
//     throw new BadRequestError("This payment has already been fully refunded");
//   }
//   const amt = p.amount != null ? r2(p.amount) : left;
//   if (amt <= 0) throw new BadRequestError("Refund amount must be above ₹0");
//   if (amt > left + 0.005) {
//     throw new BadRequestError(
//       `Only ₹${left} can still be refunded on this payment`,
//     );
//   }

//   const guest = (booking as any).guestName || "party";
//   if (payment.tender === "cash") {
//     await cashDrawerService.applyCashMovementInTx(
//       {
//         tenantId,
//         locationId: booking.locationId,
//         account: "main",
//         amount: -amt,
//         movementType: "cash_sale_reversal",
//         sourceType: "booking_payment",
//         sourceId: payment.id,
//         performedBy: p.actorId,
//         note: `Party refund - ${guest}: ${p.reason}`.slice(0, 200),
//         allowNegative: true,
//       },
//       t,
//     );
//   }

//   return BookingPayment.create(
//     {
//       id: randomUUID(),
//       tenantId,
//       bookingId: booking.id,
//       amount: (-amt).toFixed(2),
//       tender: payment.tender,
//       notes: `Refund: ${p.reason}`.slice(0, 255),
//       recordedBy: p.actorId,
//       kind: "refund",
//       refundOfPaymentId: payment.id,
//       clientRequestId: p.clientRequestId ?? null,
//     } as any,
//     { transaction: t },
//   );
// }

// // Refund everything still refundable on a booking (used when a party is voided
// // and the manager chose "refund the advance"). Returns the total handed back.
// export async function refundAllNetInTx(
//   p: {
//     tenantId: string;
//     booking: Booking;
//     reason: string;
//     actorId: string;
//   },
//   t: Transaction,
// ): Promise<number> {
//   const payments = await BookingPayment.findAll({
//     where: { tenantId: p.tenantId, bookingId: p.booking.id, kind: "payment" },
//     order: [["createdAt", "ASC"]],
//     transaction: t,
//   });
//   let total = 0;
//   for (const pay of payments) {
//     const left = await refundableOnPayment(p.tenantId, pay, t);
//     if (left <= 0.004) continue;
//     await refundPaymentInTx(
//       {
//         tenantId: p.tenantId,
//         booking: p.booking,
//         payment: pay,
//         amount: left,
//         reason: p.reason,
//         actorId: p.actorId,
//       },
//       t,
//     );
//     total += left;
//   }
//   return r2(total);
// }

// // Net money on a booking (payments minus refunds).
// export async function netPaidOnBooking(
//   tenantId: string,
//   bookingId: string,
//   t?: Transaction,
// ): Promise<number> {
//   const rows = await BookingPayment.findAll({
//     where: { tenantId, bookingId },
//     attributes: ["amount"],
//     transaction: t,
//   });
//   return r2(rows.reduce((s, r) => s + Number(r.amount), 0));
// }

// src/services/bookingRefund.service.ts
//
// NEW (Phase 1) - the ONE place money is taken back off a booking.
//
// A refund is a new booking_payments row with a NEGATIVE amount (kind =
// 'refund', pointing at the payment it undoes). Nothing is deleted or edited,
// so every sum of `amount` (booking balance, EOD, payment report, dashboard)
// nets it off by itself.
//
// For a CASH payment the money also leaves the cash drawer. That movement is
// posted INSIDE the same database transaction as the refund row:
//   * if the drawer can't take it (the day is closed), the refund fails and
//     nothing is saved - books and drawer can never disagree;
//   * it is booked against the ORIGINAL payment's id, so a later cancel /
//     tender-correction (cashDrawerService.reverseMovementsForSource) only ever
//     reverses what is still left - never the same money twice.
import { randomUUID } from "crypto";
import { Transaction } from "sequelize";
import Booking from "../db/models/booking";
import BookingPayment from "../db/models/bookingPayment";
import cashDrawerService from "./cashDrawer.service";
import { BadRequestError } from "../utils/errors/app.error";

const r2 = (n: number) => Math.round(n * 100) / 100;

// What is still refundable on one payment (its amount minus refunds so far).
export async function refundableOnPayment(
  tenantId: string,
  payment: BookingPayment,
  t: Transaction,
): Promise<number> {
  const refunds = await BookingPayment.findAll({
    where: { tenantId, refundOfPaymentId: payment.id },
    attributes: ["amount"],
    transaction: t,
  });
  const refunded = refunds.reduce((s, r) => s + Math.abs(Number(r.amount)), 0);
  return r2(Number(payment.amount) - refunded);
}

export async function refundPaymentInTx(
  p: {
    tenantId: string;
    booking: Booking;
    payment: BookingPayment;
    amount?: number; // omit = everything still refundable
    reason: string;
    actorId: string;
    clientRequestId?: string | null;
  },
  t: Transaction,
): Promise<BookingPayment> {
  const { tenantId, booking, payment } = p;
  if (payment.kind === "refund") {
    throw new BadRequestError("A refund entry can't be refunded again");
  }
  const left = await refundableOnPayment(tenantId, payment, t);
  if (left <= 0.004) {
    throw new BadRequestError("This payment has already been fully refunded");
  }
  const amt = p.amount != null ? r2(p.amount) : left;
  if (amt <= 0) throw new BadRequestError("Refund amount must be above ₹0");
  if (amt > left + 0.005) {
    throw new BadRequestError(
      `Only ₹${left} can still be refunded on this payment`,
    );
  }

  const guest = (booking as any).guestName || "party";
  if (payment.tender === "cash") {
    await cashDrawerService.applyCashMovementInTx(
      {
        tenantId,
        locationId: booking.locationId,
        account: "main",
        amount: -amt,
        movementType: "cash_sale_reversal",
        sourceType: "booking_payment",
        sourceId: payment.id,
        performedBy: p.actorId,
        note: `Party refund - ${guest}: ${p.reason}`.slice(0, 200),
        allowNegative: true,
      },
      t,
    );
  }

  return BookingPayment.create(
    {
      id: randomUUID(),
      tenantId,
      bookingId: booking.id,
      amount: (-amt).toFixed(2),
      tender: payment.tender,
      notes: `Refund: ${p.reason}`.slice(0, 255),
      recordedBy: p.actorId,
      kind: "refund",
      refundOfPaymentId: payment.id,
      clientRequestId: p.clientRequestId ?? null,
    } as any,
    { transaction: t },
  );
}

// Refund everything still refundable on a booking (used when a party is voided
// and the manager chose "refund the advance"). Returns the total handed back.
export async function refundAllNetInTx(
  p: {
    tenantId: string;
    booking: Booking;
    reason: string;
    actorId: string;
  },
  t: Transaction,
): Promise<number> {
  const payments = await BookingPayment.findAll({
    where: { tenantId: p.tenantId, bookingId: p.booking.id, kind: "payment" },
    order: [["createdAt", "ASC"]],
    transaction: t,
  });
  let total = 0;
  for (const pay of payments) {
    const left = await refundableOnPayment(p.tenantId, pay, t);
    if (left <= 0.004) continue;
    await refundPaymentInTx(
      {
        tenantId: p.tenantId,
        booking: p.booking,
        payment: pay,
        amount: left,
        reason: p.reason,
        actorId: p.actorId,
      },
      t,
    );
    total += left;
  }
  return r2(total);
}

// NEW (Phase 2) - hand back a specific AMOUNT (not everything): used when more
// was paid than the final bill (excess), and for "cancel but keep a fee".
// Takes it from the newest payments first, splitting across payments if needed.
// Throws (nothing saved) if the booking doesn't hold that much.
export async function refundAmountInTx(
  p: {
    tenantId: string;
    booking: Booking;
    amount: number;
    reason: string;
    actorId: string;
  },
  t: Transaction,
): Promise<number> {
  let remaining = r2(p.amount);
  if (remaining <= 0.004) return 0;
  const payments = await BookingPayment.findAll({
    where: { tenantId: p.tenantId, bookingId: p.booking.id, kind: "payment" },
    order: [["createdAt", "DESC"]],
    transaction: t,
  });
  for (const pay of payments) {
    if (remaining <= 0.004) break;
    const left = await refundableOnPayment(p.tenantId, pay, t);
    if (left <= 0.004) continue;
    const take = r2(Math.min(left, remaining));
    await refundPaymentInTx(
      {
        tenantId: p.tenantId,
        booking: p.booking,
        payment: pay,
        amount: take,
        reason: p.reason,
        actorId: p.actorId,
      },
      t,
    );
    remaining = r2(remaining - take);
  }
  if (remaining > 0.005) {
    throw new BadRequestError(
      `Only ₹${r2(p.amount - remaining)} is available to hand back on this booking`,
    );
  }
  return r2(p.amount);
}

// Net money on a booking (payments minus refunds).
export async function netPaidOnBooking(
  tenantId: string,
  bookingId: string,
  t?: Transaction,
): Promise<number> {
  const rows = await BookingPayment.findAll({
    where: { tenantId, bookingId },
    attributes: ["amount"],
    transaction: t,
  });
  return r2(rows.reduce((s, r) => s + Number(r.amount), 0));
}
