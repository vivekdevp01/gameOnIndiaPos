// // src/services/partyCollection.service.ts
// //
// // NEW - one shared answer to "how much party money came in, and in
// // which mode (cash / card / UPI)?".
// //
// // WHY THIS FILE EXISTS
// // Party money is stored in booking_payments (NOT in wallet_transactions),
// // so every screen that only read wallet_transactions (Branch Dashboard
// // Cash/Card/UPI tiles, Cashier POS Shift + Today's activity, Payment
// // Report) silently left it out - only the big "Revenue" total added it,
// // which made the total look bigger than Cash + Card + UPI.
// //
// // RULES (identical to EOD's party revenue, so every screen agrees)
// //  - A payment on a CANCELLED booking (a voided party) is NOT counted
// //    in the net figures. It is still returned in `rows` with
// //    `reversed: true` and in `reversedTotal`, so the money is visibly
// //    accounted for instead of silently vanishing.
// //  - Read-only. Never writes, never changes any existing number.
// import { Op, WhereOptions } from "sequelize";
// import BookingPayment from "../db/models/bookingPayment";
// import Booking from "../db/models/booking";
// import Customer from "../db/models/customer";
// import User from "../db/models/user";
// import Party from "../db/models/party";

// export type PartyTender = "cash" | "card" | "upi";

// export interface PartyCollectionRow {
//   id: string;
//   bookingId: string;
//   partyName: string;
//   customerName: string | null;
//   amount: number;
//   tender: PartyTender;
//   notes: string | null;
//   receivedAt: Date;
//   receivedBy: string;
//   locationId: string | null;
//   reversed: boolean;
// }

// export interface PartyCollection {
//   total: number; // NET (cancelled bookings excluded)
//   count: number;
//   byTender: { cash: number; card: number; upi: number };
//   reversedTotal: number;
//   reversedCount: number;
//   rows: PartyCollectionRow[]; // empty unless withRows is true
// }

// export interface PartyCollectionOptions {
//   tenantId: string;
//   locationIds?: string[]; // undefined = every branch of the tenant
//   from: Date;
//   to: Date;
//   recordedBy?: string; // only payments taken by this user
//   tender?: PartyTender; // only this payment mode
//   withRows?: boolean; // include the per-payment detail list
//   rowLimit?: number; // safety cap for rows (default 200)
// }

// const r2 = (n: number) => Math.round(n * 100) / 100;

// export async function getPartyCollection(
//   opts: PartyCollectionOptions,
// ): Promise<PartyCollection> {
//   const { tenantId, locationIds, from, to } = opts;

//   const where: WhereOptions = {
//     tenantId,
//     createdAt: { [Op.between]: [from, to] },
//   };
//   if (opts.recordedBy) (where as any).recordedBy = opts.recordedBy;
//   if (opts.tender) (where as any).tender = opts.tender;

//   const bookingInclude: any = {
//     model: Booking,
//     attributes: ["id", "locationId", "status", "guestName"],
//     required: true,
//     where: locationIds ? { locationId: { [Op.in]: locationIds } } : {},
//   };
//   if (opts.withRows) {
//     bookingInclude.include = [
//       { model: Customer, attributes: ["name"], required: false },
//     ];
//   }

//   const include: any[] = [bookingInclude];
//   if (opts.withRows) {
//     include.push({
//       model: User,
//       as: "RecordedByUser",
//       attributes: ["name"],
//       required: false,
//     });
//   }

//   const payments = await BookingPayment.findAll({
//     where,
//     include,
//     order: [["createdAt", "ASC"]],
//   });

//   const byTender = { cash: 0, card: 0, upi: 0 };
//   let total = 0;
//   let count = 0;
//   let reversedTotal = 0;
//   let reversedCount = 0;

//   for (const p of payments) {
//     const amount = Number(p.amount);
//     const reversed = (p as any).Booking?.status === "cancelled";
//     if (reversed) {
//       reversedTotal += amount;
//       reversedCount += 1;
//       continue;
//     }
//     total += amount;
//     count += 1;
//     byTender[p.tender] = (byTender[p.tender] ?? 0) + amount;
//   }

//   let rows: PartyCollectionRow[] = [];
//   if (opts.withRows && payments.length > 0) {
//     const bookingIds = Array.from(new Set(payments.map((p) => p.bookingId)));
//     const parties = await Party.findAll({
//       where: { tenantId, bookingId: { [Op.in]: bookingIds } },
//       attributes: ["bookingId", "label", "status"],
//     });
//     const labelByBooking = new Map<string, string>();
//     for (const pt of parties as any[]) {
//       if (!pt.bookingId) continue;
//       // prefer the label of a live (non-voided) party for the booking
//       if (pt.status !== "voided" || !labelByBooking.has(pt.bookingId)) {
//         labelByBooking.set(pt.bookingId, pt.label);
//       }
//     }
//     const cap = opts.rowLimit ?? 200;
//     rows = payments.slice(0, cap).map((p) => {
//       const bk: any = (p as any).Booking;
//       return {
//         id: p.id,
//         bookingId: p.bookingId,
//         partyName:
//           labelByBooking.get(p.bookingId) ||
//           bk?.guestName ||
//           bk?.Customer?.name ||
//           "Party booking",
//         customerName: bk?.Customer?.name || bk?.guestName || null,
//         amount: r2(Number(p.amount)),
//         tender: p.tender,
//         notes: p.notes || null,
//         receivedAt: p.createdAt,
//         receivedBy: (p as any).RecordedByUser?.name || "—",
//         locationId: bk?.locationId ?? null,
//         reversed: bk?.status === "cancelled",
//       };
//     });
//   }

//   return {
//     total: r2(total),
//     count,
//     byTender: {
//       cash: r2(byTender.cash),
//       card: r2(byTender.card),
//       upi: r2(byTender.upi),
//     },
//     reversedTotal: r2(reversedTotal),
//     reversedCount,
//     rows,
//   };
// }

// src/services/partyCollection.service.ts
//
// NEW - one shared answer to "how much party money came in, and in
// which mode (cash / card / UPI)?".
//
// WHY THIS FILE EXISTS
// Party money is stored in booking_payments (NOT in wallet_transactions),
// so every screen that only read wallet_transactions (Branch Dashboard
// Cash/Card/UPI tiles, Cashier POS Shift + Today's activity, Payment
// Report) silently left it out - only the big "Revenue" total added it,
// which made the total look bigger than Cash + Card + UPI.
//
// RULES (identical to EOD's party revenue, so every screen agrees)
//  - A payment on a CANCELLED booking (a voided party) is NOT counted
//    in the net figures. It is still returned in `rows` with
//    `reversed: true` and in `reversedTotal`, so the money is visibly
//    accounted for instead of silently vanishing.
//  - Read-only. Never writes, never changes any existing number.
import { Op, WhereOptions } from "sequelize";
import BookingPayment from "../db/models/bookingPayment";
import Booking from "../db/models/booking";
import Customer from "../db/models/customer";
import User from "../db/models/user";
import Party from "../db/models/party";

export type PartyTender = "cash" | "card" | "upi";

export interface PartyCollectionRow {
  id: string;
  bookingId: string;
  partyName: string;
  customerName: string | null;
  amount: number;
  tender: PartyTender;
  notes: string | null;
  receivedAt: Date;
  receivedBy: string;
  locationId: string | null;
  reversed: boolean;
}

export interface PartyCollection {
  total: number; // NET (cancelled bookings excluded)
  count: number;
  byTender: { cash: number; card: number; upi: number };
  reversedTotal: number;
  reversedCount: number;
  rows: PartyCollectionRow[]; // empty unless withRows is true
}

export interface PartyCollectionOptions {
  tenantId: string;
  locationIds?: string[]; // undefined = every branch of the tenant
  from: Date;
  to: Date;
  recordedBy?: string; // only payments taken by this user
  tender?: PartyTender; // only this payment mode
  withRows?: boolean; // include the per-payment detail list
  rowLimit?: number; // safety cap for rows (default 200)
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export async function getPartyCollection(
  opts: PartyCollectionOptions,
): Promise<PartyCollection> {
  const { tenantId, locationIds, from, to } = opts;

  const where: WhereOptions = {
    tenantId,
    createdAt: { [Op.between]: [from, to] },
  };
  if (opts.recordedBy) (where as any).recordedBy = opts.recordedBy;
  if (opts.tender) (where as any).tender = opts.tender;

  const bookingInclude: any = {
    model: Booking,
    attributes: ["id", "locationId", "status", "guestName", "advanceForfeited"],
    required: true,
    where: locationIds ? { locationId: { [Op.in]: locationIds } } : {},
  };
  if (opts.withRows) {
    bookingInclude.include = [
      { model: Customer, attributes: ["name"], required: false },
    ];
  }

  const include: any[] = [bookingInclude];
  if (opts.withRows) {
    include.push({
      model: User,
      as: "RecordedByUser",
      attributes: ["name"],
      required: false,
    });
  }

  const payments = await BookingPayment.findAll({
    where,
    include,
    order: [["createdAt", "ASC"]],
  });

  const byTender = { cash: 0, card: 0, upi: 0 };
  let total = 0;
  let count = 0;
  let reversedTotal = 0;
  let reversedCount = 0;

  for (const p of payments) {
    const amount = Number(p.amount);
    const reversed =
      (p as any).Booking?.status === "cancelled" &&
      !(p as any).Booking?.advanceForfeited;
    if (reversed) {
      reversedTotal += amount;
      reversedCount += 1;
      continue;
    }
    total += amount;
    count += 1;
    byTender[p.tender] = (byTender[p.tender] ?? 0) + amount;
  }

  let rows: PartyCollectionRow[] = [];
  if (opts.withRows && payments.length > 0) {
    const bookingIds = Array.from(new Set(payments.map((p) => p.bookingId)));
    const parties = await Party.findAll({
      where: { tenantId, bookingId: { [Op.in]: bookingIds } },
      attributes: ["bookingId", "label", "status"],
    });
    const labelByBooking = new Map<string, string>();
    for (const pt of parties as any[]) {
      if (!pt.bookingId) continue;
      // prefer the label of a live (non-voided) party for the booking
      if (pt.status !== "voided" || !labelByBooking.has(pt.bookingId)) {
        labelByBooking.set(pt.bookingId, pt.label);
      }
    }
    const cap = opts.rowLimit ?? 200;
    rows = payments.slice(0, cap).map((p) => {
      const bk: any = (p as any).Booking;
      return {
        id: p.id,
        bookingId: p.bookingId,
        partyName:
          labelByBooking.get(p.bookingId) ||
          bk?.guestName ||
          bk?.Customer?.name ||
          "Party booking",
        customerName: bk?.Customer?.name || bk?.guestName || null,
        amount: r2(Number(p.amount)),
        tender: p.tender,
        notes: p.notes || null,
        receivedAt: p.createdAt,
        receivedBy: (p as any).RecordedByUser?.name || "—",
        locationId: bk?.locationId ?? null,
        reversed: bk?.status === "cancelled" && !bk?.advanceForfeited,
      };
    });
  }

  return {
    total: r2(total),
    count,
    byTender: {
      cash: r2(byTender.cash),
      card: r2(byTender.card),
      upi: r2(byTender.upi),
    },
    reversedTotal: r2(reversedTotal),
    reversedCount,
    rows,
  };
}
