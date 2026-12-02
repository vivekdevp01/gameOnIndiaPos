// // // // export default new CashDrawerService();

// // // import { Op, Transaction } from "sequelize";
// // // import sequelize from "../db/models/sequelize";
// // // import CashDrawerBalance from "../db/models/cashDrawerBalance";
// // // import CashDrawerLedger, {
// // //   CashMovementType,
// // // } from "../db/models/cashDrawerLedger";
// // // import CashDrawerDay from "../db/models/cashDrawerDay";
// // // import User from "../db/models/user";
// // // import PaymentSplit from "../db/models/paymentSplit";
// // // // NEW - read-only lookup only (never written to from this file). Used
// // // // solely to attach the originating expense's receiptUrl onto
// // // // expense-sourced ledger rows in listLedger()/getDailySummary() below,
// // // // so the Cash Drawer page/PDF can show a "view bill" link. Does NOT
// // // // touch applyCashMovement/reverseMovementsForSource or any other
// // // // cash-movement write path.
// // // import Expense from "../db/models/expense";
// // // import { istTodayISO } from "../utils/date.util";
// // // import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";

// // // type Account = "main" | "petty";

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // interface ApplyMovementParams {
// // //   tenantId: string;
// // //   locationId: string;
// // //   account: Account;
// // //   amount: number; // signed - positive=inflow, negative=outflow
// // //   movementType: CashMovementType;
// // //   // NEW (Phase B) - "direct_sale" and "booking_payment" join the
// // //   // existing five origins a cash movement can come from.
// // //   sourceType:
// // //     | "wallet_transaction"
// // //     | "expense"
// // //     | "transfer"
// // //     | "manual"
// // //     | "opening"
// // //     | "direct_sale"
// // //     | "booking_payment"
// // //     | "handover";
// // //   sourceId?: string | null;
// // //   performedBy?: string | null;
// // //   note?: string | null;
// // //   entryDate?: string; // defaults to today (IST)
// // //   allowNegative?: boolean;
// // // }

// // // // FIXED - the actual root cause behind Oct 4's post-midnight cash
// // // // movements silently landing in the "2026-10-03" bucket. new
// // // // Date().toISOString().slice(0, 10) genuinely computes today's date
// // // // in the SERVER's UTC clock, not IST - so between midnight and
// // // // 5:30am IST, every "today" computed this way was still YESTERDAY's
// // // // date.
// // // // FIXED (Phase D1) - istTodayISO used to be defined locally, right
// // // // here - now the shared src/utils/date.util.ts (imported above), the
// // // // same one eod.service.ts and every other file fixed in this pass
// // // // now uses too.

// // // // The actual fix for the "No connection to the server" incident.
// // // // Serializes cash movements per (tenant, location, account) in this
// // // // process's own memory. Several near-simultaneous cash recharges at
// // // // one branch were each opening their own DB transaction and piling
// // // // up waiting on the SAME row's lock (cash_drawer_balances has exactly
// // // // one row per branch+account) - many connections all "open but
// // // // blocked waiting for a lock" put the same pressure on the DB server
// // // // as a too-small pool, regardless of what pool.max is actually
// // // // configured to. Now only one DB transaction for a given balance row
// // // // is ever in flight from this process; everything else queues
// // // // cheaply in memory instead of holding a DB connection hostage.
// // // //
// // // // Note: this protects a single running server instance. If this app
// // // // is ever scaled to multiple instances/replicas, the DB-level row
// // // // lock inside applyCashMovementLocked() remains the correctness
// // // // guarantee across instances - this queue is a performance layer on
// // // // top of it, not a replacement for it.
// // // const movementQueues = new Map<string, Promise<unknown>>();

// // // function serializeMovement<T>(key: string, fn: () => Promise<T>): Promise<T> {
// // //   const previous = movementQueues.get(key) ?? Promise.resolve();
// // //   const run = previous.then(fn, fn); // run fn regardless of the previous call's outcome
// // //   // Store a version that never rejects, so one failed movement never
// // //   // poisons the queue for the NEXT caller on the same key.
// // //   movementQueues.set(
// // //     key,
// // //     run.catch(() => undefined),
// // //   );
// // //   return run;
// // // }

// // // class CashDrawerService {
// // //   // ══════════════════════════════════════════════════════════════
// // //   // THE SINGLE CHOKE POINT. Every cash movement in the ENTIRE app -
// // //   // cash sales, expenses, transfers, manual adjustments, opening
// // //   // seeds - goes through this one function. No other code anywhere
// // //   // is allowed to touch cash_drawer_balances directly.
// // //   // ══════════════════════════════════════════════════════════════
// // //   async applyCashMovement(
// // //     params: ApplyMovementParams,
// // //   ): Promise<CashDrawerLedger> {
// // //     const key = `${params.tenantId}:${params.locationId}:${params.account}`;
// // //     return serializeMovement(key, () => this.applyCashMovementLocked(params));
// // //   }

// // //   private async applyCashMovementLocked(
// // //     params: ApplyMovementParams,
// // //   ): Promise<CashDrawerLedger> {
// // //     // FIXED - genuinely IST-aware now, not server-UTC.
// // //     const entryDate = params.entryDate ?? istTodayISO();

// // //     // Quick unlocked pre-check, outside the transaction - keeps the
// // //     // actual lock-holding transaction below as short as possible.
// // //     const dayCheck = await CashDrawerDay.findOne({
// // //       where: {
// // //         tenantId: params.tenantId,
// // //         locationId: params.locationId,
// // //         drawerDate: entryDate,
// // //       },
// // //     });
// // //     if (dayCheck && dayCheck.status === "closed") {
// // //       throw new BadRequestError(
// // //         `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
// // //       );
// // //     }

// // //     return sequelize.transaction((t: Transaction) =>
// // //       this.postMovement(params, t, entryDate),
// // //     );
// // //   }

// // //   // Same as applyCashMovement, but runs INSIDE a transaction the caller already
// // //   // opened - so a business row (e.g. a cash handover) and its ledger entry
// // //   // commit or roll back together. Used by the cash-handover flow only; the
// // //   // normal movement path above is unchanged. The DB row lock (FOR UPDATE) is
// // //   // what keeps concurrent movements safe, so the in-process queue is not needed.
// // //   async applyCashMovementInTx(
// // //     params: ApplyMovementParams,
// // //     t: Transaction,
// // //   ): Promise<CashDrawerLedger> {
// // //     const entryDate = params.entryDate ?? istTodayISO();
// // //     const dayCheck = await CashDrawerDay.findOne({
// // //       where: {
// // //         tenantId: params.tenantId,
// // //         locationId: params.locationId,
// // //         drawerDate: entryDate,
// // //       },
// // //       transaction: t,
// // //     });
// // //     if (dayCheck && dayCheck.status === "closed") {
// // //       throw new BadRequestError(
// // //         `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
// // //       );
// // //     }
// // //     return this.postMovement(params, t, entryDate);
// // //   }

// // //   private async postMovement(
// // //     params: ApplyMovementParams,
// // //     t: Transaction,
// // //     entryDate: string,
// // //   ): Promise<CashDrawerLedger> {
// // //     // Row-lock the balance record - this is what makes two
// // //     // simultaneous expenses/transfers safe. FOR UPDATE blocks any
// // //     // other transaction from reading this same row until this one
// // //     // commits or rolls back. Now serialized in-process too (above),
// // //     // so this lock is genuinely rarely contended in practice.
// // //     let balanceRow = await CashDrawerBalance.findOne({
// // //       where: {
// // //         tenantId: params.tenantId,
// // //         locationId: params.locationId,
// // //         account: params.account,
// // //       },
// // //       transaction: t,
// // //       lock: t.LOCK.UPDATE,
// // //     });

// // //     if (!balanceRow) {
// // //       // First-ever movement for this branch+account - genuinely
// // //       // only legitimate for an "opening" seed.
// // //       if (params.sourceType !== "opening") {
// // //         throw new BadRequestError(
// // //           "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
// // //         );
// // //       }
// // //       balanceRow = await CashDrawerBalance.create(
// // //         {
// // //           tenantId: params.tenantId,
// // //           locationId: params.locationId,
// // //           account: params.account,
// // //           currentBalance: "0.00",
// // //         } as any,
// // //         { transaction: t },
// // //       );
// // //     }

// // //     const currentBalance = parseFloat(balanceRow.currentBalance);
// // //     const newBalance = Number((currentBalance + params.amount).toFixed(2));

// // //     if (newBalance < 0 && !params.allowNegative) {
// // //       throw new BadRequestError(
// // //         `This would take the ${params.account === "main" ? "main cash" : "petty cash"} balance negative (currently ₹${currentBalance.toFixed(2)}, this would deduct ₹${Math.abs(params.amount).toFixed(2)}). Not allowed.`,
// // //       );
// // //     }

// // //     await balanceRow.update(
// // //       { currentBalance: newBalance.toFixed(2) },
// // //       { transaction: t },
// // //     );

// // //     return CashDrawerLedger.create(
// // //       {
// // //         tenantId: params.tenantId,
// // //         locationId: params.locationId,
// // //         entryDate,
// // //         account: params.account,
// // //         movementType: params.movementType,
// // //         amount: params.amount.toFixed(2),
// // //         balanceAfter: newBalance.toFixed(2),
// // //         sourceType: params.sourceType,
// // //         sourceId: params.sourceId ?? null,
// // //         performedBy: params.performedBy ?? null,
// // //         note: params.note ?? null,
// // //       } as any,
// // //       { transaction: t },
// // //     );
// // //   }

// // //   // Reverses every still-active ledger entry tied to a given source
// // //   // (an expense being edited/deleted, a wallet transaction being
// // //   // reversed, a booking payment's tender corrected away from cash)
// // //   // by inserting offsetting entries - never touches the original
// // //   // rows.
// // //   // FIXED (Phase B) - sourceType's union grew to include
// // //   // "direct_sale" and "booking_payment" (see below), but the
// // //   // reversalType ternary here used to be `sourceType ===
// // //   // "wallet_transaction" ? "cash_sale_reversal" : "expense_reversal"`
// // //   // - meaning a direct-sale or booking-payment reversal would have
// // //   // been mislabeled "expense_reversal" the moment either source type
// // //   // started calling this function. Now only a genuine "expense"
// // //   // reverses as "expense_reversal"; every sale-shaped origin
// // //   // (wallet_transaction, direct_sale, booking_payment) reverses as
// // //   // "cash_sale_reversal", which is what it actually is.
// // //   async reverseMovementsForSource(
// // //     sourceType:
// // //       | "wallet_transaction"
// // //       | "expense"
// // //       | "direct_sale"
// // //       | "booking_payment",
// // //     sourceId: string,
// // //     performedBy: string | null,
// // //     note: string,
// // //   ) {
// // //     const entries = await CashDrawerLedger.findAll({
// // //       where: { sourceType, sourceId },
// // //     });
// // //     const netByAccount: Record<string, number> = {};
// // //     for (const e of entries) {
// // //       netByAccount[e.account] =
// // //         (netByAccount[e.account] || 0) + parseFloat(e.amount);
// // //     }
// // //     for (const [account, net] of Object.entries(netByAccount)) {
// // //       if (Math.abs(net) < 0.005) continue;
// // //       const sample = entries.find((e) => e.account === account)!;
// // //       const reversalType: CashMovementType =
// // //         sourceType === "expense" ? "expense_reversal" : "cash_sale_reversal";
// // //       await this.applyCashMovement({
// // //         tenantId: sample.tenantId,
// // //         locationId: sample.locationId,
// // //         account: account as Account,
// // //         amount: -net,
// // //         movementType: reversalType,
// // //         sourceType,
// // //         sourceId,
// // //         performedBy,
// // //         note,
// // //         allowNegative: true,
// // //       });
// // //     }
// // //   }

// // //   // ══════════════════════════════════════════════════════════════
// // //   // Called from WalletTransaction's Sequelize hooks (see
// // //   // src/services/cashDrawerHooks.service.ts) - never called directly
// // //   // by any controller.
// // //   // ══════════════════════════════════════════════════════════════
// // //   // FIXED (Phase B) - a split-payment (paymentMode "MIXED") sale used
// // //   // to be silently skipped entirely (`tx.paymentMode !== "CASH"` was
// // //   // true for "MIXED" too), so the cash PORTION of a split sale never
// // //   // reached the drawer at all - confirmed by reading this check
// // //   // directly before fixing it. Now reads the actual CASH-tender split
// // //   // row(s) for this transaction and records exactly that amount, not
// // //   // the sale's full value. A sale paid entirely by card/UPI (no splits
// // //   // at all, paymentMode "CARD"/"UPI") still correctly records nothing,
// // //   // same as before.
// // //   async recordCashSaleFromTransaction(tx: {
// // //     id: string;
// // //     tenantId: string;
// // //     locationId: string;
// // //     type: string;
// // //     paymentMode: string | null;
// // //     finalAmount: string;
// // //     isReversed: boolean;
// // //     cashierId: string | null;
// // //   }) {
// // //     const isRevenueType = tx.type === "recharge" || tx.type === "reissue_fee";
// // //     if (!isRevenueType || tx.isReversed) return;

// // //     let cashAmount: number;
// // //     let note: string;
// // //     if (tx.paymentMode === "CASH") {
// // //       cashAmount = Number(tx.finalAmount);
// // //       note = `Cash ${tx.type}`;
// // //     } else if (tx.paymentMode === "MIXED") {
// // //       const cashSplits = await PaymentSplit.findAll({
// // //         where: {
// // //           transactionId: tx.id,
// // //           sourceType: "wallet_transaction",
// // //           paymentMode: "CASH",
// // //         },
// // //       });
// // //       cashAmount = cashSplits.reduce((s, r) => s + Number(r.amount), 0);
// // //       if (cashAmount <= 0) return; // split sale with no cash leg at all
// // //       note = `Cash ${tx.type} (split payment)`;
// // //     } else {
// // //       return; // CARD / UPI / null - no cash involved
// // //     }

// // //     const already = await CashDrawerLedger.findOne({
// // //       where: {
// // //         sourceType: "wallet_transaction",
// // //         sourceId: tx.id,
// // //         movementType: "cash_sale",
// // //       },
// // //     });
// // //     if (already) return;

// // //     try {
// // //       await this.applyCashMovement({
// // //         tenantId: tx.tenantId,
// // //         locationId: tx.locationId,
// // //         account: "main",
// // //         amount: cashAmount,
// // //         movementType: "cash_sale",
// // //         sourceType: "wallet_transaction",
// // //         sourceId: tx.id,
// // //         performedBy: tx.cashierId,
// // //         note,
// // //         allowNegative: true,
// // //       });
// // //     } catch (err) {
// // //       console.error("[CashDrawer] Failed to record cash sale:", err);
// // //     }
// // //   }

// // //   async reverseCashSaleForTransaction(
// // //     transactionId: string,
// // //     performedBy: string | null,
// // //   ) {
// // //     try {
// // //       await this.reverseMovementsForSource(
// // //         "wallet_transaction",
// // //         transactionId,
// // //         performedBy,
// // //         "Transaction reversed",
// // //       );
// // //     } catch (err) {
// // //       console.error("[CashDrawer] Failed to reverse cash sale:", err);
// // //     }
// // //   }

// // //   // ══════════════════════════════════════════════════════════════
// // //   // NEW (Phase B) - direct sales (a prize or inventory item sold for
// // //   // cash instead of tickets) used to never reach the drawer at all;
// // //   // there was no hook on DirectSale, period. Called from
// // //   // src/services/cashDrawerHooks.service.ts, same afterCommit-deferred
// // //   // pattern as recordCashSaleFromTransaction above. Same split-payment
// // //   // handling too - a MIXED direct sale only records its CASH leg.
// // //   // directSale.service.ts has no void/reversal path today (confirmed
// // //   // directly - only createDirectSale and listDirectSales exist), so
// // //   // there is deliberately no reverseCashForDirectSale companion yet;
// // //   // add one together with that reversal feature when it exists.
// // //   // ══════════════════════════════════════════════════════════════
// // //   async recordCashForDirectSale(sale: {
// // //     id: string;
// // //     tenantId: string;
// // //     locationId: string;
// // //     paymentMode: string;
// // //     totalAmount: string;
// // //     cashierId: string | null;
// // //   }) {
// // //     let cashAmount: number;
// // //     let note: string;
// // //     if (sale.paymentMode === "CASH") {
// // //       cashAmount = Number(sale.totalAmount);
// // //       note = "Cash direct sale";
// // //     } else if (sale.paymentMode === "MIXED") {
// // //       const cashSplits = await PaymentSplit.findAll({
// // //         where: {
// // //           transactionId: sale.id,
// // //           sourceType: "direct_sale",
// // //           paymentMode: "CASH",
// // //         },
// // //       });
// // //       cashAmount = cashSplits.reduce((s, r) => s + Number(r.amount), 0);
// // //       if (cashAmount <= 0) return;
// // //       note = "Cash direct sale (split payment)";
// // //     } else {
// // //       return;
// // //     }

// // //     const already = await CashDrawerLedger.findOne({
// // //       where: {
// // //         sourceType: "direct_sale",
// // //         sourceId: sale.id,
// // //         movementType: "cash_sale",
// // //       },
// // //     });
// // //     if (already) return;

// // //     try {
// // //       await this.applyCashMovement({
// // //         tenantId: sale.tenantId,
// // //         locationId: sale.locationId,
// // //         account: "main",
// // //         amount: cashAmount,
// // //         movementType: "cash_sale",
// // //         sourceType: "direct_sale",
// // //         sourceId: sale.id,
// // //         performedBy: sale.cashierId,
// // //         note,
// // //         allowNegative: true,
// // //       });
// // //     } catch (err) {
// // //       console.error("[CashDrawer] Failed to record direct sale cash:", err);
// // //     }
// // //   }

// // //   // ══════════════════════════════════════════════════════════════
// // //   // NEW (Phase B) - booking advance/payment collection (party
// // //   // bookings) used to never reach the drawer at all either; no hook
// // //   // existed on BookingPayment. Called from cashDrawerHooks.service.ts.
// // //   // No split-payment concept exists for booking payments today (one
// // //   // tender per BookingPayment row - 'cash' | 'card' | 'upi'), so this
// // //   // is simpler than the two above: the full amount or nothing.
// // //   // ══════════════════════════════════════════════════════════════
// // //   async recordCashForBookingPayment(payment: {
// // //     id: string;
// // //     tenantId: string;
// // //     locationId: string;
// // //     tender: string;
// // //     amount: string;
// // //     recordedBy: string;
// // //     guestName?: string | null; // NEW - shown in the drawer note
// // //   }) {
// // //     if (payment.tender !== "cash") return;

// // //     const already = await CashDrawerLedger.findOne({
// // //       where: {
// // //         sourceType: "booking_payment",
// // //         sourceId: payment.id,
// // //         movementType: "cash_sale",
// // //       },
// // //     });
// // //     if (already) return;

// // //     try {
// // //       await this.applyCashMovement({
// // //         tenantId: payment.tenantId,
// // //         locationId: payment.locationId,
// // //         account: "main",
// // //         amount: Number(payment.amount),
// // //         movementType: "cash_sale",
// // //         sourceType: "booking_payment",
// // //         sourceId: payment.id,
// // //         performedBy: payment.recordedBy,
// // //         // CHANGED - names the party so the ledger reads "Party advance - Meher".
// // //         note: payment.guestName
// // //           ? `Party advance / payment - ${payment.guestName}`.slice(0, 200)
// // //           : "Cash booking payment",
// // //         allowNegative: true,
// // //       });
// // //     } catch (err) {
// // //       console.error("[CashDrawer] Failed to record booking payment cash:", err);
// // //     }
// // //   }

// // //   // NEW (Phase B) - mirrors WalletTransaction's payment-mode-edit
// // //   // reconciliation (see cashDrawerHooks.service.ts's afterUpdate hook)
// // //   // for booking.service.ts's editPaymentTender(): a mistaken tender
// // //   // corrected after the fact (advance genuinely taken by UPI, typed
// // //   // in as cash in the rush) now actually moves money in or out of the
// // //   // drawer to match, instead of leaving a stale entry behind.
// // //   async reconcileBookingPaymentTenderChange(payment: {
// // //     id: string;
// // //     tenantId: string;
// // //     locationId: string;
// // //     amount: string;
// // //     previousTender: string | undefined;
// // //     newTender: string;
// // //     performedBy: string | null;
// // //   }) {
// // //     try {
// // //       if (payment.previousTender === "cash" && payment.newTender !== "cash") {
// // //         await this.reverseMovementsForSource(
// // //           "booking_payment",
// // //           payment.id,
// // //           payment.performedBy,
// // //           "Payment tender corrected",
// // //         );
// // //       } else if (
// // //         payment.previousTender !== "cash" &&
// // //         payment.newTender === "cash"
// // //       ) {
// // //         await this.applyCashMovement({
// // //           tenantId: payment.tenantId,
// // //           locationId: payment.locationId,
// // //           account: "main",
// // //           amount: Number(payment.amount),
// // //           movementType: "cash_sale",
// // //           sourceType: "booking_payment",
// // //           sourceId: payment.id,
// // //           performedBy: payment.performedBy,
// // //           note: "Cash booking payment (tender corrected)",
// // //           allowNegative: true,
// // //         });
// // //       }
// // //     } catch (err) {
// // //       console.error(
// // //         "[CashDrawer] Failed to reconcile booking payment tender change:",
// // //         err,
// // //       );
// // //     }
// // //   }

// // //   // ══════════════════════════════════════════════════════════════
// // //   // Public API - called from cashDrawer.controller.ts
// // //   // ══════════════════════════════════════════════════════════════

// // //   private assertCanAccess(creator: CreatorContext, locationId: string) {
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(locationId)
// // //     ) {
// // //       throw new ForbiddenError(
// // //         "You can only manage your own branch's cash drawer",
// // //       );
// // //     }
// // //   }

// // //   async getBalances(creator: CreatorContext, locationId: string) {
// // //     this.assertCanAccess(creator, locationId);
// // //     const rows = await CashDrawerBalance.findAll({
// // //       where: { tenantId: creator.tenantId, locationId },
// // //     });
// // //     const main = rows.find((r) => r.account === "main");
// // //     const petty = rows.find((r) => r.account === "petty");
// // //     return {
// // //       initialized: rows.length > 0,
// // //       main: main ? Number(main.currentBalance) : 0,
// // //       petty: petty ? Number(petty.currentBalance) : 0,
// // //     };
// // //   }

// // //   async initializeDrawer(
// // //     creator: CreatorContext,
// // //     locationId: string,
// // //     openingMain: number,
// // //     openingPetty: number,
// // //   ) {
// // //     if (creator.role !== "tenant_super_admin") {
// // //       throw new ForbiddenError(
// // //         "Only a super admin can set up a branch's cash drawer",
// // //       );
// // //     }
// // //     const existing = await CashDrawerBalance.findOne({
// // //       where: { tenantId: creator.tenantId, locationId },
// // //     });
// // //     if (existing) {
// // //       throw new BadRequestError(
// // //         "This branch's cash drawer is already set up. Use an adjustment entry for corrections instead.",
// // //       );
// // //     }
// // //     if (openingMain < 0 || openingPetty < 0) {
// // //       throw new BadRequestError("Opening amounts can't be negative");
// // //     }

// // //     await this.applyCashMovement({
// // //       tenantId: creator.tenantId,
// // //       locationId,
// // //       account: "main",
// // //       amount: openingMain,
// // //       movementType: "opening_balance",
// // //       sourceType: "opening",
// // //       performedBy: creator.userId,
// // //       note: "Initial drawer setup",
// // //       allowNegative: true,
// // //     });
// // //     await this.applyCashMovement({
// // //       tenantId: creator.tenantId,
// // //       locationId,
// // //       account: "petty",
// // //       amount: openingPetty,
// // //       movementType: "opening_balance",
// // //       sourceType: "opening",
// // //       performedBy: creator.userId,
// // //       note: "Initial drawer setup",
// // //       allowNegative: true,
// // //     });

// // //     return this.getBalances(creator, locationId);
// // //   }

// // //   async transferToPetty(
// // //     creator: CreatorContext,
// // //     locationId: string,
// // //     amount: number,
// // //     note?: string,
// // //   ) {
// // //     this.assertCanAccess(creator, locationId);
// // //     if (amount <= 0)
// // //       throw new BadRequestError("Transfer amount must be positive");

// // //     await this.applyCashMovement({
// // //       tenantId: creator.tenantId,
// // //       locationId,
// // //       account: "main",
// // //       amount: -amount,
// // //       movementType: "transfer_out",
// // //       sourceType: "transfer",
// // //       performedBy: creator.userId,
// // //       note: note || "Transfer to petty cash",
// // //     });
// // //     await this.applyCashMovement({
// // //       tenantId: creator.tenantId,
// // //       locationId,
// // //       account: "petty",
// // //       amount,
// // //       movementType: "transfer_in",
// // //       sourceType: "transfer",
// // //       performedBy: creator.userId,
// // //       note: note || "Transfer from main cash",
// // //       allowNegative: true,
// // //     });
// // //     return this.getBalances(creator, locationId);
// // //   }

// // //   async manualAdjustment(
// // //     creator: CreatorContext,
// // //     locationId: string,
// // //     account: Account,
// // //     amount: number,
// // //     reason: string,
// // //   ) {
// // //     if (creator.role !== "tenant_super_admin") {
// // //       throw new ForbiddenError(
// // //         "Only a super admin can make a manual cash adjustment",
// // //       );
// // //     }
// // //     if (!reason || reason.trim().length < 5) {
// // //       throw new BadRequestError(
// // //         "A genuine reason (5+ characters) is required for a manual adjustment",
// // //       );
// // //     }
// // //     await this.applyCashMovement({
// // //       tenantId: creator.tenantId,
// // //       locationId,
// // //       account,
// // //       amount,
// // //       movementType: "manual_adjustment",
// // //       sourceType: "manual",
// // //       performedBy: creator.userId,
// // //       note: reason,
// // //       allowNegative: true,
// // //     });
// // //     return this.getBalances(creator, locationId);
// // //   }

// // //   // ══════════════════════════════════════════════════════════════
// // //   // Daily open/close/reconcile
// // //   // ══════════════════════════════════════════════════════════════

// // //   // FIXED - genuinely IST-aware "today" now (istTodayISO()), fixing
// // //   // both the page-load-right-after-midnight record-creation issue
// // //   // AND genuinely deriving the TRUE opening balance (current live
// // //   // balance minus everything that has genuinely happened today per
// // //   // the immutable ledger) instead of blindly snapshotting whatever
// // //   // the live balance happens to be at whatever moment this first
// // //   // runs that day.
// // //   async getOrOpenToday(creator: CreatorContext, locationId: string) {
// // //     this.assertCanAccess(creator, locationId);
// // //     const today = istTodayISO();

// // //     let day = await CashDrawerDay.findOne({
// // //       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
// // //     });
// // //     if (day) return day;

// // //     const balances = await this.getBalances(creator, locationId);
// // //     if (!balances.initialized) {
// // //       throw new BadRequestError(
// // //         "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
// // //       );
// // //     }

// // //     const todaysEntries = await CashDrawerLedger.findAll({
// // //       where: { tenantId: creator.tenantId, locationId, entryDate: today },
// // //     });
// // //     const todaysNet = (account: Account) =>
// // //       todaysEntries
// // //         .filter((e) => e.account === account)
// // //         .reduce((s, e) => s + parseFloat(e.amount), 0);

// // //     const trueOpeningMain = Number(
// // //       (balances.main - todaysNet("main")).toFixed(2),
// // //     );
// // //     const trueOpeningPetty = Number(
// // //       (balances.petty - todaysNet("petty")).toFixed(2),
// // //     );

// // //     day = await CashDrawerDay.create({
// // //       tenantId: creator.tenantId,
// // //       locationId,
// // //       drawerDate: today,
// // //       openingMain: trueOpeningMain.toFixed(2),
// // //       openingPetty: trueOpeningPetty.toFixed(2),
// // //     } as any);
// // //     return day;
// // //   }

// // //   async closeDay(
// // //     creator: CreatorContext,
// // //     locationId: string,
// // //     countedMain: number,
// // //     countedPetty: number,
// // //     varianceNote?: string,
// // //   ) {
// // //     this.assertCanAccess(creator, locationId);
// // //     const day = await this.getOrOpenToday(creator, locationId);
// // //     if (day.status === "closed") {
// // //       throw new BadRequestError("Today's drawer is already closed");
// // //     }

// // //     const balances = await this.getBalances(creator, locationId);
// // //     const varianceMain = Number((countedMain - balances.main).toFixed(2));
// // //     const variancePetty = Number((countedPetty - balances.petty).toFixed(2));
// // //     const hasVariance =
// // //       Math.abs(varianceMain) >= 0.01 || Math.abs(variancePetty) >= 0.01;

// // //     if (hasVariance && (!varianceNote || varianceNote.trim().length < 5)) {
// // //       throw new BadRequestError(
// // //         `There's a variance (Main: ₹${varianceMain}, Petty: ₹${variancePetty}) - a note explaining it is required before closing.`,
// // //       );
// // //     }

// // //     await day.update({
// // //       status: "closed",
// // //       systemClosingMain: balances.main.toFixed(2),
// // //       systemClosingPetty: balances.petty.toFixed(2),
// // //       countedMain: countedMain.toFixed(2),
// // //       countedPetty: countedPetty.toFixed(2),
// // //       varianceMain: varianceMain.toFixed(2),
// // //       variancePetty: variancePetty.toFixed(2),
// // //       varianceNote: varianceNote || null,
// // //       closedBy: creator.userId,
// // //       closedAt: new Date(),
// // //     });

// // //     return day;
// // //   }

// // //   // Unlocks today's drawer if it was closed by mistake or genuinely
// // //   // too early. Super-admin only, real reason mandatory - reopening is
// // //   // a meaningful audit event in its own right, exactly like closing
// // //   // is. FIXED - genuinely IST-aware "today" here too.
// // //   async reopenDay(creator: CreatorContext, locationId: string, reason: string) {
// // //     if (creator.role !== "tenant_super_admin") {
// // //       throw new ForbiddenError("Only a super admin can reopen a closed drawer");
// // //     }
// // //     if (!reason || reason.trim().length < 5) {
// // //       throw new BadRequestError(
// // //         "A genuine reason (5+ characters) is required to reopen a closed day",
// // //       );
// // //     }
// // //     this.assertCanAccess(creator, locationId);
// // //     const today = istTodayISO();

// // //     const day = await CashDrawerDay.findOne({
// // //       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
// // //     });
// // //     if (!day) {
// // //       throw new BadRequestError("No drawer record exists for today to reopen");
// // //     }
// // //     if (day.status !== "closed") {
// // //       throw new BadRequestError("Today's drawer isn't closed");
// // //     }

// // //     await day.update({
// // //       status: "open",
// // //       reopenedBy: creator.userId,
// // //       reopenedAt: new Date(),
// // //       reopenReason: reason.trim(),
// // //     });
// // //     return day;
// // //   }

// // //   // ══════════════════════════════════════════════════════════════
// // //   // Super-admin correction tool for a day's opening balance.
// // //   // Genuinely TWO modes:
// // //   //   - Auto (default): recalculates from the immutable ledger - the
// // //   //     same provably-correct logic getOrOpenToday() now uses, for
// // //   //     fixing a CashDrawerDay record created BEFORE that fix
// // //   //     shipped.
// // //   //   - Manual: when manualOpeningMain/manualOpeningPetty are BOTH
// // //   //     provided, those exact numbers are used instead - genuinely an
// // //   //     escape hatch for the rare case the ledger itself is missing
// // //   //     something (a movement that predates when tracking started)
// // //   //     and the auto-derived number still doesn't match physical
// // //   //     reality.
// // //   // Only works on an OPEN day - a closed day's numbers are a
// // //   // finalized audit record, so this stays blocked until reopenDay()
// // //   // is used first.
// // //   // ══════════════════════════════════════════════════════════════
// // //   async recalculateDayOpening(
// // //     creator: CreatorContext,
// // //     locationId: string,
// // //     date: string,
// // //     manualOpeningMain?: number,
// // //     manualOpeningPetty?: number,
// // //   ) {
// // //     if (creator.role !== "tenant_super_admin") {
// // //       throw new ForbiddenError(
// // //         "Only a super admin can correct a day's opening balance",
// // //       );
// // //     }
// // //     this.assertCanAccess(creator, locationId);

// // //     const day = await CashDrawerDay.findOne({
// // //       where: { tenantId: creator.tenantId, locationId, drawerDate: date },
// // //     });
// // //     if (!day) {
// // //       throw new BadRequestError(
// // //         `No drawer record exists for ${date} to correct`,
// // //       );
// // //     }
// // //     if (day.status === "closed") {
// // //       throw new BadRequestError(
// // //         `${date} is closed - reopen it first before correcting its opening balance`,
// // //       );
// // //     }

// // //     const isManual =
// // //       manualOpeningMain !== undefined && manualOpeningPetty !== undefined;

// // //     if (isManual) {
// // //       if (manualOpeningMain! < 0 || manualOpeningPetty! < 0) {
// // //         throw new BadRequestError("Opening amounts can't be negative");
// // //       }
// // //     }

// // //     let correctedOpeningMain: number;
// // //     let correctedOpeningPetty: number;

// // //     if (isManual) {
// // //       correctedOpeningMain = Number(manualOpeningMain!.toFixed(2));
// // //       correctedOpeningPetty = Number(manualOpeningPetty!.toFixed(2));
// // //     } else {
// // //       // Genuinely the same auto-derivation getOrOpenToday() uses:
// // //       // true opening = current live balance minus everything that's
// // //       // genuinely happened on this date per the ledger.
// // //       const balances = await this.getBalances(creator, locationId);
// // //       const daysEntries = await CashDrawerLedger.findAll({
// // //         where: { tenantId: creator.tenantId, locationId, entryDate: date },
// // //       });
// // //       const netOf = (account: Account) =>
// // //         daysEntries
// // //           .filter((e) => e.account === account)
// // //           .reduce((s, e) => s + parseFloat(e.amount), 0);

// // //       correctedOpeningMain = Number((balances.main - netOf("main")).toFixed(2));
// // //       correctedOpeningPetty = Number(
// // //         (balances.petty - netOf("petty")).toFixed(2),
// // //       );
// // //     }

// // //     const before = {
// // //       openingMain: Number(day.openingMain),
// // //       openingPetty: Number(day.openingPetty),
// // //     };

// // //     await day.update({
// // //       openingMain: correctedOpeningMain.toFixed(2),
// // //       openingPetty: correctedOpeningPetty.toFixed(2),
// // //     });

// // //     return {
// // //       date,
// // //       before,
// // //       after: {
// // //         openingMain: correctedOpeningMain,
// // //         openingPetty: correctedOpeningPetty,
// // //       },
// // //       isManual,
// // //       corrected: true,
// // //     };
// // //   }

// // //   // ══════════════════════════════════════════════════════════════
// // //   // Reports / listing
// // //   // ══════════════════════════════════════════════════════════════

// // //   // FIXED - genuinely IST-aware default date range now, so "today"
// // //   // in the ledger filters always matches the day the backend
// // //   // genuinely considers "today" everywhere else (the "Today" preset
// // //   // on the Cash Drawer page relies on this).
// // //   async listLedger(
// // //     creator: CreatorContext,
// // //     filters: {
// // //       locationId?: string;
// // //       account?: Account;
// // //       movementType?: CashMovementType;
// // //       startDate?: string;
// // //       endDate?: string;
// // //       page?: number;
// // //       pageSize?: number;
// // //       // NEW - purely a read-side filter on top of the existing ledger
// // //       // query. "gst"/"non_gst" only ever matches sourceType==="expense"
// // //       // rows whose Expense is tagged that way; "no_bill" matches
// // //       // expense rows with no receipt photo at all (checks receiptUrl,
// // //       // not billType - same "don't miscount an untagged-but-real
// // //       // receipt as no bill" rule as expenseReport.service.ts).
// // //       billType?: "gst" | "non_gst" | "no_bill";
// // //     },
// // //   ) {
// // //     const where: any = { tenantId: creator.tenantId };

// // //     if (creator.role !== "tenant_super_admin") {
// // //       where.locationId = { [Op.in]: creator.locationIds };
// // //     } else if (filters.locationId) {
// // //       where.locationId = filters.locationId;
// // //     }

// // //     if (filters.account) where.account = filters.account;
// // //     if (filters.movementType) where.movementType = filters.movementType;

// // //     // NEW - billType lives on the Expense row, not the ledger row
// // //     // itself (sourceId is how a ledger row points back at its
// // //     // Expense), so this is resolved as a separate, read-only lookup:
// // //     // find which Expense rows qualify, then restrict the ledger query
// // //     // to entries sourced from those expenses. Every other movement
// // //     // type (cash sales, transfers, etc.) is correctly excluded
// // //     // entirely whenever this filter is active - that's intended, since
// // //     // those have no bill concept.
// // //     if (
// // //       filters.billType === "gst" ||
// // //       filters.billType === "non_gst" ||
// // //       filters.billType === "no_bill"
// // //     ) {
// // //       const expenseWhere: any = { tenantId: creator.tenantId };
// // //       if (filters.billType === "no_bill") {
// // //         expenseWhere.receiptUrl = null;
// // //       } else {
// // //         expenseWhere.billType = filters.billType;
// // //       }
// // //       const matchingExpenses = await Expense.findAll({
// // //         where: expenseWhere,
// // //         attributes: ["id"],
// // //       });
// // //       const matchingIds = matchingExpenses.map((e) => e.id);
// // //       where.sourceType = "expense";
// // //       if (matchingIds.length === 0) {
// // //         // No expense qualifies at all - force a guaranteed-empty
// // //         // result the same safe way the rest of this codebase does,
// // //         // rather than relying on how the DB driver handles `IN ()`.
// // //         where.id = null;
// // //       } else {
// // //         where.sourceId = { [Op.in]: matchingIds };
// // //       }
// // //     }

// // //     const todayIso = istTodayISO();
// // //     const defaultStart = `${todayIso.slice(0, 7)}-01`;
// // //     where.entryDate = {
// // //       [Op.between]: [
// // //         filters.startDate || defaultStart,
// // //         filters.endDate || todayIso,
// // //       ],
// // //     };

// // //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// // //     const pageSize =
// // //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// // //     const { rows, count } = await CashDrawerLedger.findAndCountAll({
// // //       where,
// // //       include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
// // //       order: [["createdAt", "DESC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //     });

// // //     // NEW - every expense-sourced ledger row already carries the
// // //     // originating expense's id in sourceId (sourceType "expense") -
// // //     // this batch-fetches just that expense's receiptUrl so the ledger
// // //     // table/PDF can show a "view bill" link. Purely a read-side
// // //     // enrichment on the way out; does not change what's stored in the
// // //     // ledger or how a row got created.
// // //     const expenseIds = [
// // //       ...new Set(
// // //         rows
// // //           .filter((r) => r.sourceType === "expense" && r.sourceId)
// // //           .map((r) => r.sourceId as string),
// // //       ),
// // //     ];
// // //     const receiptByExpenseId = new Map<string, string | null>();
// // //     // NEW - same batched lookup, now also carries billType so the
// // //     // ledger table/PDF can show and filter by it; the existing
// // //     // receiptUrl path above is untouched.
// // //     const billTypeByExpenseId = new Map<string, "gst" | "non_gst" | null>();
// // //     if (expenseIds.length) {
// // //       const expenses = await Expense.findAll({
// // //         where: { id: expenseIds },
// // //         attributes: ["id", "receiptUrl", "billType"],
// // //       });
// // //       for (const exp of expenses) {
// // //         receiptByExpenseId.set(exp.id, exp.receiptUrl);
// // //         billTypeByExpenseId.set(exp.id, exp.billType);
// // //       }
// // //     }
// // //     const entries = rows.map((r) => ({
// // //       ...r.toJSON(),
// // //       receiptUrl:
// // //         r.sourceType === "expense"
// // //           ? (receiptByExpenseId.get(r.sourceId ?? "") ?? null)
// // //           : null,
// // //       // NEW
// // //       billType:
// // //         r.sourceType === "expense"
// // //           ? (billTypeByExpenseId.get(r.sourceId ?? "") ?? null)
// // //           : null,
// // //     }));

// // //     return {
// // //       entries,
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }

// // //   // Trusts the frozen closeDay() snapshot only when the day is
// // //   // GENUINELY closed right now - otherwise reads the live balance,
// // //   // the exact same authoritative source getBalances() reads from, so
// // //   // this can never disagree with the live page. Also returns
// // //   // expenseEntries, an itemized list of today's expenses, for the
// // //   // Cash Drawer report PDF/email.
// // //   async getDailySummary(tenantId: string, locationId: string, date: string) {
// // //     const entries = await CashDrawerLedger.findAll({
// // //       where: { tenantId, locationId, entryDate: date },
// // //       include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
// // //       order: [["createdAt", "ASC"]],
// // //     });

// // //     const sumOf = (type: CashMovementType, account: Account) =>
// // //       entries
// // //         .filter((e) => e.movementType === type && e.account === account)
// // //         .reduce((s, e) => s + parseFloat(e.amount), 0);

// // //     const day = await CashDrawerDay.findOne({
// // //       where: { tenantId, locationId, drawerDate: date },
// // //     });

// // //     const isClosed = day?.status === "closed";

// // //     let closingMain: number | null = null;
// // //     let closingPetty: number | null = null;

// // //     if (
// // //       isClosed &&
// // //       day?.systemClosingMain != null &&
// // //       day?.systemClosingPetty != null
// // //     ) {
// // //       closingMain = Number(day.systemClosingMain);
// // //       closingPetty = Number(day.systemClosingPetty);
// // //     } else {
// // //       const liveBalances = await CashDrawerBalance.findAll({
// // //         where: { tenantId, locationId },
// // //       });
// // //       const main = liveBalances.find((b) => b.account === "main");
// // //       const petty = liveBalances.find((b) => b.account === "petty");
// // //       closingMain = main ? Number(main.currentBalance) : null;
// // //       closingPetty = petty ? Number(petty.currentBalance) : null;
// // //     }

// // //     const expenseLedgerRows = entries.filter(
// // //       (e) => e.movementType === "expense",
// // //     );

// // //     // NEW - same receiptUrl lookup as listLedger() above, scoped to
// // //     // just today's expense-sourced rows, so the "Today's Expenses"
// // //     // table in the Cash Drawer PDF/email can carry a "view bill" link
// // //     // too. Read-only; no movement/balance logic touched.
// // //     const todayExpenseIds = [
// // //       ...new Set(
// // //         expenseLedgerRows
// // //           .filter((e) => e.sourceType === "expense" && e.sourceId)
// // //           .map((e) => e.sourceId as string),
// // //       ),
// // //     ];
// // //     const todayReceiptByExpenseId = new Map<string, string | null>();
// // //     // NEW - same extension as listLedger() above, so the "Today's
// // //     // Expenses" table in the Cash Drawer PDF/email can also show a
// // //     // GST/Non-GST tag, not just the bill link.
// // //     const todayBillTypeByExpenseId = new Map<
// // //       string,
// // //       "gst" | "non_gst" | null
// // //     >();
// // //     if (todayExpenseIds.length) {
// // //       const todayExpenses = await Expense.findAll({
// // //         where: { id: todayExpenseIds },
// // //         attributes: ["id", "receiptUrl", "billType"],
// // //       });
// // //       for (const exp of todayExpenses) {
// // //         todayReceiptByExpenseId.set(exp.id, exp.receiptUrl);
// // //         todayBillTypeByExpenseId.set(exp.id, exp.billType);
// // //       }
// // //     }

// // //     const expenseEntries = expenseLedgerRows.map((e) => ({
// // //       time: e.createdAt,
// // //       account: e.account as Account,
// // //       amount: Math.abs(parseFloat(e.amount)),
// // //       note: e.note || "Expense",
// // //       performedByName: (e as any).performer?.name ?? "—",
// // //       receiptUrl:
// // //         e.sourceType === "expense"
// // //           ? (todayReceiptByExpenseId.get(e.sourceId ?? "") ?? null)
// // //           : null,
// // //       // NEW
// // //       billType:
// // //         e.sourceType === "expense"
// // //           ? (todayBillTypeByExpenseId.get(e.sourceId ?? "") ?? null)
// // //           : null,
// // //     }));

// // //     // NEW (Phase E) - "Cash Sales" used to be one lump number, with no
// // //     // way to tell a manager (or a super admin reading the PDF/email)
// // //     // whether today's cash came mostly from card recharges, direct
// // //     // sales, or party/booking payments - all three now feed the same
// // //     // drawer (Phase B), so breaking it down by sourceType is genuinely
// // //     // new information, not just restating the total. Reuses the exact
// // //     // same movementType pair (cash_sale + its reversal) the total
// // //     // itself is built from, just grouped one level finer - so the
// // //     // three source amounts always sum to EXACTLY cashSalesTotal,
// // //     // never a rounding-prone separate computation.
// // //     const cashSaleEntries = entries.filter(
// // //       (e) =>
// // //         e.account === "main" &&
// // //         (e.movementType === "cash_sale" ||
// // //           e.movementType === "cash_sale_reversal"),
// // //     );
// // //     const sourceLabel: Record<string, string> = {
// // //       wallet_transaction: "Card Recharges & Reissues",
// // //       direct_sale: "Direct Sales",
// // //       booking_payment: "Party / Booking Payments",
// // //     };
// // //     const bySourceMap = new Map<string, number>();
// // //     for (const e of cashSaleEntries) {
// // //       const key = e.sourceType;
// // //       bySourceMap.set(key, (bySourceMap.get(key) ?? 0) + parseFloat(e.amount));
// // //     }
// // //     const cashSalesBySource = [...bySourceMap.entries()]
// // //       .map(([sourceType, amount]) => ({
// // //         sourceType,
// // //         label: sourceLabel[sourceType] ?? sourceType,
// // //         amount,
// // //       }))
// // //       .filter((s) => Math.abs(s.amount) > 0.004)
// // //       .sort((a, b) => b.amount - a.amount);

// // //     return {
// // //       date,
// // //       openingMain: day ? Number(day.openingMain) : null,
// // //       openingPetty: day ? Number(day.openingPetty) : null,
// // //       cashSalesTotal:
// // //         sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
// // //       cashSalesBySource,
// // //       expensesFromMain: Math.abs(
// // //         sumOf("expense", "main") + sumOf("expense_reversal", "main"),
// // //       ),
// // //       expensesFromPetty: Math.abs(
// // //         sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
// // //       ),
// // //       transferredToPetty: sumOf("transfer_in", "petty"),
// // //       // Cash moved between branches (store-to-store handover). Sent = left this
// // //       // branch, Received = arrived here, Returned = a cancelled handover coming back.
// // //       handoverSent: Math.abs(sumOf("handover_out", "main")),
// // //       handoverReceived: sumOf("handover_in", "main"),
// // //       handoverReturned: sumOf("handover_cancel", "main"),
// // //       expenseEntries,
// // //       closingMain,
// // //       closingPetty,
// // //       isClosed,
// // //       varianceMain:
// // //         isClosed && day?.varianceMain != null ? Number(day.varianceMain) : null,
// // //       variancePetty:
// // //         isClosed && day?.variancePetty != null
// // //           ? Number(day.variancePetty)
// // //           : null,
// // //     };
// // //   }

// // //   // FIXED - genuinely IST-aware default range here too.
// // //   async getRangeReport(
// // //     creator: CreatorContext,
// // //     filters: { locationId?: string; startDate?: string; endDate?: string },
// // //   ) {
// // //     if (
// // //       filters.locationId &&
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(filters.locationId)
// // //     ) {
// // //       throw new ForbiddenError(
// // //         "You don't have access to this branch's cash drawer",
// // //       );
// // //     }

// // //     const where: any = { tenantId: creator.tenantId };
// // //     if (creator.role !== "tenant_super_admin") {
// // //       where.locationId = { [Op.in]: creator.locationIds };
// // //     } else if (filters.locationId) {
// // //       where.locationId = filters.locationId;
// // //     }

// // //     const todayIso = istTodayISO();
// // //     const defaultStart = `${todayIso.slice(0, 7)}-01`;
// // //     const startDate = filters.startDate || defaultStart;
// // //     const endDate = filters.endDate || todayIso;
// // //     where.entryDate = { [Op.between]: [startDate, endDate] };

// // //     const entries = await CashDrawerLedger.findAll({ where });

// // //     const sumOf = (type: CashMovementType, account: Account) =>
// // //       entries
// // //         .filter((e) => e.movementType === type && e.account === account)
// // //         .reduce((s, e) => s + parseFloat(e.amount), 0);

// // //     const dayWhere: any = {
// // //       tenantId: creator.tenantId,
// // //       drawerDate: { [Op.between]: [startDate, endDate] },
// // //     };
// // //     if (where.locationId) dayWhere.locationId = where.locationId;

// // //     const days = await CashDrawerDay.findAll({
// // //       where: dayWhere,
// // //       include: [
// // //         { model: User, as: "closer", attributes: ["id", "name"] },
// // //         { model: User, as: "reopener", attributes: ["id", "name"] },
// // //       ],
// // //       order: [["drawerDate", "ASC"]],
// // //     });

// // //     return {
// // //       startDate,
// // //       endDate,
// // //       summary: {
// // //         totalCashSales:
// // //           sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
// // //         totalExpensesFromMain: Math.abs(
// // //           sumOf("expense", "main") + sumOf("expense_reversal", "main"),
// // //         ),
// // //         totalExpensesFromPetty: Math.abs(
// // //           sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
// // //         ),
// // //         totalTransferredToPetty: sumOf("transfer_in", "petty"),
// // //         totalHandoverSent: Math.abs(sumOf("handover_out", "main")),
// // //         totalHandoverReceived: sumOf("handover_in", "main"),
// // //         totalHandoverReturned: sumOf("handover_cancel", "main"),
// // //         totalManualAdjustments:
// // //           sumOf("manual_adjustment", "main") +
// // //           sumOf("manual_adjustment", "petty"),
// // //         daysWithVariance: days.filter(
// // //           (d) =>
// // //             (d.varianceMain != null &&
// // //               Math.abs(Number(d.varianceMain)) >= 0.01) ||
// // //             (d.variancePetty != null &&
// // //               Math.abs(Number(d.variancePetty)) >= 0.01),
// // //         ).length,
// // //         // The direct count of "manager didn't check" days, so it
// // //         // surfaces at a glance instead of requiring a row-by-row scan
// // //         // of dailyBreakdown below.
// // //         daysNotClosed: days.filter((d) => d.status !== "closed").length,
// // //       },
// // //       dailyBreakdown: days.map((d) => ({
// // //         date: d.drawerDate,
// // //         openingMain: Number(d.openingMain),
// // //         openingPetty: Number(d.openingPetty),
// // //         closingMain:
// // //           d.systemClosingMain != null ? Number(d.systemClosingMain) : null,
// // //         closingPetty:
// // //           d.systemClosingPetty != null ? Number(d.systemClosingPetty) : null,
// // //         countedMain: d.countedMain != null ? Number(d.countedMain) : null,
// // //         countedPetty: d.countedPetty != null ? Number(d.countedPetty) : null,
// // //         varianceMain: d.varianceMain != null ? Number(d.varianceMain) : null,
// // //         variancePetty: d.variancePetty != null ? Number(d.variancePetty) : null,
// // //         varianceNote: d.varianceNote,
// // //         status: d.status,
// // //         closedByName: (d as any).closer?.name ?? null,
// // //         closedAt: d.closedAt,
// // //         reopenedByName: (d as any).reopener?.name ?? null,
// // //         reopenedAt: d.reopenedAt,
// // //         reopenReason: d.reopenReason,
// // //       })),
// // //     };
// // //   }
// // // }

// // // export default new CashDrawerService();

// // // import { Op, Transaction } from "sequelize";
// // // import sequelize from "../db/models/sequelize";
// // // import CashDrawerBalance from "../db/models/cashDrawerBalance";
// // // import CashDrawerLedger, {
// // //   CashMovementType,
// // // } from "../db/models/cashDrawerLedger";
// // // import CashDrawerDay from "../db/models/cashDrawerDay";
// // // import User from "../db/models/user";
// // // import PaymentSplit from "../db/models/paymentSplit";
// // // // NEW - read-only lookup only (never written to from this file). Used
// // // // solely to attach the originating expense's receiptUrl onto
// // // // expense-sourced ledger rows in listLedger()/getDailySummary() below,
// // // // so the Cash Drawer page/PDF can show a "view bill" link. Does NOT
// // // // touch applyCashMovement/reverseMovementsForSource or any other
// // // // cash-movement write path.
// // // import Expense from "../db/models/expense";
// // // import { istTodayISO } from "../utils/date.util";
// // // import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";

// // // type Account = "main" | "petty";

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // interface ApplyMovementParams {
// // //   tenantId: string;
// // //   locationId: string;
// // //   account: Account;
// // //   amount: number; // signed - positive=inflow, negative=outflow
// // //   movementType: CashMovementType;
// // //   // NEW (Phase B) - "direct_sale" and "booking_payment" join the
// // //   // existing five origins a cash movement can come from.
// // //   sourceType:
// // //     | "wallet_transaction"
// // //     | "expense"
// // //     | "transfer"
// // //     | "manual"
// // //     | "opening"
// // //     | "direct_sale"
// // //     | "booking_payment"
// // //     | "handover";
// // //   sourceId?: string | null;
// // //   performedBy?: string | null;
// // //   note?: string | null;
// // //   entryDate?: string; // defaults to today (IST)
// // //   allowNegative?: boolean;
// // // }

// // // // FIXED - the actual root cause behind Oct 4's post-midnight cash
// // // // movements silently landing in the "2026-10-03" bucket. new
// // // // Date().toISOString().slice(0, 10) genuinely computes today's date
// // // // in the SERVER's UTC clock, not IST - so between midnight and
// // // // 5:30am IST, every "today" computed this way was still YESTERDAY's
// // // // date.
// // // // FIXED (Phase D1) - istTodayISO used to be defined locally, right
// // // // here - now the shared src/utils/date.util.ts (imported above), the
// // // // same one eod.service.ts and every other file fixed in this pass
// // // // now uses too.

// // // // The actual fix for the "No connection to the server" incident.
// // // // Serializes cash movements per (tenant, location, account) in this
// // // // process's own memory. Several near-simultaneous cash recharges at
// // // // one branch were each opening their own DB transaction and piling
// // // // up waiting on the SAME row's lock (cash_drawer_balances has exactly
// // // // one row per branch+account) - many connections all "open but
// // // // blocked waiting for a lock" put the same pressure on the DB server
// // // // as a too-small pool, regardless of what pool.max is actually
// // // // configured to. Now only one DB transaction for a given balance row
// // // // is ever in flight from this process; everything else queues
// // // // cheaply in memory instead of holding a DB connection hostage.
// // // //
// // // // Note: this protects a single running server instance. If this app
// // // // is ever scaled to multiple instances/replicas, the DB-level row
// // // // lock inside applyCashMovementLocked() remains the correctness
// // // // guarantee across instances - this queue is a performance layer on
// // // // top of it, not a replacement for it.
// // // const movementQueues = new Map<string, Promise<unknown>>();

// // // function serializeMovement<T>(key: string, fn: () => Promise<T>): Promise<T> {
// // //   const previous = movementQueues.get(key) ?? Promise.resolve();
// // //   const run = previous.then(fn, fn); // run fn regardless of the previous call's outcome
// // //   // Store a version that never rejects, so one failed movement never
// // //   // poisons the queue for the NEXT caller on the same key.
// // //   movementQueues.set(
// // //     key,
// // //     run.catch(() => undefined),
// // //   );
// // //   return run;
// // // }

// // // class CashDrawerService {
// // //   // ══════════════════════════════════════════════════════════════
// // //   // THE SINGLE CHOKE POINT. Every cash movement in the ENTIRE app -
// // //   // cash sales, expenses, transfers, manual adjustments, opening
// // //   // seeds - goes through this one function. No other code anywhere
// // //   // is allowed to touch cash_drawer_balances directly.
// // //   // ══════════════════════════════════════════════════════════════
// // //   async applyCashMovement(
// // //     params: ApplyMovementParams,
// // //   ): Promise<CashDrawerLedger> {
// // //     const key = `${params.tenantId}:${params.locationId}:${params.account}`;
// // //     return serializeMovement(key, () => this.applyCashMovementLocked(params));
// // //   }

// // //   private async applyCashMovementLocked(
// // //     params: ApplyMovementParams,
// // //   ): Promise<CashDrawerLedger> {
// // //     // FIXED - genuinely IST-aware now, not server-UTC.
// // //     const entryDate = params.entryDate ?? istTodayISO();

// // //     // Quick unlocked pre-check, outside the transaction - keeps the
// // //     // actual lock-holding transaction below as short as possible.
// // //     const dayCheck = await CashDrawerDay.findOne({
// // //       where: {
// // //         tenantId: params.tenantId,
// // //         locationId: params.locationId,
// // //         drawerDate: entryDate,
// // //       },
// // //     });
// // //     if (dayCheck && dayCheck.status === "closed") {
// // //       throw new BadRequestError(
// // //         `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
// // //       );
// // //     }

// // //     return sequelize.transaction((t: Transaction) =>
// // //       this.postMovement(params, t, entryDate),
// // //     );
// // //   }

// // //   // Same as applyCashMovement, but runs INSIDE a transaction the caller already
// // //   // opened - so a business row (e.g. a cash handover) and its ledger entry
// // //   // commit or roll back together. Used by the cash-handover flow only; the
// // //   // normal movement path above is unchanged. The DB row lock (FOR UPDATE) is
// // //   // what keeps concurrent movements safe, so the in-process queue is not needed.
// // //   async applyCashMovementInTx(
// // //     params: ApplyMovementParams,
// // //     t: Transaction,
// // //   ): Promise<CashDrawerLedger> {
// // //     const entryDate = params.entryDate ?? istTodayISO();
// // //     const dayCheck = await CashDrawerDay.findOne({
// // //       where: {
// // //         tenantId: params.tenantId,
// // //         locationId: params.locationId,
// // //         drawerDate: entryDate,
// // //       },
// // //       transaction: t,
// // //     });
// // //     if (dayCheck && dayCheck.status === "closed") {
// // //       throw new BadRequestError(
// // //         `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
// // //       );
// // //     }
// // //     return this.postMovement(params, t, entryDate);
// // //   }

// // //   private async postMovement(
// // //     params: ApplyMovementParams,
// // //     t: Transaction,
// // //     entryDate: string,
// // //   ): Promise<CashDrawerLedger> {
// // //     // Row-lock the balance record - this is what makes two
// // //     // simultaneous expenses/transfers safe. FOR UPDATE blocks any
// // //     // other transaction from reading this same row until this one
// // //     // commits or rolls back. Now serialized in-process too (above),
// // //     // so this lock is genuinely rarely contended in practice.
// // //     let balanceRow = await CashDrawerBalance.findOne({
// // //       where: {
// // //         tenantId: params.tenantId,
// // //         locationId: params.locationId,
// // //         account: params.account,
// // //       },
// // //       transaction: t,
// // //       lock: t.LOCK.UPDATE,
// // //     });

// // //     if (!balanceRow) {
// // //       // First-ever movement for this branch+account - genuinely
// // //       // only legitimate for an "opening" seed.
// // //       if (params.sourceType !== "opening") {
// // //         throw new BadRequestError(
// // //           "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
// // //         );
// // //       }
// // //       balanceRow = await CashDrawerBalance.create(
// // //         {
// // //           tenantId: params.tenantId,
// // //           locationId: params.locationId,
// // //           account: params.account,
// // //           currentBalance: "0.00",
// // //         } as any,
// // //         { transaction: t },
// // //       );
// // //     }

// // //     const currentBalance = parseFloat(balanceRow.currentBalance);
// // //     const newBalance = Number((currentBalance + params.amount).toFixed(2));

// // //     if (newBalance < 0 && !params.allowNegative) {
// // //       throw new BadRequestError(
// // //         `This would take the ${params.account === "main" ? "main cash" : "petty cash"} balance negative (currently ₹${currentBalance.toFixed(2)}, this would deduct ₹${Math.abs(params.amount).toFixed(2)}). Not allowed.`,
// // //       );
// // //     }

// // //     await balanceRow.update(
// // //       { currentBalance: newBalance.toFixed(2) },
// // //       { transaction: t },
// // //     );

// // //     return CashDrawerLedger.create(
// // //       {
// // //         tenantId: params.tenantId,
// // //         locationId: params.locationId,
// // //         entryDate,
// // //         account: params.account,
// // //         movementType: params.movementType,
// // //         amount: params.amount.toFixed(2),
// // //         balanceAfter: newBalance.toFixed(2),
// // //         sourceType: params.sourceType,
// // //         sourceId: params.sourceId ?? null,
// // //         performedBy: params.performedBy ?? null,
// // //         note: params.note ?? null,
// // //       } as any,
// // //       { transaction: t },
// // //     );
// // //   }

// // //   // Reverses every still-active ledger entry tied to a given source
// // //   // (an expense being edited/deleted, a wallet transaction being
// // //   // reversed, a booking payment's tender corrected away from cash)
// // //   // by inserting offsetting entries - never touches the original
// // //   // rows.
// // //   // FIXED (Phase B) - sourceType's union grew to include
// // //   // "direct_sale" and "booking_payment" (see below), but the
// // //   // reversalType ternary here used to be `sourceType ===
// // //   // "wallet_transaction" ? "cash_sale_reversal" : "expense_reversal"`
// // //   // - meaning a direct-sale or booking-payment reversal would have
// // //   // been mislabeled "expense_reversal" the moment either source type
// // //   // started calling this function. Now only a genuine "expense"
// // //   // reverses as "expense_reversal"; every sale-shaped origin
// // //   // (wallet_transaction, direct_sale, booking_payment) reverses as
// // //   // "cash_sale_reversal", which is what it actually is.
// // //   async reverseMovementsForSource(
// // //     sourceType:
// // //       | "wallet_transaction"
// // //       | "expense"
// // //       | "direct_sale"
// // //       | "booking_payment",
// // //     sourceId: string,
// // //     performedBy: string | null,
// // //     note: string,
// // //   ) {
// // //     const entries = await CashDrawerLedger.findAll({
// // //       where: { sourceType, sourceId },
// // //     });
// // //     const netByAccount: Record<string, number> = {};
// // //     for (const e of entries) {
// // //       netByAccount[e.account] =
// // //         (netByAccount[e.account] || 0) + parseFloat(e.amount);
// // //     }
// // //     for (const [account, net] of Object.entries(netByAccount)) {
// // //       if (Math.abs(net) < 0.005) continue;
// // //       const sample = entries.find((e) => e.account === account)!;
// // //       const reversalType: CashMovementType =
// // //         sourceType === "expense" ? "expense_reversal" : "cash_sale_reversal";
// // //       await this.applyCashMovement({
// // //         tenantId: sample.tenantId,
// // //         locationId: sample.locationId,
// // //         account: account as Account,
// // //         amount: -net,
// // //         movementType: reversalType,
// // //         sourceType,
// // //         sourceId,
// // //         performedBy,
// // //         note,
// // //         allowNegative: true,
// // //       });
// // //     }
// // //   }

// // //   // ══════════════════════════════════════════════════════════════
// // //   // Called from WalletTransaction's Sequelize hooks (see
// // //   // src/services/cashDrawerHooks.service.ts) - never called directly
// // //   // by any controller.
// // //   // ══════════════════════════════════════════════════════════════
// // //   // FIXED (Phase B) - a split-payment (paymentMode "MIXED") sale used
// // //   // to be silently skipped entirely (`tx.paymentMode !== "CASH"` was
// // //   // true for "MIXED" too), so the cash PORTION of a split sale never
// // //   // reached the drawer at all - confirmed by reading this check
// // //   // directly before fixing it. Now reads the actual CASH-tender split
// // //   // row(s) for this transaction and records exactly that amount, not
// // //   // the sale's full value. A sale paid entirely by card/UPI (no splits
// // //   // at all, paymentMode "CARD"/"UPI") still correctly records nothing,
// // //   // same as before.
// // //   async recordCashSaleFromTransaction(tx: {
// // //     id: string;
// // //     tenantId: string;
// // //     locationId: string;
// // //     type: string;
// // //     paymentMode: string | null;
// // //     finalAmount: string;
// // //     isReversed: boolean;
// // //     cashierId: string | null;
// // //   }) {
// // //     const isRevenueType = tx.type === "recharge" || tx.type === "reissue_fee";
// // //     if (!isRevenueType || tx.isReversed) return;

// // //     let cashAmount: number;
// // //     let note: string;
// // //     if (tx.paymentMode === "CASH") {
// // //       cashAmount = Number(tx.finalAmount);
// // //       note = `Cash ${tx.type}`;
// // //     } else if (tx.paymentMode === "MIXED") {
// // //       const cashSplits = await PaymentSplit.findAll({
// // //         where: {
// // //           transactionId: tx.id,
// // //           sourceType: "wallet_transaction",
// // //           paymentMode: "CASH",
// // //         },
// // //       });
// // //       cashAmount = cashSplits.reduce((s, r) => s + Number(r.amount), 0);
// // //       if (cashAmount <= 0) return; // split sale with no cash leg at all
// // //       note = `Cash ${tx.type} (split payment)`;
// // //     } else {
// // //       return; // CARD / UPI / null - no cash involved
// // //     }

// // //     const already = await CashDrawerLedger.findOne({
// // //       where: {
// // //         sourceType: "wallet_transaction",
// // //         sourceId: tx.id,
// // //         movementType: "cash_sale",
// // //       },
// // //     });
// // //     if (already) return;

// // //     try {
// // //       await this.applyCashMovement({
// // //         tenantId: tx.tenantId,
// // //         locationId: tx.locationId,
// // //         account: "main",
// // //         amount: cashAmount,
// // //         movementType: "cash_sale",
// // //         sourceType: "wallet_transaction",
// // //         sourceId: tx.id,
// // //         performedBy: tx.cashierId,
// // //         note,
// // //         allowNegative: true,
// // //       });
// // //     } catch (err) {
// // //       console.error("[CashDrawer] Failed to record cash sale:", err);
// // //     }
// // //   }

// // //   async reverseCashSaleForTransaction(
// // //     transactionId: string,
// // //     performedBy: string | null,
// // //   ) {
// // //     try {
// // //       await this.reverseMovementsForSource(
// // //         "wallet_transaction",
// // //         transactionId,
// // //         performedBy,
// // //         "Transaction reversed",
// // //       );
// // //     } catch (err) {
// // //       console.error("[CashDrawer] Failed to reverse cash sale:", err);
// // //     }
// // //   }

// // //   // ══════════════════════════════════════════════════════════════
// // //   // NEW (Phase B) - direct sales (a prize or inventory item sold for
// // //   // cash instead of tickets) used to never reach the drawer at all;
// // //   // there was no hook on DirectSale, period. Called from
// // //   // src/services/cashDrawerHooks.service.ts, same afterCommit-deferred
// // //   // pattern as recordCashSaleFromTransaction above. Same split-payment
// // //   // handling too - a MIXED direct sale only records its CASH leg.
// // //   // directSale.service.ts has no void/reversal path today (confirmed
// // //   // directly - only createDirectSale and listDirectSales exist), so
// // //   // there is deliberately no reverseCashForDirectSale companion yet;
// // //   // add one together with that reversal feature when it exists.
// // //   // ══════════════════════════════════════════════════════════════
// // //   async recordCashForDirectSale(sale: {
// // //     id: string;
// // //     tenantId: string;
// // //     locationId: string;
// // //     paymentMode: string;
// // //     totalAmount: string;
// // //     cashierId: string | null;
// // //   }) {
// // //     let cashAmount: number;
// // //     let note: string;
// // //     if (sale.paymentMode === "CASH") {
// // //       cashAmount = Number(sale.totalAmount);
// // //       note = "Cash direct sale";
// // //     } else if (sale.paymentMode === "MIXED") {
// // //       const cashSplits = await PaymentSplit.findAll({
// // //         where: {
// // //           transactionId: sale.id,
// // //           sourceType: "direct_sale",
// // //           paymentMode: "CASH",
// // //         },
// // //       });
// // //       cashAmount = cashSplits.reduce((s, r) => s + Number(r.amount), 0);
// // //       if (cashAmount <= 0) return;
// // //       note = "Cash direct sale (split payment)";
// // //     } else {
// // //       return;
// // //     }

// // //     const already = await CashDrawerLedger.findOne({
// // //       where: {
// // //         sourceType: "direct_sale",
// // //         sourceId: sale.id,
// // //         movementType: "cash_sale",
// // //       },
// // //     });
// // //     if (already) return;

// // //     try {
// // //       await this.applyCashMovement({
// // //         tenantId: sale.tenantId,
// // //         locationId: sale.locationId,
// // //         account: "main",
// // //         amount: cashAmount,
// // //         movementType: "cash_sale",
// // //         sourceType: "direct_sale",
// // //         sourceId: sale.id,
// // //         performedBy: sale.cashierId,
// // //         note,
// // //         allowNegative: true,
// // //       });
// // //     } catch (err) {
// // //       console.error("[CashDrawer] Failed to record direct sale cash:", err);
// // //     }
// // //   }

// // //   // ══════════════════════════════════════════════════════════════
// // //   // NEW (Phase B) - booking advance/payment collection (party
// // //   // bookings) used to never reach the drawer at all either; no hook
// // //   // existed on BookingPayment. Called from cashDrawerHooks.service.ts.
// // //   // No split-payment concept exists for booking payments today (one
// // //   // tender per BookingPayment row - 'cash' | 'card' | 'upi'), so this
// // //   // is simpler than the two above: the full amount or nothing.
// // //   // ══════════════════════════════════════════════════════════════
// // //   async recordCashForBookingPayment(payment: {
// // //     id: string;
// // //     tenantId: string;
// // //     locationId: string;
// // //     tender: string;
// // //     amount: string;
// // //     recordedBy: string;
// // //   }) {
// // //     if (payment.tender !== "cash") return;

// // //     const already = await CashDrawerLedger.findOne({
// // //       where: {
// // //         sourceType: "booking_payment",
// // //         sourceId: payment.id,
// // //         movementType: "cash_sale",
// // //       },
// // //     });
// // //     if (already) return;

// // //     try {
// // //       await this.applyCashMovement({
// // //         tenantId: payment.tenantId,
// // //         locationId: payment.locationId,
// // //         account: "main",
// // //         amount: Number(payment.amount),
// // //         movementType: "cash_sale",
// // //         sourceType: "booking_payment",
// // //         sourceId: payment.id,
// // //         performedBy: payment.recordedBy,
// // //         note: "Cash booking payment",
// // //         allowNegative: true,
// // //       });
// // //     } catch (err) {
// // //       console.error("[CashDrawer] Failed to record booking payment cash:", err);
// // //     }
// // //   }

// // //   // NEW (Phase B) - mirrors WalletTransaction's payment-mode-edit
// // //   // reconciliation (see cashDrawerHooks.service.ts's afterUpdate hook)
// // //   // for booking.service.ts's editPaymentTender(): a mistaken tender
// // //   // corrected after the fact (advance genuinely taken by UPI, typed
// // //   // in as cash in the rush) now actually moves money in or out of the
// // //   // drawer to match, instead of leaving a stale entry behind.
// // //   async reconcileBookingPaymentTenderChange(payment: {
// // //     id: string;
// // //     tenantId: string;
// // //     locationId: string;
// // //     amount: string;
// // //     previousTender: string | undefined;
// // //     newTender: string;
// // //     performedBy: string | null;
// // //   }) {
// // //     try {
// // //       if (payment.previousTender === "cash" && payment.newTender !== "cash") {
// // //         await this.reverseMovementsForSource(
// // //           "booking_payment",
// // //           payment.id,
// // //           payment.performedBy,
// // //           "Payment tender corrected",
// // //         );
// // //       } else if (
// // //         payment.previousTender !== "cash" &&
// // //         payment.newTender === "cash"
// // //       ) {
// // //         await this.applyCashMovement({
// // //           tenantId: payment.tenantId,
// // //           locationId: payment.locationId,
// // //           account: "main",
// // //           amount: Number(payment.amount),
// // //           movementType: "cash_sale",
// // //           sourceType: "booking_payment",
// // //           sourceId: payment.id,
// // //           performedBy: payment.performedBy,
// // //           note: "Cash booking payment (tender corrected)",
// // //           allowNegative: true,
// // //         });
// // //       }
// // //     } catch (err) {
// // //       console.error(
// // //         "[CashDrawer] Failed to reconcile booking payment tender change:",
// // //         err,
// // //       );
// // //     }
// // //   }

// // //   // ══════════════════════════════════════════════════════════════
// // //   // Public API - called from cashDrawer.controller.ts
// // //   // ══════════════════════════════════════════════════════════════

// // //   private assertCanAccess(creator: CreatorContext, locationId: string) {
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(locationId)
// // //     ) {
// // //       throw new ForbiddenError(
// // //         "You can only manage your own branch's cash drawer",
// // //       );
// // //     }
// // //   }

// // //   async getBalances(creator: CreatorContext, locationId: string) {
// // //     this.assertCanAccess(creator, locationId);
// // //     const rows = await CashDrawerBalance.findAll({
// // //       where: { tenantId: creator.tenantId, locationId },
// // //     });
// // //     const main = rows.find((r) => r.account === "main");
// // //     const petty = rows.find((r) => r.account === "petty");
// // //     return {
// // //       initialized: rows.length > 0,
// // //       main: main ? Number(main.currentBalance) : 0,
// // //       petty: petty ? Number(petty.currentBalance) : 0,
// // //     };
// // //   }

// // //   async initializeDrawer(
// // //     creator: CreatorContext,
// // //     locationId: string,
// // //     openingMain: number,
// // //     openingPetty: number,
// // //   ) {
// // //     if (creator.role !== "tenant_super_admin") {
// // //       throw new ForbiddenError(
// // //         "Only a super admin can set up a branch's cash drawer",
// // //       );
// // //     }
// // //     const existing = await CashDrawerBalance.findOne({
// // //       where: { tenantId: creator.tenantId, locationId },
// // //     });
// // //     if (existing) {
// // //       throw new BadRequestError(
// // //         "This branch's cash drawer is already set up. Use an adjustment entry for corrections instead.",
// // //       );
// // //     }
// // //     if (openingMain < 0 || openingPetty < 0) {
// // //       throw new BadRequestError("Opening amounts can't be negative");
// // //     }

// // //     await this.applyCashMovement({
// // //       tenantId: creator.tenantId,
// // //       locationId,
// // //       account: "main",
// // //       amount: openingMain,
// // //       movementType: "opening_balance",
// // //       sourceType: "opening",
// // //       performedBy: creator.userId,
// // //       note: "Initial drawer setup",
// // //       allowNegative: true,
// // //     });
// // //     await this.applyCashMovement({
// // //       tenantId: creator.tenantId,
// // //       locationId,
// // //       account: "petty",
// // //       amount: openingPetty,
// // //       movementType: "opening_balance",
// // //       sourceType: "opening",
// // //       performedBy: creator.userId,
// // //       note: "Initial drawer setup",
// // //       allowNegative: true,
// // //     });

// // //     return this.getBalances(creator, locationId);
// // //   }

// // //   async transferToPetty(
// // //     creator: CreatorContext,
// // //     locationId: string,
// // //     amount: number,
// // //     note?: string,
// // //   ) {
// // //     this.assertCanAccess(creator, locationId);
// // //     if (amount <= 0)
// // //       throw new BadRequestError("Transfer amount must be positive");

// // //     await this.applyCashMovement({
// // //       tenantId: creator.tenantId,
// // //       locationId,
// // //       account: "main",
// // //       amount: -amount,
// // //       movementType: "transfer_out",
// // //       sourceType: "transfer",
// // //       performedBy: creator.userId,
// // //       note: note || "Transfer to petty cash",
// // //     });
// // //     await this.applyCashMovement({
// // //       tenantId: creator.tenantId,
// // //       locationId,
// // //       account: "petty",
// // //       amount,
// // //       movementType: "transfer_in",
// // //       sourceType: "transfer",
// // //       performedBy: creator.userId,
// // //       note: note || "Transfer from main cash",
// // //       allowNegative: true,
// // //     });
// // //     return this.getBalances(creator, locationId);
// // //   }

// // //   async manualAdjustment(
// // //     creator: CreatorContext,
// // //     locationId: string,
// // //     account: Account,
// // //     amount: number,
// // //     reason: string,
// // //   ) {
// // //     if (creator.role !== "tenant_super_admin") {
// // //       throw new ForbiddenError(
// // //         "Only a super admin can make a manual cash adjustment",
// // //       );
// // //     }
// // //     if (!reason || reason.trim().length < 5) {
// // //       throw new BadRequestError(
// // //         "A genuine reason (5+ characters) is required for a manual adjustment",
// // //       );
// // //     }
// // //     await this.applyCashMovement({
// // //       tenantId: creator.tenantId,
// // //       locationId,
// // //       account,
// // //       amount,
// // //       movementType: "manual_adjustment",
// // //       sourceType: "manual",
// // //       performedBy: creator.userId,
// // //       note: reason,
// // //       allowNegative: true,
// // //     });
// // //     return this.getBalances(creator, locationId);
// // //   }

// // //   // ══════════════════════════════════════════════════════════════
// // //   // Daily open/close/reconcile
// // //   // ══════════════════════════════════════════════════════════════

// // //   // FIXED - genuinely IST-aware "today" now (istTodayISO()), fixing
// // //   // both the page-load-right-after-midnight record-creation issue
// // //   // AND genuinely deriving the TRUE opening balance (current live
// // //   // balance minus everything that has genuinely happened today per
// // //   // the immutable ledger) instead of blindly snapshotting whatever
// // //   // the live balance happens to be at whatever moment this first
// // //   // runs that day.
// // //   async getOrOpenToday(creator: CreatorContext, locationId: string) {
// // //     this.assertCanAccess(creator, locationId);
// // //     const today = istTodayISO();

// // //     let day = await CashDrawerDay.findOne({
// // //       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
// // //     });
// // //     if (day) return day;

// // //     const balances = await this.getBalances(creator, locationId);
// // //     if (!balances.initialized) {
// // //       throw new BadRequestError(
// // //         "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
// // //       );
// // //     }

// // //     const todaysEntries = await CashDrawerLedger.findAll({
// // //       where: { tenantId: creator.tenantId, locationId, entryDate: today },
// // //     });
// // //     const todaysNet = (account: Account) =>
// // //       todaysEntries
// // //         .filter((e) => e.account === account)
// // //         .reduce((s, e) => s + parseFloat(e.amount), 0);

// // //     const trueOpeningMain = Number(
// // //       (balances.main - todaysNet("main")).toFixed(2),
// // //     );
// // //     const trueOpeningPetty = Number(
// // //       (balances.petty - todaysNet("petty")).toFixed(2),
// // //     );

// // //     day = await CashDrawerDay.create({
// // //       tenantId: creator.tenantId,
// // //       locationId,
// // //       drawerDate: today,
// // //       openingMain: trueOpeningMain.toFixed(2),
// // //       openingPetty: trueOpeningPetty.toFixed(2),
// // //     } as any);
// // //     return day;
// // //   }

// // //   async closeDay(
// // //     creator: CreatorContext,
// // //     locationId: string,
// // //     countedMain: number,
// // //     countedPetty: number,
// // //     varianceNote?: string,
// // //   ) {
// // //     this.assertCanAccess(creator, locationId);
// // //     const day = await this.getOrOpenToday(creator, locationId);
// // //     if (day.status === "closed") {
// // //       throw new BadRequestError("Today's drawer is already closed");
// // //     }

// // //     const balances = await this.getBalances(creator, locationId);
// // //     const varianceMain = Number((countedMain - balances.main).toFixed(2));
// // //     const variancePetty = Number((countedPetty - balances.petty).toFixed(2));
// // //     const hasVariance =
// // //       Math.abs(varianceMain) >= 0.01 || Math.abs(variancePetty) >= 0.01;

// // //     if (hasVariance && (!varianceNote || varianceNote.trim().length < 5)) {
// // //       throw new BadRequestError(
// // //         `There's a variance (Main: ₹${varianceMain}, Petty: ₹${variancePetty}) - a note explaining it is required before closing.`,
// // //       );
// // //     }

// // //     await day.update({
// // //       status: "closed",
// // //       systemClosingMain: balances.main.toFixed(2),
// // //       systemClosingPetty: balances.petty.toFixed(2),
// // //       countedMain: countedMain.toFixed(2),
// // //       countedPetty: countedPetty.toFixed(2),
// // //       varianceMain: varianceMain.toFixed(2),
// // //       variancePetty: variancePetty.toFixed(2),
// // //       varianceNote: varianceNote || null,
// // //       closedBy: creator.userId,
// // //       closedAt: new Date(),
// // //     });

// // //     return day;
// // //   }

// // //   // Unlocks today's drawer if it was closed by mistake or genuinely
// // //   // too early. Super-admin only, real reason mandatory - reopening is
// // //   // a meaningful audit event in its own right, exactly like closing
// // //   // is. FIXED - genuinely IST-aware "today" here too.
// // //   async reopenDay(creator: CreatorContext, locationId: string, reason: string) {
// // //     if (creator.role !== "tenant_super_admin") {
// // //       throw new ForbiddenError("Only a super admin can reopen a closed drawer");
// // //     }
// // //     if (!reason || reason.trim().length < 5) {
// // //       throw new BadRequestError(
// // //         "A genuine reason (5+ characters) is required to reopen a closed day",
// // //       );
// // //     }
// // //     this.assertCanAccess(creator, locationId);
// // //     const today = istTodayISO();

// // //     const day = await CashDrawerDay.findOne({
// // //       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
// // //     });
// // //     if (!day) {
// // //       throw new BadRequestError("No drawer record exists for today to reopen");
// // //     }
// // //     if (day.status !== "closed") {
// // //       throw new BadRequestError("Today's drawer isn't closed");
// // //     }

// // //     await day.update({
// // //       status: "open",
// // //       reopenedBy: creator.userId,
// // //       reopenedAt: new Date(),
// // //       reopenReason: reason.trim(),
// // //     });
// // //     return day;
// // //   }

// // //   // ══════════════════════════════════════════════════════════════
// // //   // Super-admin correction tool for a day's opening balance.
// // //   // Genuinely TWO modes:
// // //   //   - Auto (default): recalculates from the immutable ledger - the
// // //   //     same provably-correct logic getOrOpenToday() now uses, for
// // //   //     fixing a CashDrawerDay record created BEFORE that fix
// // //   //     shipped.
// // //   //   - Manual: when manualOpeningMain/manualOpeningPetty are BOTH
// // //   //     provided, those exact numbers are used instead - genuinely an
// // //   //     escape hatch for the rare case the ledger itself is missing
// // //   //     something (a movement that predates when tracking started)
// // //   //     and the auto-derived number still doesn't match physical
// // //   //     reality.
// // //   // Only works on an OPEN day - a closed day's numbers are a
// // //   // finalized audit record, so this stays blocked until reopenDay()
// // //   // is used first.
// // //   // ══════════════════════════════════════════════════════════════
// // //   async recalculateDayOpening(
// // //     creator: CreatorContext,
// // //     locationId: string,
// // //     date: string,
// // //     manualOpeningMain?: number,
// // //     manualOpeningPetty?: number,
// // //   ) {
// // //     if (creator.role !== "tenant_super_admin") {
// // //       throw new ForbiddenError(
// // //         "Only a super admin can correct a day's opening balance",
// // //       );
// // //     }
// // //     this.assertCanAccess(creator, locationId);

// // //     const day = await CashDrawerDay.findOne({
// // //       where: { tenantId: creator.tenantId, locationId, drawerDate: date },
// // //     });
// // //     if (!day) {
// // //       throw new BadRequestError(
// // //         `No drawer record exists for ${date} to correct`,
// // //       );
// // //     }
// // //     if (day.status === "closed") {
// // //       throw new BadRequestError(
// // //         `${date} is closed - reopen it first before correcting its opening balance`,
// // //       );
// // //     }

// // //     const isManual =
// // //       manualOpeningMain !== undefined && manualOpeningPetty !== undefined;

// // //     if (isManual) {
// // //       if (manualOpeningMain! < 0 || manualOpeningPetty! < 0) {
// // //         throw new BadRequestError("Opening amounts can't be negative");
// // //       }
// // //     }

// // //     let correctedOpeningMain: number;
// // //     let correctedOpeningPetty: number;

// // //     if (isManual) {
// // //       correctedOpeningMain = Number(manualOpeningMain!.toFixed(2));
// // //       correctedOpeningPetty = Number(manualOpeningPetty!.toFixed(2));
// // //     } else {
// // //       // Genuinely the same auto-derivation getOrOpenToday() uses:
// // //       // true opening = current live balance minus everything that's
// // //       // genuinely happened on this date per the ledger.
// // //       const balances = await this.getBalances(creator, locationId);
// // //       const daysEntries = await CashDrawerLedger.findAll({
// // //         where: { tenantId: creator.tenantId, locationId, entryDate: date },
// // //       });
// // //       const netOf = (account: Account) =>
// // //         daysEntries
// // //           .filter((e) => e.account === account)
// // //           .reduce((s, e) => s + parseFloat(e.amount), 0);

// // //       correctedOpeningMain = Number((balances.main - netOf("main")).toFixed(2));
// // //       correctedOpeningPetty = Number(
// // //         (balances.petty - netOf("petty")).toFixed(2),
// // //       );
// // //     }

// // //     const before = {
// // //       openingMain: Number(day.openingMain),
// // //       openingPetty: Number(day.openingPetty),
// // //     };

// // //     await day.update({
// // //       openingMain: correctedOpeningMain.toFixed(2),
// // //       openingPetty: correctedOpeningPetty.toFixed(2),
// // //     });

// // //     return {
// // //       date,
// // //       before,
// // //       after: {
// // //         openingMain: correctedOpeningMain,
// // //         openingPetty: correctedOpeningPetty,
// // //       },
// // //       isManual,
// // //       corrected: true,
// // //     };
// // //   }

// // //   // ══════════════════════════════════════════════════════════════
// // //   // Reports / listing
// // //   // ══════════════════════════════════════════════════════════════

// // //   // FIXED - genuinely IST-aware default date range now, so "today"
// // //   // in the ledger filters always matches the day the backend
// // //   // genuinely considers "today" everywhere else (the "Today" preset
// // //   // on the Cash Drawer page relies on this).
// // //   async listLedger(
// // //     creator: CreatorContext,
// // //     filters: {
// // //       locationId?: string;
// // //       account?: Account;
// // //       movementType?: CashMovementType;
// // //       startDate?: string;
// // //       endDate?: string;
// // //       page?: number;
// // //       pageSize?: number;
// // //       // NEW - purely a read-side filter on top of the existing ledger
// // //       // query. "gst"/"non_gst" only ever matches sourceType==="expense"
// // //       // rows whose Expense is tagged that way; "no_bill" matches
// // //       // expense rows with no receipt photo at all (checks receiptUrl,
// // //       // not billType - same "don't miscount an untagged-but-real
// // //       // receipt as no bill" rule as expenseReport.service.ts).
// // //       billType?: "gst" | "non_gst" | "no_bill";
// // //     },
// // //   ) {
// // //     const where: any = { tenantId: creator.tenantId };

// // //     if (creator.role !== "tenant_super_admin") {
// // //       where.locationId = { [Op.in]: creator.locationIds };
// // //     } else if (filters.locationId) {
// // //       where.locationId = filters.locationId;
// // //     }

// // //     if (filters.account) where.account = filters.account;
// // //     if (filters.movementType) where.movementType = filters.movementType;

// // //     // NEW - billType lives on the Expense row, not the ledger row
// // //     // itself (sourceId is how a ledger row points back at its
// // //     // Expense), so this is resolved as a separate, read-only lookup:
// // //     // find which Expense rows qualify, then restrict the ledger query
// // //     // to entries sourced from those expenses. Every other movement
// // //     // type (cash sales, transfers, etc.) is correctly excluded
// // //     // entirely whenever this filter is active - that's intended, since
// // //     // those have no bill concept.
// // //     if (
// // //       filters.billType === "gst" ||
// // //       filters.billType === "non_gst" ||
// // //       filters.billType === "no_bill"
// // //     ) {
// // //       const expenseWhere: any = { tenantId: creator.tenantId };
// // //       if (filters.billType === "no_bill") {
// // //         expenseWhere.receiptUrl = null;
// // //       } else {
// // //         expenseWhere.billType = filters.billType;
// // //       }
// // //       const matchingExpenses = await Expense.findAll({
// // //         where: expenseWhere,
// // //         attributes: ["id"],
// // //       });
// // //       const matchingIds = matchingExpenses.map((e) => e.id);
// // //       where.sourceType = "expense";
// // //       if (matchingIds.length === 0) {
// // //         // No expense qualifies at all - force a guaranteed-empty
// // //         // result the same safe way the rest of this codebase does,
// // //         // rather than relying on how the DB driver handles `IN ()`.
// // //         where.id = null;
// // //       } else {
// // //         where.sourceId = { [Op.in]: matchingIds };
// // //       }
// // //     }

// // //     const todayIso = istTodayISO();
// // //     const defaultStart = `${todayIso.slice(0, 7)}-01`;
// // //     where.entryDate = {
// // //       [Op.between]: [
// // //         filters.startDate || defaultStart,
// // //         filters.endDate || todayIso,
// // //       ],
// // //     };

// // //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// // //     const pageSize =
// // //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// // //     const { rows, count } = await CashDrawerLedger.findAndCountAll({
// // //       where,
// // //       include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
// // //       order: [["createdAt", "DESC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //     });

// // //     // NEW - every expense-sourced ledger row already carries the
// // //     // originating expense's id in sourceId (sourceType "expense") -
// // //     // this batch-fetches just that expense's receiptUrl so the ledger
// // //     // table/PDF can show a "view bill" link. Purely a read-side
// // //     // enrichment on the way out; does not change what's stored in the
// // //     // ledger or how a row got created.
// // //     const expenseIds = [
// // //       ...new Set(
// // //         rows
// // //           .filter((r) => r.sourceType === "expense" && r.sourceId)
// // //           .map((r) => r.sourceId as string),
// // //       ),
// // //     ];
// // //     const receiptByExpenseId = new Map<string, string | null>();
// // //     // NEW - same batched lookup, now also carries billType so the
// // //     // ledger table/PDF can show and filter by it; the existing
// // //     // receiptUrl path above is untouched.
// // //     const billTypeByExpenseId = new Map<string, "gst" | "non_gst" | null>();
// // //     if (expenseIds.length) {
// // //       const expenses = await Expense.findAll({
// // //         where: { id: expenseIds },
// // //         attributes: ["id", "receiptUrl", "billType"],
// // //       });
// // //       for (const exp of expenses) {
// // //         receiptByExpenseId.set(exp.id, exp.receiptUrl);
// // //         billTypeByExpenseId.set(exp.id, exp.billType);
// // //       }
// // //     }
// // //     const entries = rows.map((r) => ({
// // //       ...r.toJSON(),
// // //       receiptUrl:
// // //         r.sourceType === "expense"
// // //           ? (receiptByExpenseId.get(r.sourceId ?? "") ?? null)
// // //           : null,
// // //       // NEW
// // //       billType:
// // //         r.sourceType === "expense"
// // //           ? (billTypeByExpenseId.get(r.sourceId ?? "") ?? null)
// // //           : null,
// // //     }));

// // //     return {
// // //       entries,
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }

// // //   // Trusts the frozen closeDay() snapshot only when the day is
// // //   // GENUINELY closed right now - otherwise reads the live balance,
// // //   // the exact same authoritative source getBalances() reads from, so
// // //   // this can never disagree with the live page. Also returns
// // //   // expenseEntries, an itemized list of today's expenses, for the
// // //   // Cash Drawer report PDF/email.
// // //   async getDailySummary(tenantId: string, locationId: string, date: string) {
// // //     const entries = await CashDrawerLedger.findAll({
// // //       where: { tenantId, locationId, entryDate: date },
// // //       include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
// // //       order: [["createdAt", "ASC"]],
// // //     });

// // //     const sumOf = (type: CashMovementType, account: Account) =>
// // //       entries
// // //         .filter((e) => e.movementType === type && e.account === account)
// // //         .reduce((s, e) => s + parseFloat(e.amount), 0);

// // //     const day = await CashDrawerDay.findOne({
// // //       where: { tenantId, locationId, drawerDate: date },
// // //     });

// // //     const isClosed = day?.status === "closed";

// // //     let closingMain: number | null = null;
// // //     let closingPetty: number | null = null;

// // //     if (
// // //       isClosed &&
// // //       day?.systemClosingMain != null &&
// // //       day?.systemClosingPetty != null
// // //     ) {
// // //       closingMain = Number(day.systemClosingMain);
// // //       closingPetty = Number(day.systemClosingPetty);
// // //     } else {
// // //       const liveBalances = await CashDrawerBalance.findAll({
// // //         where: { tenantId, locationId },
// // //       });
// // //       const main = liveBalances.find((b) => b.account === "main");
// // //       const petty = liveBalances.find((b) => b.account === "petty");
// // //       closingMain = main ? Number(main.currentBalance) : null;
// // //       closingPetty = petty ? Number(petty.currentBalance) : null;
// // //     }

// // //     const expenseLedgerRows = entries.filter(
// // //       (e) => e.movementType === "expense",
// // //     );

// // //     // NEW - same receiptUrl lookup as listLedger() above, scoped to
// // //     // just today's expense-sourced rows, so the "Today's Expenses"
// // //     // table in the Cash Drawer PDF/email can carry a "view bill" link
// // //     // too. Read-only; no movement/balance logic touched.
// // //     const todayExpenseIds = [
// // //       ...new Set(
// // //         expenseLedgerRows
// // //           .filter((e) => e.sourceType === "expense" && e.sourceId)
// // //           .map((e) => e.sourceId as string),
// // //       ),
// // //     ];
// // //     const todayReceiptByExpenseId = new Map<string, string | null>();
// // //     // NEW - same extension as listLedger() above, so the "Today's
// // //     // Expenses" table in the Cash Drawer PDF/email can also show a
// // //     // GST/Non-GST tag, not just the bill link.
// // //     const todayBillTypeByExpenseId = new Map<
// // //       string,
// // //       "gst" | "non_gst" | null
// // //     >();
// // //     if (todayExpenseIds.length) {
// // //       const todayExpenses = await Expense.findAll({
// // //         where: { id: todayExpenseIds },
// // //         attributes: ["id", "receiptUrl", "billType"],
// // //       });
// // //       for (const exp of todayExpenses) {
// // //         todayReceiptByExpenseId.set(exp.id, exp.receiptUrl);
// // //         todayBillTypeByExpenseId.set(exp.id, exp.billType);
// // //       }
// // //     }

// // //     const expenseEntries = expenseLedgerRows.map((e) => ({
// // //       time: e.createdAt,
// // //       account: e.account as Account,
// // //       amount: Math.abs(parseFloat(e.amount)),
// // //       note: e.note || "Expense",
// // //       performedByName: (e as any).performer?.name ?? "—",
// // //       receiptUrl:
// // //         e.sourceType === "expense"
// // //           ? (todayReceiptByExpenseId.get(e.sourceId ?? "") ?? null)
// // //           : null,
// // //       // NEW
// // //       billType:
// // //         e.sourceType === "expense"
// // //           ? (todayBillTypeByExpenseId.get(e.sourceId ?? "") ?? null)
// // //           : null,
// // //     }));

// // //     // NEW (Phase E) - "Cash Sales" used to be one lump number, with no
// // //     // way to tell a manager (or a super admin reading the PDF/email)
// // //     // whether today's cash came mostly from card recharges, direct
// // //     // sales, or party/booking payments - all three now feed the same
// // //     // drawer (Phase B), so breaking it down by sourceType is genuinely
// // //     // new information, not just restating the total. Reuses the exact
// // //     // same movementType pair (cash_sale + its reversal) the total
// // //     // itself is built from, just grouped one level finer - so the
// // //     // three source amounts always sum to EXACTLY cashSalesTotal,
// // //     // never a rounding-prone separate computation.
// // //     const cashSaleEntries = entries.filter(
// // //       (e) =>
// // //         e.account === "main" &&
// // //         (e.movementType === "cash_sale" ||
// // //           e.movementType === "cash_sale_reversal"),
// // //     );
// // //     const sourceLabel: Record<string, string> = {
// // //       wallet_transaction: "Card Recharges & Reissues",
// // //       direct_sale: "Direct Sales",
// // //       booking_payment: "Party / Booking Payments",
// // //     };
// // //     const bySourceMap = new Map<string, number>();
// // //     for (const e of cashSaleEntries) {
// // //       const key = e.sourceType;
// // //       bySourceMap.set(key, (bySourceMap.get(key) ?? 0) + parseFloat(e.amount));
// // //     }
// // //     const cashSalesBySource = [...bySourceMap.entries()]
// // //       .map(([sourceType, amount]) => ({
// // //         sourceType,
// // //         label: sourceLabel[sourceType] ?? sourceType,
// // //         amount,
// // //       }))
// // //       .filter((s) => Math.abs(s.amount) > 0.004)
// // //       .sort((a, b) => b.amount - a.amount);

// // //     return {
// // //       date,
// // //       openingMain: day ? Number(day.openingMain) : null,
// // //       openingPetty: day ? Number(day.openingPetty) : null,
// // //       cashSalesTotal:
// // //         sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
// // //       cashSalesBySource,
// // //       expensesFromMain: Math.abs(
// // //         sumOf("expense", "main") + sumOf("expense_reversal", "main"),
// // //       ),
// // //       expensesFromPetty: Math.abs(
// // //         sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
// // //       ),
// // //       transferredToPetty: sumOf("transfer_in", "petty"),
// // //       // Cash moved between branches (store-to-store handover). Sent = left this
// // //       // branch, Received = arrived here, Returned = a cancelled handover coming back.
// // //       handoverSent: Math.abs(sumOf("handover_out", "main")),
// // //       handoverReceived: sumOf("handover_in", "main"),
// // //       handoverReturned: sumOf("handover_cancel", "main"),
// // //       expenseEntries,
// // //       closingMain,
// // //       closingPetty,
// // //       isClosed,
// // //       varianceMain:
// // //         isClosed && day?.varianceMain != null ? Number(day.varianceMain) : null,
// // //       variancePetty:
// // //         isClosed && day?.variancePetty != null
// // //           ? Number(day.variancePetty)
// // //           : null,
// // //     };
// // //   }

// // //   // FIXED - genuinely IST-aware default range here too.
// // //   async getRangeReport(
// // //     creator: CreatorContext,
// // //     filters: { locationId?: string; startDate?: string; endDate?: string },
// // //   ) {
// // //     if (
// // //       filters.locationId &&
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(filters.locationId)
// // //     ) {
// // //       throw new ForbiddenError(
// // //         "You don't have access to this branch's cash drawer",
// // //       );
// // //     }

// // //     const where: any = { tenantId: creator.tenantId };
// // //     if (creator.role !== "tenant_super_admin") {
// // //       where.locationId = { [Op.in]: creator.locationIds };
// // //     } else if (filters.locationId) {
// // //       where.locationId = filters.locationId;
// // //     }

// // //     const todayIso = istTodayISO();
// // //     const defaultStart = `${todayIso.slice(0, 7)}-01`;
// // //     const startDate = filters.startDate || defaultStart;
// // //     const endDate = filters.endDate || todayIso;
// // //     where.entryDate = { [Op.between]: [startDate, endDate] };

// // //     const entries = await CashDrawerLedger.findAll({ where });

// // //     const sumOf = (type: CashMovementType, account: Account) =>
// // //       entries
// // //         .filter((e) => e.movementType === type && e.account === account)
// // //         .reduce((s, e) => s + parseFloat(e.amount), 0);

// // //     const dayWhere: any = {
// // //       tenantId: creator.tenantId,
// // //       drawerDate: { [Op.between]: [startDate, endDate] },
// // //     };
// // //     if (where.locationId) dayWhere.locationId = where.locationId;

// // //     const days = await CashDrawerDay.findAll({
// // //       where: dayWhere,
// // //       include: [
// // //         { model: User, as: "closer", attributes: ["id", "name"] },
// // //         { model: User, as: "reopener", attributes: ["id", "name"] },
// // //       ],
// // //       order: [["drawerDate", "ASC"]],
// // //     });

// // //     return {
// // //       startDate,
// // //       endDate,
// // //       summary: {
// // //         totalCashSales:
// // //           sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
// // //         totalExpensesFromMain: Math.abs(
// // //           sumOf("expense", "main") + sumOf("expense_reversal", "main"),
// // //         ),
// // //         totalExpensesFromPetty: Math.abs(
// // //           sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
// // //         ),
// // //         totalTransferredToPetty: sumOf("transfer_in", "petty"),
// // //         totalHandoverSent: Math.abs(sumOf("handover_out", "main")),
// // //         totalHandoverReceived: sumOf("handover_in", "main"),
// // //         totalHandoverReturned: sumOf("handover_cancel", "main"),
// // //         totalManualAdjustments:
// // //           sumOf("manual_adjustment", "main") +
// // //           sumOf("manual_adjustment", "petty"),
// // //         daysWithVariance: days.filter(
// // //           (d) =>
// // //             (d.varianceMain != null &&
// // //               Math.abs(Number(d.varianceMain)) >= 0.01) ||
// // //             (d.variancePetty != null &&
// // //               Math.abs(Number(d.variancePetty)) >= 0.01),
// // //         ).length,
// // //         // The direct count of "manager didn't check" days, so it
// // //         // surfaces at a glance instead of requiring a row-by-row scan
// // //         // of dailyBreakdown below.
// // //         daysNotClosed: days.filter((d) => d.status !== "closed").length,
// // //       },
// // //       dailyBreakdown: days.map((d) => ({
// // //         date: d.drawerDate,
// // //         openingMain: Number(d.openingMain),
// // //         openingPetty: Number(d.openingPetty),
// // //         closingMain:
// // //           d.systemClosingMain != null ? Number(d.systemClosingMain) : null,
// // //         closingPetty:
// // //           d.systemClosingPetty != null ? Number(d.systemClosingPetty) : null,
// // //         countedMain: d.countedMain != null ? Number(d.countedMain) : null,
// // //         countedPetty: d.countedPetty != null ? Number(d.countedPetty) : null,
// // //         varianceMain: d.varianceMain != null ? Number(d.varianceMain) : null,
// // //         variancePetty: d.variancePetty != null ? Number(d.variancePetty) : null,
// // //         varianceNote: d.varianceNote,
// // //         status: d.status,
// // //         closedByName: (d as any).closer?.name ?? null,
// // //         closedAt: d.closedAt,
// // //         reopenedByName: (d as any).reopener?.name ?? null,
// // //         reopenedAt: d.reopenedAt,
// // //         reopenReason: d.reopenReason,
// // //       })),
// // //     };
// // //   }
// // // }

// // // export default new CashDrawerService();

// // import { Op, Transaction } from "sequelize";
// // import sequelize from "../db/models/sequelize";
// // import CashDrawerBalance from "../db/models/cashDrawerBalance";
// // import CashDrawerLedger, {
// //   CashMovementType,
// // } from "../db/models/cashDrawerLedger";
// // import CashDrawerDay from "../db/models/cashDrawerDay";
// // import User from "../db/models/user";
// // import PaymentSplit from "../db/models/paymentSplit";
// // // NEW - read-only lookup only (never written to from this file). Used
// // // solely to attach the originating expense's receiptUrl onto
// // // expense-sourced ledger rows in listLedger()/getDailySummary() below,
// // // so the Cash Drawer page/PDF can show a "view bill" link. Does NOT
// // // touch applyCashMovement/reverseMovementsForSource or any other
// // // cash-movement write path.
// // import Expense from "../db/models/expense";
// // import { istTodayISO } from "../utils/date.util";
// // import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";

// // type Account = "main" | "petty";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // interface ApplyMovementParams {
// //   tenantId: string;
// //   locationId: string;
// //   account: Account;
// //   amount: number; // signed - positive=inflow, negative=outflow
// //   movementType: CashMovementType;
// //   // NEW (Phase B) - "direct_sale" and "booking_payment" join the
// //   // existing five origins a cash movement can come from.
// //   sourceType:
// //     | "wallet_transaction"
// //     | "expense"
// //     | "transfer"
// //     | "manual"
// //     | "opening"
// //     | "direct_sale"
// //     | "booking_payment"
// //     | "handover";
// //   sourceId?: string | null;
// //   performedBy?: string | null;
// //   note?: string | null;
// //   entryDate?: string; // defaults to today (IST)
// //   allowNegative?: boolean;
// // }

// // // FIXED - the actual root cause behind Oct 4's post-midnight cash
// // // movements silently landing in the "2026-10-03" bucket. new
// // // Date().toISOString().slice(0, 10) genuinely computes today's date
// // // in the SERVER's UTC clock, not IST - so between midnight and
// // // 5:30am IST, every "today" computed this way was still YESTERDAY's
// // // date.
// // // FIXED (Phase D1) - istTodayISO used to be defined locally, right
// // // here - now the shared src/utils/date.util.ts (imported above), the
// // // same one eod.service.ts and every other file fixed in this pass
// // // now uses too.

// // // The actual fix for the "No connection to the server" incident.
// // // Serializes cash movements per (tenant, location, account) in this
// // // process's own memory. Several near-simultaneous cash recharges at
// // // one branch were each opening their own DB transaction and piling
// // // up waiting on the SAME row's lock (cash_drawer_balances has exactly
// // // one row per branch+account) - many connections all "open but
// // // blocked waiting for a lock" put the same pressure on the DB server
// // // as a too-small pool, regardless of what pool.max is actually
// // // configured to. Now only one DB transaction for a given balance row
// // // is ever in flight from this process; everything else queues
// // // cheaply in memory instead of holding a DB connection hostage.
// // //
// // // Note: this protects a single running server instance. If this app
// // // is ever scaled to multiple instances/replicas, the DB-level row
// // // lock inside applyCashMovementLocked() remains the correctness
// // // guarantee across instances - this queue is a performance layer on
// // // top of it, not a replacement for it.
// // const movementQueues = new Map<string, Promise<unknown>>();

// // function serializeMovement<T>(key: string, fn: () => Promise<T>): Promise<T> {
// //   const previous = movementQueues.get(key) ?? Promise.resolve();
// //   const run = previous.then(fn, fn); // run fn regardless of the previous call's outcome
// //   // Store a version that never rejects, so one failed movement never
// //   // poisons the queue for the NEXT caller on the same key.
// //   movementQueues.set(
// //     key,
// //     run.catch(() => undefined),
// //   );
// //   return run;
// // }

// // class CashDrawerService {
// //   // ══════════════════════════════════════════════════════════════
// //   // THE SINGLE CHOKE POINT. Every cash movement in the ENTIRE app -
// //   // cash sales, expenses, transfers, manual adjustments, opening
// //   // seeds - goes through this one function. No other code anywhere
// //   // is allowed to touch cash_drawer_balances directly.
// //   // ══════════════════════════════════════════════════════════════
// //   async applyCashMovement(
// //     params: ApplyMovementParams,
// //   ): Promise<CashDrawerLedger> {
// //     const key = `${params.tenantId}:${params.locationId}:${params.account}`;
// //     return serializeMovement(key, () => this.applyCashMovementLocked(params));
// //   }

// //   private async applyCashMovementLocked(
// //     params: ApplyMovementParams,
// //   ): Promise<CashDrawerLedger> {
// //     // FIXED - genuinely IST-aware now, not server-UTC.
// //     const entryDate = params.entryDate ?? istTodayISO();

// //     // Quick unlocked pre-check, outside the transaction - keeps the
// //     // actual lock-holding transaction below as short as possible.
// //     const dayCheck = await CashDrawerDay.findOne({
// //       where: {
// //         tenantId: params.tenantId,
// //         locationId: params.locationId,
// //         drawerDate: entryDate,
// //       },
// //     });
// //     if (dayCheck && dayCheck.status === "closed") {
// //       throw new BadRequestError(
// //         `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
// //       );
// //     }

// //     return sequelize.transaction((t: Transaction) =>
// //       this.postMovement(params, t, entryDate),
// //     );
// //   }

// //   // Same as applyCashMovement, but runs INSIDE a transaction the caller already
// //   // opened - so a business row (e.g. a cash handover) and its ledger entry
// //   // commit or roll back together. Used by the cash-handover flow only; the
// //   // normal movement path above is unchanged. The DB row lock (FOR UPDATE) is
// //   // what keeps concurrent movements safe, so the in-process queue is not needed.
// //   async applyCashMovementInTx(
// //     params: ApplyMovementParams,
// //     t: Transaction,
// //   ): Promise<CashDrawerLedger> {
// //     const entryDate = params.entryDate ?? istTodayISO();
// //     const dayCheck = await CashDrawerDay.findOne({
// //       where: {
// //         tenantId: params.tenantId,
// //         locationId: params.locationId,
// //         drawerDate: entryDate,
// //       },
// //       transaction: t,
// //     });
// //     if (dayCheck && dayCheck.status === "closed") {
// //       throw new BadRequestError(
// //         `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
// //       );
// //     }
// //     return this.postMovement(params, t, entryDate);
// //   }

// //   private async postMovement(
// //     params: ApplyMovementParams,
// //     t: Transaction,
// //     entryDate: string,
// //   ): Promise<CashDrawerLedger> {
// //     // Row-lock the balance record - this is what makes two
// //     // simultaneous expenses/transfers safe. FOR UPDATE blocks any
// //     // other transaction from reading this same row until this one
// //     // commits or rolls back. Now serialized in-process too (above),
// //     // so this lock is genuinely rarely contended in practice.
// //     let balanceRow = await CashDrawerBalance.findOne({
// //       where: {
// //         tenantId: params.tenantId,
// //         locationId: params.locationId,
// //         account: params.account,
// //       },
// //       transaction: t,
// //       lock: t.LOCK.UPDATE,
// //     });

// //     if (!balanceRow) {
// //       // First-ever movement for this branch+account - genuinely
// //       // only legitimate for an "opening" seed.
// //       if (params.sourceType !== "opening") {
// //         throw new BadRequestError(
// //           "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
// //         );
// //       }
// //       balanceRow = await CashDrawerBalance.create(
// //         {
// //           tenantId: params.tenantId,
// //           locationId: params.locationId,
// //           account: params.account,
// //           currentBalance: "0.00",
// //         } as any,
// //         { transaction: t },
// //       );
// //     }

// //     const currentBalance = parseFloat(balanceRow.currentBalance);
// //     const newBalance = Number((currentBalance + params.amount).toFixed(2));

// //     if (newBalance < 0 && !params.allowNegative) {
// //       throw new BadRequestError(
// //         `This would take the ${params.account === "main" ? "main cash" : "petty cash"} balance negative (currently ₹${currentBalance.toFixed(2)}, this would deduct ₹${Math.abs(params.amount).toFixed(2)}). Not allowed.`,
// //       );
// //     }

// //     await balanceRow.update(
// //       { currentBalance: newBalance.toFixed(2) },
// //       { transaction: t },
// //     );

// //     return CashDrawerLedger.create(
// //       {
// //         tenantId: params.tenantId,
// //         locationId: params.locationId,
// //         entryDate,
// //         account: params.account,
// //         movementType: params.movementType,
// //         amount: params.amount.toFixed(2),
// //         balanceAfter: newBalance.toFixed(2),
// //         sourceType: params.sourceType,
// //         sourceId: params.sourceId ?? null,
// //         performedBy: params.performedBy ?? null,
// //         note: params.note ?? null,
// //       } as any,
// //       { transaction: t },
// //     );
// //   }

// //   // Reverses every still-active ledger entry tied to a given source
// //   // (an expense being edited/deleted, a wallet transaction being
// //   // reversed, a booking payment's tender corrected away from cash)
// //   // by inserting offsetting entries - never touches the original
// //   // rows.
// //   // FIXED (Phase B) - sourceType's union grew to include
// //   // "direct_sale" and "booking_payment" (see below), but the
// //   // reversalType ternary here used to be `sourceType ===
// //   // "wallet_transaction" ? "cash_sale_reversal" : "expense_reversal"`
// //   // - meaning a direct-sale or booking-payment reversal would have
// //   // been mislabeled "expense_reversal" the moment either source type
// //   // started calling this function. Now only a genuine "expense"
// //   // reverses as "expense_reversal"; every sale-shaped origin
// //   // (wallet_transaction, direct_sale, booking_payment) reverses as
// //   // "cash_sale_reversal", which is what it actually is.
// //   async reverseMovementsForSource(
// //     sourceType:
// //       | "wallet_transaction"
// //       | "expense"
// //       | "direct_sale"
// //       | "booking_payment",
// //     sourceId: string,
// //     performedBy: string | null,
// //     note: string,
// //   ) {
// //     const entries = await CashDrawerLedger.findAll({
// //       where: { sourceType, sourceId },
// //     });
// //     const netByAccount: Record<string, number> = {};
// //     for (const e of entries) {
// //       netByAccount[e.account] =
// //         (netByAccount[e.account] || 0) + parseFloat(e.amount);
// //     }
// //     for (const [account, net] of Object.entries(netByAccount)) {
// //       if (Math.abs(net) < 0.005) continue;
// //       const sample = entries.find((e) => e.account === account)!;
// //       const reversalType: CashMovementType =
// //         sourceType === "expense" ? "expense_reversal" : "cash_sale_reversal";
// //       await this.applyCashMovement({
// //         tenantId: sample.tenantId,
// //         locationId: sample.locationId,
// //         account: account as Account,
// //         amount: -net,
// //         movementType: reversalType,
// //         sourceType,
// //         sourceId,
// //         performedBy,
// //         note,
// //         allowNegative: true,
// //       });
// //     }
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Called from WalletTransaction's Sequelize hooks (see
// //   // src/services/cashDrawerHooks.service.ts) - never called directly
// //   // by any controller.
// //   // ══════════════════════════════════════════════════════════════
// //   // FIXED (Phase B) - a split-payment (paymentMode "MIXED") sale used
// //   // to be silently skipped entirely (`tx.paymentMode !== "CASH"` was
// //   // true for "MIXED" too), so the cash PORTION of a split sale never
// //   // reached the drawer at all - confirmed by reading this check
// //   // directly before fixing it. Now reads the actual CASH-tender split
// //   // row(s) for this transaction and records exactly that amount, not
// //   // the sale's full value. A sale paid entirely by card/UPI (no splits
// //   // at all, paymentMode "CARD"/"UPI") still correctly records nothing,
// //   // same as before.
// //   async recordCashSaleFromTransaction(tx: {
// //     id: string;
// //     tenantId: string;
// //     locationId: string;
// //     type: string;
// //     paymentMode: string | null;
// //     finalAmount: string;
// //     isReversed: boolean;
// //     cashierId: string | null;
// //   }) {
// //     const isRevenueType = tx.type === "recharge" || tx.type === "reissue_fee";
// //     if (!isRevenueType || tx.isReversed) return;

// //     let cashAmount: number;
// //     let note: string;
// //     if (tx.paymentMode === "CASH") {
// //       cashAmount = Number(tx.finalAmount);
// //       note = `Cash ${tx.type}`;
// //     } else if (tx.paymentMode === "MIXED") {
// //       const cashSplits = await PaymentSplit.findAll({
// //         where: {
// //           transactionId: tx.id,
// //           sourceType: "wallet_transaction",
// //           paymentMode: "CASH",
// //         },
// //       });
// //       cashAmount = cashSplits.reduce((s, r) => s + Number(r.amount), 0);
// //       if (cashAmount <= 0) return; // split sale with no cash leg at all
// //       note = `Cash ${tx.type} (split payment)`;
// //     } else {
// //       return; // CARD / UPI / null - no cash involved
// //     }

// //     const already = await CashDrawerLedger.findOne({
// //       where: {
// //         sourceType: "wallet_transaction",
// //         sourceId: tx.id,
// //         movementType: "cash_sale",
// //       },
// //     });
// //     if (already) return;

// //     try {
// //       await this.applyCashMovement({
// //         tenantId: tx.tenantId,
// //         locationId: tx.locationId,
// //         account: "main",
// //         amount: cashAmount,
// //         movementType: "cash_sale",
// //         sourceType: "wallet_transaction",
// //         sourceId: tx.id,
// //         performedBy: tx.cashierId,
// //         note,
// //         allowNegative: true,
// //       });
// //     } catch (err) {
// //       console.error("[CashDrawer] Failed to record cash sale:", err);
// //     }
// //   }

// //   async reverseCashSaleForTransaction(
// //     transactionId: string,
// //     performedBy: string | null,
// //   ) {
// //     try {
// //       await this.reverseMovementsForSource(
// //         "wallet_transaction",
// //         transactionId,
// //         performedBy,
// //         "Transaction reversed",
// //       );
// //     } catch (err) {
// //       console.error("[CashDrawer] Failed to reverse cash sale:", err);
// //     }
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW (Phase B) - direct sales (a prize or inventory item sold for
// //   // cash instead of tickets) used to never reach the drawer at all;
// //   // there was no hook on DirectSale, period. Called from
// //   // src/services/cashDrawerHooks.service.ts, same afterCommit-deferred
// //   // pattern as recordCashSaleFromTransaction above. Same split-payment
// //   // handling too - a MIXED direct sale only records its CASH leg.
// //   // A direct sale cannot be voided or deleted. Its only later change is a
// //   // payment-mode correction (directSale.service.ts editPaymentMode), which is
// //   // reconciled by reconcileDirectSaleModeChange further below.
// //   // ══════════════════════════════════════════════════════════════
// //   async recordCashForDirectSale(sale: {
// //     id: string;
// //     tenantId: string;
// //     locationId: string;
// //     paymentMode: string;
// //     totalAmount: string;
// //     cashierId: string | null;
// //   }) {
// //     let cashAmount: number;
// //     let note: string;
// //     if (sale.paymentMode === "CASH") {
// //       cashAmount = Number(sale.totalAmount);
// //       note = "Cash direct sale";
// //     } else if (sale.paymentMode === "MIXED") {
// //       const cashSplits = await PaymentSplit.findAll({
// //         where: {
// //           transactionId: sale.id,
// //           sourceType: "direct_sale",
// //           paymentMode: "CASH",
// //         },
// //       });
// //       cashAmount = cashSplits.reduce((s, r) => s + Number(r.amount), 0);
// //       if (cashAmount <= 0) return;
// //       note = "Cash direct sale (split payment)";
// //     } else {
// //       return;
// //     }

// //     const already = await CashDrawerLedger.findOne({
// //       where: {
// //         sourceType: "direct_sale",
// //         sourceId: sale.id,
// //         movementType: "cash_sale",
// //       },
// //     });
// //     if (already) return;

// //     try {
// //       await this.applyCashMovement({
// //         tenantId: sale.tenantId,
// //         locationId: sale.locationId,
// //         account: "main",
// //         amount: cashAmount,
// //         movementType: "cash_sale",
// //         sourceType: "direct_sale",
// //         sourceId: sale.id,
// //         performedBy: sale.cashierId,
// //         note,
// //         allowNegative: true,
// //       });
// //     } catch (err) {
// //       console.error("[CashDrawer] Failed to record direct sale cash:", err);
// //     }
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW (Phase B) - booking advance/payment collection (party
// //   // bookings) used to never reach the drawer at all either; no hook
// //   // existed on BookingPayment. Called from cashDrawerHooks.service.ts.
// //   // No split-payment concept exists for booking payments today (one
// //   // tender per BookingPayment row - 'cash' | 'card' | 'upi'), so this
// //   // is simpler than the two above: the full amount or nothing.
// //   // ══════════════════════════════════════════════════════════════
// //   async recordCashForBookingPayment(payment: {
// //     id: string;
// //     tenantId: string;
// //     locationId: string;
// //     tender: string;
// //     amount: string;
// //     recordedBy: string;
// //     guestName?: string | null; // NEW - shown in the drawer note
// //   }) {
// //     if (payment.tender !== "cash") return;

// //     const already = await CashDrawerLedger.findOne({
// //       where: {
// //         sourceType: "booking_payment",
// //         sourceId: payment.id,
// //         movementType: "cash_sale",
// //       },
// //     });
// //     if (already) return;

// //     try {
// //       await this.applyCashMovement({
// //         tenantId: payment.tenantId,
// //         locationId: payment.locationId,
// //         account: "main",
// //         amount: Number(payment.amount),
// //         movementType: "cash_sale",
// //         sourceType: "booking_payment",
// //         sourceId: payment.id,
// //         performedBy: payment.recordedBy,
// //         // CHANGED - names the party so the ledger reads "Party advance - Meher".
// //         note: payment.guestName
// //           ? `Party advance / payment - ${payment.guestName}`.slice(0, 200)
// //           : "Cash booking payment",
// //         allowNegative: true,
// //       });
// //     } catch (err) {
// //       console.error("[CashDrawer] Failed to record booking payment cash:", err);
// //     }
// //   }

// //   // NEW (Phase B) - mirrors WalletTransaction's payment-mode-edit
// //   // reconciliation (see cashDrawerHooks.service.ts's afterUpdate hook)
// //   // for booking.service.ts's editPaymentTender(): a mistaken tender
// //   // corrected after the fact (advance genuinely taken by UPI, typed
// //   // in as cash in the rush) now actually moves money in or out of the
// //   // drawer to match, instead of leaving a stale entry behind.
// //   // A direct sale's payment mode was corrected. Keeps the cash drawer in
// //   // step: CASH -> other takes the sale's cash back out, other -> CASH puts
// //   // it in. Same shape as the booking-payment version below. Split
// //   // ("MIXED") sales never reach this (they cannot be edited).
// //   async reconcileDirectSaleModeChange(sale: {
// //     id: string;
// //     tenantId: string;
// //     locationId: string;
// //     totalAmount: string;
// //     previousMode: string | undefined;
// //     newMode: string;
// //     performedBy: string | null;
// //   }) {
// //     try {
// //       if (sale.previousMode === "CASH" && sale.newMode !== "CASH") {
// //         await this.reverseMovementsForSource(
// //           "direct_sale",
// //           sale.id,
// //           sale.performedBy,
// //           "Direct sale payment mode corrected",
// //         );
// //       } else if (sale.previousMode !== "CASH" && sale.newMode === "CASH") {
// //         await this.applyCashMovement({
// //           tenantId: sale.tenantId,
// //           locationId: sale.locationId,
// //           account: "main",
// //           amount: Number(sale.totalAmount),
// //           movementType: "cash_sale",
// //           sourceType: "direct_sale",
// //           sourceId: sale.id,
// //           performedBy: sale.performedBy,
// //           note: "Cash direct sale (payment mode corrected)",
// //           allowNegative: true,
// //         });
// //       }
// //     } catch (err) {
// //       console.error(
// //         "[CashDrawer] Failed to reconcile direct sale mode change:",
// //         err,
// //       );
// //     }
// //   }

// //   async reconcileBookingPaymentTenderChange(payment: {
// //     id: string;
// //     tenantId: string;
// //     locationId: string;
// //     amount: string;
// //     previousTender: string | undefined;
// //     newTender: string;
// //     performedBy: string | null;
// //   }) {
// //     try {
// //       if (payment.previousTender === "cash" && payment.newTender !== "cash") {
// //         await this.reverseMovementsForSource(
// //           "booking_payment",
// //           payment.id,
// //           payment.performedBy,
// //           "Payment tender corrected",
// //         );
// //       } else if (
// //         payment.previousTender !== "cash" &&
// //         payment.newTender === "cash"
// //       ) {
// //         await this.applyCashMovement({
// //           tenantId: payment.tenantId,
// //           locationId: payment.locationId,
// //           account: "main",
// //           amount: Number(payment.amount),
// //           movementType: "cash_sale",
// //           sourceType: "booking_payment",
// //           sourceId: payment.id,
// //           performedBy: payment.performedBy,
// //           note: "Cash booking payment (tender corrected)",
// //           allowNegative: true,
// //         });
// //       }
// //     } catch (err) {
// //       console.error(
// //         "[CashDrawer] Failed to reconcile booking payment tender change:",
// //         err,
// //       );
// //     }
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Public API - called from cashDrawer.controller.ts
// //   // ══════════════════════════════════════════════════════════════

// //   private assertCanAccess(creator: CreatorContext, locationId: string) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You can only manage your own branch's cash drawer",
// //       );
// //     }
// //   }

// //   async getBalances(creator: CreatorContext, locationId: string) {
// //     this.assertCanAccess(creator, locationId);
// //     const rows = await CashDrawerBalance.findAll({
// //       where: { tenantId: creator.tenantId, locationId },
// //     });
// //     const main = rows.find((r) => r.account === "main");
// //     const petty = rows.find((r) => r.account === "petty");
// //     return {
// //       initialized: rows.length > 0,
// //       main: main ? Number(main.currentBalance) : 0,
// //       petty: petty ? Number(petty.currentBalance) : 0,
// //     };
// //   }

// //   async initializeDrawer(
// //     creator: CreatorContext,
// //     locationId: string,
// //     openingMain: number,
// //     openingPetty: number,
// //   ) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only a super admin can set up a branch's cash drawer",
// //       );
// //     }
// //     const existing = await CashDrawerBalance.findOne({
// //       where: { tenantId: creator.tenantId, locationId },
// //     });
// //     if (existing) {
// //       throw new BadRequestError(
// //         "This branch's cash drawer is already set up. Use an adjustment entry for corrections instead.",
// //       );
// //     }
// //     if (openingMain < 0 || openingPetty < 0) {
// //       throw new BadRequestError("Opening amounts can't be negative");
// //     }

// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account: "main",
// //       amount: openingMain,
// //       movementType: "opening_balance",
// //       sourceType: "opening",
// //       performedBy: creator.userId,
// //       note: "Initial drawer setup",
// //       allowNegative: true,
// //     });
// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account: "petty",
// //       amount: openingPetty,
// //       movementType: "opening_balance",
// //       sourceType: "opening",
// //       performedBy: creator.userId,
// //       note: "Initial drawer setup",
// //       allowNegative: true,
// //     });

// //     return this.getBalances(creator, locationId);
// //   }

// //   async transferToPetty(
// //     creator: CreatorContext,
// //     locationId: string,
// //     amount: number,
// //     note?: string,
// //   ) {
// //     this.assertCanAccess(creator, locationId);
// //     if (amount <= 0)
// //       throw new BadRequestError("Transfer amount must be positive");

// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account: "main",
// //       amount: -amount,
// //       movementType: "transfer_out",
// //       sourceType: "transfer",
// //       performedBy: creator.userId,
// //       note: note || "Transfer to petty cash",
// //     });
// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account: "petty",
// //       amount,
// //       movementType: "transfer_in",
// //       sourceType: "transfer",
// //       performedBy: creator.userId,
// //       note: note || "Transfer from main cash",
// //       allowNegative: true,
// //     });
// //     return this.getBalances(creator, locationId);
// //   }

// //   async manualAdjustment(
// //     creator: CreatorContext,
// //     locationId: string,
// //     account: Account,
// //     amount: number,
// //     reason: string,
// //   ) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only a super admin can make a manual cash adjustment",
// //       );
// //     }
// //     if (!reason || reason.trim().length < 5) {
// //       throw new BadRequestError(
// //         "A genuine reason (5+ characters) is required for a manual adjustment",
// //       );
// //     }
// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account,
// //       amount,
// //       movementType: "manual_adjustment",
// //       sourceType: "manual",
// //       performedBy: creator.userId,
// //       note: reason,
// //       allowNegative: true,
// //     });
// //     return this.getBalances(creator, locationId);
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Daily open/close/reconcile
// //   // ══════════════════════════════════════════════════════════════

// //   // FIXED - genuinely IST-aware "today" now (istTodayISO()), fixing
// //   // both the page-load-right-after-midnight record-creation issue
// //   // AND genuinely deriving the TRUE opening balance (current live
// //   // balance minus everything that has genuinely happened today per
// //   // the immutable ledger) instead of blindly snapshotting whatever
// //   // the live balance happens to be at whatever moment this first
// //   // runs that day.
// //   async getOrOpenToday(creator: CreatorContext, locationId: string) {
// //     this.assertCanAccess(creator, locationId);
// //     const today = istTodayISO();

// //     let day = await CashDrawerDay.findOne({
// //       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
// //     });
// //     if (day) return day;

// //     const balances = await this.getBalances(creator, locationId);
// //     if (!balances.initialized) {
// //       throw new BadRequestError(
// //         "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
// //       );
// //     }

// //     const todaysEntries = await CashDrawerLedger.findAll({
// //       where: { tenantId: creator.tenantId, locationId, entryDate: today },
// //     });
// //     const todaysNet = (account: Account) =>
// //       todaysEntries
// //         .filter((e) => e.account === account)
// //         .reduce((s, e) => s + parseFloat(e.amount), 0);

// //     const trueOpeningMain = Number(
// //       (balances.main - todaysNet("main")).toFixed(2),
// //     );
// //     const trueOpeningPetty = Number(
// //       (balances.petty - todaysNet("petty")).toFixed(2),
// //     );

// //     day = await CashDrawerDay.create({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       drawerDate: today,
// //       openingMain: trueOpeningMain.toFixed(2),
// //       openingPetty: trueOpeningPetty.toFixed(2),
// //     } as any);
// //     return day;
// //   }

// //   async closeDay(
// //     creator: CreatorContext,
// //     locationId: string,
// //     countedMain: number,
// //     countedPetty: number,
// //     varianceNote?: string,
// //   ) {
// //     this.assertCanAccess(creator, locationId);
// //     const day = await this.getOrOpenToday(creator, locationId);
// //     if (day.status === "closed") {
// //       throw new BadRequestError("Today's drawer is already closed");
// //     }

// //     const balances = await this.getBalances(creator, locationId);
// //     const varianceMain = Number((countedMain - balances.main).toFixed(2));
// //     const variancePetty = Number((countedPetty - balances.petty).toFixed(2));
// //     const hasVariance =
// //       Math.abs(varianceMain) >= 0.01 || Math.abs(variancePetty) >= 0.01;

// //     if (hasVariance && (!varianceNote || varianceNote.trim().length < 5)) {
// //       throw new BadRequestError(
// //         `There's a variance (Main: ₹${varianceMain}, Petty: ₹${variancePetty}) - a note explaining it is required before closing.`,
// //       );
// //     }

// //     await day.update({
// //       status: "closed",
// //       systemClosingMain: balances.main.toFixed(2),
// //       systemClosingPetty: balances.petty.toFixed(2),
// //       countedMain: countedMain.toFixed(2),
// //       countedPetty: countedPetty.toFixed(2),
// //       varianceMain: varianceMain.toFixed(2),
// //       variancePetty: variancePetty.toFixed(2),
// //       varianceNote: varianceNote || null,
// //       closedBy: creator.userId,
// //       closedAt: new Date(),
// //     });

// //     return day;
// //   }

// //   // Unlocks today's drawer if it was closed by mistake or genuinely
// //   // too early. Super-admin only, real reason mandatory - reopening is
// //   // a meaningful audit event in its own right, exactly like closing
// //   // is. FIXED - genuinely IST-aware "today" here too.
// //   async reopenDay(creator: CreatorContext, locationId: string, reason: string) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError("Only a super admin can reopen a closed drawer");
// //     }
// //     if (!reason || reason.trim().length < 5) {
// //       throw new BadRequestError(
// //         "A genuine reason (5+ characters) is required to reopen a closed day",
// //       );
// //     }
// //     this.assertCanAccess(creator, locationId);
// //     const today = istTodayISO();

// //     const day = await CashDrawerDay.findOne({
// //       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
// //     });
// //     if (!day) {
// //       throw new BadRequestError("No drawer record exists for today to reopen");
// //     }
// //     if (day.status !== "closed") {
// //       throw new BadRequestError("Today's drawer isn't closed");
// //     }

// //     await day.update({
// //       status: "open",
// //       reopenedBy: creator.userId,
// //       reopenedAt: new Date(),
// //       reopenReason: reason.trim(),
// //     });
// //     return day;
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Super-admin correction tool for a day's opening balance.
// //   // Genuinely TWO modes:
// //   //   - Auto (default): recalculates from the immutable ledger - the
// //   //     same provably-correct logic getOrOpenToday() now uses, for
// //   //     fixing a CashDrawerDay record created BEFORE that fix
// //   //     shipped.
// //   //   - Manual: when manualOpeningMain/manualOpeningPetty are BOTH
// //   //     provided, those exact numbers are used instead - genuinely an
// //   //     escape hatch for the rare case the ledger itself is missing
// //   //     something (a movement that predates when tracking started)
// //   //     and the auto-derived number still doesn't match physical
// //   //     reality.
// //   // Only works on an OPEN day - a closed day's numbers are a
// //   // finalized audit record, so this stays blocked until reopenDay()
// //   // is used first.
// //   // ══════════════════════════════════════════════════════════════
// //   async recalculateDayOpening(
// //     creator: CreatorContext,
// //     locationId: string,
// //     date: string,
// //     manualOpeningMain?: number,
// //     manualOpeningPetty?: number,
// //   ) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only a super admin can correct a day's opening balance",
// //       );
// //     }
// //     this.assertCanAccess(creator, locationId);

// //     const day = await CashDrawerDay.findOne({
// //       where: { tenantId: creator.tenantId, locationId, drawerDate: date },
// //     });
// //     if (!day) {
// //       throw new BadRequestError(
// //         `No drawer record exists for ${date} to correct`,
// //       );
// //     }
// //     if (day.status === "closed") {
// //       throw new BadRequestError(
// //         `${date} is closed - reopen it first before correcting its opening balance`,
// //       );
// //     }

// //     const isManual =
// //       manualOpeningMain !== undefined && manualOpeningPetty !== undefined;

// //     if (isManual) {
// //       if (manualOpeningMain! < 0 || manualOpeningPetty! < 0) {
// //         throw new BadRequestError("Opening amounts can't be negative");
// //       }
// //     }

// //     let correctedOpeningMain: number;
// //     let correctedOpeningPetty: number;

// //     if (isManual) {
// //       correctedOpeningMain = Number(manualOpeningMain!.toFixed(2));
// //       correctedOpeningPetty = Number(manualOpeningPetty!.toFixed(2));
// //     } else {
// //       // Genuinely the same auto-derivation getOrOpenToday() uses:
// //       // true opening = current live balance minus everything that's
// //       // genuinely happened on this date per the ledger.
// //       const balances = await this.getBalances(creator, locationId);
// //       const daysEntries = await CashDrawerLedger.findAll({
// //         where: { tenantId: creator.tenantId, locationId, entryDate: date },
// //       });
// //       const netOf = (account: Account) =>
// //         daysEntries
// //           .filter((e) => e.account === account)
// //           .reduce((s, e) => s + parseFloat(e.amount), 0);

// //       correctedOpeningMain = Number((balances.main - netOf("main")).toFixed(2));
// //       correctedOpeningPetty = Number(
// //         (balances.petty - netOf("petty")).toFixed(2),
// //       );
// //     }

// //     const before = {
// //       openingMain: Number(day.openingMain),
// //       openingPetty: Number(day.openingPetty),
// //     };

// //     await day.update({
// //       openingMain: correctedOpeningMain.toFixed(2),
// //       openingPetty: correctedOpeningPetty.toFixed(2),
// //     });

// //     return {
// //       date,
// //       before,
// //       after: {
// //         openingMain: correctedOpeningMain,
// //         openingPetty: correctedOpeningPetty,
// //       },
// //       isManual,
// //       corrected: true,
// //     };
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Reports / listing
// //   // ══════════════════════════════════════════════════════════════

// //   // FIXED - genuinely IST-aware default date range now, so "today"
// //   // in the ledger filters always matches the day the backend
// //   // genuinely considers "today" everywhere else (the "Today" preset
// //   // on the Cash Drawer page relies on this).
// //   async listLedger(
// //     creator: CreatorContext,
// //     filters: {
// //       locationId?: string;
// //       account?: Account;
// //       movementType?: CashMovementType;
// //       startDate?: string;
// //       endDate?: string;
// //       page?: number;
// //       pageSize?: number;
// //       // NEW - purely a read-side filter on top of the existing ledger
// //       // query. "gst"/"non_gst" only ever matches sourceType==="expense"
// //       // rows whose Expense is tagged that way; "no_bill" matches
// //       // expense rows with no receipt photo at all (checks receiptUrl,
// //       // not billType - same "don't miscount an untagged-but-real
// //       // receipt as no bill" rule as expenseReport.service.ts).
// //       billType?: "gst" | "non_gst" | "no_bill";
// //     },
// //   ) {
// //     const where: any = { tenantId: creator.tenantId };

// //     if (creator.role !== "tenant_super_admin") {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     } else if (filters.locationId) {
// //       where.locationId = filters.locationId;
// //     }

// //     if (filters.account) where.account = filters.account;
// //     if (filters.movementType) where.movementType = filters.movementType;

// //     // NEW - billType lives on the Expense row, not the ledger row
// //     // itself (sourceId is how a ledger row points back at its
// //     // Expense), so this is resolved as a separate, read-only lookup:
// //     // find which Expense rows qualify, then restrict the ledger query
// //     // to entries sourced from those expenses. Every other movement
// //     // type (cash sales, transfers, etc.) is correctly excluded
// //     // entirely whenever this filter is active - that's intended, since
// //     // those have no bill concept.
// //     if (
// //       filters.billType === "gst" ||
// //       filters.billType === "non_gst" ||
// //       filters.billType === "no_bill"
// //     ) {
// //       const expenseWhere: any = { tenantId: creator.tenantId };
// //       if (filters.billType === "no_bill") {
// //         expenseWhere.receiptUrl = null;
// //       } else {
// //         expenseWhere.billType = filters.billType;
// //       }
// //       const matchingExpenses = await Expense.findAll({
// //         where: expenseWhere,
// //         attributes: ["id"],
// //       });
// //       const matchingIds = matchingExpenses.map((e) => e.id);
// //       where.sourceType = "expense";
// //       if (matchingIds.length === 0) {
// //         // No expense qualifies at all - force a guaranteed-empty
// //         // result the same safe way the rest of this codebase does,
// //         // rather than relying on how the DB driver handles `IN ()`.
// //         where.id = null;
// //       } else {
// //         where.sourceId = { [Op.in]: matchingIds };
// //       }
// //     }

// //     const todayIso = istTodayISO();
// //     const defaultStart = `${todayIso.slice(0, 7)}-01`;
// //     where.entryDate = {
// //       [Op.between]: [
// //         filters.startDate || defaultStart,
// //         filters.endDate || todayIso,
// //       ],
// //     };

// //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// //     const pageSize =
// //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// //     const { rows, count } = await CashDrawerLedger.findAndCountAll({
// //       where,
// //       include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });

// //     // NEW - every expense-sourced ledger row already carries the
// //     // originating expense's id in sourceId (sourceType "expense") -
// //     // this batch-fetches just that expense's receiptUrl so the ledger
// //     // table/PDF can show a "view bill" link. Purely a read-side
// //     // enrichment on the way out; does not change what's stored in the
// //     // ledger or how a row got created.
// //     const expenseIds = [
// //       ...new Set(
// //         rows
// //           .filter((r) => r.sourceType === "expense" && r.sourceId)
// //           .map((r) => r.sourceId as string),
// //       ),
// //     ];
// //     const receiptByExpenseId = new Map<string, string | null>();
// //     // NEW - same batched lookup, now also carries billType so the
// //     // ledger table/PDF can show and filter by it; the existing
// //     // receiptUrl path above is untouched.
// //     const billTypeByExpenseId = new Map<string, "gst" | "non_gst" | null>();
// //     if (expenseIds.length) {
// //       const expenses = await Expense.findAll({
// //         where: { id: expenseIds },
// //         attributes: ["id", "receiptUrl", "billType"],
// //       });
// //       for (const exp of expenses) {
// //         receiptByExpenseId.set(exp.id, exp.receiptUrl);
// //         billTypeByExpenseId.set(exp.id, exp.billType);
// //       }
// //     }
// //     const entries = rows.map((r) => ({
// //       ...r.toJSON(),
// //       receiptUrl:
// //         r.sourceType === "expense"
// //           ? (receiptByExpenseId.get(r.sourceId ?? "") ?? null)
// //           : null,
// //       // NEW
// //       billType:
// //         r.sourceType === "expense"
// //           ? (billTypeByExpenseId.get(r.sourceId ?? "") ?? null)
// //           : null,
// //     }));

// //     return {
// //       entries,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // Trusts the frozen closeDay() snapshot only when the day is
// //   // GENUINELY closed right now - otherwise reads the live balance,
// //   // the exact same authoritative source getBalances() reads from, so
// //   // this can never disagree with the live page. Also returns
// //   // expenseEntries, an itemized list of today's expenses, for the
// //   // Cash Drawer report PDF/email.
// //   async getDailySummary(tenantId: string, locationId: string, date: string) {
// //     const entries = await CashDrawerLedger.findAll({
// //       where: { tenantId, locationId, entryDate: date },
// //       include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
// //       order: [["createdAt", "ASC"]],
// //     });

// //     const sumOf = (type: CashMovementType, account: Account) =>
// //       entries
// //         .filter((e) => e.movementType === type && e.account === account)
// //         .reduce((s, e) => s + parseFloat(e.amount), 0);

// //     const day = await CashDrawerDay.findOne({
// //       where: { tenantId, locationId, drawerDate: date },
// //     });

// //     const isClosed = day?.status === "closed";

// //     let closingMain: number | null = null;
// //     let closingPetty: number | null = null;

// //     if (
// //       isClosed &&
// //       day?.systemClosingMain != null &&
// //       day?.systemClosingPetty != null
// //     ) {
// //       closingMain = Number(day.systemClosingMain);
// //       closingPetty = Number(day.systemClosingPetty);
// //     } else {
// //       const liveBalances = await CashDrawerBalance.findAll({
// //         where: { tenantId, locationId },
// //       });
// //       const main = liveBalances.find((b) => b.account === "main");
// //       const petty = liveBalances.find((b) => b.account === "petty");
// //       closingMain = main ? Number(main.currentBalance) : null;
// //       closingPetty = petty ? Number(petty.currentBalance) : null;
// //     }

// //     const expenseLedgerRows = entries.filter(
// //       (e) => e.movementType === "expense",
// //     );

// //     // NEW - same receiptUrl lookup as listLedger() above, scoped to
// //     // just today's expense-sourced rows, so the "Today's Expenses"
// //     // table in the Cash Drawer PDF/email can carry a "view bill" link
// //     // too. Read-only; no movement/balance logic touched.
// //     const todayExpenseIds = [
// //       ...new Set(
// //         expenseLedgerRows
// //           .filter((e) => e.sourceType === "expense" && e.sourceId)
// //           .map((e) => e.sourceId as string),
// //       ),
// //     ];
// //     const todayReceiptByExpenseId = new Map<string, string | null>();
// //     // NEW - same extension as listLedger() above, so the "Today's
// //     // Expenses" table in the Cash Drawer PDF/email can also show a
// //     // GST/Non-GST tag, not just the bill link.
// //     const todayBillTypeByExpenseId = new Map<
// //       string,
// //       "gst" | "non_gst" | null
// //     >();
// //     if (todayExpenseIds.length) {
// //       const todayExpenses = await Expense.findAll({
// //         where: { id: todayExpenseIds },
// //         attributes: ["id", "receiptUrl", "billType"],
// //       });
// //       for (const exp of todayExpenses) {
// //         todayReceiptByExpenseId.set(exp.id, exp.receiptUrl);
// //         todayBillTypeByExpenseId.set(exp.id, exp.billType);
// //       }
// //     }

// //     const expenseEntries = expenseLedgerRows.map((e) => ({
// //       time: e.createdAt,
// //       account: e.account as Account,
// //       amount: Math.abs(parseFloat(e.amount)),
// //       note: e.note || "Expense",
// //       performedByName: (e as any).performer?.name ?? "—",
// //       receiptUrl:
// //         e.sourceType === "expense"
// //           ? (todayReceiptByExpenseId.get(e.sourceId ?? "") ?? null)
// //           : null,
// //       // NEW
// //       billType:
// //         e.sourceType === "expense"
// //           ? (todayBillTypeByExpenseId.get(e.sourceId ?? "") ?? null)
// //           : null,
// //     }));

// //     // NEW (Phase E) - "Cash Sales" used to be one lump number, with no
// //     // way to tell a manager (or a super admin reading the PDF/email)
// //     // whether today's cash came mostly from card recharges, direct
// //     // sales, or party/booking payments - all three now feed the same
// //     // drawer (Phase B), so breaking it down by sourceType is genuinely
// //     // new information, not just restating the total. Reuses the exact
// //     // same movementType pair (cash_sale + its reversal) the total
// //     // itself is built from, just grouped one level finer - so the
// //     // three source amounts always sum to EXACTLY cashSalesTotal,
// //     // never a rounding-prone separate computation.
// //     const cashSaleEntries = entries.filter(
// //       (e) =>
// //         e.account === "main" &&
// //         (e.movementType === "cash_sale" ||
// //           e.movementType === "cash_sale_reversal"),
// //     );
// //     const sourceLabel: Record<string, string> = {
// //       wallet_transaction: "Card Recharges & Reissues",
// //       direct_sale: "Direct Sales",
// //       booking_payment: "Party / Booking Payments",
// //     };
// //     const bySourceMap = new Map<string, number>();
// //     for (const e of cashSaleEntries) {
// //       const key = e.sourceType;
// //       bySourceMap.set(key, (bySourceMap.get(key) ?? 0) + parseFloat(e.amount));
// //     }
// //     const cashSalesBySource = [...bySourceMap.entries()]
// //       .map(([sourceType, amount]) => ({
// //         sourceType,
// //         label: sourceLabel[sourceType] ?? sourceType,
// //         amount,
// //       }))
// //       .filter((s) => Math.abs(s.amount) > 0.004)
// //       .sort((a, b) => b.amount - a.amount);

// //     return {
// //       date,
// //       openingMain: day ? Number(day.openingMain) : null,
// //       openingPetty: day ? Number(day.openingPetty) : null,
// //       cashSalesTotal:
// //         sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
// //       cashSalesBySource,
// //       expensesFromMain: Math.abs(
// //         sumOf("expense", "main") + sumOf("expense_reversal", "main"),
// //       ),
// //       expensesFromPetty: Math.abs(
// //         sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
// //       ),
// //       transferredToPetty: sumOf("transfer_in", "petty"),
// //       // Cash moved between branches (store-to-store handover). Sent = left this
// //       // branch, Received = arrived here, Returned = a cancelled handover coming back.
// //       handoverSent: Math.abs(sumOf("handover_out", "main")),
// //       handoverReceived: sumOf("handover_in", "main"),
// //       handoverReturned: sumOf("handover_cancel", "main"),
// //       expenseEntries,
// //       closingMain,
// //       closingPetty,
// //       isClosed,
// //       varianceMain:
// //         isClosed && day?.varianceMain != null ? Number(day.varianceMain) : null,
// //       variancePetty:
// //         isClosed && day?.variancePetty != null
// //           ? Number(day.variancePetty)
// //           : null,
// //     };
// //   }

// //   // FIXED - genuinely IST-aware default range here too.
// //   async getRangeReport(
// //     creator: CreatorContext,
// //     filters: { locationId?: string; startDate?: string; endDate?: string },
// //   ) {
// //     if (
// //       filters.locationId &&
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(filters.locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You don't have access to this branch's cash drawer",
// //       );
// //     }

// //     const where: any = { tenantId: creator.tenantId };
// //     if (creator.role !== "tenant_super_admin") {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     } else if (filters.locationId) {
// //       where.locationId = filters.locationId;
// //     }

// //     const todayIso = istTodayISO();
// //     const defaultStart = `${todayIso.slice(0, 7)}-01`;
// //     const startDate = filters.startDate || defaultStart;
// //     const endDate = filters.endDate || todayIso;
// //     where.entryDate = { [Op.between]: [startDate, endDate] };

// //     const entries = await CashDrawerLedger.findAll({ where });

// //     const sumOf = (type: CashMovementType, account: Account) =>
// //       entries
// //         .filter((e) => e.movementType === type && e.account === account)
// //         .reduce((s, e) => s + parseFloat(e.amount), 0);

// //     const dayWhere: any = {
// //       tenantId: creator.tenantId,
// //       drawerDate: { [Op.between]: [startDate, endDate] },
// //     };
// //     if (where.locationId) dayWhere.locationId = where.locationId;

// //     const days = await CashDrawerDay.findAll({
// //       where: dayWhere,
// //       include: [
// //         { model: User, as: "closer", attributes: ["id", "name"] },
// //         { model: User, as: "reopener", attributes: ["id", "name"] },
// //       ],
// //       order: [["drawerDate", "ASC"]],
// //     });

// //     return {
// //       startDate,
// //       endDate,
// //       summary: {
// //         totalCashSales:
// //           sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
// //         totalExpensesFromMain: Math.abs(
// //           sumOf("expense", "main") + sumOf("expense_reversal", "main"),
// //         ),
// //         totalExpensesFromPetty: Math.abs(
// //           sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
// //         ),
// //         totalTransferredToPetty: sumOf("transfer_in", "petty"),
// //         totalHandoverSent: Math.abs(sumOf("handover_out", "main")),
// //         totalHandoverReceived: sumOf("handover_in", "main"),
// //         totalHandoverReturned: sumOf("handover_cancel", "main"),
// //         totalManualAdjustments:
// //           sumOf("manual_adjustment", "main") +
// //           sumOf("manual_adjustment", "petty"),
// //         daysWithVariance: days.filter(
// //           (d) =>
// //             (d.varianceMain != null &&
// //               Math.abs(Number(d.varianceMain)) >= 0.01) ||
// //             (d.variancePetty != null &&
// //               Math.abs(Number(d.variancePetty)) >= 0.01),
// //         ).length,
// //         // The direct count of "manager didn't check" days, so it
// //         // surfaces at a glance instead of requiring a row-by-row scan
// //         // of dailyBreakdown below.
// //         daysNotClosed: days.filter((d) => d.status !== "closed").length,
// //       },
// //       dailyBreakdown: days.map((d) => ({
// //         date: d.drawerDate,
// //         openingMain: Number(d.openingMain),
// //         openingPetty: Number(d.openingPetty),
// //         closingMain:
// //           d.systemClosingMain != null ? Number(d.systemClosingMain) : null,
// //         closingPetty:
// //           d.systemClosingPetty != null ? Number(d.systemClosingPetty) : null,
// //         countedMain: d.countedMain != null ? Number(d.countedMain) : null,
// //         countedPetty: d.countedPetty != null ? Number(d.countedPetty) : null,
// //         varianceMain: d.varianceMain != null ? Number(d.varianceMain) : null,
// //         variancePetty: d.variancePetty != null ? Number(d.variancePetty) : null,
// //         varianceNote: d.varianceNote,
// //         status: d.status,
// //         closedByName: (d as any).closer?.name ?? null,
// //         closedAt: d.closedAt,
// //         reopenedByName: (d as any).reopener?.name ?? null,
// //         reopenedAt: d.reopenedAt,
// //         reopenReason: d.reopenReason,
// //       })),
// //     };
// //   }
// // }

// // export default new CashDrawerService();

// // // export default new CashDrawerService();

// // import { Op, Transaction } from "sequelize";
// // import sequelize from "../db/models/sequelize";
// // import CashDrawerBalance from "../db/models/cashDrawerBalance";
// // import CashDrawerLedger, {
// //   CashMovementType,
// // } from "../db/models/cashDrawerLedger";
// // import CashDrawerDay from "../db/models/cashDrawerDay";
// // import User from "../db/models/user";
// // import PaymentSplit from "../db/models/paymentSplit";
// // // NEW - read-only lookup only (never written to from this file). Used
// // // solely to attach the originating expense's receiptUrl onto
// // // expense-sourced ledger rows in listLedger()/getDailySummary() below,
// // // so the Cash Drawer page/PDF can show a "view bill" link. Does NOT
// // // touch applyCashMovement/reverseMovementsForSource or any other
// // // cash-movement write path.
// // import Expense from "../db/models/expense";
// // import { istTodayISO } from "../utils/date.util";
// // import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";

// // type Account = "main" | "petty";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // interface ApplyMovementParams {
// //   tenantId: string;
// //   locationId: string;
// //   account: Account;
// //   amount: number; // signed - positive=inflow, negative=outflow
// //   movementType: CashMovementType;
// //   // NEW (Phase B) - "direct_sale" and "booking_payment" join the
// //   // existing five origins a cash movement can come from.
// //   sourceType:
// //     | "wallet_transaction"
// //     | "expense"
// //     | "transfer"
// //     | "manual"
// //     | "opening"
// //     | "direct_sale"
// //     | "booking_payment"
// //     | "handover";
// //   sourceId?: string | null;
// //   performedBy?: string | null;
// //   note?: string | null;
// //   entryDate?: string; // defaults to today (IST)
// //   allowNegative?: boolean;
// // }

// // // FIXED - the actual root cause behind Oct 4's post-midnight cash
// // // movements silently landing in the "2026-10-03" bucket. new
// // // Date().toISOString().slice(0, 10) genuinely computes today's date
// // // in the SERVER's UTC clock, not IST - so between midnight and
// // // 5:30am IST, every "today" computed this way was still YESTERDAY's
// // // date.
// // // FIXED (Phase D1) - istTodayISO used to be defined locally, right
// // // here - now the shared src/utils/date.util.ts (imported above), the
// // // same one eod.service.ts and every other file fixed in this pass
// // // now uses too.

// // // The actual fix for the "No connection to the server" incident.
// // // Serializes cash movements per (tenant, location, account) in this
// // // process's own memory. Several near-simultaneous cash recharges at
// // // one branch were each opening their own DB transaction and piling
// // // up waiting on the SAME row's lock (cash_drawer_balances has exactly
// // // one row per branch+account) - many connections all "open but
// // // blocked waiting for a lock" put the same pressure on the DB server
// // // as a too-small pool, regardless of what pool.max is actually
// // // configured to. Now only one DB transaction for a given balance row
// // // is ever in flight from this process; everything else queues
// // // cheaply in memory instead of holding a DB connection hostage.
// // //
// // // Note: this protects a single running server instance. If this app
// // // is ever scaled to multiple instances/replicas, the DB-level row
// // // lock inside applyCashMovementLocked() remains the correctness
// // // guarantee across instances - this queue is a performance layer on
// // // top of it, not a replacement for it.
// // const movementQueues = new Map<string, Promise<unknown>>();

// // function serializeMovement<T>(key: string, fn: () => Promise<T>): Promise<T> {
// //   const previous = movementQueues.get(key) ?? Promise.resolve();
// //   const run = previous.then(fn, fn); // run fn regardless of the previous call's outcome
// //   // Store a version that never rejects, so one failed movement never
// //   // poisons the queue for the NEXT caller on the same key.
// //   movementQueues.set(
// //     key,
// //     run.catch(() => undefined),
// //   );
// //   return run;
// // }

// // class CashDrawerService {
// //   // ══════════════════════════════════════════════════════════════
// //   // THE SINGLE CHOKE POINT. Every cash movement in the ENTIRE app -
// //   // cash sales, expenses, transfers, manual adjustments, opening
// //   // seeds - goes through this one function. No other code anywhere
// //   // is allowed to touch cash_drawer_balances directly.
// //   // ══════════════════════════════════════════════════════════════
// //   async applyCashMovement(
// //     params: ApplyMovementParams,
// //   ): Promise<CashDrawerLedger> {
// //     const key = `${params.tenantId}:${params.locationId}:${params.account}`;
// //     return serializeMovement(key, () => this.applyCashMovementLocked(params));
// //   }

// //   private async applyCashMovementLocked(
// //     params: ApplyMovementParams,
// //   ): Promise<CashDrawerLedger> {
// //     // FIXED - genuinely IST-aware now, not server-UTC.
// //     const entryDate = params.entryDate ?? istTodayISO();

// //     // Quick unlocked pre-check, outside the transaction - keeps the
// //     // actual lock-holding transaction below as short as possible.
// //     const dayCheck = await CashDrawerDay.findOne({
// //       where: {
// //         tenantId: params.tenantId,
// //         locationId: params.locationId,
// //         drawerDate: entryDate,
// //       },
// //     });
// //     if (dayCheck && dayCheck.status === "closed") {
// //       throw new BadRequestError(
// //         `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
// //       );
// //     }

// //     return sequelize.transaction((t: Transaction) =>
// //       this.postMovement(params, t, entryDate),
// //     );
// //   }

// //   // Same as applyCashMovement, but runs INSIDE a transaction the caller already
// //   // opened - so a business row (e.g. a cash handover) and its ledger entry
// //   // commit or roll back together. Used by the cash-handover flow only; the
// //   // normal movement path above is unchanged. The DB row lock (FOR UPDATE) is
// //   // what keeps concurrent movements safe, so the in-process queue is not needed.
// //   async applyCashMovementInTx(
// //     params: ApplyMovementParams,
// //     t: Transaction,
// //   ): Promise<CashDrawerLedger> {
// //     const entryDate = params.entryDate ?? istTodayISO();
// //     const dayCheck = await CashDrawerDay.findOne({
// //       where: {
// //         tenantId: params.tenantId,
// //         locationId: params.locationId,
// //         drawerDate: entryDate,
// //       },
// //       transaction: t,
// //     });
// //     if (dayCheck && dayCheck.status === "closed") {
// //       throw new BadRequestError(
// //         `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
// //       );
// //     }
// //     return this.postMovement(params, t, entryDate);
// //   }

// //   private async postMovement(
// //     params: ApplyMovementParams,
// //     t: Transaction,
// //     entryDate: string,
// //   ): Promise<CashDrawerLedger> {
// //     // Row-lock the balance record - this is what makes two
// //     // simultaneous expenses/transfers safe. FOR UPDATE blocks any
// //     // other transaction from reading this same row until this one
// //     // commits or rolls back. Now serialized in-process too (above),
// //     // so this lock is genuinely rarely contended in practice.
// //     let balanceRow = await CashDrawerBalance.findOne({
// //       where: {
// //         tenantId: params.tenantId,
// //         locationId: params.locationId,
// //         account: params.account,
// //       },
// //       transaction: t,
// //       lock: t.LOCK.UPDATE,
// //     });

// //     if (!balanceRow) {
// //       // First-ever movement for this branch+account - genuinely
// //       // only legitimate for an "opening" seed.
// //       if (params.sourceType !== "opening") {
// //         throw new BadRequestError(
// //           "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
// //         );
// //       }
// //       balanceRow = await CashDrawerBalance.create(
// //         {
// //           tenantId: params.tenantId,
// //           locationId: params.locationId,
// //           account: params.account,
// //           currentBalance: "0.00",
// //         } as any,
// //         { transaction: t },
// //       );
// //     }

// //     const currentBalance = parseFloat(balanceRow.currentBalance);
// //     const newBalance = Number((currentBalance + params.amount).toFixed(2));

// //     if (newBalance < 0 && !params.allowNegative) {
// //       throw new BadRequestError(
// //         `This would take the ${params.account === "main" ? "main cash" : "petty cash"} balance negative (currently ₹${currentBalance.toFixed(2)}, this would deduct ₹${Math.abs(params.amount).toFixed(2)}). Not allowed.`,
// //       );
// //     }

// //     await balanceRow.update(
// //       { currentBalance: newBalance.toFixed(2) },
// //       { transaction: t },
// //     );

// //     return CashDrawerLedger.create(
// //       {
// //         tenantId: params.tenantId,
// //         locationId: params.locationId,
// //         entryDate,
// //         account: params.account,
// //         movementType: params.movementType,
// //         amount: params.amount.toFixed(2),
// //         balanceAfter: newBalance.toFixed(2),
// //         sourceType: params.sourceType,
// //         sourceId: params.sourceId ?? null,
// //         performedBy: params.performedBy ?? null,
// //         note: params.note ?? null,
// //       } as any,
// //       { transaction: t },
// //     );
// //   }

// //   // Reverses every still-active ledger entry tied to a given source
// //   // (an expense being edited/deleted, a wallet transaction being
// //   // reversed, a booking payment's tender corrected away from cash)
// //   // by inserting offsetting entries - never touches the original
// //   // rows.
// //   // FIXED (Phase B) - sourceType's union grew to include
// //   // "direct_sale" and "booking_payment" (see below), but the
// //   // reversalType ternary here used to be `sourceType ===
// //   // "wallet_transaction" ? "cash_sale_reversal" : "expense_reversal"`
// //   // - meaning a direct-sale or booking-payment reversal would have
// //   // been mislabeled "expense_reversal" the moment either source type
// //   // started calling this function. Now only a genuine "expense"
// //   // reverses as "expense_reversal"; every sale-shaped origin
// //   // (wallet_transaction, direct_sale, booking_payment) reverses as
// //   // "cash_sale_reversal", which is what it actually is.
// //   async reverseMovementsForSource(
// //     sourceType:
// //       | "wallet_transaction"
// //       | "expense"
// //       | "direct_sale"
// //       | "booking_payment",
// //     sourceId: string,
// //     performedBy: string | null,
// //     note: string,
// //   ) {
// //     const entries = await CashDrawerLedger.findAll({
// //       where: { sourceType, sourceId },
// //     });
// //     const netByAccount: Record<string, number> = {};
// //     for (const e of entries) {
// //       netByAccount[e.account] =
// //         (netByAccount[e.account] || 0) + parseFloat(e.amount);
// //     }
// //     for (const [account, net] of Object.entries(netByAccount)) {
// //       if (Math.abs(net) < 0.005) continue;
// //       const sample = entries.find((e) => e.account === account)!;
// //       const reversalType: CashMovementType =
// //         sourceType === "expense" ? "expense_reversal" : "cash_sale_reversal";
// //       await this.applyCashMovement({
// //         tenantId: sample.tenantId,
// //         locationId: sample.locationId,
// //         account: account as Account,
// //         amount: -net,
// //         movementType: reversalType,
// //         sourceType,
// //         sourceId,
// //         performedBy,
// //         note,
// //         allowNegative: true,
// //       });
// //     }
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Called from WalletTransaction's Sequelize hooks (see
// //   // src/services/cashDrawerHooks.service.ts) - never called directly
// //   // by any controller.
// //   // ══════════════════════════════════════════════════════════════
// //   // FIXED (Phase B) - a split-payment (paymentMode "MIXED") sale used
// //   // to be silently skipped entirely (`tx.paymentMode !== "CASH"` was
// //   // true for "MIXED" too), so the cash PORTION of a split sale never
// //   // reached the drawer at all - confirmed by reading this check
// //   // directly before fixing it. Now reads the actual CASH-tender split
// //   // row(s) for this transaction and records exactly that amount, not
// //   // the sale's full value. A sale paid entirely by card/UPI (no splits
// //   // at all, paymentMode "CARD"/"UPI") still correctly records nothing,
// //   // same as before.
// //   async recordCashSaleFromTransaction(tx: {
// //     id: string;
// //     tenantId: string;
// //     locationId: string;
// //     type: string;
// //     paymentMode: string | null;
// //     finalAmount: string;
// //     isReversed: boolean;
// //     cashierId: string | null;
// //   }) {
// //     const isRevenueType = tx.type === "recharge" || tx.type === "reissue_fee";
// //     if (!isRevenueType || tx.isReversed) return;

// //     let cashAmount: number;
// //     let note: string;
// //     if (tx.paymentMode === "CASH") {
// //       cashAmount = Number(tx.finalAmount);
// //       note = `Cash ${tx.type}`;
// //     } else if (tx.paymentMode === "MIXED") {
// //       const cashSplits = await PaymentSplit.findAll({
// //         where: {
// //           transactionId: tx.id,
// //           sourceType: "wallet_transaction",
// //           paymentMode: "CASH",
// //         },
// //       });
// //       cashAmount = cashSplits.reduce((s, r) => s + Number(r.amount), 0);
// //       if (cashAmount <= 0) return; // split sale with no cash leg at all
// //       note = `Cash ${tx.type} (split payment)`;
// //     } else {
// //       return; // CARD / UPI / null - no cash involved
// //     }

// //     const already = await CashDrawerLedger.findOne({
// //       where: {
// //         sourceType: "wallet_transaction",
// //         sourceId: tx.id,
// //         movementType: "cash_sale",
// //       },
// //     });
// //     if (already) return;

// //     try {
// //       await this.applyCashMovement({
// //         tenantId: tx.tenantId,
// //         locationId: tx.locationId,
// //         account: "main",
// //         amount: cashAmount,
// //         movementType: "cash_sale",
// //         sourceType: "wallet_transaction",
// //         sourceId: tx.id,
// //         performedBy: tx.cashierId,
// //         note,
// //         allowNegative: true,
// //       });
// //     } catch (err) {
// //       console.error("[CashDrawer] Failed to record cash sale:", err);
// //     }
// //   }

// //   async reverseCashSaleForTransaction(
// //     transactionId: string,
// //     performedBy: string | null,
// //   ) {
// //     try {
// //       await this.reverseMovementsForSource(
// //         "wallet_transaction",
// //         transactionId,
// //         performedBy,
// //         "Transaction reversed",
// //       );
// //     } catch (err) {
// //       console.error("[CashDrawer] Failed to reverse cash sale:", err);
// //     }
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW (Phase B) - direct sales (a prize or inventory item sold for
// //   // cash instead of tickets) used to never reach the drawer at all;
// //   // there was no hook on DirectSale, period. Called from
// //   // src/services/cashDrawerHooks.service.ts, same afterCommit-deferred
// //   // pattern as recordCashSaleFromTransaction above. Same split-payment
// //   // handling too - a MIXED direct sale only records its CASH leg.
// //   // directSale.service.ts has no void/reversal path today (confirmed
// //   // directly - only createDirectSale and listDirectSales exist), so
// //   // there is deliberately no reverseCashForDirectSale companion yet;
// //   // add one together with that reversal feature when it exists.
// //   // ══════════════════════════════════════════════════════════════
// //   async recordCashForDirectSale(sale: {
// //     id: string;
// //     tenantId: string;
// //     locationId: string;
// //     paymentMode: string;
// //     totalAmount: string;
// //     cashierId: string | null;
// //   }) {
// //     let cashAmount: number;
// //     let note: string;
// //     if (sale.paymentMode === "CASH") {
// //       cashAmount = Number(sale.totalAmount);
// //       note = "Cash direct sale";
// //     } else if (sale.paymentMode === "MIXED") {
// //       const cashSplits = await PaymentSplit.findAll({
// //         where: {
// //           transactionId: sale.id,
// //           sourceType: "direct_sale",
// //           paymentMode: "CASH",
// //         },
// //       });
// //       cashAmount = cashSplits.reduce((s, r) => s + Number(r.amount), 0);
// //       if (cashAmount <= 0) return;
// //       note = "Cash direct sale (split payment)";
// //     } else {
// //       return;
// //     }

// //     const already = await CashDrawerLedger.findOne({
// //       where: {
// //         sourceType: "direct_sale",
// //         sourceId: sale.id,
// //         movementType: "cash_sale",
// //       },
// //     });
// //     if (already) return;

// //     try {
// //       await this.applyCashMovement({
// //         tenantId: sale.tenantId,
// //         locationId: sale.locationId,
// //         account: "main",
// //         amount: cashAmount,
// //         movementType: "cash_sale",
// //         sourceType: "direct_sale",
// //         sourceId: sale.id,
// //         performedBy: sale.cashierId,
// //         note,
// //         allowNegative: true,
// //       });
// //     } catch (err) {
// //       console.error("[CashDrawer] Failed to record direct sale cash:", err);
// //     }
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW (Phase B) - booking advance/payment collection (party
// //   // bookings) used to never reach the drawer at all either; no hook
// //   // existed on BookingPayment. Called from cashDrawerHooks.service.ts.
// //   // No split-payment concept exists for booking payments today (one
// //   // tender per BookingPayment row - 'cash' | 'card' | 'upi'), so this
// //   // is simpler than the two above: the full amount or nothing.
// //   // ══════════════════════════════════════════════════════════════
// //   async recordCashForBookingPayment(payment: {
// //     id: string;
// //     tenantId: string;
// //     locationId: string;
// //     tender: string;
// //     amount: string;
// //     recordedBy: string;
// //     guestName?: string | null; // NEW - shown in the drawer note
// //   }) {
// //     if (payment.tender !== "cash") return;

// //     const already = await CashDrawerLedger.findOne({
// //       where: {
// //         sourceType: "booking_payment",
// //         sourceId: payment.id,
// //         movementType: "cash_sale",
// //       },
// //     });
// //     if (already) return;

// //     try {
// //       await this.applyCashMovement({
// //         tenantId: payment.tenantId,
// //         locationId: payment.locationId,
// //         account: "main",
// //         amount: Number(payment.amount),
// //         movementType: "cash_sale",
// //         sourceType: "booking_payment",
// //         sourceId: payment.id,
// //         performedBy: payment.recordedBy,
// //         // CHANGED - names the party so the ledger reads "Party advance - Meher".
// //         note: payment.guestName
// //           ? `Party advance / payment - ${payment.guestName}`.slice(0, 200)
// //           : "Cash booking payment",
// //         allowNegative: true,
// //       });
// //     } catch (err) {
// //       console.error("[CashDrawer] Failed to record booking payment cash:", err);
// //     }
// //   }

// //   // NEW (Phase B) - mirrors WalletTransaction's payment-mode-edit
// //   // reconciliation (see cashDrawerHooks.service.ts's afterUpdate hook)
// //   // for booking.service.ts's editPaymentTender(): a mistaken tender
// //   // corrected after the fact (advance genuinely taken by UPI, typed
// //   // in as cash in the rush) now actually moves money in or out of the
// //   // drawer to match, instead of leaving a stale entry behind.
// //   async reconcileBookingPaymentTenderChange(payment: {
// //     id: string;
// //     tenantId: string;
// //     locationId: string;
// //     amount: string;
// //     previousTender: string | undefined;
// //     newTender: string;
// //     performedBy: string | null;
// //   }) {
// //     try {
// //       if (payment.previousTender === "cash" && payment.newTender !== "cash") {
// //         await this.reverseMovementsForSource(
// //           "booking_payment",
// //           payment.id,
// //           payment.performedBy,
// //           "Payment tender corrected",
// //         );
// //       } else if (
// //         payment.previousTender !== "cash" &&
// //         payment.newTender === "cash"
// //       ) {
// //         await this.applyCashMovement({
// //           tenantId: payment.tenantId,
// //           locationId: payment.locationId,
// //           account: "main",
// //           amount: Number(payment.amount),
// //           movementType: "cash_sale",
// //           sourceType: "booking_payment",
// //           sourceId: payment.id,
// //           performedBy: payment.performedBy,
// //           note: "Cash booking payment (tender corrected)",
// //           allowNegative: true,
// //         });
// //       }
// //     } catch (err) {
// //       console.error(
// //         "[CashDrawer] Failed to reconcile booking payment tender change:",
// //         err,
// //       );
// //     }
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Public API - called from cashDrawer.controller.ts
// //   // ══════════════════════════════════════════════════════════════

// //   private assertCanAccess(creator: CreatorContext, locationId: string) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You can only manage your own branch's cash drawer",
// //       );
// //     }
// //   }

// //   async getBalances(creator: CreatorContext, locationId: string) {
// //     this.assertCanAccess(creator, locationId);
// //     const rows = await CashDrawerBalance.findAll({
// //       where: { tenantId: creator.tenantId, locationId },
// //     });
// //     const main = rows.find((r) => r.account === "main");
// //     const petty = rows.find((r) => r.account === "petty");
// //     return {
// //       initialized: rows.length > 0,
// //       main: main ? Number(main.currentBalance) : 0,
// //       petty: petty ? Number(petty.currentBalance) : 0,
// //     };
// //   }

// //   async initializeDrawer(
// //     creator: CreatorContext,
// //     locationId: string,
// //     openingMain: number,
// //     openingPetty: number,
// //   ) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only a super admin can set up a branch's cash drawer",
// //       );
// //     }
// //     const existing = await CashDrawerBalance.findOne({
// //       where: { tenantId: creator.tenantId, locationId },
// //     });
// //     if (existing) {
// //       throw new BadRequestError(
// //         "This branch's cash drawer is already set up. Use an adjustment entry for corrections instead.",
// //       );
// //     }
// //     if (openingMain < 0 || openingPetty < 0) {
// //       throw new BadRequestError("Opening amounts can't be negative");
// //     }

// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account: "main",
// //       amount: openingMain,
// //       movementType: "opening_balance",
// //       sourceType: "opening",
// //       performedBy: creator.userId,
// //       note: "Initial drawer setup",
// //       allowNegative: true,
// //     });
// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account: "petty",
// //       amount: openingPetty,
// //       movementType: "opening_balance",
// //       sourceType: "opening",
// //       performedBy: creator.userId,
// //       note: "Initial drawer setup",
// //       allowNegative: true,
// //     });

// //     return this.getBalances(creator, locationId);
// //   }

// //   async transferToPetty(
// //     creator: CreatorContext,
// //     locationId: string,
// //     amount: number,
// //     note?: string,
// //   ) {
// //     this.assertCanAccess(creator, locationId);
// //     if (amount <= 0)
// //       throw new BadRequestError("Transfer amount must be positive");

// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account: "main",
// //       amount: -amount,
// //       movementType: "transfer_out",
// //       sourceType: "transfer",
// //       performedBy: creator.userId,
// //       note: note || "Transfer to petty cash",
// //     });
// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account: "petty",
// //       amount,
// //       movementType: "transfer_in",
// //       sourceType: "transfer",
// //       performedBy: creator.userId,
// //       note: note || "Transfer from main cash",
// //       allowNegative: true,
// //     });
// //     return this.getBalances(creator, locationId);
// //   }

// //   async manualAdjustment(
// //     creator: CreatorContext,
// //     locationId: string,
// //     account: Account,
// //     amount: number,
// //     reason: string,
// //   ) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only a super admin can make a manual cash adjustment",
// //       );
// //     }
// //     if (!reason || reason.trim().length < 5) {
// //       throw new BadRequestError(
// //         "A genuine reason (5+ characters) is required for a manual adjustment",
// //       );
// //     }
// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account,
// //       amount,
// //       movementType: "manual_adjustment",
// //       sourceType: "manual",
// //       performedBy: creator.userId,
// //       note: reason,
// //       allowNegative: true,
// //     });
// //     return this.getBalances(creator, locationId);
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Daily open/close/reconcile
// //   // ══════════════════════════════════════════════════════════════

// //   // FIXED - genuinely IST-aware "today" now (istTodayISO()), fixing
// //   // both the page-load-right-after-midnight record-creation issue
// //   // AND genuinely deriving the TRUE opening balance (current live
// //   // balance minus everything that has genuinely happened today per
// //   // the immutable ledger) instead of blindly snapshotting whatever
// //   // the live balance happens to be at whatever moment this first
// //   // runs that day.
// //   async getOrOpenToday(creator: CreatorContext, locationId: string) {
// //     this.assertCanAccess(creator, locationId);
// //     const today = istTodayISO();

// //     let day = await CashDrawerDay.findOne({
// //       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
// //     });
// //     if (day) return day;

// //     const balances = await this.getBalances(creator, locationId);
// //     if (!balances.initialized) {
// //       throw new BadRequestError(
// //         "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
// //       );
// //     }

// //     const todaysEntries = await CashDrawerLedger.findAll({
// //       where: { tenantId: creator.tenantId, locationId, entryDate: today },
// //     });
// //     const todaysNet = (account: Account) =>
// //       todaysEntries
// //         .filter((e) => e.account === account)
// //         .reduce((s, e) => s + parseFloat(e.amount), 0);

// //     const trueOpeningMain = Number(
// //       (balances.main - todaysNet("main")).toFixed(2),
// //     );
// //     const trueOpeningPetty = Number(
// //       (balances.petty - todaysNet("petty")).toFixed(2),
// //     );

// //     day = await CashDrawerDay.create({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       drawerDate: today,
// //       openingMain: trueOpeningMain.toFixed(2),
// //       openingPetty: trueOpeningPetty.toFixed(2),
// //     } as any);
// //     return day;
// //   }

// //   async closeDay(
// //     creator: CreatorContext,
// //     locationId: string,
// //     countedMain: number,
// //     countedPetty: number,
// //     varianceNote?: string,
// //   ) {
// //     this.assertCanAccess(creator, locationId);
// //     const day = await this.getOrOpenToday(creator, locationId);
// //     if (day.status === "closed") {
// //       throw new BadRequestError("Today's drawer is already closed");
// //     }

// //     const balances = await this.getBalances(creator, locationId);
// //     const varianceMain = Number((countedMain - balances.main).toFixed(2));
// //     const variancePetty = Number((countedPetty - balances.petty).toFixed(2));
// //     const hasVariance =
// //       Math.abs(varianceMain) >= 0.01 || Math.abs(variancePetty) >= 0.01;

// //     if (hasVariance && (!varianceNote || varianceNote.trim().length < 5)) {
// //       throw new BadRequestError(
// //         `There's a variance (Main: ₹${varianceMain}, Petty: ₹${variancePetty}) - a note explaining it is required before closing.`,
// //       );
// //     }

// //     await day.update({
// //       status: "closed",
// //       systemClosingMain: balances.main.toFixed(2),
// //       systemClosingPetty: balances.petty.toFixed(2),
// //       countedMain: countedMain.toFixed(2),
// //       countedPetty: countedPetty.toFixed(2),
// //       varianceMain: varianceMain.toFixed(2),
// //       variancePetty: variancePetty.toFixed(2),
// //       varianceNote: varianceNote || null,
// //       closedBy: creator.userId,
// //       closedAt: new Date(),
// //     });

// //     return day;
// //   }

// //   // Unlocks today's drawer if it was closed by mistake or genuinely
// //   // too early. Super-admin only, real reason mandatory - reopening is
// //   // a meaningful audit event in its own right, exactly like closing
// //   // is. FIXED - genuinely IST-aware "today" here too.
// //   async reopenDay(creator: CreatorContext, locationId: string, reason: string) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError("Only a super admin can reopen a closed drawer");
// //     }
// //     if (!reason || reason.trim().length < 5) {
// //       throw new BadRequestError(
// //         "A genuine reason (5+ characters) is required to reopen a closed day",
// //       );
// //     }
// //     this.assertCanAccess(creator, locationId);
// //     const today = istTodayISO();

// //     const day = await CashDrawerDay.findOne({
// //       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
// //     });
// //     if (!day) {
// //       throw new BadRequestError("No drawer record exists for today to reopen");
// //     }
// //     if (day.status !== "closed") {
// //       throw new BadRequestError("Today's drawer isn't closed");
// //     }

// //     await day.update({
// //       status: "open",
// //       reopenedBy: creator.userId,
// //       reopenedAt: new Date(),
// //       reopenReason: reason.trim(),
// //     });
// //     return day;
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Super-admin correction tool for a day's opening balance.
// //   // Genuinely TWO modes:
// //   //   - Auto (default): recalculates from the immutable ledger - the
// //   //     same provably-correct logic getOrOpenToday() now uses, for
// //   //     fixing a CashDrawerDay record created BEFORE that fix
// //   //     shipped.
// //   //   - Manual: when manualOpeningMain/manualOpeningPetty are BOTH
// //   //     provided, those exact numbers are used instead - genuinely an
// //   //     escape hatch for the rare case the ledger itself is missing
// //   //     something (a movement that predates when tracking started)
// //   //     and the auto-derived number still doesn't match physical
// //   //     reality.
// //   // Only works on an OPEN day - a closed day's numbers are a
// //   // finalized audit record, so this stays blocked until reopenDay()
// //   // is used first.
// //   // ══════════════════════════════════════════════════════════════
// //   async recalculateDayOpening(
// //     creator: CreatorContext,
// //     locationId: string,
// //     date: string,
// //     manualOpeningMain?: number,
// //     manualOpeningPetty?: number,
// //   ) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only a super admin can correct a day's opening balance",
// //       );
// //     }
// //     this.assertCanAccess(creator, locationId);

// //     const day = await CashDrawerDay.findOne({
// //       where: { tenantId: creator.tenantId, locationId, drawerDate: date },
// //     });
// //     if (!day) {
// //       throw new BadRequestError(
// //         `No drawer record exists for ${date} to correct`,
// //       );
// //     }
// //     if (day.status === "closed") {
// //       throw new BadRequestError(
// //         `${date} is closed - reopen it first before correcting its opening balance`,
// //       );
// //     }

// //     const isManual =
// //       manualOpeningMain !== undefined && manualOpeningPetty !== undefined;

// //     if (isManual) {
// //       if (manualOpeningMain! < 0 || manualOpeningPetty! < 0) {
// //         throw new BadRequestError("Opening amounts can't be negative");
// //       }
// //     }

// //     let correctedOpeningMain: number;
// //     let correctedOpeningPetty: number;

// //     if (isManual) {
// //       correctedOpeningMain = Number(manualOpeningMain!.toFixed(2));
// //       correctedOpeningPetty = Number(manualOpeningPetty!.toFixed(2));
// //     } else {
// //       // Genuinely the same auto-derivation getOrOpenToday() uses:
// //       // true opening = current live balance minus everything that's
// //       // genuinely happened on this date per the ledger.
// //       const balances = await this.getBalances(creator, locationId);
// //       const daysEntries = await CashDrawerLedger.findAll({
// //         where: { tenantId: creator.tenantId, locationId, entryDate: date },
// //       });
// //       const netOf = (account: Account) =>
// //         daysEntries
// //           .filter((e) => e.account === account)
// //           .reduce((s, e) => s + parseFloat(e.amount), 0);

// //       correctedOpeningMain = Number((balances.main - netOf("main")).toFixed(2));
// //       correctedOpeningPetty = Number(
// //         (balances.petty - netOf("petty")).toFixed(2),
// //       );
// //     }

// //     const before = {
// //       openingMain: Number(day.openingMain),
// //       openingPetty: Number(day.openingPetty),
// //     };

// //     await day.update({
// //       openingMain: correctedOpeningMain.toFixed(2),
// //       openingPetty: correctedOpeningPetty.toFixed(2),
// //     });

// //     return {
// //       date,
// //       before,
// //       after: {
// //         openingMain: correctedOpeningMain,
// //         openingPetty: correctedOpeningPetty,
// //       },
// //       isManual,
// //       corrected: true,
// //     };
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Reports / listing
// //   // ══════════════════════════════════════════════════════════════

// //   // FIXED - genuinely IST-aware default date range now, so "today"
// //   // in the ledger filters always matches the day the backend
// //   // genuinely considers "today" everywhere else (the "Today" preset
// //   // on the Cash Drawer page relies on this).
// //   async listLedger(
// //     creator: CreatorContext,
// //     filters: {
// //       locationId?: string;
// //       account?: Account;
// //       movementType?: CashMovementType;
// //       startDate?: string;
// //       endDate?: string;
// //       page?: number;
// //       pageSize?: number;
// //       // NEW - purely a read-side filter on top of the existing ledger
// //       // query. "gst"/"non_gst" only ever matches sourceType==="expense"
// //       // rows whose Expense is tagged that way; "no_bill" matches
// //       // expense rows with no receipt photo at all (checks receiptUrl,
// //       // not billType - same "don't miscount an untagged-but-real
// //       // receipt as no bill" rule as expenseReport.service.ts).
// //       billType?: "gst" | "non_gst" | "no_bill";
// //     },
// //   ) {
// //     const where: any = { tenantId: creator.tenantId };

// //     if (creator.role !== "tenant_super_admin") {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     } else if (filters.locationId) {
// //       where.locationId = filters.locationId;
// //     }

// //     if (filters.account) where.account = filters.account;
// //     if (filters.movementType) where.movementType = filters.movementType;

// //     // NEW - billType lives on the Expense row, not the ledger row
// //     // itself (sourceId is how a ledger row points back at its
// //     // Expense), so this is resolved as a separate, read-only lookup:
// //     // find which Expense rows qualify, then restrict the ledger query
// //     // to entries sourced from those expenses. Every other movement
// //     // type (cash sales, transfers, etc.) is correctly excluded
// //     // entirely whenever this filter is active - that's intended, since
// //     // those have no bill concept.
// //     if (
// //       filters.billType === "gst" ||
// //       filters.billType === "non_gst" ||
// //       filters.billType === "no_bill"
// //     ) {
// //       const expenseWhere: any = { tenantId: creator.tenantId };
// //       if (filters.billType === "no_bill") {
// //         expenseWhere.receiptUrl = null;
// //       } else {
// //         expenseWhere.billType = filters.billType;
// //       }
// //       const matchingExpenses = await Expense.findAll({
// //         where: expenseWhere,
// //         attributes: ["id"],
// //       });
// //       const matchingIds = matchingExpenses.map((e) => e.id);
// //       where.sourceType = "expense";
// //       if (matchingIds.length === 0) {
// //         // No expense qualifies at all - force a guaranteed-empty
// //         // result the same safe way the rest of this codebase does,
// //         // rather than relying on how the DB driver handles `IN ()`.
// //         where.id = null;
// //       } else {
// //         where.sourceId = { [Op.in]: matchingIds };
// //       }
// //     }

// //     const todayIso = istTodayISO();
// //     const defaultStart = `${todayIso.slice(0, 7)}-01`;
// //     where.entryDate = {
// //       [Op.between]: [
// //         filters.startDate || defaultStart,
// //         filters.endDate || todayIso,
// //       ],
// //     };

// //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// //     const pageSize =
// //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// //     const { rows, count } = await CashDrawerLedger.findAndCountAll({
// //       where,
// //       include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });

// //     // NEW - every expense-sourced ledger row already carries the
// //     // originating expense's id in sourceId (sourceType "expense") -
// //     // this batch-fetches just that expense's receiptUrl so the ledger
// //     // table/PDF can show a "view bill" link. Purely a read-side
// //     // enrichment on the way out; does not change what's stored in the
// //     // ledger or how a row got created.
// //     const expenseIds = [
// //       ...new Set(
// //         rows
// //           .filter((r) => r.sourceType === "expense" && r.sourceId)
// //           .map((r) => r.sourceId as string),
// //       ),
// //     ];
// //     const receiptByExpenseId = new Map<string, string | null>();
// //     // NEW - same batched lookup, now also carries billType so the
// //     // ledger table/PDF can show and filter by it; the existing
// //     // receiptUrl path above is untouched.
// //     const billTypeByExpenseId = new Map<string, "gst" | "non_gst" | null>();
// //     if (expenseIds.length) {
// //       const expenses = await Expense.findAll({
// //         where: { id: expenseIds },
// //         attributes: ["id", "receiptUrl", "billType"],
// //       });
// //       for (const exp of expenses) {
// //         receiptByExpenseId.set(exp.id, exp.receiptUrl);
// //         billTypeByExpenseId.set(exp.id, exp.billType);
// //       }
// //     }
// //     const entries = rows.map((r) => ({
// //       ...r.toJSON(),
// //       receiptUrl:
// //         r.sourceType === "expense"
// //           ? (receiptByExpenseId.get(r.sourceId ?? "") ?? null)
// //           : null,
// //       // NEW
// //       billType:
// //         r.sourceType === "expense"
// //           ? (billTypeByExpenseId.get(r.sourceId ?? "") ?? null)
// //           : null,
// //     }));

// //     return {
// //       entries,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // Trusts the frozen closeDay() snapshot only when the day is
// //   // GENUINELY closed right now - otherwise reads the live balance,
// //   // the exact same authoritative source getBalances() reads from, so
// //   // this can never disagree with the live page. Also returns
// //   // expenseEntries, an itemized list of today's expenses, for the
// //   // Cash Drawer report PDF/email.
// //   async getDailySummary(tenantId: string, locationId: string, date: string) {
// //     const entries = await CashDrawerLedger.findAll({
// //       where: { tenantId, locationId, entryDate: date },
// //       include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
// //       order: [["createdAt", "ASC"]],
// //     });

// //     const sumOf = (type: CashMovementType, account: Account) =>
// //       entries
// //         .filter((e) => e.movementType === type && e.account === account)
// //         .reduce((s, e) => s + parseFloat(e.amount), 0);

// //     const day = await CashDrawerDay.findOne({
// //       where: { tenantId, locationId, drawerDate: date },
// //     });

// //     const isClosed = day?.status === "closed";

// //     let closingMain: number | null = null;
// //     let closingPetty: number | null = null;

// //     if (
// //       isClosed &&
// //       day?.systemClosingMain != null &&
// //       day?.systemClosingPetty != null
// //     ) {
// //       closingMain = Number(day.systemClosingMain);
// //       closingPetty = Number(day.systemClosingPetty);
// //     } else {
// //       const liveBalances = await CashDrawerBalance.findAll({
// //         where: { tenantId, locationId },
// //       });
// //       const main = liveBalances.find((b) => b.account === "main");
// //       const petty = liveBalances.find((b) => b.account === "petty");
// //       closingMain = main ? Number(main.currentBalance) : null;
// //       closingPetty = petty ? Number(petty.currentBalance) : null;
// //     }

// //     const expenseLedgerRows = entries.filter(
// //       (e) => e.movementType === "expense",
// //     );

// //     // NEW - same receiptUrl lookup as listLedger() above, scoped to
// //     // just today's expense-sourced rows, so the "Today's Expenses"
// //     // table in the Cash Drawer PDF/email can carry a "view bill" link
// //     // too. Read-only; no movement/balance logic touched.
// //     const todayExpenseIds = [
// //       ...new Set(
// //         expenseLedgerRows
// //           .filter((e) => e.sourceType === "expense" && e.sourceId)
// //           .map((e) => e.sourceId as string),
// //       ),
// //     ];
// //     const todayReceiptByExpenseId = new Map<string, string | null>();
// //     // NEW - same extension as listLedger() above, so the "Today's
// //     // Expenses" table in the Cash Drawer PDF/email can also show a
// //     // GST/Non-GST tag, not just the bill link.
// //     const todayBillTypeByExpenseId = new Map<
// //       string,
// //       "gst" | "non_gst" | null
// //     >();
// //     if (todayExpenseIds.length) {
// //       const todayExpenses = await Expense.findAll({
// //         where: { id: todayExpenseIds },
// //         attributes: ["id", "receiptUrl", "billType"],
// //       });
// //       for (const exp of todayExpenses) {
// //         todayReceiptByExpenseId.set(exp.id, exp.receiptUrl);
// //         todayBillTypeByExpenseId.set(exp.id, exp.billType);
// //       }
// //     }

// //     const expenseEntries = expenseLedgerRows.map((e) => ({
// //       time: e.createdAt,
// //       account: e.account as Account,
// //       amount: Math.abs(parseFloat(e.amount)),
// //       note: e.note || "Expense",
// //       performedByName: (e as any).performer?.name ?? "—",
// //       receiptUrl:
// //         e.sourceType === "expense"
// //           ? (todayReceiptByExpenseId.get(e.sourceId ?? "") ?? null)
// //           : null,
// //       // NEW
// //       billType:
// //         e.sourceType === "expense"
// //           ? (todayBillTypeByExpenseId.get(e.sourceId ?? "") ?? null)
// //           : null,
// //     }));

// //     // NEW (Phase E) - "Cash Sales" used to be one lump number, with no
// //     // way to tell a manager (or a super admin reading the PDF/email)
// //     // whether today's cash came mostly from card recharges, direct
// //     // sales, or party/booking payments - all three now feed the same
// //     // drawer (Phase B), so breaking it down by sourceType is genuinely
// //     // new information, not just restating the total. Reuses the exact
// //     // same movementType pair (cash_sale + its reversal) the total
// //     // itself is built from, just grouped one level finer - so the
// //     // three source amounts always sum to EXACTLY cashSalesTotal,
// //     // never a rounding-prone separate computation.
// //     const cashSaleEntries = entries.filter(
// //       (e) =>
// //         e.account === "main" &&
// //         (e.movementType === "cash_sale" ||
// //           e.movementType === "cash_sale_reversal"),
// //     );
// //     const sourceLabel: Record<string, string> = {
// //       wallet_transaction: "Card Recharges & Reissues",
// //       direct_sale: "Direct Sales",
// //       booking_payment: "Party / Booking Payments",
// //     };
// //     const bySourceMap = new Map<string, number>();
// //     for (const e of cashSaleEntries) {
// //       const key = e.sourceType;
// //       bySourceMap.set(key, (bySourceMap.get(key) ?? 0) + parseFloat(e.amount));
// //     }
// //     const cashSalesBySource = [...bySourceMap.entries()]
// //       .map(([sourceType, amount]) => ({
// //         sourceType,
// //         label: sourceLabel[sourceType] ?? sourceType,
// //         amount,
// //       }))
// //       .filter((s) => Math.abs(s.amount) > 0.004)
// //       .sort((a, b) => b.amount - a.amount);

// //     return {
// //       date,
// //       openingMain: day ? Number(day.openingMain) : null,
// //       openingPetty: day ? Number(day.openingPetty) : null,
// //       cashSalesTotal:
// //         sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
// //       cashSalesBySource,
// //       expensesFromMain: Math.abs(
// //         sumOf("expense", "main") + sumOf("expense_reversal", "main"),
// //       ),
// //       expensesFromPetty: Math.abs(
// //         sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
// //       ),
// //       transferredToPetty: sumOf("transfer_in", "petty"),
// //       // Cash moved between branches (store-to-store handover). Sent = left this
// //       // branch, Received = arrived here, Returned = a cancelled handover coming back.
// //       handoverSent: Math.abs(sumOf("handover_out", "main")),
// //       handoverReceived: sumOf("handover_in", "main"),
// //       handoverReturned: sumOf("handover_cancel", "main"),
// //       expenseEntries,
// //       closingMain,
// //       closingPetty,
// //       isClosed,
// //       varianceMain:
// //         isClosed && day?.varianceMain != null ? Number(day.varianceMain) : null,
// //       variancePetty:
// //         isClosed && day?.variancePetty != null
// //           ? Number(day.variancePetty)
// //           : null,
// //     };
// //   }

// //   // FIXED - genuinely IST-aware default range here too.
// //   async getRangeReport(
// //     creator: CreatorContext,
// //     filters: { locationId?: string; startDate?: string; endDate?: string },
// //   ) {
// //     if (
// //       filters.locationId &&
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(filters.locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You don't have access to this branch's cash drawer",
// //       );
// //     }

// //     const where: any = { tenantId: creator.tenantId };
// //     if (creator.role !== "tenant_super_admin") {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     } else if (filters.locationId) {
// //       where.locationId = filters.locationId;
// //     }

// //     const todayIso = istTodayISO();
// //     const defaultStart = `${todayIso.slice(0, 7)}-01`;
// //     const startDate = filters.startDate || defaultStart;
// //     const endDate = filters.endDate || todayIso;
// //     where.entryDate = { [Op.between]: [startDate, endDate] };

// //     const entries = await CashDrawerLedger.findAll({ where });

// //     const sumOf = (type: CashMovementType, account: Account) =>
// //       entries
// //         .filter((e) => e.movementType === type && e.account === account)
// //         .reduce((s, e) => s + parseFloat(e.amount), 0);

// //     const dayWhere: any = {
// //       tenantId: creator.tenantId,
// //       drawerDate: { [Op.between]: [startDate, endDate] },
// //     };
// //     if (where.locationId) dayWhere.locationId = where.locationId;

// //     const days = await CashDrawerDay.findAll({
// //       where: dayWhere,
// //       include: [
// //         { model: User, as: "closer", attributes: ["id", "name"] },
// //         { model: User, as: "reopener", attributes: ["id", "name"] },
// //       ],
// //       order: [["drawerDate", "ASC"]],
// //     });

// //     return {
// //       startDate,
// //       endDate,
// //       summary: {
// //         totalCashSales:
// //           sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
// //         totalExpensesFromMain: Math.abs(
// //           sumOf("expense", "main") + sumOf("expense_reversal", "main"),
// //         ),
// //         totalExpensesFromPetty: Math.abs(
// //           sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
// //         ),
// //         totalTransferredToPetty: sumOf("transfer_in", "petty"),
// //         totalHandoverSent: Math.abs(sumOf("handover_out", "main")),
// //         totalHandoverReceived: sumOf("handover_in", "main"),
// //         totalHandoverReturned: sumOf("handover_cancel", "main"),
// //         totalManualAdjustments:
// //           sumOf("manual_adjustment", "main") +
// //           sumOf("manual_adjustment", "petty"),
// //         daysWithVariance: days.filter(
// //           (d) =>
// //             (d.varianceMain != null &&
// //               Math.abs(Number(d.varianceMain)) >= 0.01) ||
// //             (d.variancePetty != null &&
// //               Math.abs(Number(d.variancePetty)) >= 0.01),
// //         ).length,
// //         // The direct count of "manager didn't check" days, so it
// //         // surfaces at a glance instead of requiring a row-by-row scan
// //         // of dailyBreakdown below.
// //         daysNotClosed: days.filter((d) => d.status !== "closed").length,
// //       },
// //       dailyBreakdown: days.map((d) => ({
// //         date: d.drawerDate,
// //         openingMain: Number(d.openingMain),
// //         openingPetty: Number(d.openingPetty),
// //         closingMain:
// //           d.systemClosingMain != null ? Number(d.systemClosingMain) : null,
// //         closingPetty:
// //           d.systemClosingPetty != null ? Number(d.systemClosingPetty) : null,
// //         countedMain: d.countedMain != null ? Number(d.countedMain) : null,
// //         countedPetty: d.countedPetty != null ? Number(d.countedPetty) : null,
// //         varianceMain: d.varianceMain != null ? Number(d.varianceMain) : null,
// //         variancePetty: d.variancePetty != null ? Number(d.variancePetty) : null,
// //         varianceNote: d.varianceNote,
// //         status: d.status,
// //         closedByName: (d as any).closer?.name ?? null,
// //         closedAt: d.closedAt,
// //         reopenedByName: (d as any).reopener?.name ?? null,
// //         reopenedAt: d.reopenedAt,
// //         reopenReason: d.reopenReason,
// //       })),
// //     };
// //   }
// // }

// // export default new CashDrawerService();

// // import { Op, Transaction } from "sequelize";
// // import sequelize from "../db/models/sequelize";
// // import CashDrawerBalance from "../db/models/cashDrawerBalance";
// // import CashDrawerLedger, {
// //   CashMovementType,
// // } from "../db/models/cashDrawerLedger";
// // import CashDrawerDay from "../db/models/cashDrawerDay";
// // import User from "../db/models/user";
// // import PaymentSplit from "../db/models/paymentSplit";
// // // NEW - read-only lookup only (never written to from this file). Used
// // // solely to attach the originating expense's receiptUrl onto
// // // expense-sourced ledger rows in listLedger()/getDailySummary() below,
// // // so the Cash Drawer page/PDF can show a "view bill" link. Does NOT
// // // touch applyCashMovement/reverseMovementsForSource or any other
// // // cash-movement write path.
// // import Expense from "../db/models/expense";
// // import { istTodayISO } from "../utils/date.util";
// // import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";

// // type Account = "main" | "petty";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // interface ApplyMovementParams {
// //   tenantId: string;
// //   locationId: string;
// //   account: Account;
// //   amount: number; // signed - positive=inflow, negative=outflow
// //   movementType: CashMovementType;
// //   // NEW (Phase B) - "direct_sale" and "booking_payment" join the
// //   // existing five origins a cash movement can come from.
// //   sourceType:
// //     | "wallet_transaction"
// //     | "expense"
// //     | "transfer"
// //     | "manual"
// //     | "opening"
// //     | "direct_sale"
// //     | "booking_payment"
// //     | "handover";
// //   sourceId?: string | null;
// //   performedBy?: string | null;
// //   note?: string | null;
// //   entryDate?: string; // defaults to today (IST)
// //   allowNegative?: boolean;
// // }

// // // FIXED - the actual root cause behind Oct 4's post-midnight cash
// // // movements silently landing in the "2026-10-03" bucket. new
// // // Date().toISOString().slice(0, 10) genuinely computes today's date
// // // in the SERVER's UTC clock, not IST - so between midnight and
// // // 5:30am IST, every "today" computed this way was still YESTERDAY's
// // // date.
// // // FIXED (Phase D1) - istTodayISO used to be defined locally, right
// // // here - now the shared src/utils/date.util.ts (imported above), the
// // // same one eod.service.ts and every other file fixed in this pass
// // // now uses too.

// // // The actual fix for the "No connection to the server" incident.
// // // Serializes cash movements per (tenant, location, account) in this
// // // process's own memory. Several near-simultaneous cash recharges at
// // // one branch were each opening their own DB transaction and piling
// // // up waiting on the SAME row's lock (cash_drawer_balances has exactly
// // // one row per branch+account) - many connections all "open but
// // // blocked waiting for a lock" put the same pressure on the DB server
// // // as a too-small pool, regardless of what pool.max is actually
// // // configured to. Now only one DB transaction for a given balance row
// // // is ever in flight from this process; everything else queues
// // // cheaply in memory instead of holding a DB connection hostage.
// // //
// // // Note: this protects a single running server instance. If this app
// // // is ever scaled to multiple instances/replicas, the DB-level row
// // // lock inside applyCashMovementLocked() remains the correctness
// // // guarantee across instances - this queue is a performance layer on
// // // top of it, not a replacement for it.
// // const movementQueues = new Map<string, Promise<unknown>>();

// // function serializeMovement<T>(key: string, fn: () => Promise<T>): Promise<T> {
// //   const previous = movementQueues.get(key) ?? Promise.resolve();
// //   const run = previous.then(fn, fn); // run fn regardless of the previous call's outcome
// //   // Store a version that never rejects, so one failed movement never
// //   // poisons the queue for the NEXT caller on the same key.
// //   movementQueues.set(
// //     key,
// //     run.catch(() => undefined),
// //   );
// //   return run;
// // }

// // class CashDrawerService {
// //   // ══════════════════════════════════════════════════════════════
// //   // THE SINGLE CHOKE POINT. Every cash movement in the ENTIRE app -
// //   // cash sales, expenses, transfers, manual adjustments, opening
// //   // seeds - goes through this one function. No other code anywhere
// //   // is allowed to touch cash_drawer_balances directly.
// //   // ══════════════════════════════════════════════════════════════
// //   async applyCashMovement(
// //     params: ApplyMovementParams,
// //   ): Promise<CashDrawerLedger> {
// //     const key = `${params.tenantId}:${params.locationId}:${params.account}`;
// //     return serializeMovement(key, () => this.applyCashMovementLocked(params));
// //   }

// //   private async applyCashMovementLocked(
// //     params: ApplyMovementParams,
// //   ): Promise<CashDrawerLedger> {
// //     // FIXED - genuinely IST-aware now, not server-UTC.
// //     const entryDate = params.entryDate ?? istTodayISO();

// //     // Quick unlocked pre-check, outside the transaction - keeps the
// //     // actual lock-holding transaction below as short as possible.
// //     const dayCheck = await CashDrawerDay.findOne({
// //       where: {
// //         tenantId: params.tenantId,
// //         locationId: params.locationId,
// //         drawerDate: entryDate,
// //       },
// //     });
// //     if (dayCheck && dayCheck.status === "closed") {
// //       throw new BadRequestError(
// //         `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
// //       );
// //     }

// //     return sequelize.transaction((t: Transaction) =>
// //       this.postMovement(params, t, entryDate),
// //     );
// //   }

// //   // Same as applyCashMovement, but runs INSIDE a transaction the caller already
// //   // opened - so a business row (e.g. a cash handover) and its ledger entry
// //   // commit or roll back together. Used by the cash-handover flow only; the
// //   // normal movement path above is unchanged. The DB row lock (FOR UPDATE) is
// //   // what keeps concurrent movements safe, so the in-process queue is not needed.
// //   async applyCashMovementInTx(
// //     params: ApplyMovementParams,
// //     t: Transaction,
// //   ): Promise<CashDrawerLedger> {
// //     const entryDate = params.entryDate ?? istTodayISO();
// //     const dayCheck = await CashDrawerDay.findOne({
// //       where: {
// //         tenantId: params.tenantId,
// //         locationId: params.locationId,
// //         drawerDate: entryDate,
// //       },
// //       transaction: t,
// //     });
// //     if (dayCheck && dayCheck.status === "closed") {
// //       throw new BadRequestError(
// //         `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
// //       );
// //     }
// //     return this.postMovement(params, t, entryDate);
// //   }

// //   private async postMovement(
// //     params: ApplyMovementParams,
// //     t: Transaction,
// //     entryDate: string,
// //   ): Promise<CashDrawerLedger> {
// //     // Row-lock the balance record - this is what makes two
// //     // simultaneous expenses/transfers safe. FOR UPDATE blocks any
// //     // other transaction from reading this same row until this one
// //     // commits or rolls back. Now serialized in-process too (above),
// //     // so this lock is genuinely rarely contended in practice.
// //     let balanceRow = await CashDrawerBalance.findOne({
// //       where: {
// //         tenantId: params.tenantId,
// //         locationId: params.locationId,
// //         account: params.account,
// //       },
// //       transaction: t,
// //       lock: t.LOCK.UPDATE,
// //     });

// //     if (!balanceRow) {
// //       // First-ever movement for this branch+account - genuinely
// //       // only legitimate for an "opening" seed.
// //       if (params.sourceType !== "opening") {
// //         throw new BadRequestError(
// //           "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
// //         );
// //       }
// //       balanceRow = await CashDrawerBalance.create(
// //         {
// //           tenantId: params.tenantId,
// //           locationId: params.locationId,
// //           account: params.account,
// //           currentBalance: "0.00",
// //         } as any,
// //         { transaction: t },
// //       );
// //     }

// //     const currentBalance = parseFloat(balanceRow.currentBalance);
// //     const newBalance = Number((currentBalance + params.amount).toFixed(2));

// //     if (newBalance < 0 && !params.allowNegative) {
// //       throw new BadRequestError(
// //         `This would take the ${params.account === "main" ? "main cash" : "petty cash"} balance negative (currently ₹${currentBalance.toFixed(2)}, this would deduct ₹${Math.abs(params.amount).toFixed(2)}). Not allowed.`,
// //       );
// //     }

// //     await balanceRow.update(
// //       { currentBalance: newBalance.toFixed(2) },
// //       { transaction: t },
// //     );

// //     return CashDrawerLedger.create(
// //       {
// //         tenantId: params.tenantId,
// //         locationId: params.locationId,
// //         entryDate,
// //         account: params.account,
// //         movementType: params.movementType,
// //         amount: params.amount.toFixed(2),
// //         balanceAfter: newBalance.toFixed(2),
// //         sourceType: params.sourceType,
// //         sourceId: params.sourceId ?? null,
// //         performedBy: params.performedBy ?? null,
// //         note: params.note ?? null,
// //       } as any,
// //       { transaction: t },
// //     );
// //   }

// //   // Reverses every still-active ledger entry tied to a given source
// //   // (an expense being edited/deleted, a wallet transaction being
// //   // reversed, a booking payment's tender corrected away from cash)
// //   // by inserting offsetting entries - never touches the original
// //   // rows.
// //   // FIXED (Phase B) - sourceType's union grew to include
// //   // "direct_sale" and "booking_payment" (see below), but the
// //   // reversalType ternary here used to be `sourceType ===
// //   // "wallet_transaction" ? "cash_sale_reversal" : "expense_reversal"`
// //   // - meaning a direct-sale or booking-payment reversal would have
// //   // been mislabeled "expense_reversal" the moment either source type
// //   // started calling this function. Now only a genuine "expense"
// //   // reverses as "expense_reversal"; every sale-shaped origin
// //   // (wallet_transaction, direct_sale, booking_payment) reverses as
// //   // "cash_sale_reversal", which is what it actually is.
// //   async reverseMovementsForSource(
// //     sourceType:
// //       | "wallet_transaction"
// //       | "expense"
// //       | "direct_sale"
// //       | "booking_payment",
// //     sourceId: string,
// //     performedBy: string | null,
// //     note: string,
// //   ) {
// //     const entries = await CashDrawerLedger.findAll({
// //       where: { sourceType, sourceId },
// //     });
// //     const netByAccount: Record<string, number> = {};
// //     for (const e of entries) {
// //       netByAccount[e.account] =
// //         (netByAccount[e.account] || 0) + parseFloat(e.amount);
// //     }
// //     for (const [account, net] of Object.entries(netByAccount)) {
// //       if (Math.abs(net) < 0.005) continue;
// //       const sample = entries.find((e) => e.account === account)!;
// //       const reversalType: CashMovementType =
// //         sourceType === "expense" ? "expense_reversal" : "cash_sale_reversal";
// //       await this.applyCashMovement({
// //         tenantId: sample.tenantId,
// //         locationId: sample.locationId,
// //         account: account as Account,
// //         amount: -net,
// //         movementType: reversalType,
// //         sourceType,
// //         sourceId,
// //         performedBy,
// //         note,
// //         allowNegative: true,
// //       });
// //     }
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Called from WalletTransaction's Sequelize hooks (see
// //   // src/services/cashDrawerHooks.service.ts) - never called directly
// //   // by any controller.
// //   // ══════════════════════════════════════════════════════════════
// //   // FIXED (Phase B) - a split-payment (paymentMode "MIXED") sale used
// //   // to be silently skipped entirely (`tx.paymentMode !== "CASH"` was
// //   // true for "MIXED" too), so the cash PORTION of a split sale never
// //   // reached the drawer at all - confirmed by reading this check
// //   // directly before fixing it. Now reads the actual CASH-tender split
// //   // row(s) for this transaction and records exactly that amount, not
// //   // the sale's full value. A sale paid entirely by card/UPI (no splits
// //   // at all, paymentMode "CARD"/"UPI") still correctly records nothing,
// //   // same as before.
// //   async recordCashSaleFromTransaction(tx: {
// //     id: string;
// //     tenantId: string;
// //     locationId: string;
// //     type: string;
// //     paymentMode: string | null;
// //     finalAmount: string;
// //     isReversed: boolean;
// //     cashierId: string | null;
// //   }) {
// //     const isRevenueType = tx.type === "recharge" || tx.type === "reissue_fee";
// //     if (!isRevenueType || tx.isReversed) return;

// //     let cashAmount: number;
// //     let note: string;
// //     if (tx.paymentMode === "CASH") {
// //       cashAmount = Number(tx.finalAmount);
// //       note = `Cash ${tx.type}`;
// //     } else if (tx.paymentMode === "MIXED") {
// //       const cashSplits = await PaymentSplit.findAll({
// //         where: {
// //           transactionId: tx.id,
// //           sourceType: "wallet_transaction",
// //           paymentMode: "CASH",
// //         },
// //       });
// //       cashAmount = cashSplits.reduce((s, r) => s + Number(r.amount), 0);
// //       if (cashAmount <= 0) return; // split sale with no cash leg at all
// //       note = `Cash ${tx.type} (split payment)`;
// //     } else {
// //       return; // CARD / UPI / null - no cash involved
// //     }

// //     const already = await CashDrawerLedger.findOne({
// //       where: {
// //         sourceType: "wallet_transaction",
// //         sourceId: tx.id,
// //         movementType: "cash_sale",
// //       },
// //     });
// //     if (already) return;

// //     try {
// //       await this.applyCashMovement({
// //         tenantId: tx.tenantId,
// //         locationId: tx.locationId,
// //         account: "main",
// //         amount: cashAmount,
// //         movementType: "cash_sale",
// //         sourceType: "wallet_transaction",
// //         sourceId: tx.id,
// //         performedBy: tx.cashierId,
// //         note,
// //         allowNegative: true,
// //       });
// //     } catch (err) {
// //       console.error("[CashDrawer] Failed to record cash sale:", err);
// //     }
// //   }

// //   async reverseCashSaleForTransaction(
// //     transactionId: string,
// //     performedBy: string | null,
// //   ) {
// //     try {
// //       await this.reverseMovementsForSource(
// //         "wallet_transaction",
// //         transactionId,
// //         performedBy,
// //         "Transaction reversed",
// //       );
// //     } catch (err) {
// //       console.error("[CashDrawer] Failed to reverse cash sale:", err);
// //     }
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW (Phase B) - direct sales (a prize or inventory item sold for
// //   // cash instead of tickets) used to never reach the drawer at all;
// //   // there was no hook on DirectSale, period. Called from
// //   // src/services/cashDrawerHooks.service.ts, same afterCommit-deferred
// //   // pattern as recordCashSaleFromTransaction above. Same split-payment
// //   // handling too - a MIXED direct sale only records its CASH leg.
// //   // directSale.service.ts has no void/reversal path today (confirmed
// //   // directly - only createDirectSale and listDirectSales exist), so
// //   // there is deliberately no reverseCashForDirectSale companion yet;
// //   // add one together with that reversal feature when it exists.
// //   // ══════════════════════════════════════════════════════════════
// //   async recordCashForDirectSale(sale: {
// //     id: string;
// //     tenantId: string;
// //     locationId: string;
// //     paymentMode: string;
// //     totalAmount: string;
// //     cashierId: string | null;
// //   }) {
// //     let cashAmount: number;
// //     let note: string;
// //     if (sale.paymentMode === "CASH") {
// //       cashAmount = Number(sale.totalAmount);
// //       note = "Cash direct sale";
// //     } else if (sale.paymentMode === "MIXED") {
// //       const cashSplits = await PaymentSplit.findAll({
// //         where: {
// //           transactionId: sale.id,
// //           sourceType: "direct_sale",
// //           paymentMode: "CASH",
// //         },
// //       });
// //       cashAmount = cashSplits.reduce((s, r) => s + Number(r.amount), 0);
// //       if (cashAmount <= 0) return;
// //       note = "Cash direct sale (split payment)";
// //     } else {
// //       return;
// //     }

// //     const already = await CashDrawerLedger.findOne({
// //       where: {
// //         sourceType: "direct_sale",
// //         sourceId: sale.id,
// //         movementType: "cash_sale",
// //       },
// //     });
// //     if (already) return;

// //     try {
// //       await this.applyCashMovement({
// //         tenantId: sale.tenantId,
// //         locationId: sale.locationId,
// //         account: "main",
// //         amount: cashAmount,
// //         movementType: "cash_sale",
// //         sourceType: "direct_sale",
// //         sourceId: sale.id,
// //         performedBy: sale.cashierId,
// //         note,
// //         allowNegative: true,
// //       });
// //     } catch (err) {
// //       console.error("[CashDrawer] Failed to record direct sale cash:", err);
// //     }
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW (Phase B) - booking advance/payment collection (party
// //   // bookings) used to never reach the drawer at all either; no hook
// //   // existed on BookingPayment. Called from cashDrawerHooks.service.ts.
// //   // No split-payment concept exists for booking payments today (one
// //   // tender per BookingPayment row - 'cash' | 'card' | 'upi'), so this
// //   // is simpler than the two above: the full amount or nothing.
// //   // ══════════════════════════════════════════════════════════════
// //   async recordCashForBookingPayment(payment: {
// //     id: string;
// //     tenantId: string;
// //     locationId: string;
// //     tender: string;
// //     amount: string;
// //     recordedBy: string;
// //   }) {
// //     if (payment.tender !== "cash") return;

// //     const already = await CashDrawerLedger.findOne({
// //       where: {
// //         sourceType: "booking_payment",
// //         sourceId: payment.id,
// //         movementType: "cash_sale",
// //       },
// //     });
// //     if (already) return;

// //     try {
// //       await this.applyCashMovement({
// //         tenantId: payment.tenantId,
// //         locationId: payment.locationId,
// //         account: "main",
// //         amount: Number(payment.amount),
// //         movementType: "cash_sale",
// //         sourceType: "booking_payment",
// //         sourceId: payment.id,
// //         performedBy: payment.recordedBy,
// //         note: "Cash booking payment",
// //         allowNegative: true,
// //       });
// //     } catch (err) {
// //       console.error("[CashDrawer] Failed to record booking payment cash:", err);
// //     }
// //   }

// //   // NEW (Phase B) - mirrors WalletTransaction's payment-mode-edit
// //   // reconciliation (see cashDrawerHooks.service.ts's afterUpdate hook)
// //   // for booking.service.ts's editPaymentTender(): a mistaken tender
// //   // corrected after the fact (advance genuinely taken by UPI, typed
// //   // in as cash in the rush) now actually moves money in or out of the
// //   // drawer to match, instead of leaving a stale entry behind.
// //   async reconcileBookingPaymentTenderChange(payment: {
// //     id: string;
// //     tenantId: string;
// //     locationId: string;
// //     amount: string;
// //     previousTender: string | undefined;
// //     newTender: string;
// //     performedBy: string | null;
// //   }) {
// //     try {
// //       if (payment.previousTender === "cash" && payment.newTender !== "cash") {
// //         await this.reverseMovementsForSource(
// //           "booking_payment",
// //           payment.id,
// //           payment.performedBy,
// //           "Payment tender corrected",
// //         );
// //       } else if (
// //         payment.previousTender !== "cash" &&
// //         payment.newTender === "cash"
// //       ) {
// //         await this.applyCashMovement({
// //           tenantId: payment.tenantId,
// //           locationId: payment.locationId,
// //           account: "main",
// //           amount: Number(payment.amount),
// //           movementType: "cash_sale",
// //           sourceType: "booking_payment",
// //           sourceId: payment.id,
// //           performedBy: payment.performedBy,
// //           note: "Cash booking payment (tender corrected)",
// //           allowNegative: true,
// //         });
// //       }
// //     } catch (err) {
// //       console.error(
// //         "[CashDrawer] Failed to reconcile booking payment tender change:",
// //         err,
// //       );
// //     }
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Public API - called from cashDrawer.controller.ts
// //   // ══════════════════════════════════════════════════════════════

// //   private assertCanAccess(creator: CreatorContext, locationId: string) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You can only manage your own branch's cash drawer",
// //       );
// //     }
// //   }

// //   async getBalances(creator: CreatorContext, locationId: string) {
// //     this.assertCanAccess(creator, locationId);
// //     const rows = await CashDrawerBalance.findAll({
// //       where: { tenantId: creator.tenantId, locationId },
// //     });
// //     const main = rows.find((r) => r.account === "main");
// //     const petty = rows.find((r) => r.account === "petty");
// //     return {
// //       initialized: rows.length > 0,
// //       main: main ? Number(main.currentBalance) : 0,
// //       petty: petty ? Number(petty.currentBalance) : 0,
// //     };
// //   }

// //   async initializeDrawer(
// //     creator: CreatorContext,
// //     locationId: string,
// //     openingMain: number,
// //     openingPetty: number,
// //   ) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only a super admin can set up a branch's cash drawer",
// //       );
// //     }
// //     const existing = await CashDrawerBalance.findOne({
// //       where: { tenantId: creator.tenantId, locationId },
// //     });
// //     if (existing) {
// //       throw new BadRequestError(
// //         "This branch's cash drawer is already set up. Use an adjustment entry for corrections instead.",
// //       );
// //     }
// //     if (openingMain < 0 || openingPetty < 0) {
// //       throw new BadRequestError("Opening amounts can't be negative");
// //     }

// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account: "main",
// //       amount: openingMain,
// //       movementType: "opening_balance",
// //       sourceType: "opening",
// //       performedBy: creator.userId,
// //       note: "Initial drawer setup",
// //       allowNegative: true,
// //     });
// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account: "petty",
// //       amount: openingPetty,
// //       movementType: "opening_balance",
// //       sourceType: "opening",
// //       performedBy: creator.userId,
// //       note: "Initial drawer setup",
// //       allowNegative: true,
// //     });

// //     return this.getBalances(creator, locationId);
// //   }

// //   async transferToPetty(
// //     creator: CreatorContext,
// //     locationId: string,
// //     amount: number,
// //     note?: string,
// //   ) {
// //     this.assertCanAccess(creator, locationId);
// //     if (amount <= 0)
// //       throw new BadRequestError("Transfer amount must be positive");

// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account: "main",
// //       amount: -amount,
// //       movementType: "transfer_out",
// //       sourceType: "transfer",
// //       performedBy: creator.userId,
// //       note: note || "Transfer to petty cash",
// //     });
// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account: "petty",
// //       amount,
// //       movementType: "transfer_in",
// //       sourceType: "transfer",
// //       performedBy: creator.userId,
// //       note: note || "Transfer from main cash",
// //       allowNegative: true,
// //     });
// //     return this.getBalances(creator, locationId);
// //   }

// //   async manualAdjustment(
// //     creator: CreatorContext,
// //     locationId: string,
// //     account: Account,
// //     amount: number,
// //     reason: string,
// //   ) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only a super admin can make a manual cash adjustment",
// //       );
// //     }
// //     if (!reason || reason.trim().length < 5) {
// //       throw new BadRequestError(
// //         "A genuine reason (5+ characters) is required for a manual adjustment",
// //       );
// //     }
// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account,
// //       amount,
// //       movementType: "manual_adjustment",
// //       sourceType: "manual",
// //       performedBy: creator.userId,
// //       note: reason,
// //       allowNegative: true,
// //     });
// //     return this.getBalances(creator, locationId);
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Daily open/close/reconcile
// //   // ══════════════════════════════════════════════════════════════

// //   // FIXED - genuinely IST-aware "today" now (istTodayISO()), fixing
// //   // both the page-load-right-after-midnight record-creation issue
// //   // AND genuinely deriving the TRUE opening balance (current live
// //   // balance minus everything that has genuinely happened today per
// //   // the immutable ledger) instead of blindly snapshotting whatever
// //   // the live balance happens to be at whatever moment this first
// //   // runs that day.
// //   async getOrOpenToday(creator: CreatorContext, locationId: string) {
// //     this.assertCanAccess(creator, locationId);
// //     const today = istTodayISO();

// //     let day = await CashDrawerDay.findOne({
// //       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
// //     });
// //     if (day) return day;

// //     const balances = await this.getBalances(creator, locationId);
// //     if (!balances.initialized) {
// //       throw new BadRequestError(
// //         "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
// //       );
// //     }

// //     const todaysEntries = await CashDrawerLedger.findAll({
// //       where: { tenantId: creator.tenantId, locationId, entryDate: today },
// //     });
// //     const todaysNet = (account: Account) =>
// //       todaysEntries
// //         .filter((e) => e.account === account)
// //         .reduce((s, e) => s + parseFloat(e.amount), 0);

// //     const trueOpeningMain = Number(
// //       (balances.main - todaysNet("main")).toFixed(2),
// //     );
// //     const trueOpeningPetty = Number(
// //       (balances.petty - todaysNet("petty")).toFixed(2),
// //     );

// //     day = await CashDrawerDay.create({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       drawerDate: today,
// //       openingMain: trueOpeningMain.toFixed(2),
// //       openingPetty: trueOpeningPetty.toFixed(2),
// //     } as any);
// //     return day;
// //   }

// //   async closeDay(
// //     creator: CreatorContext,
// //     locationId: string,
// //     countedMain: number,
// //     countedPetty: number,
// //     varianceNote?: string,
// //   ) {
// //     this.assertCanAccess(creator, locationId);
// //     const day = await this.getOrOpenToday(creator, locationId);
// //     if (day.status === "closed") {
// //       throw new BadRequestError("Today's drawer is already closed");
// //     }

// //     const balances = await this.getBalances(creator, locationId);
// //     const varianceMain = Number((countedMain - balances.main).toFixed(2));
// //     const variancePetty = Number((countedPetty - balances.petty).toFixed(2));
// //     const hasVariance =
// //       Math.abs(varianceMain) >= 0.01 || Math.abs(variancePetty) >= 0.01;

// //     if (hasVariance && (!varianceNote || varianceNote.trim().length < 5)) {
// //       throw new BadRequestError(
// //         `There's a variance (Main: ₹${varianceMain}, Petty: ₹${variancePetty}) - a note explaining it is required before closing.`,
// //       );
// //     }

// //     await day.update({
// //       status: "closed",
// //       systemClosingMain: balances.main.toFixed(2),
// //       systemClosingPetty: balances.petty.toFixed(2),
// //       countedMain: countedMain.toFixed(2),
// //       countedPetty: countedPetty.toFixed(2),
// //       varianceMain: varianceMain.toFixed(2),
// //       variancePetty: variancePetty.toFixed(2),
// //       varianceNote: varianceNote || null,
// //       closedBy: creator.userId,
// //       closedAt: new Date(),
// //     });

// //     return day;
// //   }

// //   // Unlocks today's drawer if it was closed by mistake or genuinely
// //   // too early. Super-admin only, real reason mandatory - reopening is
// //   // a meaningful audit event in its own right, exactly like closing
// //   // is. FIXED - genuinely IST-aware "today" here too.
// //   async reopenDay(creator: CreatorContext, locationId: string, reason: string) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError("Only a super admin can reopen a closed drawer");
// //     }
// //     if (!reason || reason.trim().length < 5) {
// //       throw new BadRequestError(
// //         "A genuine reason (5+ characters) is required to reopen a closed day",
// //       );
// //     }
// //     this.assertCanAccess(creator, locationId);
// //     const today = istTodayISO();

// //     const day = await CashDrawerDay.findOne({
// //       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
// //     });
// //     if (!day) {
// //       throw new BadRequestError("No drawer record exists for today to reopen");
// //     }
// //     if (day.status !== "closed") {
// //       throw new BadRequestError("Today's drawer isn't closed");
// //     }

// //     await day.update({
// //       status: "open",
// //       reopenedBy: creator.userId,
// //       reopenedAt: new Date(),
// //       reopenReason: reason.trim(),
// //     });
// //     return day;
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Super-admin correction tool for a day's opening balance.
// //   // Genuinely TWO modes:
// //   //   - Auto (default): recalculates from the immutable ledger - the
// //   //     same provably-correct logic getOrOpenToday() now uses, for
// //   //     fixing a CashDrawerDay record created BEFORE that fix
// //   //     shipped.
// //   //   - Manual: when manualOpeningMain/manualOpeningPetty are BOTH
// //   //     provided, those exact numbers are used instead - genuinely an
// //   //     escape hatch for the rare case the ledger itself is missing
// //   //     something (a movement that predates when tracking started)
// //   //     and the auto-derived number still doesn't match physical
// //   //     reality.
// //   // Only works on an OPEN day - a closed day's numbers are a
// //   // finalized audit record, so this stays blocked until reopenDay()
// //   // is used first.
// //   // ══════════════════════════════════════════════════════════════
// //   async recalculateDayOpening(
// //     creator: CreatorContext,
// //     locationId: string,
// //     date: string,
// //     manualOpeningMain?: number,
// //     manualOpeningPetty?: number,
// //   ) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only a super admin can correct a day's opening balance",
// //       );
// //     }
// //     this.assertCanAccess(creator, locationId);

// //     const day = await CashDrawerDay.findOne({
// //       where: { tenantId: creator.tenantId, locationId, drawerDate: date },
// //     });
// //     if (!day) {
// //       throw new BadRequestError(
// //         `No drawer record exists for ${date} to correct`,
// //       );
// //     }
// //     if (day.status === "closed") {
// //       throw new BadRequestError(
// //         `${date} is closed - reopen it first before correcting its opening balance`,
// //       );
// //     }

// //     const isManual =
// //       manualOpeningMain !== undefined && manualOpeningPetty !== undefined;

// //     if (isManual) {
// //       if (manualOpeningMain! < 0 || manualOpeningPetty! < 0) {
// //         throw new BadRequestError("Opening amounts can't be negative");
// //       }
// //     }

// //     let correctedOpeningMain: number;
// //     let correctedOpeningPetty: number;

// //     if (isManual) {
// //       correctedOpeningMain = Number(manualOpeningMain!.toFixed(2));
// //       correctedOpeningPetty = Number(manualOpeningPetty!.toFixed(2));
// //     } else {
// //       // Genuinely the same auto-derivation getOrOpenToday() uses:
// //       // true opening = current live balance minus everything that's
// //       // genuinely happened on this date per the ledger.
// //       const balances = await this.getBalances(creator, locationId);
// //       const daysEntries = await CashDrawerLedger.findAll({
// //         where: { tenantId: creator.tenantId, locationId, entryDate: date },
// //       });
// //       const netOf = (account: Account) =>
// //         daysEntries
// //           .filter((e) => e.account === account)
// //           .reduce((s, e) => s + parseFloat(e.amount), 0);

// //       correctedOpeningMain = Number((balances.main - netOf("main")).toFixed(2));
// //       correctedOpeningPetty = Number(
// //         (balances.petty - netOf("petty")).toFixed(2),
// //       );
// //     }

// //     const before = {
// //       openingMain: Number(day.openingMain),
// //       openingPetty: Number(day.openingPetty),
// //     };

// //     await day.update({
// //       openingMain: correctedOpeningMain.toFixed(2),
// //       openingPetty: correctedOpeningPetty.toFixed(2),
// //     });

// //     return {
// //       date,
// //       before,
// //       after: {
// //         openingMain: correctedOpeningMain,
// //         openingPetty: correctedOpeningPetty,
// //       },
// //       isManual,
// //       corrected: true,
// //     };
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Reports / listing
// //   // ══════════════════════════════════════════════════════════════

// //   // FIXED - genuinely IST-aware default date range now, so "today"
// //   // in the ledger filters always matches the day the backend
// //   // genuinely considers "today" everywhere else (the "Today" preset
// //   // on the Cash Drawer page relies on this).
// //   async listLedger(
// //     creator: CreatorContext,
// //     filters: {
// //       locationId?: string;
// //       account?: Account;
// //       movementType?: CashMovementType;
// //       startDate?: string;
// //       endDate?: string;
// //       page?: number;
// //       pageSize?: number;
// //       // NEW - purely a read-side filter on top of the existing ledger
// //       // query. "gst"/"non_gst" only ever matches sourceType==="expense"
// //       // rows whose Expense is tagged that way; "no_bill" matches
// //       // expense rows with no receipt photo at all (checks receiptUrl,
// //       // not billType - same "don't miscount an untagged-but-real
// //       // receipt as no bill" rule as expenseReport.service.ts).
// //       billType?: "gst" | "non_gst" | "no_bill";
// //     },
// //   ) {
// //     const where: any = { tenantId: creator.tenantId };

// //     if (creator.role !== "tenant_super_admin") {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     } else if (filters.locationId) {
// //       where.locationId = filters.locationId;
// //     }

// //     if (filters.account) where.account = filters.account;
// //     if (filters.movementType) where.movementType = filters.movementType;

// //     // NEW - billType lives on the Expense row, not the ledger row
// //     // itself (sourceId is how a ledger row points back at its
// //     // Expense), so this is resolved as a separate, read-only lookup:
// //     // find which Expense rows qualify, then restrict the ledger query
// //     // to entries sourced from those expenses. Every other movement
// //     // type (cash sales, transfers, etc.) is correctly excluded
// //     // entirely whenever this filter is active - that's intended, since
// //     // those have no bill concept.
// //     if (
// //       filters.billType === "gst" ||
// //       filters.billType === "non_gst" ||
// //       filters.billType === "no_bill"
// //     ) {
// //       const expenseWhere: any = { tenantId: creator.tenantId };
// //       if (filters.billType === "no_bill") {
// //         expenseWhere.receiptUrl = null;
// //       } else {
// //         expenseWhere.billType = filters.billType;
// //       }
// //       const matchingExpenses = await Expense.findAll({
// //         where: expenseWhere,
// //         attributes: ["id"],
// //       });
// //       const matchingIds = matchingExpenses.map((e) => e.id);
// //       where.sourceType = "expense";
// //       if (matchingIds.length === 0) {
// //         // No expense qualifies at all - force a guaranteed-empty
// //         // result the same safe way the rest of this codebase does,
// //         // rather than relying on how the DB driver handles `IN ()`.
// //         where.id = null;
// //       } else {
// //         where.sourceId = { [Op.in]: matchingIds };
// //       }
// //     }

// //     const todayIso = istTodayISO();
// //     const defaultStart = `${todayIso.slice(0, 7)}-01`;
// //     where.entryDate = {
// //       [Op.between]: [
// //         filters.startDate || defaultStart,
// //         filters.endDate || todayIso,
// //       ],
// //     };

// //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// //     const pageSize =
// //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// //     const { rows, count } = await CashDrawerLedger.findAndCountAll({
// //       where,
// //       include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });

// //     // NEW - every expense-sourced ledger row already carries the
// //     // originating expense's id in sourceId (sourceType "expense") -
// //     // this batch-fetches just that expense's receiptUrl so the ledger
// //     // table/PDF can show a "view bill" link. Purely a read-side
// //     // enrichment on the way out; does not change what's stored in the
// //     // ledger or how a row got created.
// //     const expenseIds = [
// //       ...new Set(
// //         rows
// //           .filter((r) => r.sourceType === "expense" && r.sourceId)
// //           .map((r) => r.sourceId as string),
// //       ),
// //     ];
// //     const receiptByExpenseId = new Map<string, string | null>();
// //     // NEW - same batched lookup, now also carries billType so the
// //     // ledger table/PDF can show and filter by it; the existing
// //     // receiptUrl path above is untouched.
// //     const billTypeByExpenseId = new Map<string, "gst" | "non_gst" | null>();
// //     if (expenseIds.length) {
// //       const expenses = await Expense.findAll({
// //         where: { id: expenseIds },
// //         attributes: ["id", "receiptUrl", "billType"],
// //       });
// //       for (const exp of expenses) {
// //         receiptByExpenseId.set(exp.id, exp.receiptUrl);
// //         billTypeByExpenseId.set(exp.id, exp.billType);
// //       }
// //     }
// //     const entries = rows.map((r) => ({
// //       ...r.toJSON(),
// //       receiptUrl:
// //         r.sourceType === "expense"
// //           ? (receiptByExpenseId.get(r.sourceId ?? "") ?? null)
// //           : null,
// //       // NEW
// //       billType:
// //         r.sourceType === "expense"
// //           ? (billTypeByExpenseId.get(r.sourceId ?? "") ?? null)
// //           : null,
// //     }));

// //     return {
// //       entries,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // Trusts the frozen closeDay() snapshot only when the day is
// //   // GENUINELY closed right now - otherwise reads the live balance,
// //   // the exact same authoritative source getBalances() reads from, so
// //   // this can never disagree with the live page. Also returns
// //   // expenseEntries, an itemized list of today's expenses, for the
// //   // Cash Drawer report PDF/email.
// //   async getDailySummary(tenantId: string, locationId: string, date: string) {
// //     const entries = await CashDrawerLedger.findAll({
// //       where: { tenantId, locationId, entryDate: date },
// //       include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
// //       order: [["createdAt", "ASC"]],
// //     });

// //     const sumOf = (type: CashMovementType, account: Account) =>
// //       entries
// //         .filter((e) => e.movementType === type && e.account === account)
// //         .reduce((s, e) => s + parseFloat(e.amount), 0);

// //     const day = await CashDrawerDay.findOne({
// //       where: { tenantId, locationId, drawerDate: date },
// //     });

// //     const isClosed = day?.status === "closed";

// //     let closingMain: number | null = null;
// //     let closingPetty: number | null = null;

// //     if (
// //       isClosed &&
// //       day?.systemClosingMain != null &&
// //       day?.systemClosingPetty != null
// //     ) {
// //       closingMain = Number(day.systemClosingMain);
// //       closingPetty = Number(day.systemClosingPetty);
// //     } else {
// //       const liveBalances = await CashDrawerBalance.findAll({
// //         where: { tenantId, locationId },
// //       });
// //       const main = liveBalances.find((b) => b.account === "main");
// //       const petty = liveBalances.find((b) => b.account === "petty");
// //       closingMain = main ? Number(main.currentBalance) : null;
// //       closingPetty = petty ? Number(petty.currentBalance) : null;
// //     }

// //     const expenseLedgerRows = entries.filter(
// //       (e) => e.movementType === "expense",
// //     );

// //     // NEW - same receiptUrl lookup as listLedger() above, scoped to
// //     // just today's expense-sourced rows, so the "Today's Expenses"
// //     // table in the Cash Drawer PDF/email can carry a "view bill" link
// //     // too. Read-only; no movement/balance logic touched.
// //     const todayExpenseIds = [
// //       ...new Set(
// //         expenseLedgerRows
// //           .filter((e) => e.sourceType === "expense" && e.sourceId)
// //           .map((e) => e.sourceId as string),
// //       ),
// //     ];
// //     const todayReceiptByExpenseId = new Map<string, string | null>();
// //     // NEW - same extension as listLedger() above, so the "Today's
// //     // Expenses" table in the Cash Drawer PDF/email can also show a
// //     // GST/Non-GST tag, not just the bill link.
// //     const todayBillTypeByExpenseId = new Map<
// //       string,
// //       "gst" | "non_gst" | null
// //     >();
// //     if (todayExpenseIds.length) {
// //       const todayExpenses = await Expense.findAll({
// //         where: { id: todayExpenseIds },
// //         attributes: ["id", "receiptUrl", "billType"],
// //       });
// //       for (const exp of todayExpenses) {
// //         todayReceiptByExpenseId.set(exp.id, exp.receiptUrl);
// //         todayBillTypeByExpenseId.set(exp.id, exp.billType);
// //       }
// //     }

// //     const expenseEntries = expenseLedgerRows.map((e) => ({
// //       time: e.createdAt,
// //       account: e.account as Account,
// //       amount: Math.abs(parseFloat(e.amount)),
// //       note: e.note || "Expense",
// //       performedByName: (e as any).performer?.name ?? "—",
// //       receiptUrl:
// //         e.sourceType === "expense"
// //           ? (todayReceiptByExpenseId.get(e.sourceId ?? "") ?? null)
// //           : null,
// //       // NEW
// //       billType:
// //         e.sourceType === "expense"
// //           ? (todayBillTypeByExpenseId.get(e.sourceId ?? "") ?? null)
// //           : null,
// //     }));

// //     // NEW (Phase E) - "Cash Sales" used to be one lump number, with no
// //     // way to tell a manager (or a super admin reading the PDF/email)
// //     // whether today's cash came mostly from card recharges, direct
// //     // sales, or party/booking payments - all three now feed the same
// //     // drawer (Phase B), so breaking it down by sourceType is genuinely
// //     // new information, not just restating the total. Reuses the exact
// //     // same movementType pair (cash_sale + its reversal) the total
// //     // itself is built from, just grouped one level finer - so the
// //     // three source amounts always sum to EXACTLY cashSalesTotal,
// //     // never a rounding-prone separate computation.
// //     const cashSaleEntries = entries.filter(
// //       (e) =>
// //         e.account === "main" &&
// //         (e.movementType === "cash_sale" ||
// //           e.movementType === "cash_sale_reversal"),
// //     );
// //     const sourceLabel: Record<string, string> = {
// //       wallet_transaction: "Card Recharges & Reissues",
// //       direct_sale: "Direct Sales",
// //       booking_payment: "Party / Booking Payments",
// //     };
// //     const bySourceMap = new Map<string, number>();
// //     for (const e of cashSaleEntries) {
// //       const key = e.sourceType;
// //       bySourceMap.set(key, (bySourceMap.get(key) ?? 0) + parseFloat(e.amount));
// //     }
// //     const cashSalesBySource = [...bySourceMap.entries()]
// //       .map(([sourceType, amount]) => ({
// //         sourceType,
// //         label: sourceLabel[sourceType] ?? sourceType,
// //         amount,
// //       }))
// //       .filter((s) => Math.abs(s.amount) > 0.004)
// //       .sort((a, b) => b.amount - a.amount);

// //     return {
// //       date,
// //       openingMain: day ? Number(day.openingMain) : null,
// //       openingPetty: day ? Number(day.openingPetty) : null,
// //       cashSalesTotal:
// //         sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
// //       cashSalesBySource,
// //       expensesFromMain: Math.abs(
// //         sumOf("expense", "main") + sumOf("expense_reversal", "main"),
// //       ),
// //       expensesFromPetty: Math.abs(
// //         sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
// //       ),
// //       transferredToPetty: sumOf("transfer_in", "petty"),
// //       // Cash moved between branches (store-to-store handover). Sent = left this
// //       // branch, Received = arrived here, Returned = a cancelled handover coming back.
// //       handoverSent: Math.abs(sumOf("handover_out", "main")),
// //       handoverReceived: sumOf("handover_in", "main"),
// //       handoverReturned: sumOf("handover_cancel", "main"),
// //       expenseEntries,
// //       closingMain,
// //       closingPetty,
// //       isClosed,
// //       varianceMain:
// //         isClosed && day?.varianceMain != null ? Number(day.varianceMain) : null,
// //       variancePetty:
// //         isClosed && day?.variancePetty != null
// //           ? Number(day.variancePetty)
// //           : null,
// //     };
// //   }

// //   // FIXED - genuinely IST-aware default range here too.
// //   async getRangeReport(
// //     creator: CreatorContext,
// //     filters: { locationId?: string; startDate?: string; endDate?: string },
// //   ) {
// //     if (
// //       filters.locationId &&
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(filters.locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You don't have access to this branch's cash drawer",
// //       );
// //     }

// //     const where: any = { tenantId: creator.tenantId };
// //     if (creator.role !== "tenant_super_admin") {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     } else if (filters.locationId) {
// //       where.locationId = filters.locationId;
// //     }

// //     const todayIso = istTodayISO();
// //     const defaultStart = `${todayIso.slice(0, 7)}-01`;
// //     const startDate = filters.startDate || defaultStart;
// //     const endDate = filters.endDate || todayIso;
// //     where.entryDate = { [Op.between]: [startDate, endDate] };

// //     const entries = await CashDrawerLedger.findAll({ where });

// //     const sumOf = (type: CashMovementType, account: Account) =>
// //       entries
// //         .filter((e) => e.movementType === type && e.account === account)
// //         .reduce((s, e) => s + parseFloat(e.amount), 0);

// //     const dayWhere: any = {
// //       tenantId: creator.tenantId,
// //       drawerDate: { [Op.between]: [startDate, endDate] },
// //     };
// //     if (where.locationId) dayWhere.locationId = where.locationId;

// //     const days = await CashDrawerDay.findAll({
// //       where: dayWhere,
// //       include: [
// //         { model: User, as: "closer", attributes: ["id", "name"] },
// //         { model: User, as: "reopener", attributes: ["id", "name"] },
// //       ],
// //       order: [["drawerDate", "ASC"]],
// //     });

// //     return {
// //       startDate,
// //       endDate,
// //       summary: {
// //         totalCashSales:
// //           sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
// //         totalExpensesFromMain: Math.abs(
// //           sumOf("expense", "main") + sumOf("expense_reversal", "main"),
// //         ),
// //         totalExpensesFromPetty: Math.abs(
// //           sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
// //         ),
// //         totalTransferredToPetty: sumOf("transfer_in", "petty"),
// //         totalHandoverSent: Math.abs(sumOf("handover_out", "main")),
// //         totalHandoverReceived: sumOf("handover_in", "main"),
// //         totalHandoverReturned: sumOf("handover_cancel", "main"),
// //         totalManualAdjustments:
// //           sumOf("manual_adjustment", "main") +
// //           sumOf("manual_adjustment", "petty"),
// //         daysWithVariance: days.filter(
// //           (d) =>
// //             (d.varianceMain != null &&
// //               Math.abs(Number(d.varianceMain)) >= 0.01) ||
// //             (d.variancePetty != null &&
// //               Math.abs(Number(d.variancePetty)) >= 0.01),
// //         ).length,
// //         // The direct count of "manager didn't check" days, so it
// //         // surfaces at a glance instead of requiring a row-by-row scan
// //         // of dailyBreakdown below.
// //         daysNotClosed: days.filter((d) => d.status !== "closed").length,
// //       },
// //       dailyBreakdown: days.map((d) => ({
// //         date: d.drawerDate,
// //         openingMain: Number(d.openingMain),
// //         openingPetty: Number(d.openingPetty),
// //         closingMain:
// //           d.systemClosingMain != null ? Number(d.systemClosingMain) : null,
// //         closingPetty:
// //           d.systemClosingPetty != null ? Number(d.systemClosingPetty) : null,
// //         countedMain: d.countedMain != null ? Number(d.countedMain) : null,
// //         countedPetty: d.countedPetty != null ? Number(d.countedPetty) : null,
// //         varianceMain: d.varianceMain != null ? Number(d.varianceMain) : null,
// //         variancePetty: d.variancePetty != null ? Number(d.variancePetty) : null,
// //         varianceNote: d.varianceNote,
// //         status: d.status,
// //         closedByName: (d as any).closer?.name ?? null,
// //         closedAt: d.closedAt,
// //         reopenedByName: (d as any).reopener?.name ?? null,
// //         reopenedAt: d.reopenedAt,
// //         reopenReason: d.reopenReason,
// //       })),
// //     };
// //   }
// // }

// // export default new CashDrawerService();

// import { Op, Transaction } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import CashDrawerBalance from "../db/models/cashDrawerBalance";
// import CashDrawerLedger, {
//   CashMovementType,
// } from "../db/models/cashDrawerLedger";
// import CashDrawerDay from "../db/models/cashDrawerDay";
// import User from "../db/models/user";
// import PaymentSplit from "../db/models/paymentSplit";
// // NEW - read-only lookup only (never written to from this file). Used
// // solely to attach the originating expense's receiptUrl onto
// // expense-sourced ledger rows in listLedger()/getDailySummary() below,
// // so the Cash Drawer page/PDF can show a "view bill" link. Does NOT
// // touch applyCashMovement/reverseMovementsForSource or any other
// // cash-movement write path.
// import Expense from "../db/models/expense";
// import { istTodayISO } from "../utils/date.util";
// import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";

// type Account = "main" | "petty";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// interface ApplyMovementParams {
//   tenantId: string;
//   locationId: string;
//   account: Account;
//   amount: number; // signed - positive=inflow, negative=outflow
//   movementType: CashMovementType;
//   // NEW (Phase B) - "direct_sale" and "booking_payment" join the
//   // existing five origins a cash movement can come from.
//   sourceType:
//     | "wallet_transaction"
//     | "expense"
//     | "transfer"
//     | "manual"
//     | "opening"
//     | "direct_sale"
//     | "booking_payment"
//     | "handover";
//   sourceId?: string | null;
//   performedBy?: string | null;
//   note?: string | null;
//   entryDate?: string; // defaults to today (IST)
//   allowNegative?: boolean;
// }

// // FIXED - the actual root cause behind Oct 4's post-midnight cash
// // movements silently landing in the "2026-10-03" bucket. new
// // Date().toISOString().slice(0, 10) genuinely computes today's date
// // in the SERVER's UTC clock, not IST - so between midnight and
// // 5:30am IST, every "today" computed this way was still YESTERDAY's
// // date.
// // FIXED (Phase D1) - istTodayISO used to be defined locally, right
// // here - now the shared src/utils/date.util.ts (imported above), the
// // same one eod.service.ts and every other file fixed in this pass
// // now uses too.

// // The actual fix for the "No connection to the server" incident.
// // Serializes cash movements per (tenant, location, account) in this
// // process's own memory. Several near-simultaneous cash recharges at
// // one branch were each opening their own DB transaction and piling
// // up waiting on the SAME row's lock (cash_drawer_balances has exactly
// // one row per branch+account) - many connections all "open but
// // blocked waiting for a lock" put the same pressure on the DB server
// // as a too-small pool, regardless of what pool.max is actually
// // configured to. Now only one DB transaction for a given balance row
// // is ever in flight from this process; everything else queues
// // cheaply in memory instead of holding a DB connection hostage.
// //
// // Note: this protects a single running server instance. If this app
// // is ever scaled to multiple instances/replicas, the DB-level row
// // lock inside applyCashMovementLocked() remains the correctness
// // guarantee across instances - this queue is a performance layer on
// // top of it, not a replacement for it.
// const movementQueues = new Map<string, Promise<unknown>>();

// function serializeMovement<T>(key: string, fn: () => Promise<T>): Promise<T> {
//   const previous = movementQueues.get(key) ?? Promise.resolve();
//   const run = previous.then(fn, fn); // run fn regardless of the previous call's outcome
//   // Store a version that never rejects, so one failed movement never
//   // poisons the queue for the NEXT caller on the same key.
//   movementQueues.set(
//     key,
//     run.catch(() => undefined),
//   );
//   return run;
// }

// class CashDrawerService {
//   // ══════════════════════════════════════════════════════════════
//   // THE SINGLE CHOKE POINT. Every cash movement in the ENTIRE app -
//   // cash sales, expenses, transfers, manual adjustments, opening
//   // seeds - goes through this one function. No other code anywhere
//   // is allowed to touch cash_drawer_balances directly.
//   // ══════════════════════════════════════════════════════════════
//   async applyCashMovement(
//     params: ApplyMovementParams,
//   ): Promise<CashDrawerLedger> {
//     const key = `${params.tenantId}:${params.locationId}:${params.account}`;
//     return serializeMovement(key, () => this.applyCashMovementLocked(params));
//   }

//   private async applyCashMovementLocked(
//     params: ApplyMovementParams,
//   ): Promise<CashDrawerLedger> {
//     // FIXED - genuinely IST-aware now, not server-UTC.
//     const entryDate = params.entryDate ?? istTodayISO();

//     // Quick unlocked pre-check, outside the transaction - keeps the
//     // actual lock-holding transaction below as short as possible.
//     const dayCheck = await CashDrawerDay.findOne({
//       where: {
//         tenantId: params.tenantId,
//         locationId: params.locationId,
//         drawerDate: entryDate,
//       },
//     });
//     if (dayCheck && dayCheck.status === "closed") {
//       throw new BadRequestError(
//         `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
//       );
//     }

//     return sequelize.transaction((t: Transaction) =>
//       this.postMovement(params, t, entryDate),
//     );
//   }

//   // Same as applyCashMovement, but runs INSIDE a transaction the caller already
//   // opened - so a business row (e.g. a cash handover) and its ledger entry
//   // commit or roll back together. Used by the cash-handover flow only; the
//   // normal movement path above is unchanged. The DB row lock (FOR UPDATE) is
//   // what keeps concurrent movements safe, so the in-process queue is not needed.
//   async applyCashMovementInTx(
//     params: ApplyMovementParams,
//     t: Transaction,
//   ): Promise<CashDrawerLedger> {
//     const entryDate = params.entryDate ?? istTodayISO();
//     const dayCheck = await CashDrawerDay.findOne({
//       where: {
//         tenantId: params.tenantId,
//         locationId: params.locationId,
//         drawerDate: entryDate,
//       },
//       transaction: t,
//     });
//     if (dayCheck && dayCheck.status === "closed") {
//       throw new BadRequestError(
//         `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
//       );
//     }
//     return this.postMovement(params, t, entryDate);
//   }

//   private async postMovement(
//     params: ApplyMovementParams,
//     t: Transaction,
//     entryDate: string,
//   ): Promise<CashDrawerLedger> {
//     // Row-lock the balance record - this is what makes two
//     // simultaneous expenses/transfers safe. FOR UPDATE blocks any
//     // other transaction from reading this same row until this one
//     // commits or rolls back. Now serialized in-process too (above),
//     // so this lock is genuinely rarely contended in practice.
//     let balanceRow = await CashDrawerBalance.findOne({
//       where: {
//         tenantId: params.tenantId,
//         locationId: params.locationId,
//         account: params.account,
//       },
//       transaction: t,
//       lock: t.LOCK.UPDATE,
//     });

//     if (!balanceRow) {
//       // First-ever movement for this branch+account - genuinely
//       // only legitimate for an "opening" seed.
//       if (params.sourceType !== "opening") {
//         throw new BadRequestError(
//           "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
//         );
//       }
//       balanceRow = await CashDrawerBalance.create(
//         {
//           tenantId: params.tenantId,
//           locationId: params.locationId,
//           account: params.account,
//           currentBalance: "0.00",
//         } as any,
//         { transaction: t },
//       );
//     }

//     const currentBalance = parseFloat(balanceRow.currentBalance);
//     const newBalance = Number((currentBalance + params.amount).toFixed(2));

//     if (newBalance < 0 && !params.allowNegative) {
//       throw new BadRequestError(
//         `This would take the ${params.account === "main" ? "main cash" : "petty cash"} balance negative (currently ₹${currentBalance.toFixed(2)}, this would deduct ₹${Math.abs(params.amount).toFixed(2)}). Not allowed.`,
//       );
//     }

//     await balanceRow.update(
//       { currentBalance: newBalance.toFixed(2) },
//       { transaction: t },
//     );

//     return CashDrawerLedger.create(
//       {
//         tenantId: params.tenantId,
//         locationId: params.locationId,
//         entryDate,
//         account: params.account,
//         movementType: params.movementType,
//         amount: params.amount.toFixed(2),
//         balanceAfter: newBalance.toFixed(2),
//         sourceType: params.sourceType,
//         sourceId: params.sourceId ?? null,
//         performedBy: params.performedBy ?? null,
//         note: params.note ?? null,
//       } as any,
//       { transaction: t },
//     );
//   }

//   // Reverses every still-active ledger entry tied to a given source
//   // (an expense being edited/deleted, a wallet transaction being
//   // reversed, a booking payment's tender corrected away from cash)
//   // by inserting offsetting entries - never touches the original
//   // rows.
//   // FIXED (Phase B) - sourceType's union grew to include
//   // "direct_sale" and "booking_payment" (see below), but the
//   // reversalType ternary here used to be `sourceType ===
//   // "wallet_transaction" ? "cash_sale_reversal" : "expense_reversal"`
//   // - meaning a direct-sale or booking-payment reversal would have
//   // been mislabeled "expense_reversal" the moment either source type
//   // started calling this function. Now only a genuine "expense"
//   // reverses as "expense_reversal"; every sale-shaped origin
//   // (wallet_transaction, direct_sale, booking_payment) reverses as
//   // "cash_sale_reversal", which is what it actually is.
//   async reverseMovementsForSource(
//     sourceType:
//       | "wallet_transaction"
//       | "expense"
//       | "direct_sale"
//       | "booking_payment",
//     sourceId: string,
//     performedBy: string | null,
//     note: string,
//   ) {
//     const entries = await CashDrawerLedger.findAll({
//       where: { sourceType, sourceId },
//     });
//     const netByAccount: Record<string, number> = {};
//     for (const e of entries) {
//       netByAccount[e.account] =
//         (netByAccount[e.account] || 0) + parseFloat(e.amount);
//     }
//     for (const [account, net] of Object.entries(netByAccount)) {
//       if (Math.abs(net) < 0.005) continue;
//       const sample = entries.find((e) => e.account === account)!;
//       const reversalType: CashMovementType =
//         sourceType === "expense" ? "expense_reversal" : "cash_sale_reversal";
//       await this.applyCashMovement({
//         tenantId: sample.tenantId,
//         locationId: sample.locationId,
//         account: account as Account,
//         amount: -net,
//         movementType: reversalType,
//         sourceType,
//         sourceId,
//         performedBy,
//         note,
//         allowNegative: true,
//       });
//     }
//   }

//   // NEW (Phase 1) - same as reverseMovementsForSource, but posted INSIDE the
//   // caller's transaction. If the drawer can't take it (day closed) this throws,
//   // so the caller's whole change (cancel / void) rolls back and the books and
//   // the drawer can never disagree. The plain version above is untouched.
//   async reverseMovementsForSourceInTx(
//     sourceType: "booking_payment",
//     sourceId: string,
//     performedBy: string | null,
//     note: string,
//     t: Transaction,
//   ) {
//     const entries = await CashDrawerLedger.findAll({
//       where: { sourceType, sourceId },
//       transaction: t,
//     });
//     const netByAccount: Record<string, number> = {};
//     for (const e of entries) {
//       netByAccount[e.account] =
//         (netByAccount[e.account] || 0) + parseFloat(e.amount);
//     }
//     for (const [account, net] of Object.entries(netByAccount)) {
//       if (Math.abs(net) < 0.005) continue;
//       const sample = entries.find((e) => e.account === account)!;
//       await this.applyCashMovementInTx(
//         {
//           tenantId: sample.tenantId,
//           locationId: sample.locationId,
//           account: account as Account,
//           amount: -net,
//           movementType: "cash_sale_reversal",
//           sourceType,
//           sourceId,
//           performedBy,
//           note,
//           allowNegative: true,
//         },
//         t,
//       );
//     }
//   }

//   // ══════════════════════════════════════════════════════════════
//   // Called from WalletTransaction's Sequelize hooks (see
//   // src/services/cashDrawerHooks.service.ts) - never called directly
//   // by any controller.
//   // ══════════════════════════════════════════════════════════════
//   // FIXED (Phase B) - a split-payment (paymentMode "MIXED") sale used
//   // to be silently skipped entirely (`tx.paymentMode !== "CASH"` was
//   // true for "MIXED" too), so the cash PORTION of a split sale never
//   // reached the drawer at all - confirmed by reading this check
//   // directly before fixing it. Now reads the actual CASH-tender split
//   // row(s) for this transaction and records exactly that amount, not
//   // the sale's full value. A sale paid entirely by card/UPI (no splits
//   // at all, paymentMode "CARD"/"UPI") still correctly records nothing,
//   // same as before.
//   async recordCashSaleFromTransaction(tx: {
//     id: string;
//     tenantId: string;
//     locationId: string;
//     type: string;
//     paymentMode: string | null;
//     finalAmount: string;
//     isReversed: boolean;
//     cashierId: string | null;
//   }) {
//     const isRevenueType = tx.type === "recharge" || tx.type === "reissue_fee";
//     if (!isRevenueType || tx.isReversed) return;

//     let cashAmount: number;
//     let note: string;
//     if (tx.paymentMode === "CASH") {
//       cashAmount = Number(tx.finalAmount);
//       note = `Cash ${tx.type}`;
//     } else if (tx.paymentMode === "MIXED") {
//       const cashSplits = await PaymentSplit.findAll({
//         where: {
//           transactionId: tx.id,
//           sourceType: "wallet_transaction",
//           paymentMode: "CASH",
//         },
//       });
//       cashAmount = cashSplits.reduce((s, r) => s + Number(r.amount), 0);
//       if (cashAmount <= 0) return; // split sale with no cash leg at all
//       note = `Cash ${tx.type} (split payment)`;
//     } else {
//       return; // CARD / UPI / null - no cash involved
//     }

//     const already = await CashDrawerLedger.findOne({
//       where: {
//         sourceType: "wallet_transaction",
//         sourceId: tx.id,
//         movementType: "cash_sale",
//       },
//     });
//     if (already) return;

//     try {
//       await this.applyCashMovement({
//         tenantId: tx.tenantId,
//         locationId: tx.locationId,
//         account: "main",
//         amount: cashAmount,
//         movementType: "cash_sale",
//         sourceType: "wallet_transaction",
//         sourceId: tx.id,
//         performedBy: tx.cashierId,
//         note,
//         allowNegative: true,
//       });
//     } catch (err) {
//       console.error("[CashDrawer] Failed to record cash sale:", err);
//     }
//   }

//   async reverseCashSaleForTransaction(
//     transactionId: string,
//     performedBy: string | null,
//   ) {
//     try {
//       await this.reverseMovementsForSource(
//         "wallet_transaction",
//         transactionId,
//         performedBy,
//         "Transaction reversed",
//       );
//     } catch (err) {
//       console.error("[CashDrawer] Failed to reverse cash sale:", err);
//     }
//   }

//   // ══════════════════════════════════════════════════════════════
//   // NEW (Phase B) - direct sales (a prize or inventory item sold for
//   // cash instead of tickets) used to never reach the drawer at all;
//   // there was no hook on DirectSale, period. Called from
//   // src/services/cashDrawerHooks.service.ts, same afterCommit-deferred
//   // pattern as recordCashSaleFromTransaction above. Same split-payment
//   // handling too - a MIXED direct sale only records its CASH leg.
//   // A direct sale cannot be voided or deleted. Its only later change is a
//   // payment-mode correction (directSale.service.ts editPaymentMode), which is
//   // reconciled by reconcileDirectSaleModeChange further below.
//   // ══════════════════════════════════════════════════════════════
//   async recordCashForDirectSale(sale: {
//     id: string;
//     tenantId: string;
//     locationId: string;
//     paymentMode: string;
//     totalAmount: string;
//     cashierId: string | null;
//   }) {
//     let cashAmount: number;
//     let note: string;
//     if (sale.paymentMode === "CASH") {
//       cashAmount = Number(sale.totalAmount);
//       note = "Cash direct sale";
//     } else if (sale.paymentMode === "MIXED") {
//       const cashSplits = await PaymentSplit.findAll({
//         where: {
//           transactionId: sale.id,
//           sourceType: "direct_sale",
//           paymentMode: "CASH",
//         },
//       });
//       cashAmount = cashSplits.reduce((s, r) => s + Number(r.amount), 0);
//       if (cashAmount <= 0) return;
//       note = "Cash direct sale (split payment)";
//     } else {
//       return;
//     }

//     const already = await CashDrawerLedger.findOne({
//       where: {
//         sourceType: "direct_sale",
//         sourceId: sale.id,
//         movementType: "cash_sale",
//       },
//     });
//     if (already) return;

//     try {
//       await this.applyCashMovement({
//         tenantId: sale.tenantId,
//         locationId: sale.locationId,
//         account: "main",
//         amount: cashAmount,
//         movementType: "cash_sale",
//         sourceType: "direct_sale",
//         sourceId: sale.id,
//         performedBy: sale.cashierId,
//         note,
//         allowNegative: true,
//       });
//     } catch (err) {
//       console.error("[CashDrawer] Failed to record direct sale cash:", err);
//     }
//   }

//   // ══════════════════════════════════════════════════════════════
//   // NEW (Phase B) - booking advance/payment collection (party
//   // bookings) used to never reach the drawer at all either; no hook
//   // existed on BookingPayment. Called from cashDrawerHooks.service.ts.
//   // No split-payment concept exists for booking payments today (one
//   // tender per BookingPayment row - 'cash' | 'card' | 'upi'), so this
//   // is simpler than the two above: the full amount or nothing.
//   // ══════════════════════════════════════════════════════════════
//   async recordCashForBookingPayment(payment: {
//     id: string;
//     tenantId: string;
//     locationId: string;
//     tender: string;
//     amount: string;
//     recordedBy: string;
//     guestName?: string | null; // NEW - shown in the drawer note
//   }) {
//     if (payment.tender !== "cash") return;

//     const already = await CashDrawerLedger.findOne({
//       where: {
//         sourceType: "booking_payment",
//         sourceId: payment.id,
//         movementType: "cash_sale",
//       },
//     });
//     if (already) return;

//     try {
//       await this.applyCashMovement({
//         tenantId: payment.tenantId,
//         locationId: payment.locationId,
//         account: "main",
//         amount: Number(payment.amount),
//         movementType: "cash_sale",
//         sourceType: "booking_payment",
//         sourceId: payment.id,
//         performedBy: payment.recordedBy,
//         // CHANGED - names the party so the ledger reads "Party advance - Meher".
//         note: payment.guestName
//           ? `Party advance / payment - ${payment.guestName}`.slice(0, 200)
//           : "Cash booking payment",
//         allowNegative: true,
//       });
//     } catch (err) {
//       console.error("[CashDrawer] Failed to record booking payment cash:", err);
//     }
//   }

//   // NEW (Phase B) - mirrors WalletTransaction's payment-mode-edit
//   // reconciliation (see cashDrawerHooks.service.ts's afterUpdate hook)
//   // for booking.service.ts's editPaymentTender(): a mistaken tender
//   // corrected after the fact (advance genuinely taken by UPI, typed
//   // in as cash in the rush) now actually moves money in or out of the
//   // drawer to match, instead of leaving a stale entry behind.
//   // A direct sale's payment mode was corrected. Keeps the cash drawer in
//   // step: CASH -> other takes the sale's cash back out, other -> CASH puts
//   // it in. Same shape as the booking-payment version below. Split
//   // ("MIXED") sales never reach this (they cannot be edited).
//   async reconcileDirectSaleModeChange(sale: {
//     id: string;
//     tenantId: string;
//     locationId: string;
//     totalAmount: string;
//     previousMode: string | undefined;
//     newMode: string;
//     performedBy: string | null;
//   }) {
//     try {
//       if (sale.previousMode === "CASH" && sale.newMode !== "CASH") {
//         await this.reverseMovementsForSource(
//           "direct_sale",
//           sale.id,
//           sale.performedBy,
//           "Direct sale payment mode corrected",
//         );
//       } else if (sale.previousMode !== "CASH" && sale.newMode === "CASH") {
//         await this.applyCashMovement({
//           tenantId: sale.tenantId,
//           locationId: sale.locationId,
//           account: "main",
//           amount: Number(sale.totalAmount),
//           movementType: "cash_sale",
//           sourceType: "direct_sale",
//           sourceId: sale.id,
//           performedBy: sale.performedBy,
//           note: "Cash direct sale (payment mode corrected)",
//           allowNegative: true,
//         });
//       }
//     } catch (err) {
//       console.error(
//         "[CashDrawer] Failed to reconcile direct sale mode change:",
//         err,
//       );
//     }
//   }

//   async reconcileBookingPaymentTenderChange(payment: {
//     id: string;
//     tenantId: string;
//     locationId: string;
//     amount: string;
//     previousTender: string | undefined;
//     newTender: string;
//     performedBy: string | null;
//   }) {
//     try {
//       if (payment.previousTender === "cash" && payment.newTender !== "cash") {
//         await this.reverseMovementsForSource(
//           "booking_payment",
//           payment.id,
//           payment.performedBy,
//           "Payment tender corrected",
//         );
//       } else if (
//         payment.previousTender !== "cash" &&
//         payment.newTender === "cash"
//       ) {
//         await this.applyCashMovement({
//           tenantId: payment.tenantId,
//           locationId: payment.locationId,
//           account: "main",
//           amount: Number(payment.amount),
//           movementType: "cash_sale",
//           sourceType: "booking_payment",
//           sourceId: payment.id,
//           performedBy: payment.performedBy,
//           note: "Cash booking payment (tender corrected)",
//           allowNegative: true,
//         });
//       }
//     } catch (err) {
//       console.error(
//         "[CashDrawer] Failed to reconcile booking payment tender change:",
//         err,
//       );
//     }
//   }

//   // ══════════════════════════════════════════════════════════════
//   // Public API - called from cashDrawer.controller.ts
//   // ══════════════════════════════════════════════════════════════

//   private assertCanAccess(creator: CreatorContext, locationId: string) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(locationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only manage your own branch's cash drawer",
//       );
//     }
//   }

//   async getBalances(creator: CreatorContext, locationId: string) {
//     this.assertCanAccess(creator, locationId);
//     const rows = await CashDrawerBalance.findAll({
//       where: { tenantId: creator.tenantId, locationId },
//     });
//     const main = rows.find((r) => r.account === "main");
//     const petty = rows.find((r) => r.account === "petty");
//     return {
//       initialized: rows.length > 0,
//       main: main ? Number(main.currentBalance) : 0,
//       petty: petty ? Number(petty.currentBalance) : 0,
//     };
//   }

//   async initializeDrawer(
//     creator: CreatorContext,
//     locationId: string,
//     openingMain: number,
//     openingPetty: number,
//   ) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError(
//         "Only a super admin can set up a branch's cash drawer",
//       );
//     }
//     const existing = await CashDrawerBalance.findOne({
//       where: { tenantId: creator.tenantId, locationId },
//     });
//     if (existing) {
//       throw new BadRequestError(
//         "This branch's cash drawer is already set up. Use an adjustment entry for corrections instead.",
//       );
//     }
//     if (openingMain < 0 || openingPetty < 0) {
//       throw new BadRequestError("Opening amounts can't be negative");
//     }

//     await this.applyCashMovement({
//       tenantId: creator.tenantId,
//       locationId,
//       account: "main",
//       amount: openingMain,
//       movementType: "opening_balance",
//       sourceType: "opening",
//       performedBy: creator.userId,
//       note: "Initial drawer setup",
//       allowNegative: true,
//     });
//     await this.applyCashMovement({
//       tenantId: creator.tenantId,
//       locationId,
//       account: "petty",
//       amount: openingPetty,
//       movementType: "opening_balance",
//       sourceType: "opening",
//       performedBy: creator.userId,
//       note: "Initial drawer setup",
//       allowNegative: true,
//     });

//     return this.getBalances(creator, locationId);
//   }

//   async transferToPetty(
//     creator: CreatorContext,
//     locationId: string,
//     amount: number,
//     note?: string,
//   ) {
//     this.assertCanAccess(creator, locationId);
//     if (amount <= 0)
//       throw new BadRequestError("Transfer amount must be positive");

//     await this.applyCashMovement({
//       tenantId: creator.tenantId,
//       locationId,
//       account: "main",
//       amount: -amount,
//       movementType: "transfer_out",
//       sourceType: "transfer",
//       performedBy: creator.userId,
//       note: note || "Transfer to petty cash",
//     });
//     await this.applyCashMovement({
//       tenantId: creator.tenantId,
//       locationId,
//       account: "petty",
//       amount,
//       movementType: "transfer_in",
//       sourceType: "transfer",
//       performedBy: creator.userId,
//       note: note || "Transfer from main cash",
//       allowNegative: true,
//     });
//     return this.getBalances(creator, locationId);
//   }

//   async manualAdjustment(
//     creator: CreatorContext,
//     locationId: string,
//     account: Account,
//     amount: number,
//     reason: string,
//   ) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError(
//         "Only a super admin can make a manual cash adjustment",
//       );
//     }
//     if (!reason || reason.trim().length < 5) {
//       throw new BadRequestError(
//         "A genuine reason (5+ characters) is required for a manual adjustment",
//       );
//     }
//     await this.applyCashMovement({
//       tenantId: creator.tenantId,
//       locationId,
//       account,
//       amount,
//       movementType: "manual_adjustment",
//       sourceType: "manual",
//       performedBy: creator.userId,
//       note: reason,
//       allowNegative: true,
//     });
//     return this.getBalances(creator, locationId);
//   }

//   // ══════════════════════════════════════════════════════════════
//   // Daily open/close/reconcile
//   // ══════════════════════════════════════════════════════════════

//   // FIXED - genuinely IST-aware "today" now (istTodayISO()), fixing
//   // both the page-load-right-after-midnight record-creation issue
//   // AND genuinely deriving the TRUE opening balance (current live
//   // balance minus everything that has genuinely happened today per
//   // the immutable ledger) instead of blindly snapshotting whatever
//   // the live balance happens to be at whatever moment this first
//   // runs that day.
//   async getOrOpenToday(creator: CreatorContext, locationId: string) {
//     this.assertCanAccess(creator, locationId);
//     const today = istTodayISO();

//     let day = await CashDrawerDay.findOne({
//       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
//     });
//     if (day) return day;

//     const balances = await this.getBalances(creator, locationId);
//     if (!balances.initialized) {
//       throw new BadRequestError(
//         "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
//       );
//     }

//     const todaysEntries = await CashDrawerLedger.findAll({
//       where: { tenantId: creator.tenantId, locationId, entryDate: today },
//     });
//     const todaysNet = (account: Account) =>
//       todaysEntries
//         .filter((e) => e.account === account)
//         .reduce((s, e) => s + parseFloat(e.amount), 0);

//     const trueOpeningMain = Number(
//       (balances.main - todaysNet("main")).toFixed(2),
//     );
//     const trueOpeningPetty = Number(
//       (balances.petty - todaysNet("petty")).toFixed(2),
//     );

//     day = await CashDrawerDay.create({
//       tenantId: creator.tenantId,
//       locationId,
//       drawerDate: today,
//       openingMain: trueOpeningMain.toFixed(2),
//       openingPetty: trueOpeningPetty.toFixed(2),
//     } as any);
//     return day;
//   }

//   async closeDay(
//     creator: CreatorContext,
//     locationId: string,
//     countedMain: number,
//     countedPetty: number,
//     varianceNote?: string,
//   ) {
//     this.assertCanAccess(creator, locationId);
//     const day = await this.getOrOpenToday(creator, locationId);
//     if (day.status === "closed") {
//       throw new BadRequestError("Today's drawer is already closed");
//     }

//     const balances = await this.getBalances(creator, locationId);
//     const varianceMain = Number((countedMain - balances.main).toFixed(2));
//     const variancePetty = Number((countedPetty - balances.petty).toFixed(2));
//     const hasVariance =
//       Math.abs(varianceMain) >= 0.01 || Math.abs(variancePetty) >= 0.01;

//     if (hasVariance && (!varianceNote || varianceNote.trim().length < 5)) {
//       throw new BadRequestError(
//         `There's a variance (Main: ₹${varianceMain}, Petty: ₹${variancePetty}) - a note explaining it is required before closing.`,
//       );
//     }

//     await day.update({
//       status: "closed",
//       systemClosingMain: balances.main.toFixed(2),
//       systemClosingPetty: balances.petty.toFixed(2),
//       countedMain: countedMain.toFixed(2),
//       countedPetty: countedPetty.toFixed(2),
//       varianceMain: varianceMain.toFixed(2),
//       variancePetty: variancePetty.toFixed(2),
//       varianceNote: varianceNote || null,
//       closedBy: creator.userId,
//       closedAt: new Date(),
//     });

//     return day;
//   }

//   // Unlocks today's drawer if it was closed by mistake or genuinely
//   // too early. Super-admin only, real reason mandatory - reopening is
//   // a meaningful audit event in its own right, exactly like closing
//   // is. FIXED - genuinely IST-aware "today" here too.
//   async reopenDay(creator: CreatorContext, locationId: string, reason: string) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError("Only a super admin can reopen a closed drawer");
//     }
//     if (!reason || reason.trim().length < 5) {
//       throw new BadRequestError(
//         "A genuine reason (5+ characters) is required to reopen a closed day",
//       );
//     }
//     this.assertCanAccess(creator, locationId);
//     const today = istTodayISO();

//     const day = await CashDrawerDay.findOne({
//       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
//     });
//     if (!day) {
//       throw new BadRequestError("No drawer record exists for today to reopen");
//     }
//     if (day.status !== "closed") {
//       throw new BadRequestError("Today's drawer isn't closed");
//     }

//     await day.update({
//       status: "open",
//       reopenedBy: creator.userId,
//       reopenedAt: new Date(),
//       reopenReason: reason.trim(),
//     });
//     return day;
//   }

//   // ══════════════════════════════════════════════════════════════
//   // Super-admin correction tool for a day's opening balance.
//   // Genuinely TWO modes:
//   //   - Auto (default): recalculates from the immutable ledger - the
//   //     same provably-correct logic getOrOpenToday() now uses, for
//   //     fixing a CashDrawerDay record created BEFORE that fix
//   //     shipped.
//   //   - Manual: when manualOpeningMain/manualOpeningPetty are BOTH
//   //     provided, those exact numbers are used instead - genuinely an
//   //     escape hatch for the rare case the ledger itself is missing
//   //     something (a movement that predates when tracking started)
//   //     and the auto-derived number still doesn't match physical
//   //     reality.
//   // Only works on an OPEN day - a closed day's numbers are a
//   // finalized audit record, so this stays blocked until reopenDay()
//   // is used first.
//   // ══════════════════════════════════════════════════════════════
//   async recalculateDayOpening(
//     creator: CreatorContext,
//     locationId: string,
//     date: string,
//     manualOpeningMain?: number,
//     manualOpeningPetty?: number,
//   ) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError(
//         "Only a super admin can correct a day's opening balance",
//       );
//     }
//     this.assertCanAccess(creator, locationId);

//     const day = await CashDrawerDay.findOne({
//       where: { tenantId: creator.tenantId, locationId, drawerDate: date },
//     });
//     if (!day) {
//       throw new BadRequestError(
//         `No drawer record exists for ${date} to correct`,
//       );
//     }
//     if (day.status === "closed") {
//       throw new BadRequestError(
//         `${date} is closed - reopen it first before correcting its opening balance`,
//       );
//     }

//     const isManual =
//       manualOpeningMain !== undefined && manualOpeningPetty !== undefined;

//     if (isManual) {
//       if (manualOpeningMain! < 0 || manualOpeningPetty! < 0) {
//         throw new BadRequestError("Opening amounts can't be negative");
//       }
//     }

//     let correctedOpeningMain: number;
//     let correctedOpeningPetty: number;

//     if (isManual) {
//       correctedOpeningMain = Number(manualOpeningMain!.toFixed(2));
//       correctedOpeningPetty = Number(manualOpeningPetty!.toFixed(2));
//     } else {
//       // Genuinely the same auto-derivation getOrOpenToday() uses:
//       // true opening = current live balance minus everything that's
//       // genuinely happened on this date per the ledger.
//       const balances = await this.getBalances(creator, locationId);
//       const daysEntries = await CashDrawerLedger.findAll({
//         where: { tenantId: creator.tenantId, locationId, entryDate: date },
//       });
//       const netOf = (account: Account) =>
//         daysEntries
//           .filter((e) => e.account === account)
//           .reduce((s, e) => s + parseFloat(e.amount), 0);

//       correctedOpeningMain = Number((balances.main - netOf("main")).toFixed(2));
//       correctedOpeningPetty = Number(
//         (balances.petty - netOf("petty")).toFixed(2),
//       );
//     }

//     const before = {
//       openingMain: Number(day.openingMain),
//       openingPetty: Number(day.openingPetty),
//     };

//     await day.update({
//       openingMain: correctedOpeningMain.toFixed(2),
//       openingPetty: correctedOpeningPetty.toFixed(2),
//     });

//     return {
//       date,
//       before,
//       after: {
//         openingMain: correctedOpeningMain,
//         openingPetty: correctedOpeningPetty,
//       },
//       isManual,
//       corrected: true,
//     };
//   }

//   // ══════════════════════════════════════════════════════════════
//   // Reports / listing
//   // ══════════════════════════════════════════════════════════════

//   // FIXED - genuinely IST-aware default date range now, so "today"
//   // in the ledger filters always matches the day the backend
//   // genuinely considers "today" everywhere else (the "Today" preset
//   // on the Cash Drawer page relies on this).
//   async listLedger(
//     creator: CreatorContext,
//     filters: {
//       locationId?: string;
//       account?: Account;
//       movementType?: CashMovementType;
//       startDate?: string;
//       endDate?: string;
//       page?: number;
//       pageSize?: number;
//       // NEW - purely a read-side filter on top of the existing ledger
//       // query. "gst"/"non_gst" only ever matches sourceType==="expense"
//       // rows whose Expense is tagged that way; "no_bill" matches
//       // expense rows with no receipt photo at all (checks receiptUrl,
//       // not billType - same "don't miscount an untagged-but-real
//       // receipt as no bill" rule as expenseReport.service.ts).
//       billType?: "gst" | "non_gst" | "no_bill";
//     },
//   ) {
//     const where: any = { tenantId: creator.tenantId };

//     if (creator.role !== "tenant_super_admin") {
//       where.locationId = { [Op.in]: creator.locationIds };
//     } else if (filters.locationId) {
//       where.locationId = filters.locationId;
//     }

//     if (filters.account) where.account = filters.account;
//     if (filters.movementType) where.movementType = filters.movementType;

//     // NEW - billType lives on the Expense row, not the ledger row
//     // itself (sourceId is how a ledger row points back at its
//     // Expense), so this is resolved as a separate, read-only lookup:
//     // find which Expense rows qualify, then restrict the ledger query
//     // to entries sourced from those expenses. Every other movement
//     // type (cash sales, transfers, etc.) is correctly excluded
//     // entirely whenever this filter is active - that's intended, since
//     // those have no bill concept.
//     if (
//       filters.billType === "gst" ||
//       filters.billType === "non_gst" ||
//       filters.billType === "no_bill"
//     ) {
//       const expenseWhere: any = { tenantId: creator.tenantId };
//       if (filters.billType === "no_bill") {
//         expenseWhere.receiptUrl = null;
//       } else {
//         expenseWhere.billType = filters.billType;
//       }
//       const matchingExpenses = await Expense.findAll({
//         where: expenseWhere,
//         attributes: ["id"],
//       });
//       const matchingIds = matchingExpenses.map((e) => e.id);
//       where.sourceType = "expense";
//       if (matchingIds.length === 0) {
//         // No expense qualifies at all - force a guaranteed-empty
//         // result the same safe way the rest of this codebase does,
//         // rather than relying on how the DB driver handles `IN ()`.
//         where.id = null;
//       } else {
//         where.sourceId = { [Op.in]: matchingIds };
//       }
//     }

//     const todayIso = istTodayISO();
//     const defaultStart = `${todayIso.slice(0, 7)}-01`;
//     where.entryDate = {
//       [Op.between]: [
//         filters.startDate || defaultStart,
//         filters.endDate || todayIso,
//       ],
//     };

//     const page = filters.page && filters.page > 0 ? filters.page : 1;
//     const pageSize =
//       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

//     const { rows, count } = await CashDrawerLedger.findAndCountAll({
//       where,
//       include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });

//     // NEW - every expense-sourced ledger row already carries the
//     // originating expense's id in sourceId (sourceType "expense") -
//     // this batch-fetches just that expense's receiptUrl so the ledger
//     // table/PDF can show a "view bill" link. Purely a read-side
//     // enrichment on the way out; does not change what's stored in the
//     // ledger or how a row got created.
//     const expenseIds = [
//       ...new Set(
//         rows
//           .filter((r) => r.sourceType === "expense" && r.sourceId)
//           .map((r) => r.sourceId as string),
//       ),
//     ];
//     const receiptByExpenseId = new Map<string, string | null>();
//     // NEW - same batched lookup, now also carries billType so the
//     // ledger table/PDF can show and filter by it; the existing
//     // receiptUrl path above is untouched.
//     const billTypeByExpenseId = new Map<string, "gst" | "non_gst" | null>();
//     if (expenseIds.length) {
//       const expenses = await Expense.findAll({
//         where: { id: expenseIds },
//         attributes: ["id", "receiptUrl", "billType"],
//       });
//       for (const exp of expenses) {
//         receiptByExpenseId.set(exp.id, exp.receiptUrl);
//         billTypeByExpenseId.set(exp.id, exp.billType);
//       }
//     }
//     const entries = rows.map((r) => ({
//       ...r.toJSON(),
//       receiptUrl:
//         r.sourceType === "expense"
//           ? (receiptByExpenseId.get(r.sourceId ?? "") ?? null)
//           : null,
//       // NEW
//       billType:
//         r.sourceType === "expense"
//           ? (billTypeByExpenseId.get(r.sourceId ?? "") ?? null)
//           : null,
//     }));

//     return {
//       entries,
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   // Trusts the frozen closeDay() snapshot only when the day is
//   // GENUINELY closed right now - otherwise reads the live balance,
//   // the exact same authoritative source getBalances() reads from, so
//   // this can never disagree with the live page. Also returns
//   // expenseEntries, an itemized list of today's expenses, for the
//   // Cash Drawer report PDF/email.
//   async getDailySummary(tenantId: string, locationId: string, date: string) {
//     const entries = await CashDrawerLedger.findAll({
//       where: { tenantId, locationId, entryDate: date },
//       include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
//       order: [["createdAt", "ASC"]],
//     });

//     const sumOf = (type: CashMovementType, account: Account) =>
//       entries
//         .filter((e) => e.movementType === type && e.account === account)
//         .reduce((s, e) => s + parseFloat(e.amount), 0);

//     const day = await CashDrawerDay.findOne({
//       where: { tenantId, locationId, drawerDate: date },
//     });

//     const isClosed = day?.status === "closed";

//     let closingMain: number | null = null;
//     let closingPetty: number | null = null;

//     if (
//       isClosed &&
//       day?.systemClosingMain != null &&
//       day?.systemClosingPetty != null
//     ) {
//       closingMain = Number(day.systemClosingMain);
//       closingPetty = Number(day.systemClosingPetty);
//     } else {
//       const liveBalances = await CashDrawerBalance.findAll({
//         where: { tenantId, locationId },
//       });
//       const main = liveBalances.find((b) => b.account === "main");
//       const petty = liveBalances.find((b) => b.account === "petty");
//       closingMain = main ? Number(main.currentBalance) : null;
//       closingPetty = petty ? Number(petty.currentBalance) : null;
//     }

//     const expenseLedgerRows = entries.filter(
//       (e) => e.movementType === "expense",
//     );

//     // NEW - same receiptUrl lookup as listLedger() above, scoped to
//     // just today's expense-sourced rows, so the "Today's Expenses"
//     // table in the Cash Drawer PDF/email can carry a "view bill" link
//     // too. Read-only; no movement/balance logic touched.
//     const todayExpenseIds = [
//       ...new Set(
//         expenseLedgerRows
//           .filter((e) => e.sourceType === "expense" && e.sourceId)
//           .map((e) => e.sourceId as string),
//       ),
//     ];
//     const todayReceiptByExpenseId = new Map<string, string | null>();
//     // NEW - same extension as listLedger() above, so the "Today's
//     // Expenses" table in the Cash Drawer PDF/email can also show a
//     // GST/Non-GST tag, not just the bill link.
//     const todayBillTypeByExpenseId = new Map<
//       string,
//       "gst" | "non_gst" | null
//     >();
//     if (todayExpenseIds.length) {
//       const todayExpenses = await Expense.findAll({
//         where: { id: todayExpenseIds },
//         attributes: ["id", "receiptUrl", "billType"],
//       });
//       for (const exp of todayExpenses) {
//         todayReceiptByExpenseId.set(exp.id, exp.receiptUrl);
//         todayBillTypeByExpenseId.set(exp.id, exp.billType);
//       }
//     }

//     const expenseEntries = expenseLedgerRows.map((e) => ({
//       time: e.createdAt,
//       account: e.account as Account,
//       amount: Math.abs(parseFloat(e.amount)),
//       note: e.note || "Expense",
//       performedByName: (e as any).performer?.name ?? "—",
//       receiptUrl:
//         e.sourceType === "expense"
//           ? (todayReceiptByExpenseId.get(e.sourceId ?? "") ?? null)
//           : null,
//       // NEW
//       billType:
//         e.sourceType === "expense"
//           ? (todayBillTypeByExpenseId.get(e.sourceId ?? "") ?? null)
//           : null,
//     }));

//     // NEW (Phase E) - "Cash Sales" used to be one lump number, with no
//     // way to tell a manager (or a super admin reading the PDF/email)
//     // whether today's cash came mostly from card recharges, direct
//     // sales, or party/booking payments - all three now feed the same
//     // drawer (Phase B), so breaking it down by sourceType is genuinely
//     // new information, not just restating the total. Reuses the exact
//     // same movementType pair (cash_sale + its reversal) the total
//     // itself is built from, just grouped one level finer - so the
//     // three source amounts always sum to EXACTLY cashSalesTotal,
//     // never a rounding-prone separate computation.
//     const cashSaleEntries = entries.filter(
//       (e) =>
//         e.account === "main" &&
//         (e.movementType === "cash_sale" ||
//           e.movementType === "cash_sale_reversal"),
//     );
//     const sourceLabel: Record<string, string> = {
//       wallet_transaction: "Card Recharges & Reissues",
//       direct_sale: "Direct Sales",
//       booking_payment: "Party / Booking Payments",
//     };
//     const bySourceMap = new Map<string, number>();
//     for (const e of cashSaleEntries) {
//       const key = e.sourceType;
//       bySourceMap.set(key, (bySourceMap.get(key) ?? 0) + parseFloat(e.amount));
//     }
//     const cashSalesBySource = [...bySourceMap.entries()]
//       .map(([sourceType, amount]) => ({
//         sourceType,
//         label: sourceLabel[sourceType] ?? sourceType,
//         amount,
//       }))
//       .filter((s) => Math.abs(s.amount) > 0.004)
//       .sort((a, b) => b.amount - a.amount);

//     return {
//       date,
//       openingMain: day ? Number(day.openingMain) : null,
//       openingPetty: day ? Number(day.openingPetty) : null,
//       cashSalesTotal:
//         sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
//       cashSalesBySource,
//       expensesFromMain: Math.abs(
//         sumOf("expense", "main") + sumOf("expense_reversal", "main"),
//       ),
//       expensesFromPetty: Math.abs(
//         sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
//       ),
//       transferredToPetty: sumOf("transfer_in", "petty"),
//       // Cash moved between branches (store-to-store handover). Sent = left this
//       // branch, Received = arrived here, Returned = a cancelled handover coming back.
//       handoverSent: Math.abs(sumOf("handover_out", "main")),
//       handoverReceived: sumOf("handover_in", "main"),
//       handoverReturned: sumOf("handover_cancel", "main"),
//       expenseEntries,
//       closingMain,
//       closingPetty,
//       isClosed,
//       varianceMain:
//         isClosed && day?.varianceMain != null ? Number(day.varianceMain) : null,
//       variancePetty:
//         isClosed && day?.variancePetty != null
//           ? Number(day.variancePetty)
//           : null,
//     };
//   }

//   // FIXED - genuinely IST-aware default range here too.
//   async getRangeReport(
//     creator: CreatorContext,
//     filters: { locationId?: string; startDate?: string; endDate?: string },
//   ) {
//     if (
//       filters.locationId &&
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(filters.locationId)
//     ) {
//       throw new ForbiddenError(
//         "You don't have access to this branch's cash drawer",
//       );
//     }

//     const where: any = { tenantId: creator.tenantId };
//     if (creator.role !== "tenant_super_admin") {
//       where.locationId = { [Op.in]: creator.locationIds };
//     } else if (filters.locationId) {
//       where.locationId = filters.locationId;
//     }

//     const todayIso = istTodayISO();
//     const defaultStart = `${todayIso.slice(0, 7)}-01`;
//     const startDate = filters.startDate || defaultStart;
//     const endDate = filters.endDate || todayIso;
//     where.entryDate = { [Op.between]: [startDate, endDate] };

//     const entries = await CashDrawerLedger.findAll({ where });

//     const sumOf = (type: CashMovementType, account: Account) =>
//       entries
//         .filter((e) => e.movementType === type && e.account === account)
//         .reduce((s, e) => s + parseFloat(e.amount), 0);

//     const dayWhere: any = {
//       tenantId: creator.tenantId,
//       drawerDate: { [Op.between]: [startDate, endDate] },
//     };
//     if (where.locationId) dayWhere.locationId = where.locationId;

//     const days = await CashDrawerDay.findAll({
//       where: dayWhere,
//       include: [
//         { model: User, as: "closer", attributes: ["id", "name"] },
//         { model: User, as: "reopener", attributes: ["id", "name"] },
//       ],
//       order: [["drawerDate", "ASC"]],
//     });

//     return {
//       startDate,
//       endDate,
//       summary: {
//         totalCashSales:
//           sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
//         totalExpensesFromMain: Math.abs(
//           sumOf("expense", "main") + sumOf("expense_reversal", "main"),
//         ),
//         totalExpensesFromPetty: Math.abs(
//           sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
//         ),
//         totalTransferredToPetty: sumOf("transfer_in", "petty"),
//         totalHandoverSent: Math.abs(sumOf("handover_out", "main")),
//         totalHandoverReceived: sumOf("handover_in", "main"),
//         totalHandoverReturned: sumOf("handover_cancel", "main"),
//         totalManualAdjustments:
//           sumOf("manual_adjustment", "main") +
//           sumOf("manual_adjustment", "petty"),
//         daysWithVariance: days.filter(
//           (d) =>
//             (d.varianceMain != null &&
//               Math.abs(Number(d.varianceMain)) >= 0.01) ||
//             (d.variancePetty != null &&
//               Math.abs(Number(d.variancePetty)) >= 0.01),
//         ).length,
//         // The direct count of "manager didn't check" days, so it
//         // surfaces at a glance instead of requiring a row-by-row scan
//         // of dailyBreakdown below.
//         daysNotClosed: days.filter((d) => d.status !== "closed").length,
//       },
//       dailyBreakdown: days.map((d) => ({
//         date: d.drawerDate,
//         openingMain: Number(d.openingMain),
//         openingPetty: Number(d.openingPetty),
//         closingMain:
//           d.systemClosingMain != null ? Number(d.systemClosingMain) : null,
//         closingPetty:
//           d.systemClosingPetty != null ? Number(d.systemClosingPetty) : null,
//         countedMain: d.countedMain != null ? Number(d.countedMain) : null,
//         countedPetty: d.countedPetty != null ? Number(d.countedPetty) : null,
//         varianceMain: d.varianceMain != null ? Number(d.varianceMain) : null,
//         variancePetty: d.variancePetty != null ? Number(d.variancePetty) : null,
//         varianceNote: d.varianceNote,
//         status: d.status,
//         closedByName: (d as any).closer?.name ?? null,
//         closedAt: d.closedAt,
//         reopenedByName: (d as any).reopener?.name ?? null,
//         reopenedAt: d.reopenedAt,
//         reopenReason: d.reopenReason,
//       })),
//     };
//   }
// }

// export default new CashDrawerService();

// // // export default new CashDrawerService();

// // import { Op, Transaction } from "sequelize";
// // import sequelize from "../db/models/sequelize";
// // import CashDrawerBalance from "../db/models/cashDrawerBalance";
// // import CashDrawerLedger, {
// //   CashMovementType,
// // } from "../db/models/cashDrawerLedger";
// // import CashDrawerDay from "../db/models/cashDrawerDay";
// // import User from "../db/models/user";
// // import PaymentSplit from "../db/models/paymentSplit";
// // // NEW - read-only lookup only (never written to from this file). Used
// // // solely to attach the originating expense's receiptUrl onto
// // // expense-sourced ledger rows in listLedger()/getDailySummary() below,
// // // so the Cash Drawer page/PDF can show a "view bill" link. Does NOT
// // // touch applyCashMovement/reverseMovementsForSource or any other
// // // cash-movement write path.
// // import Expense from "../db/models/expense";
// // import { istTodayISO } from "../utils/date.util";
// // import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";

// // type Account = "main" | "petty";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // interface ApplyMovementParams {
// //   tenantId: string;
// //   locationId: string;
// //   account: Account;
// //   amount: number; // signed - positive=inflow, negative=outflow
// //   movementType: CashMovementType;
// //   // NEW (Phase B) - "direct_sale" and "booking_payment" join the
// //   // existing five origins a cash movement can come from.
// //   sourceType:
// //     | "wallet_transaction"
// //     | "expense"
// //     | "transfer"
// //     | "manual"
// //     | "opening"
// //     | "direct_sale"
// //     | "booking_payment"
// //     | "handover";
// //   sourceId?: string | null;
// //   performedBy?: string | null;
// //   note?: string | null;
// //   entryDate?: string; // defaults to today (IST)
// //   allowNegative?: boolean;
// // }

// // // FIXED - the actual root cause behind Oct 4's post-midnight cash
// // // movements silently landing in the "2026-10-03" bucket. new
// // // Date().toISOString().slice(0, 10) genuinely computes today's date
// // // in the SERVER's UTC clock, not IST - so between midnight and
// // // 5:30am IST, every "today" computed this way was still YESTERDAY's
// // // date.
// // // FIXED (Phase D1) - istTodayISO used to be defined locally, right
// // // here - now the shared src/utils/date.util.ts (imported above), the
// // // same one eod.service.ts and every other file fixed in this pass
// // // now uses too.

// // // The actual fix for the "No connection to the server" incident.
// // // Serializes cash movements per (tenant, location, account) in this
// // // process's own memory. Several near-simultaneous cash recharges at
// // // one branch were each opening their own DB transaction and piling
// // // up waiting on the SAME row's lock (cash_drawer_balances has exactly
// // // one row per branch+account) - many connections all "open but
// // // blocked waiting for a lock" put the same pressure on the DB server
// // // as a too-small pool, regardless of what pool.max is actually
// // // configured to. Now only one DB transaction for a given balance row
// // // is ever in flight from this process; everything else queues
// // // cheaply in memory instead of holding a DB connection hostage.
// // //
// // // Note: this protects a single running server instance. If this app
// // // is ever scaled to multiple instances/replicas, the DB-level row
// // // lock inside applyCashMovementLocked() remains the correctness
// // // guarantee across instances - this queue is a performance layer on
// // // top of it, not a replacement for it.
// // const movementQueues = new Map<string, Promise<unknown>>();

// // function serializeMovement<T>(key: string, fn: () => Promise<T>): Promise<T> {
// //   const previous = movementQueues.get(key) ?? Promise.resolve();
// //   const run = previous.then(fn, fn); // run fn regardless of the previous call's outcome
// //   // Store a version that never rejects, so one failed movement never
// //   // poisons the queue for the NEXT caller on the same key.
// //   movementQueues.set(
// //     key,
// //     run.catch(() => undefined),
// //   );
// //   return run;
// // }

// // class CashDrawerService {
// //   // ══════════════════════════════════════════════════════════════
// //   // THE SINGLE CHOKE POINT. Every cash movement in the ENTIRE app -
// //   // cash sales, expenses, transfers, manual adjustments, opening
// //   // seeds - goes through this one function. No other code anywhere
// //   // is allowed to touch cash_drawer_balances directly.
// //   // ══════════════════════════════════════════════════════════════
// //   async applyCashMovement(
// //     params: ApplyMovementParams,
// //   ): Promise<CashDrawerLedger> {
// //     const key = `${params.tenantId}:${params.locationId}:${params.account}`;
// //     return serializeMovement(key, () => this.applyCashMovementLocked(params));
// //   }

// //   private async applyCashMovementLocked(
// //     params: ApplyMovementParams,
// //   ): Promise<CashDrawerLedger> {
// //     // FIXED - genuinely IST-aware now, not server-UTC.
// //     const entryDate = params.entryDate ?? istTodayISO();

// //     // Quick unlocked pre-check, outside the transaction - keeps the
// //     // actual lock-holding transaction below as short as possible.
// //     const dayCheck = await CashDrawerDay.findOne({
// //       where: {
// //         tenantId: params.tenantId,
// //         locationId: params.locationId,
// //         drawerDate: entryDate,
// //       },
// //     });
// //     if (dayCheck && dayCheck.status === "closed") {
// //       throw new BadRequestError(
// //         `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
// //       );
// //     }

// //     return sequelize.transaction((t: Transaction) =>
// //       this.postMovement(params, t, entryDate),
// //     );
// //   }

// //   // Same as applyCashMovement, but runs INSIDE a transaction the caller already
// //   // opened - so a business row (e.g. a cash handover) and its ledger entry
// //   // commit or roll back together. Used by the cash-handover flow only; the
// //   // normal movement path above is unchanged. The DB row lock (FOR UPDATE) is
// //   // what keeps concurrent movements safe, so the in-process queue is not needed.
// //   async applyCashMovementInTx(
// //     params: ApplyMovementParams,
// //     t: Transaction,
// //   ): Promise<CashDrawerLedger> {
// //     const entryDate = params.entryDate ?? istTodayISO();
// //     const dayCheck = await CashDrawerDay.findOne({
// //       where: {
// //         tenantId: params.tenantId,
// //         locationId: params.locationId,
// //         drawerDate: entryDate,
// //       },
// //       transaction: t,
// //     });
// //     if (dayCheck && dayCheck.status === "closed") {
// //       throw new BadRequestError(
// //         `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
// //       );
// //     }
// //     return this.postMovement(params, t, entryDate);
// //   }

// //   private async postMovement(
// //     params: ApplyMovementParams,
// //     t: Transaction,
// //     entryDate: string,
// //   ): Promise<CashDrawerLedger> {
// //     // Row-lock the balance record - this is what makes two
// //     // simultaneous expenses/transfers safe. FOR UPDATE blocks any
// //     // other transaction from reading this same row until this one
// //     // commits or rolls back. Now serialized in-process too (above),
// //     // so this lock is genuinely rarely contended in practice.
// //     let balanceRow = await CashDrawerBalance.findOne({
// //       where: {
// //         tenantId: params.tenantId,
// //         locationId: params.locationId,
// //         account: params.account,
// //       },
// //       transaction: t,
// //       lock: t.LOCK.UPDATE,
// //     });

// //     if (!balanceRow) {
// //       // First-ever movement for this branch+account - genuinely
// //       // only legitimate for an "opening" seed.
// //       if (params.sourceType !== "opening") {
// //         throw new BadRequestError(
// //           "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
// //         );
// //       }
// //       balanceRow = await CashDrawerBalance.create(
// //         {
// //           tenantId: params.tenantId,
// //           locationId: params.locationId,
// //           account: params.account,
// //           currentBalance: "0.00",
// //         } as any,
// //         { transaction: t },
// //       );
// //     }

// //     const currentBalance = parseFloat(balanceRow.currentBalance);
// //     const newBalance = Number((currentBalance + params.amount).toFixed(2));

// //     if (newBalance < 0 && !params.allowNegative) {
// //       throw new BadRequestError(
// //         `This would take the ${params.account === "main" ? "main cash" : "petty cash"} balance negative (currently ₹${currentBalance.toFixed(2)}, this would deduct ₹${Math.abs(params.amount).toFixed(2)}). Not allowed.`,
// //       );
// //     }

// //     await balanceRow.update(
// //       { currentBalance: newBalance.toFixed(2) },
// //       { transaction: t },
// //     );

// //     return CashDrawerLedger.create(
// //       {
// //         tenantId: params.tenantId,
// //         locationId: params.locationId,
// //         entryDate,
// //         account: params.account,
// //         movementType: params.movementType,
// //         amount: params.amount.toFixed(2),
// //         balanceAfter: newBalance.toFixed(2),
// //         sourceType: params.sourceType,
// //         sourceId: params.sourceId ?? null,
// //         performedBy: params.performedBy ?? null,
// //         note: params.note ?? null,
// //       } as any,
// //       { transaction: t },
// //     );
// //   }

// //   // Reverses every still-active ledger entry tied to a given source
// //   // (an expense being edited/deleted, a wallet transaction being
// //   // reversed, a booking payment's tender corrected away from cash)
// //   // by inserting offsetting entries - never touches the original
// //   // rows.
// //   // FIXED (Phase B) - sourceType's union grew to include
// //   // "direct_sale" and "booking_payment" (see below), but the
// //   // reversalType ternary here used to be `sourceType ===
// //   // "wallet_transaction" ? "cash_sale_reversal" : "expense_reversal"`
// //   // - meaning a direct-sale or booking-payment reversal would have
// //   // been mislabeled "expense_reversal" the moment either source type
// //   // started calling this function. Now only a genuine "expense"
// //   // reverses as "expense_reversal"; every sale-shaped origin
// //   // (wallet_transaction, direct_sale, booking_payment) reverses as
// //   // "cash_sale_reversal", which is what it actually is.
// //   async reverseMovementsForSource(
// //     sourceType:
// //       | "wallet_transaction"
// //       | "expense"
// //       | "direct_sale"
// //       | "booking_payment",
// //     sourceId: string,
// //     performedBy: string | null,
// //     note: string,
// //   ) {
// //     const entries = await CashDrawerLedger.findAll({
// //       where: { sourceType, sourceId },
// //     });
// //     const netByAccount: Record<string, number> = {};
// //     for (const e of entries) {
// //       netByAccount[e.account] =
// //         (netByAccount[e.account] || 0) + parseFloat(e.amount);
// //     }
// //     for (const [account, net] of Object.entries(netByAccount)) {
// //       if (Math.abs(net) < 0.005) continue;
// //       const sample = entries.find((e) => e.account === account)!;
// //       const reversalType: CashMovementType =
// //         sourceType === "expense" ? "expense_reversal" : "cash_sale_reversal";
// //       await this.applyCashMovement({
// //         tenantId: sample.tenantId,
// //         locationId: sample.locationId,
// //         account: account as Account,
// //         amount: -net,
// //         movementType: reversalType,
// //         sourceType,
// //         sourceId,
// //         performedBy,
// //         note,
// //         allowNegative: true,
// //       });
// //     }
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Called from WalletTransaction's Sequelize hooks (see
// //   // src/services/cashDrawerHooks.service.ts) - never called directly
// //   // by any controller.
// //   // ══════════════════════════════════════════════════════════════
// //   // FIXED (Phase B) - a split-payment (paymentMode "MIXED") sale used
// //   // to be silently skipped entirely (`tx.paymentMode !== "CASH"` was
// //   // true for "MIXED" too), so the cash PORTION of a split sale never
// //   // reached the drawer at all - confirmed by reading this check
// //   // directly before fixing it. Now reads the actual CASH-tender split
// //   // row(s) for this transaction and records exactly that amount, not
// //   // the sale's full value. A sale paid entirely by card/UPI (no splits
// //   // at all, paymentMode "CARD"/"UPI") still correctly records nothing,
// //   // same as before.
// //   async recordCashSaleFromTransaction(tx: {
// //     id: string;
// //     tenantId: string;
// //     locationId: string;
// //     type: string;
// //     paymentMode: string | null;
// //     finalAmount: string;
// //     isReversed: boolean;
// //     cashierId: string | null;
// //   }) {
// //     const isRevenueType = tx.type === "recharge" || tx.type === "reissue_fee";
// //     if (!isRevenueType || tx.isReversed) return;

// //     let cashAmount: number;
// //     let note: string;
// //     if (tx.paymentMode === "CASH") {
// //       cashAmount = Number(tx.finalAmount);
// //       note = `Cash ${tx.type}`;
// //     } else if (tx.paymentMode === "MIXED") {
// //       const cashSplits = await PaymentSplit.findAll({
// //         where: {
// //           transactionId: tx.id,
// //           sourceType: "wallet_transaction",
// //           paymentMode: "CASH",
// //         },
// //       });
// //       cashAmount = cashSplits.reduce((s, r) => s + Number(r.amount), 0);
// //       if (cashAmount <= 0) return; // split sale with no cash leg at all
// //       note = `Cash ${tx.type} (split payment)`;
// //     } else {
// //       return; // CARD / UPI / null - no cash involved
// //     }

// //     const already = await CashDrawerLedger.findOne({
// //       where: {
// //         sourceType: "wallet_transaction",
// //         sourceId: tx.id,
// //         movementType: "cash_sale",
// //       },
// //     });
// //     if (already) return;

// //     try {
// //       await this.applyCashMovement({
// //         tenantId: tx.tenantId,
// //         locationId: tx.locationId,
// //         account: "main",
// //         amount: cashAmount,
// //         movementType: "cash_sale",
// //         sourceType: "wallet_transaction",
// //         sourceId: tx.id,
// //         performedBy: tx.cashierId,
// //         note,
// //         allowNegative: true,
// //       });
// //     } catch (err) {
// //       console.error("[CashDrawer] Failed to record cash sale:", err);
// //     }
// //   }

// //   async reverseCashSaleForTransaction(
// //     transactionId: string,
// //     performedBy: string | null,
// //   ) {
// //     try {
// //       await this.reverseMovementsForSource(
// //         "wallet_transaction",
// //         transactionId,
// //         performedBy,
// //         "Transaction reversed",
// //       );
// //     } catch (err) {
// //       console.error("[CashDrawer] Failed to reverse cash sale:", err);
// //     }
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW (Phase B) - direct sales (a prize or inventory item sold for
// //   // cash instead of tickets) used to never reach the drawer at all;
// //   // there was no hook on DirectSale, period. Called from
// //   // src/services/cashDrawerHooks.service.ts, same afterCommit-deferred
// //   // pattern as recordCashSaleFromTransaction above. Same split-payment
// //   // handling too - a MIXED direct sale only records its CASH leg.
// //   // directSale.service.ts has no void/reversal path today (confirmed
// //   // directly - only createDirectSale and listDirectSales exist), so
// //   // there is deliberately no reverseCashForDirectSale companion yet;
// //   // add one together with that reversal feature when it exists.
// //   // ══════════════════════════════════════════════════════════════
// //   async recordCashForDirectSale(sale: {
// //     id: string;
// //     tenantId: string;
// //     locationId: string;
// //     paymentMode: string;
// //     totalAmount: string;
// //     cashierId: string | null;
// //   }) {
// //     let cashAmount: number;
// //     let note: string;
// //     if (sale.paymentMode === "CASH") {
// //       cashAmount = Number(sale.totalAmount);
// //       note = "Cash direct sale";
// //     } else if (sale.paymentMode === "MIXED") {
// //       const cashSplits = await PaymentSplit.findAll({
// //         where: {
// //           transactionId: sale.id,
// //           sourceType: "direct_sale",
// //           paymentMode: "CASH",
// //         },
// //       });
// //       cashAmount = cashSplits.reduce((s, r) => s + Number(r.amount), 0);
// //       if (cashAmount <= 0) return;
// //       note = "Cash direct sale (split payment)";
// //     } else {
// //       return;
// //     }

// //     const already = await CashDrawerLedger.findOne({
// //       where: {
// //         sourceType: "direct_sale",
// //         sourceId: sale.id,
// //         movementType: "cash_sale",
// //       },
// //     });
// //     if (already) return;

// //     try {
// //       await this.applyCashMovement({
// //         tenantId: sale.tenantId,
// //         locationId: sale.locationId,
// //         account: "main",
// //         amount: cashAmount,
// //         movementType: "cash_sale",
// //         sourceType: "direct_sale",
// //         sourceId: sale.id,
// //         performedBy: sale.cashierId,
// //         note,
// //         allowNegative: true,
// //       });
// //     } catch (err) {
// //       console.error("[CashDrawer] Failed to record direct sale cash:", err);
// //     }
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW (Phase B) - booking advance/payment collection (party
// //   // bookings) used to never reach the drawer at all either; no hook
// //   // existed on BookingPayment. Called from cashDrawerHooks.service.ts.
// //   // No split-payment concept exists for booking payments today (one
// //   // tender per BookingPayment row - 'cash' | 'card' | 'upi'), so this
// //   // is simpler than the two above: the full amount or nothing.
// //   // ══════════════════════════════════════════════════════════════
// //   async recordCashForBookingPayment(payment: {
// //     id: string;
// //     tenantId: string;
// //     locationId: string;
// //     tender: string;
// //     amount: string;
// //     recordedBy: string;
// //     guestName?: string | null; // NEW - shown in the drawer note
// //   }) {
// //     if (payment.tender !== "cash") return;

// //     const already = await CashDrawerLedger.findOne({
// //       where: {
// //         sourceType: "booking_payment",
// //         sourceId: payment.id,
// //         movementType: "cash_sale",
// //       },
// //     });
// //     if (already) return;

// //     try {
// //       await this.applyCashMovement({
// //         tenantId: payment.tenantId,
// //         locationId: payment.locationId,
// //         account: "main",
// //         amount: Number(payment.amount),
// //         movementType: "cash_sale",
// //         sourceType: "booking_payment",
// //         sourceId: payment.id,
// //         performedBy: payment.recordedBy,
// //         // CHANGED - names the party so the ledger reads "Party advance - Meher".
// //         note: payment.guestName
// //           ? `Party advance / payment - ${payment.guestName}`.slice(0, 200)
// //           : "Cash booking payment",
// //         allowNegative: true,
// //       });
// //     } catch (err) {
// //       console.error("[CashDrawer] Failed to record booking payment cash:", err);
// //     }
// //   }

// //   // NEW (Phase B) - mirrors WalletTransaction's payment-mode-edit
// //   // reconciliation (see cashDrawerHooks.service.ts's afterUpdate hook)
// //   // for booking.service.ts's editPaymentTender(): a mistaken tender
// //   // corrected after the fact (advance genuinely taken by UPI, typed
// //   // in as cash in the rush) now actually moves money in or out of the
// //   // drawer to match, instead of leaving a stale entry behind.
// //   async reconcileBookingPaymentTenderChange(payment: {
// //     id: string;
// //     tenantId: string;
// //     locationId: string;
// //     amount: string;
// //     previousTender: string | undefined;
// //     newTender: string;
// //     performedBy: string | null;
// //   }) {
// //     try {
// //       if (payment.previousTender === "cash" && payment.newTender !== "cash") {
// //         await this.reverseMovementsForSource(
// //           "booking_payment",
// //           payment.id,
// //           payment.performedBy,
// //           "Payment tender corrected",
// //         );
// //       } else if (
// //         payment.previousTender !== "cash" &&
// //         payment.newTender === "cash"
// //       ) {
// //         await this.applyCashMovement({
// //           tenantId: payment.tenantId,
// //           locationId: payment.locationId,
// //           account: "main",
// //           amount: Number(payment.amount),
// //           movementType: "cash_sale",
// //           sourceType: "booking_payment",
// //           sourceId: payment.id,
// //           performedBy: payment.performedBy,
// //           note: "Cash booking payment (tender corrected)",
// //           allowNegative: true,
// //         });
// //       }
// //     } catch (err) {
// //       console.error(
// //         "[CashDrawer] Failed to reconcile booking payment tender change:",
// //         err,
// //       );
// //     }
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Public API - called from cashDrawer.controller.ts
// //   // ══════════════════════════════════════════════════════════════

// //   private assertCanAccess(creator: CreatorContext, locationId: string) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You can only manage your own branch's cash drawer",
// //       );
// //     }
// //   }

// //   async getBalances(creator: CreatorContext, locationId: string) {
// //     this.assertCanAccess(creator, locationId);
// //     const rows = await CashDrawerBalance.findAll({
// //       where: { tenantId: creator.tenantId, locationId },
// //     });
// //     const main = rows.find((r) => r.account === "main");
// //     const petty = rows.find((r) => r.account === "petty");
// //     return {
// //       initialized: rows.length > 0,
// //       main: main ? Number(main.currentBalance) : 0,
// //       petty: petty ? Number(petty.currentBalance) : 0,
// //     };
// //   }

// //   async initializeDrawer(
// //     creator: CreatorContext,
// //     locationId: string,
// //     openingMain: number,
// //     openingPetty: number,
// //   ) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only a super admin can set up a branch's cash drawer",
// //       );
// //     }
// //     const existing = await CashDrawerBalance.findOne({
// //       where: { tenantId: creator.tenantId, locationId },
// //     });
// //     if (existing) {
// //       throw new BadRequestError(
// //         "This branch's cash drawer is already set up. Use an adjustment entry for corrections instead.",
// //       );
// //     }
// //     if (openingMain < 0 || openingPetty < 0) {
// //       throw new BadRequestError("Opening amounts can't be negative");
// //     }

// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account: "main",
// //       amount: openingMain,
// //       movementType: "opening_balance",
// //       sourceType: "opening",
// //       performedBy: creator.userId,
// //       note: "Initial drawer setup",
// //       allowNegative: true,
// //     });
// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account: "petty",
// //       amount: openingPetty,
// //       movementType: "opening_balance",
// //       sourceType: "opening",
// //       performedBy: creator.userId,
// //       note: "Initial drawer setup",
// //       allowNegative: true,
// //     });

// //     return this.getBalances(creator, locationId);
// //   }

// //   async transferToPetty(
// //     creator: CreatorContext,
// //     locationId: string,
// //     amount: number,
// //     note?: string,
// //   ) {
// //     this.assertCanAccess(creator, locationId);
// //     if (amount <= 0)
// //       throw new BadRequestError("Transfer amount must be positive");

// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account: "main",
// //       amount: -amount,
// //       movementType: "transfer_out",
// //       sourceType: "transfer",
// //       performedBy: creator.userId,
// //       note: note || "Transfer to petty cash",
// //     });
// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account: "petty",
// //       amount,
// //       movementType: "transfer_in",
// //       sourceType: "transfer",
// //       performedBy: creator.userId,
// //       note: note || "Transfer from main cash",
// //       allowNegative: true,
// //     });
// //     return this.getBalances(creator, locationId);
// //   }

// //   async manualAdjustment(
// //     creator: CreatorContext,
// //     locationId: string,
// //     account: Account,
// //     amount: number,
// //     reason: string,
// //   ) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only a super admin can make a manual cash adjustment",
// //       );
// //     }
// //     if (!reason || reason.trim().length < 5) {
// //       throw new BadRequestError(
// //         "A genuine reason (5+ characters) is required for a manual adjustment",
// //       );
// //     }
// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account,
// //       amount,
// //       movementType: "manual_adjustment",
// //       sourceType: "manual",
// //       performedBy: creator.userId,
// //       note: reason,
// //       allowNegative: true,
// //     });
// //     return this.getBalances(creator, locationId);
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Daily open/close/reconcile
// //   // ══════════════════════════════════════════════════════════════

// //   // FIXED - genuinely IST-aware "today" now (istTodayISO()), fixing
// //   // both the page-load-right-after-midnight record-creation issue
// //   // AND genuinely deriving the TRUE opening balance (current live
// //   // balance minus everything that has genuinely happened today per
// //   // the immutable ledger) instead of blindly snapshotting whatever
// //   // the live balance happens to be at whatever moment this first
// //   // runs that day.
// //   async getOrOpenToday(creator: CreatorContext, locationId: string) {
// //     this.assertCanAccess(creator, locationId);
// //     const today = istTodayISO();

// //     let day = await CashDrawerDay.findOne({
// //       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
// //     });
// //     if (day) return day;

// //     const balances = await this.getBalances(creator, locationId);
// //     if (!balances.initialized) {
// //       throw new BadRequestError(
// //         "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
// //       );
// //     }

// //     const todaysEntries = await CashDrawerLedger.findAll({
// //       where: { tenantId: creator.tenantId, locationId, entryDate: today },
// //     });
// //     const todaysNet = (account: Account) =>
// //       todaysEntries
// //         .filter((e) => e.account === account)
// //         .reduce((s, e) => s + parseFloat(e.amount), 0);

// //     const trueOpeningMain = Number(
// //       (balances.main - todaysNet("main")).toFixed(2),
// //     );
// //     const trueOpeningPetty = Number(
// //       (balances.petty - todaysNet("petty")).toFixed(2),
// //     );

// //     day = await CashDrawerDay.create({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       drawerDate: today,
// //       openingMain: trueOpeningMain.toFixed(2),
// //       openingPetty: trueOpeningPetty.toFixed(2),
// //     } as any);
// //     return day;
// //   }

// //   async closeDay(
// //     creator: CreatorContext,
// //     locationId: string,
// //     countedMain: number,
// //     countedPetty: number,
// //     varianceNote?: string,
// //   ) {
// //     this.assertCanAccess(creator, locationId);
// //     const day = await this.getOrOpenToday(creator, locationId);
// //     if (day.status === "closed") {
// //       throw new BadRequestError("Today's drawer is already closed");
// //     }

// //     const balances = await this.getBalances(creator, locationId);
// //     const varianceMain = Number((countedMain - balances.main).toFixed(2));
// //     const variancePetty = Number((countedPetty - balances.petty).toFixed(2));
// //     const hasVariance =
// //       Math.abs(varianceMain) >= 0.01 || Math.abs(variancePetty) >= 0.01;

// //     if (hasVariance && (!varianceNote || varianceNote.trim().length < 5)) {
// //       throw new BadRequestError(
// //         `There's a variance (Main: ₹${varianceMain}, Petty: ₹${variancePetty}) - a note explaining it is required before closing.`,
// //       );
// //     }

// //     await day.update({
// //       status: "closed",
// //       systemClosingMain: balances.main.toFixed(2),
// //       systemClosingPetty: balances.petty.toFixed(2),
// //       countedMain: countedMain.toFixed(2),
// //       countedPetty: countedPetty.toFixed(2),
// //       varianceMain: varianceMain.toFixed(2),
// //       variancePetty: variancePetty.toFixed(2),
// //       varianceNote: varianceNote || null,
// //       closedBy: creator.userId,
// //       closedAt: new Date(),
// //     });

// //     return day;
// //   }

// //   // Unlocks today's drawer if it was closed by mistake or genuinely
// //   // too early. Super-admin only, real reason mandatory - reopening is
// //   // a meaningful audit event in its own right, exactly like closing
// //   // is. FIXED - genuinely IST-aware "today" here too.
// //   async reopenDay(creator: CreatorContext, locationId: string, reason: string) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError("Only a super admin can reopen a closed drawer");
// //     }
// //     if (!reason || reason.trim().length < 5) {
// //       throw new BadRequestError(
// //         "A genuine reason (5+ characters) is required to reopen a closed day",
// //       );
// //     }
// //     this.assertCanAccess(creator, locationId);
// //     const today = istTodayISO();

// //     const day = await CashDrawerDay.findOne({
// //       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
// //     });
// //     if (!day) {
// //       throw new BadRequestError("No drawer record exists for today to reopen");
// //     }
// //     if (day.status !== "closed") {
// //       throw new BadRequestError("Today's drawer isn't closed");
// //     }

// //     await day.update({
// //       status: "open",
// //       reopenedBy: creator.userId,
// //       reopenedAt: new Date(),
// //       reopenReason: reason.trim(),
// //     });
// //     return day;
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Super-admin correction tool for a day's opening balance.
// //   // Genuinely TWO modes:
// //   //   - Auto (default): recalculates from the immutable ledger - the
// //   //     same provably-correct logic getOrOpenToday() now uses, for
// //   //     fixing a CashDrawerDay record created BEFORE that fix
// //   //     shipped.
// //   //   - Manual: when manualOpeningMain/manualOpeningPetty are BOTH
// //   //     provided, those exact numbers are used instead - genuinely an
// //   //     escape hatch for the rare case the ledger itself is missing
// //   //     something (a movement that predates when tracking started)
// //   //     and the auto-derived number still doesn't match physical
// //   //     reality.
// //   // Only works on an OPEN day - a closed day's numbers are a
// //   // finalized audit record, so this stays blocked until reopenDay()
// //   // is used first.
// //   // ══════════════════════════════════════════════════════════════
// //   async recalculateDayOpening(
// //     creator: CreatorContext,
// //     locationId: string,
// //     date: string,
// //     manualOpeningMain?: number,
// //     manualOpeningPetty?: number,
// //   ) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only a super admin can correct a day's opening balance",
// //       );
// //     }
// //     this.assertCanAccess(creator, locationId);

// //     const day = await CashDrawerDay.findOne({
// //       where: { tenantId: creator.tenantId, locationId, drawerDate: date },
// //     });
// //     if (!day) {
// //       throw new BadRequestError(
// //         `No drawer record exists for ${date} to correct`,
// //       );
// //     }
// //     if (day.status === "closed") {
// //       throw new BadRequestError(
// //         `${date} is closed - reopen it first before correcting its opening balance`,
// //       );
// //     }

// //     const isManual =
// //       manualOpeningMain !== undefined && manualOpeningPetty !== undefined;

// //     if (isManual) {
// //       if (manualOpeningMain! < 0 || manualOpeningPetty! < 0) {
// //         throw new BadRequestError("Opening amounts can't be negative");
// //       }
// //     }

// //     let correctedOpeningMain: number;
// //     let correctedOpeningPetty: number;

// //     if (isManual) {
// //       correctedOpeningMain = Number(manualOpeningMain!.toFixed(2));
// //       correctedOpeningPetty = Number(manualOpeningPetty!.toFixed(2));
// //     } else {
// //       // Genuinely the same auto-derivation getOrOpenToday() uses:
// //       // true opening = current live balance minus everything that's
// //       // genuinely happened on this date per the ledger.
// //       const balances = await this.getBalances(creator, locationId);
// //       const daysEntries = await CashDrawerLedger.findAll({
// //         where: { tenantId: creator.tenantId, locationId, entryDate: date },
// //       });
// //       const netOf = (account: Account) =>
// //         daysEntries
// //           .filter((e) => e.account === account)
// //           .reduce((s, e) => s + parseFloat(e.amount), 0);

// //       correctedOpeningMain = Number((balances.main - netOf("main")).toFixed(2));
// //       correctedOpeningPetty = Number(
// //         (balances.petty - netOf("petty")).toFixed(2),
// //       );
// //     }

// //     const before = {
// //       openingMain: Number(day.openingMain),
// //       openingPetty: Number(day.openingPetty),
// //     };

// //     await day.update({
// //       openingMain: correctedOpeningMain.toFixed(2),
// //       openingPetty: correctedOpeningPetty.toFixed(2),
// //     });

// //     return {
// //       date,
// //       before,
// //       after: {
// //         openingMain: correctedOpeningMain,
// //         openingPetty: correctedOpeningPetty,
// //       },
// //       isManual,
// //       corrected: true,
// //     };
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Reports / listing
// //   // ══════════════════════════════════════════════════════════════

// //   // FIXED - genuinely IST-aware default date range now, so "today"
// //   // in the ledger filters always matches the day the backend
// //   // genuinely considers "today" everywhere else (the "Today" preset
// //   // on the Cash Drawer page relies on this).
// //   async listLedger(
// //     creator: CreatorContext,
// //     filters: {
// //       locationId?: string;
// //       account?: Account;
// //       movementType?: CashMovementType;
// //       startDate?: string;
// //       endDate?: string;
// //       page?: number;
// //       pageSize?: number;
// //       // NEW - purely a read-side filter on top of the existing ledger
// //       // query. "gst"/"non_gst" only ever matches sourceType==="expense"
// //       // rows whose Expense is tagged that way; "no_bill" matches
// //       // expense rows with no receipt photo at all (checks receiptUrl,
// //       // not billType - same "don't miscount an untagged-but-real
// //       // receipt as no bill" rule as expenseReport.service.ts).
// //       billType?: "gst" | "non_gst" | "no_bill";
// //     },
// //   ) {
// //     const where: any = { tenantId: creator.tenantId };

// //     if (creator.role !== "tenant_super_admin") {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     } else if (filters.locationId) {
// //       where.locationId = filters.locationId;
// //     }

// //     if (filters.account) where.account = filters.account;
// //     if (filters.movementType) where.movementType = filters.movementType;

// //     // NEW - billType lives on the Expense row, not the ledger row
// //     // itself (sourceId is how a ledger row points back at its
// //     // Expense), so this is resolved as a separate, read-only lookup:
// //     // find which Expense rows qualify, then restrict the ledger query
// //     // to entries sourced from those expenses. Every other movement
// //     // type (cash sales, transfers, etc.) is correctly excluded
// //     // entirely whenever this filter is active - that's intended, since
// //     // those have no bill concept.
// //     if (
// //       filters.billType === "gst" ||
// //       filters.billType === "non_gst" ||
// //       filters.billType === "no_bill"
// //     ) {
// //       const expenseWhere: any = { tenantId: creator.tenantId };
// //       if (filters.billType === "no_bill") {
// //         expenseWhere.receiptUrl = null;
// //       } else {
// //         expenseWhere.billType = filters.billType;
// //       }
// //       const matchingExpenses = await Expense.findAll({
// //         where: expenseWhere,
// //         attributes: ["id"],
// //       });
// //       const matchingIds = matchingExpenses.map((e) => e.id);
// //       where.sourceType = "expense";
// //       if (matchingIds.length === 0) {
// //         // No expense qualifies at all - force a guaranteed-empty
// //         // result the same safe way the rest of this codebase does,
// //         // rather than relying on how the DB driver handles `IN ()`.
// //         where.id = null;
// //       } else {
// //         where.sourceId = { [Op.in]: matchingIds };
// //       }
// //     }

// //     const todayIso = istTodayISO();
// //     const defaultStart = `${todayIso.slice(0, 7)}-01`;
// //     where.entryDate = {
// //       [Op.between]: [
// //         filters.startDate || defaultStart,
// //         filters.endDate || todayIso,
// //       ],
// //     };

// //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// //     const pageSize =
// //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// //     const { rows, count } = await CashDrawerLedger.findAndCountAll({
// //       where,
// //       include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });

// //     // NEW - every expense-sourced ledger row already carries the
// //     // originating expense's id in sourceId (sourceType "expense") -
// //     // this batch-fetches just that expense's receiptUrl so the ledger
// //     // table/PDF can show a "view bill" link. Purely a read-side
// //     // enrichment on the way out; does not change what's stored in the
// //     // ledger or how a row got created.
// //     const expenseIds = [
// //       ...new Set(
// //         rows
// //           .filter((r) => r.sourceType === "expense" && r.sourceId)
// //           .map((r) => r.sourceId as string),
// //       ),
// //     ];
// //     const receiptByExpenseId = new Map<string, string | null>();
// //     // NEW - same batched lookup, now also carries billType so the
// //     // ledger table/PDF can show and filter by it; the existing
// //     // receiptUrl path above is untouched.
// //     const billTypeByExpenseId = new Map<string, "gst" | "non_gst" | null>();
// //     if (expenseIds.length) {
// //       const expenses = await Expense.findAll({
// //         where: { id: expenseIds },
// //         attributes: ["id", "receiptUrl", "billType"],
// //       });
// //       for (const exp of expenses) {
// //         receiptByExpenseId.set(exp.id, exp.receiptUrl);
// //         billTypeByExpenseId.set(exp.id, exp.billType);
// //       }
// //     }
// //     const entries = rows.map((r) => ({
// //       ...r.toJSON(),
// //       receiptUrl:
// //         r.sourceType === "expense"
// //           ? (receiptByExpenseId.get(r.sourceId ?? "") ?? null)
// //           : null,
// //       // NEW
// //       billType:
// //         r.sourceType === "expense"
// //           ? (billTypeByExpenseId.get(r.sourceId ?? "") ?? null)
// //           : null,
// //     }));

// //     return {
// //       entries,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // Trusts the frozen closeDay() snapshot only when the day is
// //   // GENUINELY closed right now - otherwise reads the live balance,
// //   // the exact same authoritative source getBalances() reads from, so
// //   // this can never disagree with the live page. Also returns
// //   // expenseEntries, an itemized list of today's expenses, for the
// //   // Cash Drawer report PDF/email.
// //   async getDailySummary(tenantId: string, locationId: string, date: string) {
// //     const entries = await CashDrawerLedger.findAll({
// //       where: { tenantId, locationId, entryDate: date },
// //       include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
// //       order: [["createdAt", "ASC"]],
// //     });

// //     const sumOf = (type: CashMovementType, account: Account) =>
// //       entries
// //         .filter((e) => e.movementType === type && e.account === account)
// //         .reduce((s, e) => s + parseFloat(e.amount), 0);

// //     const day = await CashDrawerDay.findOne({
// //       where: { tenantId, locationId, drawerDate: date },
// //     });

// //     const isClosed = day?.status === "closed";

// //     let closingMain: number | null = null;
// //     let closingPetty: number | null = null;

// //     if (
// //       isClosed &&
// //       day?.systemClosingMain != null &&
// //       day?.systemClosingPetty != null
// //     ) {
// //       closingMain = Number(day.systemClosingMain);
// //       closingPetty = Number(day.systemClosingPetty);
// //     } else {
// //       const liveBalances = await CashDrawerBalance.findAll({
// //         where: { tenantId, locationId },
// //       });
// //       const main = liveBalances.find((b) => b.account === "main");
// //       const petty = liveBalances.find((b) => b.account === "petty");
// //       closingMain = main ? Number(main.currentBalance) : null;
// //       closingPetty = petty ? Number(petty.currentBalance) : null;
// //     }

// //     const expenseLedgerRows = entries.filter(
// //       (e) => e.movementType === "expense",
// //     );

// //     // NEW - same receiptUrl lookup as listLedger() above, scoped to
// //     // just today's expense-sourced rows, so the "Today's Expenses"
// //     // table in the Cash Drawer PDF/email can carry a "view bill" link
// //     // too. Read-only; no movement/balance logic touched.
// //     const todayExpenseIds = [
// //       ...new Set(
// //         expenseLedgerRows
// //           .filter((e) => e.sourceType === "expense" && e.sourceId)
// //           .map((e) => e.sourceId as string),
// //       ),
// //     ];
// //     const todayReceiptByExpenseId = new Map<string, string | null>();
// //     // NEW - same extension as listLedger() above, so the "Today's
// //     // Expenses" table in the Cash Drawer PDF/email can also show a
// //     // GST/Non-GST tag, not just the bill link.
// //     const todayBillTypeByExpenseId = new Map<
// //       string,
// //       "gst" | "non_gst" | null
// //     >();
// //     if (todayExpenseIds.length) {
// //       const todayExpenses = await Expense.findAll({
// //         where: { id: todayExpenseIds },
// //         attributes: ["id", "receiptUrl", "billType"],
// //       });
// //       for (const exp of todayExpenses) {
// //         todayReceiptByExpenseId.set(exp.id, exp.receiptUrl);
// //         todayBillTypeByExpenseId.set(exp.id, exp.billType);
// //       }
// //     }

// //     const expenseEntries = expenseLedgerRows.map((e) => ({
// //       time: e.createdAt,
// //       account: e.account as Account,
// //       amount: Math.abs(parseFloat(e.amount)),
// //       note: e.note || "Expense",
// //       performedByName: (e as any).performer?.name ?? "—",
// //       receiptUrl:
// //         e.sourceType === "expense"
// //           ? (todayReceiptByExpenseId.get(e.sourceId ?? "") ?? null)
// //           : null,
// //       // NEW
// //       billType:
// //         e.sourceType === "expense"
// //           ? (todayBillTypeByExpenseId.get(e.sourceId ?? "") ?? null)
// //           : null,
// //     }));

// //     // NEW (Phase E) - "Cash Sales" used to be one lump number, with no
// //     // way to tell a manager (or a super admin reading the PDF/email)
// //     // whether today's cash came mostly from card recharges, direct
// //     // sales, or party/booking payments - all three now feed the same
// //     // drawer (Phase B), so breaking it down by sourceType is genuinely
// //     // new information, not just restating the total. Reuses the exact
// //     // same movementType pair (cash_sale + its reversal) the total
// //     // itself is built from, just grouped one level finer - so the
// //     // three source amounts always sum to EXACTLY cashSalesTotal,
// //     // never a rounding-prone separate computation.
// //     const cashSaleEntries = entries.filter(
// //       (e) =>
// //         e.account === "main" &&
// //         (e.movementType === "cash_sale" ||
// //           e.movementType === "cash_sale_reversal"),
// //     );
// //     const sourceLabel: Record<string, string> = {
// //       wallet_transaction: "Card Recharges & Reissues",
// //       direct_sale: "Direct Sales",
// //       booking_payment: "Party / Booking Payments",
// //     };
// //     const bySourceMap = new Map<string, number>();
// //     for (const e of cashSaleEntries) {
// //       const key = e.sourceType;
// //       bySourceMap.set(key, (bySourceMap.get(key) ?? 0) + parseFloat(e.amount));
// //     }
// //     const cashSalesBySource = [...bySourceMap.entries()]
// //       .map(([sourceType, amount]) => ({
// //         sourceType,
// //         label: sourceLabel[sourceType] ?? sourceType,
// //         amount,
// //       }))
// //       .filter((s) => Math.abs(s.amount) > 0.004)
// //       .sort((a, b) => b.amount - a.amount);

// //     return {
// //       date,
// //       openingMain: day ? Number(day.openingMain) : null,
// //       openingPetty: day ? Number(day.openingPetty) : null,
// //       cashSalesTotal:
// //         sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
// //       cashSalesBySource,
// //       expensesFromMain: Math.abs(
// //         sumOf("expense", "main") + sumOf("expense_reversal", "main"),
// //       ),
// //       expensesFromPetty: Math.abs(
// //         sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
// //       ),
// //       transferredToPetty: sumOf("transfer_in", "petty"),
// //       // Cash moved between branches (store-to-store handover). Sent = left this
// //       // branch, Received = arrived here, Returned = a cancelled handover coming back.
// //       handoverSent: Math.abs(sumOf("handover_out", "main")),
// //       handoverReceived: sumOf("handover_in", "main"),
// //       handoverReturned: sumOf("handover_cancel", "main"),
// //       expenseEntries,
// //       closingMain,
// //       closingPetty,
// //       isClosed,
// //       varianceMain:
// //         isClosed && day?.varianceMain != null ? Number(day.varianceMain) : null,
// //       variancePetty:
// //         isClosed && day?.variancePetty != null
// //           ? Number(day.variancePetty)
// //           : null,
// //     };
// //   }

// //   // FIXED - genuinely IST-aware default range here too.
// //   async getRangeReport(
// //     creator: CreatorContext,
// //     filters: { locationId?: string; startDate?: string; endDate?: string },
// //   ) {
// //     if (
// //       filters.locationId &&
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(filters.locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You don't have access to this branch's cash drawer",
// //       );
// //     }

// //     const where: any = { tenantId: creator.tenantId };
// //     if (creator.role !== "tenant_super_admin") {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     } else if (filters.locationId) {
// //       where.locationId = filters.locationId;
// //     }

// //     const todayIso = istTodayISO();
// //     const defaultStart = `${todayIso.slice(0, 7)}-01`;
// //     const startDate = filters.startDate || defaultStart;
// //     const endDate = filters.endDate || todayIso;
// //     where.entryDate = { [Op.between]: [startDate, endDate] };

// //     const entries = await CashDrawerLedger.findAll({ where });

// //     const sumOf = (type: CashMovementType, account: Account) =>
// //       entries
// //         .filter((e) => e.movementType === type && e.account === account)
// //         .reduce((s, e) => s + parseFloat(e.amount), 0);

// //     const dayWhere: any = {
// //       tenantId: creator.tenantId,
// //       drawerDate: { [Op.between]: [startDate, endDate] },
// //     };
// //     if (where.locationId) dayWhere.locationId = where.locationId;

// //     const days = await CashDrawerDay.findAll({
// //       where: dayWhere,
// //       include: [
// //         { model: User, as: "closer", attributes: ["id", "name"] },
// //         { model: User, as: "reopener", attributes: ["id", "name"] },
// //       ],
// //       order: [["drawerDate", "ASC"]],
// //     });

// //     return {
// //       startDate,
// //       endDate,
// //       summary: {
// //         totalCashSales:
// //           sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
// //         totalExpensesFromMain: Math.abs(
// //           sumOf("expense", "main") + sumOf("expense_reversal", "main"),
// //         ),
// //         totalExpensesFromPetty: Math.abs(
// //           sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
// //         ),
// //         totalTransferredToPetty: sumOf("transfer_in", "petty"),
// //         totalHandoverSent: Math.abs(sumOf("handover_out", "main")),
// //         totalHandoverReceived: sumOf("handover_in", "main"),
// //         totalHandoverReturned: sumOf("handover_cancel", "main"),
// //         totalManualAdjustments:
// //           sumOf("manual_adjustment", "main") +
// //           sumOf("manual_adjustment", "petty"),
// //         daysWithVariance: days.filter(
// //           (d) =>
// //             (d.varianceMain != null &&
// //               Math.abs(Number(d.varianceMain)) >= 0.01) ||
// //             (d.variancePetty != null &&
// //               Math.abs(Number(d.variancePetty)) >= 0.01),
// //         ).length,
// //         // The direct count of "manager didn't check" days, so it
// //         // surfaces at a glance instead of requiring a row-by-row scan
// //         // of dailyBreakdown below.
// //         daysNotClosed: days.filter((d) => d.status !== "closed").length,
// //       },
// //       dailyBreakdown: days.map((d) => ({
// //         date: d.drawerDate,
// //         openingMain: Number(d.openingMain),
// //         openingPetty: Number(d.openingPetty),
// //         closingMain:
// //           d.systemClosingMain != null ? Number(d.systemClosingMain) : null,
// //         closingPetty:
// //           d.systemClosingPetty != null ? Number(d.systemClosingPetty) : null,
// //         countedMain: d.countedMain != null ? Number(d.countedMain) : null,
// //         countedPetty: d.countedPetty != null ? Number(d.countedPetty) : null,
// //         varianceMain: d.varianceMain != null ? Number(d.varianceMain) : null,
// //         variancePetty: d.variancePetty != null ? Number(d.variancePetty) : null,
// //         varianceNote: d.varianceNote,
// //         status: d.status,
// //         closedByName: (d as any).closer?.name ?? null,
// //         closedAt: d.closedAt,
// //         reopenedByName: (d as any).reopener?.name ?? null,
// //         reopenedAt: d.reopenedAt,
// //         reopenReason: d.reopenReason,
// //       })),
// //     };
// //   }
// // }

// // export default new CashDrawerService();

// // import { Op, Transaction } from "sequelize";
// // import sequelize from "../db/models/sequelize";
// // import CashDrawerBalance from "../db/models/cashDrawerBalance";
// // import CashDrawerLedger, {
// //   CashMovementType,
// // } from "../db/models/cashDrawerLedger";
// // import CashDrawerDay from "../db/models/cashDrawerDay";
// // import User from "../db/models/user";
// // import PaymentSplit from "../db/models/paymentSplit";
// // // NEW - read-only lookup only (never written to from this file). Used
// // // solely to attach the originating expense's receiptUrl onto
// // // expense-sourced ledger rows in listLedger()/getDailySummary() below,
// // // so the Cash Drawer page/PDF can show a "view bill" link. Does NOT
// // // touch applyCashMovement/reverseMovementsForSource or any other
// // // cash-movement write path.
// // import Expense from "../db/models/expense";
// // import { istTodayISO } from "../utils/date.util";
// // import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";

// // type Account = "main" | "petty";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // interface ApplyMovementParams {
// //   tenantId: string;
// //   locationId: string;
// //   account: Account;
// //   amount: number; // signed - positive=inflow, negative=outflow
// //   movementType: CashMovementType;
// //   // NEW (Phase B) - "direct_sale" and "booking_payment" join the
// //   // existing five origins a cash movement can come from.
// //   sourceType:
// //     | "wallet_transaction"
// //     | "expense"
// //     | "transfer"
// //     | "manual"
// //     | "opening"
// //     | "direct_sale"
// //     | "booking_payment"
// //     | "handover";
// //   sourceId?: string | null;
// //   performedBy?: string | null;
// //   note?: string | null;
// //   entryDate?: string; // defaults to today (IST)
// //   allowNegative?: boolean;
// // }

// // // FIXED - the actual root cause behind Oct 4's post-midnight cash
// // // movements silently landing in the "2026-10-03" bucket. new
// // // Date().toISOString().slice(0, 10) genuinely computes today's date
// // // in the SERVER's UTC clock, not IST - so between midnight and
// // // 5:30am IST, every "today" computed this way was still YESTERDAY's
// // // date.
// // // FIXED (Phase D1) - istTodayISO used to be defined locally, right
// // // here - now the shared src/utils/date.util.ts (imported above), the
// // // same one eod.service.ts and every other file fixed in this pass
// // // now uses too.

// // // The actual fix for the "No connection to the server" incident.
// // // Serializes cash movements per (tenant, location, account) in this
// // // process's own memory. Several near-simultaneous cash recharges at
// // // one branch were each opening their own DB transaction and piling
// // // up waiting on the SAME row's lock (cash_drawer_balances has exactly
// // // one row per branch+account) - many connections all "open but
// // // blocked waiting for a lock" put the same pressure on the DB server
// // // as a too-small pool, regardless of what pool.max is actually
// // // configured to. Now only one DB transaction for a given balance row
// // // is ever in flight from this process; everything else queues
// // // cheaply in memory instead of holding a DB connection hostage.
// // //
// // // Note: this protects a single running server instance. If this app
// // // is ever scaled to multiple instances/replicas, the DB-level row
// // // lock inside applyCashMovementLocked() remains the correctness
// // // guarantee across instances - this queue is a performance layer on
// // // top of it, not a replacement for it.
// // const movementQueues = new Map<string, Promise<unknown>>();

// // function serializeMovement<T>(key: string, fn: () => Promise<T>): Promise<T> {
// //   const previous = movementQueues.get(key) ?? Promise.resolve();
// //   const run = previous.then(fn, fn); // run fn regardless of the previous call's outcome
// //   // Store a version that never rejects, so one failed movement never
// //   // poisons the queue for the NEXT caller on the same key.
// //   movementQueues.set(
// //     key,
// //     run.catch(() => undefined),
// //   );
// //   return run;
// // }

// // class CashDrawerService {
// //   // ══════════════════════════════════════════════════════════════
// //   // THE SINGLE CHOKE POINT. Every cash movement in the ENTIRE app -
// //   // cash sales, expenses, transfers, manual adjustments, opening
// //   // seeds - goes through this one function. No other code anywhere
// //   // is allowed to touch cash_drawer_balances directly.
// //   // ══════════════════════════════════════════════════════════════
// //   async applyCashMovement(
// //     params: ApplyMovementParams,
// //   ): Promise<CashDrawerLedger> {
// //     const key = `${params.tenantId}:${params.locationId}:${params.account}`;
// //     return serializeMovement(key, () => this.applyCashMovementLocked(params));
// //   }

// //   private async applyCashMovementLocked(
// //     params: ApplyMovementParams,
// //   ): Promise<CashDrawerLedger> {
// //     // FIXED - genuinely IST-aware now, not server-UTC.
// //     const entryDate = params.entryDate ?? istTodayISO();

// //     // Quick unlocked pre-check, outside the transaction - keeps the
// //     // actual lock-holding transaction below as short as possible.
// //     const dayCheck = await CashDrawerDay.findOne({
// //       where: {
// //         tenantId: params.tenantId,
// //         locationId: params.locationId,
// //         drawerDate: entryDate,
// //       },
// //     });
// //     if (dayCheck && dayCheck.status === "closed") {
// //       throw new BadRequestError(
// //         `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
// //       );
// //     }

// //     return sequelize.transaction((t: Transaction) =>
// //       this.postMovement(params, t, entryDate),
// //     );
// //   }

// //   // Same as applyCashMovement, but runs INSIDE a transaction the caller already
// //   // opened - so a business row (e.g. a cash handover) and its ledger entry
// //   // commit or roll back together. Used by the cash-handover flow only; the
// //   // normal movement path above is unchanged. The DB row lock (FOR UPDATE) is
// //   // what keeps concurrent movements safe, so the in-process queue is not needed.
// //   async applyCashMovementInTx(
// //     params: ApplyMovementParams,
// //     t: Transaction,
// //   ): Promise<CashDrawerLedger> {
// //     const entryDate = params.entryDate ?? istTodayISO();
// //     const dayCheck = await CashDrawerDay.findOne({
// //       where: {
// //         tenantId: params.tenantId,
// //         locationId: params.locationId,
// //         drawerDate: entryDate,
// //       },
// //       transaction: t,
// //     });
// //     if (dayCheck && dayCheck.status === "closed") {
// //       throw new BadRequestError(
// //         `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
// //       );
// //     }
// //     return this.postMovement(params, t, entryDate);
// //   }

// //   private async postMovement(
// //     params: ApplyMovementParams,
// //     t: Transaction,
// //     entryDate: string,
// //   ): Promise<CashDrawerLedger> {
// //     // Row-lock the balance record - this is what makes two
// //     // simultaneous expenses/transfers safe. FOR UPDATE blocks any
// //     // other transaction from reading this same row until this one
// //     // commits or rolls back. Now serialized in-process too (above),
// //     // so this lock is genuinely rarely contended in practice.
// //     let balanceRow = await CashDrawerBalance.findOne({
// //       where: {
// //         tenantId: params.tenantId,
// //         locationId: params.locationId,
// //         account: params.account,
// //       },
// //       transaction: t,
// //       lock: t.LOCK.UPDATE,
// //     });

// //     if (!balanceRow) {
// //       // First-ever movement for this branch+account - genuinely
// //       // only legitimate for an "opening" seed.
// //       if (params.sourceType !== "opening") {
// //         throw new BadRequestError(
// //           "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
// //         );
// //       }
// //       balanceRow = await CashDrawerBalance.create(
// //         {
// //           tenantId: params.tenantId,
// //           locationId: params.locationId,
// //           account: params.account,
// //           currentBalance: "0.00",
// //         } as any,
// //         { transaction: t },
// //       );
// //     }

// //     const currentBalance = parseFloat(balanceRow.currentBalance);
// //     const newBalance = Number((currentBalance + params.amount).toFixed(2));

// //     if (newBalance < 0 && !params.allowNegative) {
// //       throw new BadRequestError(
// //         `This would take the ${params.account === "main" ? "main cash" : "petty cash"} balance negative (currently ₹${currentBalance.toFixed(2)}, this would deduct ₹${Math.abs(params.amount).toFixed(2)}). Not allowed.`,
// //       );
// //     }

// //     await balanceRow.update(
// //       { currentBalance: newBalance.toFixed(2) },
// //       { transaction: t },
// //     );

// //     return CashDrawerLedger.create(
// //       {
// //         tenantId: params.tenantId,
// //         locationId: params.locationId,
// //         entryDate,
// //         account: params.account,
// //         movementType: params.movementType,
// //         amount: params.amount.toFixed(2),
// //         balanceAfter: newBalance.toFixed(2),
// //         sourceType: params.sourceType,
// //         sourceId: params.sourceId ?? null,
// //         performedBy: params.performedBy ?? null,
// //         note: params.note ?? null,
// //       } as any,
// //       { transaction: t },
// //     );
// //   }

// //   // Reverses every still-active ledger entry tied to a given source
// //   // (an expense being edited/deleted, a wallet transaction being
// //   // reversed, a booking payment's tender corrected away from cash)
// //   // by inserting offsetting entries - never touches the original
// //   // rows.
// //   // FIXED (Phase B) - sourceType's union grew to include
// //   // "direct_sale" and "booking_payment" (see below), but the
// //   // reversalType ternary here used to be `sourceType ===
// //   // "wallet_transaction" ? "cash_sale_reversal" : "expense_reversal"`
// //   // - meaning a direct-sale or booking-payment reversal would have
// //   // been mislabeled "expense_reversal" the moment either source type
// //   // started calling this function. Now only a genuine "expense"
// //   // reverses as "expense_reversal"; every sale-shaped origin
// //   // (wallet_transaction, direct_sale, booking_payment) reverses as
// //   // "cash_sale_reversal", which is what it actually is.
// //   async reverseMovementsForSource(
// //     sourceType:
// //       | "wallet_transaction"
// //       | "expense"
// //       | "direct_sale"
// //       | "booking_payment",
// //     sourceId: string,
// //     performedBy: string | null,
// //     note: string,
// //   ) {
// //     const entries = await CashDrawerLedger.findAll({
// //       where: { sourceType, sourceId },
// //     });
// //     const netByAccount: Record<string, number> = {};
// //     for (const e of entries) {
// //       netByAccount[e.account] =
// //         (netByAccount[e.account] || 0) + parseFloat(e.amount);
// //     }
// //     for (const [account, net] of Object.entries(netByAccount)) {
// //       if (Math.abs(net) < 0.005) continue;
// //       const sample = entries.find((e) => e.account === account)!;
// //       const reversalType: CashMovementType =
// //         sourceType === "expense" ? "expense_reversal" : "cash_sale_reversal";
// //       await this.applyCashMovement({
// //         tenantId: sample.tenantId,
// //         locationId: sample.locationId,
// //         account: account as Account,
// //         amount: -net,
// //         movementType: reversalType,
// //         sourceType,
// //         sourceId,
// //         performedBy,
// //         note,
// //         allowNegative: true,
// //       });
// //     }
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Called from WalletTransaction's Sequelize hooks (see
// //   // src/services/cashDrawerHooks.service.ts) - never called directly
// //   // by any controller.
// //   // ══════════════════════════════════════════════════════════════
// //   // FIXED (Phase B) - a split-payment (paymentMode "MIXED") sale used
// //   // to be silently skipped entirely (`tx.paymentMode !== "CASH"` was
// //   // true for "MIXED" too), so the cash PORTION of a split sale never
// //   // reached the drawer at all - confirmed by reading this check
// //   // directly before fixing it. Now reads the actual CASH-tender split
// //   // row(s) for this transaction and records exactly that amount, not
// //   // the sale's full value. A sale paid entirely by card/UPI (no splits
// //   // at all, paymentMode "CARD"/"UPI") still correctly records nothing,
// //   // same as before.
// //   async recordCashSaleFromTransaction(tx: {
// //     id: string;
// //     tenantId: string;
// //     locationId: string;
// //     type: string;
// //     paymentMode: string | null;
// //     finalAmount: string;
// //     isReversed: boolean;
// //     cashierId: string | null;
// //   }) {
// //     const isRevenueType = tx.type === "recharge" || tx.type === "reissue_fee";
// //     if (!isRevenueType || tx.isReversed) return;

// //     let cashAmount: number;
// //     let note: string;
// //     if (tx.paymentMode === "CASH") {
// //       cashAmount = Number(tx.finalAmount);
// //       note = `Cash ${tx.type}`;
// //     } else if (tx.paymentMode === "MIXED") {
// //       const cashSplits = await PaymentSplit.findAll({
// //         where: {
// //           transactionId: tx.id,
// //           sourceType: "wallet_transaction",
// //           paymentMode: "CASH",
// //         },
// //       });
// //       cashAmount = cashSplits.reduce((s, r) => s + Number(r.amount), 0);
// //       if (cashAmount <= 0) return; // split sale with no cash leg at all
// //       note = `Cash ${tx.type} (split payment)`;
// //     } else {
// //       return; // CARD / UPI / null - no cash involved
// //     }

// //     const already = await CashDrawerLedger.findOne({
// //       where: {
// //         sourceType: "wallet_transaction",
// //         sourceId: tx.id,
// //         movementType: "cash_sale",
// //       },
// //     });
// //     if (already) return;

// //     try {
// //       await this.applyCashMovement({
// //         tenantId: tx.tenantId,
// //         locationId: tx.locationId,
// //         account: "main",
// //         amount: cashAmount,
// //         movementType: "cash_sale",
// //         sourceType: "wallet_transaction",
// //         sourceId: tx.id,
// //         performedBy: tx.cashierId,
// //         note,
// //         allowNegative: true,
// //       });
// //     } catch (err) {
// //       console.error("[CashDrawer] Failed to record cash sale:", err);
// //     }
// //   }

// //   async reverseCashSaleForTransaction(
// //     transactionId: string,
// //     performedBy: string | null,
// //   ) {
// //     try {
// //       await this.reverseMovementsForSource(
// //         "wallet_transaction",
// //         transactionId,
// //         performedBy,
// //         "Transaction reversed",
// //       );
// //     } catch (err) {
// //       console.error("[CashDrawer] Failed to reverse cash sale:", err);
// //     }
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW (Phase B) - direct sales (a prize or inventory item sold for
// //   // cash instead of tickets) used to never reach the drawer at all;
// //   // there was no hook on DirectSale, period. Called from
// //   // src/services/cashDrawerHooks.service.ts, same afterCommit-deferred
// //   // pattern as recordCashSaleFromTransaction above. Same split-payment
// //   // handling too - a MIXED direct sale only records its CASH leg.
// //   // directSale.service.ts has no void/reversal path today (confirmed
// //   // directly - only createDirectSale and listDirectSales exist), so
// //   // there is deliberately no reverseCashForDirectSale companion yet;
// //   // add one together with that reversal feature when it exists.
// //   // ══════════════════════════════════════════════════════════════
// //   async recordCashForDirectSale(sale: {
// //     id: string;
// //     tenantId: string;
// //     locationId: string;
// //     paymentMode: string;
// //     totalAmount: string;
// //     cashierId: string | null;
// //   }) {
// //     let cashAmount: number;
// //     let note: string;
// //     if (sale.paymentMode === "CASH") {
// //       cashAmount = Number(sale.totalAmount);
// //       note = "Cash direct sale";
// //     } else if (sale.paymentMode === "MIXED") {
// //       const cashSplits = await PaymentSplit.findAll({
// //         where: {
// //           transactionId: sale.id,
// //           sourceType: "direct_sale",
// //           paymentMode: "CASH",
// //         },
// //       });
// //       cashAmount = cashSplits.reduce((s, r) => s + Number(r.amount), 0);
// //       if (cashAmount <= 0) return;
// //       note = "Cash direct sale (split payment)";
// //     } else {
// //       return;
// //     }

// //     const already = await CashDrawerLedger.findOne({
// //       where: {
// //         sourceType: "direct_sale",
// //         sourceId: sale.id,
// //         movementType: "cash_sale",
// //       },
// //     });
// //     if (already) return;

// //     try {
// //       await this.applyCashMovement({
// //         tenantId: sale.tenantId,
// //         locationId: sale.locationId,
// //         account: "main",
// //         amount: cashAmount,
// //         movementType: "cash_sale",
// //         sourceType: "direct_sale",
// //         sourceId: sale.id,
// //         performedBy: sale.cashierId,
// //         note,
// //         allowNegative: true,
// //       });
// //     } catch (err) {
// //       console.error("[CashDrawer] Failed to record direct sale cash:", err);
// //     }
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW (Phase B) - booking advance/payment collection (party
// //   // bookings) used to never reach the drawer at all either; no hook
// //   // existed on BookingPayment. Called from cashDrawerHooks.service.ts.
// //   // No split-payment concept exists for booking payments today (one
// //   // tender per BookingPayment row - 'cash' | 'card' | 'upi'), so this
// //   // is simpler than the two above: the full amount or nothing.
// //   // ══════════════════════════════════════════════════════════════
// //   async recordCashForBookingPayment(payment: {
// //     id: string;
// //     tenantId: string;
// //     locationId: string;
// //     tender: string;
// //     amount: string;
// //     recordedBy: string;
// //   }) {
// //     if (payment.tender !== "cash") return;

// //     const already = await CashDrawerLedger.findOne({
// //       where: {
// //         sourceType: "booking_payment",
// //         sourceId: payment.id,
// //         movementType: "cash_sale",
// //       },
// //     });
// //     if (already) return;

// //     try {
// //       await this.applyCashMovement({
// //         tenantId: payment.tenantId,
// //         locationId: payment.locationId,
// //         account: "main",
// //         amount: Number(payment.amount),
// //         movementType: "cash_sale",
// //         sourceType: "booking_payment",
// //         sourceId: payment.id,
// //         performedBy: payment.recordedBy,
// //         note: "Cash booking payment",
// //         allowNegative: true,
// //       });
// //     } catch (err) {
// //       console.error("[CashDrawer] Failed to record booking payment cash:", err);
// //     }
// //   }

// //   // NEW (Phase B) - mirrors WalletTransaction's payment-mode-edit
// //   // reconciliation (see cashDrawerHooks.service.ts's afterUpdate hook)
// //   // for booking.service.ts's editPaymentTender(): a mistaken tender
// //   // corrected after the fact (advance genuinely taken by UPI, typed
// //   // in as cash in the rush) now actually moves money in or out of the
// //   // drawer to match, instead of leaving a stale entry behind.
// //   async reconcileBookingPaymentTenderChange(payment: {
// //     id: string;
// //     tenantId: string;
// //     locationId: string;
// //     amount: string;
// //     previousTender: string | undefined;
// //     newTender: string;
// //     performedBy: string | null;
// //   }) {
// //     try {
// //       if (payment.previousTender === "cash" && payment.newTender !== "cash") {
// //         await this.reverseMovementsForSource(
// //           "booking_payment",
// //           payment.id,
// //           payment.performedBy,
// //           "Payment tender corrected",
// //         );
// //       } else if (
// //         payment.previousTender !== "cash" &&
// //         payment.newTender === "cash"
// //       ) {
// //         await this.applyCashMovement({
// //           tenantId: payment.tenantId,
// //           locationId: payment.locationId,
// //           account: "main",
// //           amount: Number(payment.amount),
// //           movementType: "cash_sale",
// //           sourceType: "booking_payment",
// //           sourceId: payment.id,
// //           performedBy: payment.performedBy,
// //           note: "Cash booking payment (tender corrected)",
// //           allowNegative: true,
// //         });
// //       }
// //     } catch (err) {
// //       console.error(
// //         "[CashDrawer] Failed to reconcile booking payment tender change:",
// //         err,
// //       );
// //     }
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Public API - called from cashDrawer.controller.ts
// //   // ══════════════════════════════════════════════════════════════

// //   private assertCanAccess(creator: CreatorContext, locationId: string) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You can only manage your own branch's cash drawer",
// //       );
// //     }
// //   }

// //   async getBalances(creator: CreatorContext, locationId: string) {
// //     this.assertCanAccess(creator, locationId);
// //     const rows = await CashDrawerBalance.findAll({
// //       where: { tenantId: creator.tenantId, locationId },
// //     });
// //     const main = rows.find((r) => r.account === "main");
// //     const petty = rows.find((r) => r.account === "petty");
// //     return {
// //       initialized: rows.length > 0,
// //       main: main ? Number(main.currentBalance) : 0,
// //       petty: petty ? Number(petty.currentBalance) : 0,
// //     };
// //   }

// //   async initializeDrawer(
// //     creator: CreatorContext,
// //     locationId: string,
// //     openingMain: number,
// //     openingPetty: number,
// //   ) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only a super admin can set up a branch's cash drawer",
// //       );
// //     }
// //     const existing = await CashDrawerBalance.findOne({
// //       where: { tenantId: creator.tenantId, locationId },
// //     });
// //     if (existing) {
// //       throw new BadRequestError(
// //         "This branch's cash drawer is already set up. Use an adjustment entry for corrections instead.",
// //       );
// //     }
// //     if (openingMain < 0 || openingPetty < 0) {
// //       throw new BadRequestError("Opening amounts can't be negative");
// //     }

// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account: "main",
// //       amount: openingMain,
// //       movementType: "opening_balance",
// //       sourceType: "opening",
// //       performedBy: creator.userId,
// //       note: "Initial drawer setup",
// //       allowNegative: true,
// //     });
// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account: "petty",
// //       amount: openingPetty,
// //       movementType: "opening_balance",
// //       sourceType: "opening",
// //       performedBy: creator.userId,
// //       note: "Initial drawer setup",
// //       allowNegative: true,
// //     });

// //     return this.getBalances(creator, locationId);
// //   }

// //   async transferToPetty(
// //     creator: CreatorContext,
// //     locationId: string,
// //     amount: number,
// //     note?: string,
// //   ) {
// //     this.assertCanAccess(creator, locationId);
// //     if (amount <= 0)
// //       throw new BadRequestError("Transfer amount must be positive");

// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account: "main",
// //       amount: -amount,
// //       movementType: "transfer_out",
// //       sourceType: "transfer",
// //       performedBy: creator.userId,
// //       note: note || "Transfer to petty cash",
// //     });
// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account: "petty",
// //       amount,
// //       movementType: "transfer_in",
// //       sourceType: "transfer",
// //       performedBy: creator.userId,
// //       note: note || "Transfer from main cash",
// //       allowNegative: true,
// //     });
// //     return this.getBalances(creator, locationId);
// //   }

// //   async manualAdjustment(
// //     creator: CreatorContext,
// //     locationId: string,
// //     account: Account,
// //     amount: number,
// //     reason: string,
// //   ) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only a super admin can make a manual cash adjustment",
// //       );
// //     }
// //     if (!reason || reason.trim().length < 5) {
// //       throw new BadRequestError(
// //         "A genuine reason (5+ characters) is required for a manual adjustment",
// //       );
// //     }
// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account,
// //       amount,
// //       movementType: "manual_adjustment",
// //       sourceType: "manual",
// //       performedBy: creator.userId,
// //       note: reason,
// //       allowNegative: true,
// //     });
// //     return this.getBalances(creator, locationId);
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Daily open/close/reconcile
// //   // ══════════════════════════════════════════════════════════════

// //   // FIXED - genuinely IST-aware "today" now (istTodayISO()), fixing
// //   // both the page-load-right-after-midnight record-creation issue
// //   // AND genuinely deriving the TRUE opening balance (current live
// //   // balance minus everything that has genuinely happened today per
// //   // the immutable ledger) instead of blindly snapshotting whatever
// //   // the live balance happens to be at whatever moment this first
// //   // runs that day.
// //   async getOrOpenToday(creator: CreatorContext, locationId: string) {
// //     this.assertCanAccess(creator, locationId);
// //     const today = istTodayISO();

// //     let day = await CashDrawerDay.findOne({
// //       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
// //     });
// //     if (day) return day;

// //     const balances = await this.getBalances(creator, locationId);
// //     if (!balances.initialized) {
// //       throw new BadRequestError(
// //         "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
// //       );
// //     }

// //     const todaysEntries = await CashDrawerLedger.findAll({
// //       where: { tenantId: creator.tenantId, locationId, entryDate: today },
// //     });
// //     const todaysNet = (account: Account) =>
// //       todaysEntries
// //         .filter((e) => e.account === account)
// //         .reduce((s, e) => s + parseFloat(e.amount), 0);

// //     const trueOpeningMain = Number(
// //       (balances.main - todaysNet("main")).toFixed(2),
// //     );
// //     const trueOpeningPetty = Number(
// //       (balances.petty - todaysNet("petty")).toFixed(2),
// //     );

// //     day = await CashDrawerDay.create({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       drawerDate: today,
// //       openingMain: trueOpeningMain.toFixed(2),
// //       openingPetty: trueOpeningPetty.toFixed(2),
// //     } as any);
// //     return day;
// //   }

// //   async closeDay(
// //     creator: CreatorContext,
// //     locationId: string,
// //     countedMain: number,
// //     countedPetty: number,
// //     varianceNote?: string,
// //   ) {
// //     this.assertCanAccess(creator, locationId);
// //     const day = await this.getOrOpenToday(creator, locationId);
// //     if (day.status === "closed") {
// //       throw new BadRequestError("Today's drawer is already closed");
// //     }

// //     const balances = await this.getBalances(creator, locationId);
// //     const varianceMain = Number((countedMain - balances.main).toFixed(2));
// //     const variancePetty = Number((countedPetty - balances.petty).toFixed(2));
// //     const hasVariance =
// //       Math.abs(varianceMain) >= 0.01 || Math.abs(variancePetty) >= 0.01;

// //     if (hasVariance && (!varianceNote || varianceNote.trim().length < 5)) {
// //       throw new BadRequestError(
// //         `There's a variance (Main: ₹${varianceMain}, Petty: ₹${variancePetty}) - a note explaining it is required before closing.`,
// //       );
// //     }

// //     await day.update({
// //       status: "closed",
// //       systemClosingMain: balances.main.toFixed(2),
// //       systemClosingPetty: balances.petty.toFixed(2),
// //       countedMain: countedMain.toFixed(2),
// //       countedPetty: countedPetty.toFixed(2),
// //       varianceMain: varianceMain.toFixed(2),
// //       variancePetty: variancePetty.toFixed(2),
// //       varianceNote: varianceNote || null,
// //       closedBy: creator.userId,
// //       closedAt: new Date(),
// //     });

// //     return day;
// //   }

// //   // Unlocks today's drawer if it was closed by mistake or genuinely
// //   // too early. Super-admin only, real reason mandatory - reopening is
// //   // a meaningful audit event in its own right, exactly like closing
// //   // is. FIXED - genuinely IST-aware "today" here too.
// //   async reopenDay(creator: CreatorContext, locationId: string, reason: string) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError("Only a super admin can reopen a closed drawer");
// //     }
// //     if (!reason || reason.trim().length < 5) {
// //       throw new BadRequestError(
// //         "A genuine reason (5+ characters) is required to reopen a closed day",
// //       );
// //     }
// //     this.assertCanAccess(creator, locationId);
// //     const today = istTodayISO();

// //     const day = await CashDrawerDay.findOne({
// //       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
// //     });
// //     if (!day) {
// //       throw new BadRequestError("No drawer record exists for today to reopen");
// //     }
// //     if (day.status !== "closed") {
// //       throw new BadRequestError("Today's drawer isn't closed");
// //     }

// //     await day.update({
// //       status: "open",
// //       reopenedBy: creator.userId,
// //       reopenedAt: new Date(),
// //       reopenReason: reason.trim(),
// //     });
// //     return day;
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Super-admin correction tool for a day's opening balance.
// //   // Genuinely TWO modes:
// //   //   - Auto (default): recalculates from the immutable ledger - the
// //   //     same provably-correct logic getOrOpenToday() now uses, for
// //   //     fixing a CashDrawerDay record created BEFORE that fix
// //   //     shipped.
// //   //   - Manual: when manualOpeningMain/manualOpeningPetty are BOTH
// //   //     provided, those exact numbers are used instead - genuinely an
// //   //     escape hatch for the rare case the ledger itself is missing
// //   //     something (a movement that predates when tracking started)
// //   //     and the auto-derived number still doesn't match physical
// //   //     reality.
// //   // Only works on an OPEN day - a closed day's numbers are a
// //   // finalized audit record, so this stays blocked until reopenDay()
// //   // is used first.
// //   // ══════════════════════════════════════════════════════════════
// //   async recalculateDayOpening(
// //     creator: CreatorContext,
// //     locationId: string,
// //     date: string,
// //     manualOpeningMain?: number,
// //     manualOpeningPetty?: number,
// //   ) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only a super admin can correct a day's opening balance",
// //       );
// //     }
// //     this.assertCanAccess(creator, locationId);

// //     const day = await CashDrawerDay.findOne({
// //       where: { tenantId: creator.tenantId, locationId, drawerDate: date },
// //     });
// //     if (!day) {
// //       throw new BadRequestError(
// //         `No drawer record exists for ${date} to correct`,
// //       );
// //     }
// //     if (day.status === "closed") {
// //       throw new BadRequestError(
// //         `${date} is closed - reopen it first before correcting its opening balance`,
// //       );
// //     }

// //     const isManual =
// //       manualOpeningMain !== undefined && manualOpeningPetty !== undefined;

// //     if (isManual) {
// //       if (manualOpeningMain! < 0 || manualOpeningPetty! < 0) {
// //         throw new BadRequestError("Opening amounts can't be negative");
// //       }
// //     }

// //     let correctedOpeningMain: number;
// //     let correctedOpeningPetty: number;

// //     if (isManual) {
// //       correctedOpeningMain = Number(manualOpeningMain!.toFixed(2));
// //       correctedOpeningPetty = Number(manualOpeningPetty!.toFixed(2));
// //     } else {
// //       // Genuinely the same auto-derivation getOrOpenToday() uses:
// //       // true opening = current live balance minus everything that's
// //       // genuinely happened on this date per the ledger.
// //       const balances = await this.getBalances(creator, locationId);
// //       const daysEntries = await CashDrawerLedger.findAll({
// //         where: { tenantId: creator.tenantId, locationId, entryDate: date },
// //       });
// //       const netOf = (account: Account) =>
// //         daysEntries
// //           .filter((e) => e.account === account)
// //           .reduce((s, e) => s + parseFloat(e.amount), 0);

// //       correctedOpeningMain = Number((balances.main - netOf("main")).toFixed(2));
// //       correctedOpeningPetty = Number(
// //         (balances.petty - netOf("petty")).toFixed(2),
// //       );
// //     }

// //     const before = {
// //       openingMain: Number(day.openingMain),
// //       openingPetty: Number(day.openingPetty),
// //     };

// //     await day.update({
// //       openingMain: correctedOpeningMain.toFixed(2),
// //       openingPetty: correctedOpeningPetty.toFixed(2),
// //     });

// //     return {
// //       date,
// //       before,
// //       after: {
// //         openingMain: correctedOpeningMain,
// //         openingPetty: correctedOpeningPetty,
// //       },
// //       isManual,
// //       corrected: true,
// //     };
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Reports / listing
// //   // ══════════════════════════════════════════════════════════════

// //   // FIXED - genuinely IST-aware default date range now, so "today"
// //   // in the ledger filters always matches the day the backend
// //   // genuinely considers "today" everywhere else (the "Today" preset
// //   // on the Cash Drawer page relies on this).
// //   async listLedger(
// //     creator: CreatorContext,
// //     filters: {
// //       locationId?: string;
// //       account?: Account;
// //       movementType?: CashMovementType;
// //       startDate?: string;
// //       endDate?: string;
// //       page?: number;
// //       pageSize?: number;
// //       // NEW - purely a read-side filter on top of the existing ledger
// //       // query. "gst"/"non_gst" only ever matches sourceType==="expense"
// //       // rows whose Expense is tagged that way; "no_bill" matches
// //       // expense rows with no receipt photo at all (checks receiptUrl,
// //       // not billType - same "don't miscount an untagged-but-real
// //       // receipt as no bill" rule as expenseReport.service.ts).
// //       billType?: "gst" | "non_gst" | "no_bill";
// //     },
// //   ) {
// //     const where: any = { tenantId: creator.tenantId };

// //     if (creator.role !== "tenant_super_admin") {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     } else if (filters.locationId) {
// //       where.locationId = filters.locationId;
// //     }

// //     if (filters.account) where.account = filters.account;
// //     if (filters.movementType) where.movementType = filters.movementType;

// //     // NEW - billType lives on the Expense row, not the ledger row
// //     // itself (sourceId is how a ledger row points back at its
// //     // Expense), so this is resolved as a separate, read-only lookup:
// //     // find which Expense rows qualify, then restrict the ledger query
// //     // to entries sourced from those expenses. Every other movement
// //     // type (cash sales, transfers, etc.) is correctly excluded
// //     // entirely whenever this filter is active - that's intended, since
// //     // those have no bill concept.
// //     if (
// //       filters.billType === "gst" ||
// //       filters.billType === "non_gst" ||
// //       filters.billType === "no_bill"
// //     ) {
// //       const expenseWhere: any = { tenantId: creator.tenantId };
// //       if (filters.billType === "no_bill") {
// //         expenseWhere.receiptUrl = null;
// //       } else {
// //         expenseWhere.billType = filters.billType;
// //       }
// //       const matchingExpenses = await Expense.findAll({
// //         where: expenseWhere,
// //         attributes: ["id"],
// //       });
// //       const matchingIds = matchingExpenses.map((e) => e.id);
// //       where.sourceType = "expense";
// //       if (matchingIds.length === 0) {
// //         // No expense qualifies at all - force a guaranteed-empty
// //         // result the same safe way the rest of this codebase does,
// //         // rather than relying on how the DB driver handles `IN ()`.
// //         where.id = null;
// //       } else {
// //         where.sourceId = { [Op.in]: matchingIds };
// //       }
// //     }

// //     const todayIso = istTodayISO();
// //     const defaultStart = `${todayIso.slice(0, 7)}-01`;
// //     where.entryDate = {
// //       [Op.between]: [
// //         filters.startDate || defaultStart,
// //         filters.endDate || todayIso,
// //       ],
// //     };

// //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// //     const pageSize =
// //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// //     const { rows, count } = await CashDrawerLedger.findAndCountAll({
// //       where,
// //       include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });

// //     // NEW - every expense-sourced ledger row already carries the
// //     // originating expense's id in sourceId (sourceType "expense") -
// //     // this batch-fetches just that expense's receiptUrl so the ledger
// //     // table/PDF can show a "view bill" link. Purely a read-side
// //     // enrichment on the way out; does not change what's stored in the
// //     // ledger or how a row got created.
// //     const expenseIds = [
// //       ...new Set(
// //         rows
// //           .filter((r) => r.sourceType === "expense" && r.sourceId)
// //           .map((r) => r.sourceId as string),
// //       ),
// //     ];
// //     const receiptByExpenseId = new Map<string, string | null>();
// //     // NEW - same batched lookup, now also carries billType so the
// //     // ledger table/PDF can show and filter by it; the existing
// //     // receiptUrl path above is untouched.
// //     const billTypeByExpenseId = new Map<string, "gst" | "non_gst" | null>();
// //     if (expenseIds.length) {
// //       const expenses = await Expense.findAll({
// //         where: { id: expenseIds },
// //         attributes: ["id", "receiptUrl", "billType"],
// //       });
// //       for (const exp of expenses) {
// //         receiptByExpenseId.set(exp.id, exp.receiptUrl);
// //         billTypeByExpenseId.set(exp.id, exp.billType);
// //       }
// //     }
// //     const entries = rows.map((r) => ({
// //       ...r.toJSON(),
// //       receiptUrl:
// //         r.sourceType === "expense"
// //           ? (receiptByExpenseId.get(r.sourceId ?? "") ?? null)
// //           : null,
// //       // NEW
// //       billType:
// //         r.sourceType === "expense"
// //           ? (billTypeByExpenseId.get(r.sourceId ?? "") ?? null)
// //           : null,
// //     }));

// //     return {
// //       entries,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // Trusts the frozen closeDay() snapshot only when the day is
// //   // GENUINELY closed right now - otherwise reads the live balance,
// //   // the exact same authoritative source getBalances() reads from, so
// //   // this can never disagree with the live page. Also returns
// //   // expenseEntries, an itemized list of today's expenses, for the
// //   // Cash Drawer report PDF/email.
// //   async getDailySummary(tenantId: string, locationId: string, date: string) {
// //     const entries = await CashDrawerLedger.findAll({
// //       where: { tenantId, locationId, entryDate: date },
// //       include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
// //       order: [["createdAt", "ASC"]],
// //     });

// //     const sumOf = (type: CashMovementType, account: Account) =>
// //       entries
// //         .filter((e) => e.movementType === type && e.account === account)
// //         .reduce((s, e) => s + parseFloat(e.amount), 0);

// //     const day = await CashDrawerDay.findOne({
// //       where: { tenantId, locationId, drawerDate: date },
// //     });

// //     const isClosed = day?.status === "closed";

// //     let closingMain: number | null = null;
// //     let closingPetty: number | null = null;

// //     if (
// //       isClosed &&
// //       day?.systemClosingMain != null &&
// //       day?.systemClosingPetty != null
// //     ) {
// //       closingMain = Number(day.systemClosingMain);
// //       closingPetty = Number(day.systemClosingPetty);
// //     } else {
// //       const liveBalances = await CashDrawerBalance.findAll({
// //         where: { tenantId, locationId },
// //       });
// //       const main = liveBalances.find((b) => b.account === "main");
// //       const petty = liveBalances.find((b) => b.account === "petty");
// //       closingMain = main ? Number(main.currentBalance) : null;
// //       closingPetty = petty ? Number(petty.currentBalance) : null;
// //     }

// //     const expenseLedgerRows = entries.filter(
// //       (e) => e.movementType === "expense",
// //     );

// //     // NEW - same receiptUrl lookup as listLedger() above, scoped to
// //     // just today's expense-sourced rows, so the "Today's Expenses"
// //     // table in the Cash Drawer PDF/email can carry a "view bill" link
// //     // too. Read-only; no movement/balance logic touched.
// //     const todayExpenseIds = [
// //       ...new Set(
// //         expenseLedgerRows
// //           .filter((e) => e.sourceType === "expense" && e.sourceId)
// //           .map((e) => e.sourceId as string),
// //       ),
// //     ];
// //     const todayReceiptByExpenseId = new Map<string, string | null>();
// //     // NEW - same extension as listLedger() above, so the "Today's
// //     // Expenses" table in the Cash Drawer PDF/email can also show a
// //     // GST/Non-GST tag, not just the bill link.
// //     const todayBillTypeByExpenseId = new Map<
// //       string,
// //       "gst" | "non_gst" | null
// //     >();
// //     if (todayExpenseIds.length) {
// //       const todayExpenses = await Expense.findAll({
// //         where: { id: todayExpenseIds },
// //         attributes: ["id", "receiptUrl", "billType"],
// //       });
// //       for (const exp of todayExpenses) {
// //         todayReceiptByExpenseId.set(exp.id, exp.receiptUrl);
// //         todayBillTypeByExpenseId.set(exp.id, exp.billType);
// //       }
// //     }

// //     const expenseEntries = expenseLedgerRows.map((e) => ({
// //       time: e.createdAt,
// //       account: e.account as Account,
// //       amount: Math.abs(parseFloat(e.amount)),
// //       note: e.note || "Expense",
// //       performedByName: (e as any).performer?.name ?? "—",
// //       receiptUrl:
// //         e.sourceType === "expense"
// //           ? (todayReceiptByExpenseId.get(e.sourceId ?? "") ?? null)
// //           : null,
// //       // NEW
// //       billType:
// //         e.sourceType === "expense"
// //           ? (todayBillTypeByExpenseId.get(e.sourceId ?? "") ?? null)
// //           : null,
// //     }));

// //     // NEW (Phase E) - "Cash Sales" used to be one lump number, with no
// //     // way to tell a manager (or a super admin reading the PDF/email)
// //     // whether today's cash came mostly from card recharges, direct
// //     // sales, or party/booking payments - all three now feed the same
// //     // drawer (Phase B), so breaking it down by sourceType is genuinely
// //     // new information, not just restating the total. Reuses the exact
// //     // same movementType pair (cash_sale + its reversal) the total
// //     // itself is built from, just grouped one level finer - so the
// //     // three source amounts always sum to EXACTLY cashSalesTotal,
// //     // never a rounding-prone separate computation.
// //     const cashSaleEntries = entries.filter(
// //       (e) =>
// //         e.account === "main" &&
// //         (e.movementType === "cash_sale" ||
// //           e.movementType === "cash_sale_reversal"),
// //     );
// //     const sourceLabel: Record<string, string> = {
// //       wallet_transaction: "Card Recharges & Reissues",
// //       direct_sale: "Direct Sales",
// //       booking_payment: "Party / Booking Payments",
// //     };
// //     const bySourceMap = new Map<string, number>();
// //     for (const e of cashSaleEntries) {
// //       const key = e.sourceType;
// //       bySourceMap.set(key, (bySourceMap.get(key) ?? 0) + parseFloat(e.amount));
// //     }
// //     const cashSalesBySource = [...bySourceMap.entries()]
// //       .map(([sourceType, amount]) => ({
// //         sourceType,
// //         label: sourceLabel[sourceType] ?? sourceType,
// //         amount,
// //       }))
// //       .filter((s) => Math.abs(s.amount) > 0.004)
// //       .sort((a, b) => b.amount - a.amount);

// //     return {
// //       date,
// //       openingMain: day ? Number(day.openingMain) : null,
// //       openingPetty: day ? Number(day.openingPetty) : null,
// //       cashSalesTotal:
// //         sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
// //       cashSalesBySource,
// //       expensesFromMain: Math.abs(
// //         sumOf("expense", "main") + sumOf("expense_reversal", "main"),
// //       ),
// //       expensesFromPetty: Math.abs(
// //         sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
// //       ),
// //       transferredToPetty: sumOf("transfer_in", "petty"),
// //       // Cash moved between branches (store-to-store handover). Sent = left this
// //       // branch, Received = arrived here, Returned = a cancelled handover coming back.
// //       handoverSent: Math.abs(sumOf("handover_out", "main")),
// //       handoverReceived: sumOf("handover_in", "main"),
// //       handoverReturned: sumOf("handover_cancel", "main"),
// //       expenseEntries,
// //       closingMain,
// //       closingPetty,
// //       isClosed,
// //       varianceMain:
// //         isClosed && day?.varianceMain != null ? Number(day.varianceMain) : null,
// //       variancePetty:
// //         isClosed && day?.variancePetty != null
// //           ? Number(day.variancePetty)
// //           : null,
// //     };
// //   }

// //   // FIXED - genuinely IST-aware default range here too.
// //   async getRangeReport(
// //     creator: CreatorContext,
// //     filters: { locationId?: string; startDate?: string; endDate?: string },
// //   ) {
// //     if (
// //       filters.locationId &&
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(filters.locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You don't have access to this branch's cash drawer",
// //       );
// //     }

// //     const where: any = { tenantId: creator.tenantId };
// //     if (creator.role !== "tenant_super_admin") {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     } else if (filters.locationId) {
// //       where.locationId = filters.locationId;
// //     }

// //     const todayIso = istTodayISO();
// //     const defaultStart = `${todayIso.slice(0, 7)}-01`;
// //     const startDate = filters.startDate || defaultStart;
// //     const endDate = filters.endDate || todayIso;
// //     where.entryDate = { [Op.between]: [startDate, endDate] };

// //     const entries = await CashDrawerLedger.findAll({ where });

// //     const sumOf = (type: CashMovementType, account: Account) =>
// //       entries
// //         .filter((e) => e.movementType === type && e.account === account)
// //         .reduce((s, e) => s + parseFloat(e.amount), 0);

// //     const dayWhere: any = {
// //       tenantId: creator.tenantId,
// //       drawerDate: { [Op.between]: [startDate, endDate] },
// //     };
// //     if (where.locationId) dayWhere.locationId = where.locationId;

// //     const days = await CashDrawerDay.findAll({
// //       where: dayWhere,
// //       include: [
// //         { model: User, as: "closer", attributes: ["id", "name"] },
// //         { model: User, as: "reopener", attributes: ["id", "name"] },
// //       ],
// //       order: [["drawerDate", "ASC"]],
// //     });

// //     return {
// //       startDate,
// //       endDate,
// //       summary: {
// //         totalCashSales:
// //           sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
// //         totalExpensesFromMain: Math.abs(
// //           sumOf("expense", "main") + sumOf("expense_reversal", "main"),
// //         ),
// //         totalExpensesFromPetty: Math.abs(
// //           sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
// //         ),
// //         totalTransferredToPetty: sumOf("transfer_in", "petty"),
// //         totalHandoverSent: Math.abs(sumOf("handover_out", "main")),
// //         totalHandoverReceived: sumOf("handover_in", "main"),
// //         totalHandoverReturned: sumOf("handover_cancel", "main"),
// //         totalManualAdjustments:
// //           sumOf("manual_adjustment", "main") +
// //           sumOf("manual_adjustment", "petty"),
// //         daysWithVariance: days.filter(
// //           (d) =>
// //             (d.varianceMain != null &&
// //               Math.abs(Number(d.varianceMain)) >= 0.01) ||
// //             (d.variancePetty != null &&
// //               Math.abs(Number(d.variancePetty)) >= 0.01),
// //         ).length,
// //         // The direct count of "manager didn't check" days, so it
// //         // surfaces at a glance instead of requiring a row-by-row scan
// //         // of dailyBreakdown below.
// //         daysNotClosed: days.filter((d) => d.status !== "closed").length,
// //       },
// //       dailyBreakdown: days.map((d) => ({
// //         date: d.drawerDate,
// //         openingMain: Number(d.openingMain),
// //         openingPetty: Number(d.openingPetty),
// //         closingMain:
// //           d.systemClosingMain != null ? Number(d.systemClosingMain) : null,
// //         closingPetty:
// //           d.systemClosingPetty != null ? Number(d.systemClosingPetty) : null,
// //         countedMain: d.countedMain != null ? Number(d.countedMain) : null,
// //         countedPetty: d.countedPetty != null ? Number(d.countedPetty) : null,
// //         varianceMain: d.varianceMain != null ? Number(d.varianceMain) : null,
// //         variancePetty: d.variancePetty != null ? Number(d.variancePetty) : null,
// //         varianceNote: d.varianceNote,
// //         status: d.status,
// //         closedByName: (d as any).closer?.name ?? null,
// //         closedAt: d.closedAt,
// //         reopenedByName: (d as any).reopener?.name ?? null,
// //         reopenedAt: d.reopenedAt,
// //         reopenReason: d.reopenReason,
// //       })),
// //     };
// //   }
// // }

// // export default new CashDrawerService();

// import { Op, Transaction } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import CashDrawerBalance from "../db/models/cashDrawerBalance";
// import CashDrawerLedger, {
//   CashMovementType,
// } from "../db/models/cashDrawerLedger";
// import CashDrawerDay from "../db/models/cashDrawerDay";
// import User from "../db/models/user";
// import PaymentSplit from "../db/models/paymentSplit";
// // NEW - read-only lookup only (never written to from this file). Used
// // solely to attach the originating expense's receiptUrl onto
// // expense-sourced ledger rows in listLedger()/getDailySummary() below,
// // so the Cash Drawer page/PDF can show a "view bill" link. Does NOT
// // touch applyCashMovement/reverseMovementsForSource or any other
// // cash-movement write path.
// import Expense from "../db/models/expense";
// import { istTodayISO } from "../utils/date.util";
// import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";

// type Account = "main" | "petty";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// interface ApplyMovementParams {
//   tenantId: string;
//   locationId: string;
//   account: Account;
//   amount: number; // signed - positive=inflow, negative=outflow
//   movementType: CashMovementType;
//   // NEW (Phase B) - "direct_sale" and "booking_payment" join the
//   // existing five origins a cash movement can come from.
//   sourceType:
//     | "wallet_transaction"
//     | "expense"
//     | "transfer"
//     | "manual"
//     | "opening"
//     | "direct_sale"
//     | "booking_payment"
//     | "handover";
//   sourceId?: string | null;
//   performedBy?: string | null;
//   note?: string | null;
//   entryDate?: string; // defaults to today (IST)
//   allowNegative?: boolean;
// }

// // FIXED - the actual root cause behind Oct 4's post-midnight cash
// // movements silently landing in the "2026-10-03" bucket. new
// // Date().toISOString().slice(0, 10) genuinely computes today's date
// // in the SERVER's UTC clock, not IST - so between midnight and
// // 5:30am IST, every "today" computed this way was still YESTERDAY's
// // date.
// // FIXED (Phase D1) - istTodayISO used to be defined locally, right
// // here - now the shared src/utils/date.util.ts (imported above), the
// // same one eod.service.ts and every other file fixed in this pass
// // now uses too.

// // The actual fix for the "No connection to the server" incident.
// // Serializes cash movements per (tenant, location, account) in this
// // process's own memory. Several near-simultaneous cash recharges at
// // one branch were each opening their own DB transaction and piling
// // up waiting on the SAME row's lock (cash_drawer_balances has exactly
// // one row per branch+account) - many connections all "open but
// // blocked waiting for a lock" put the same pressure on the DB server
// // as a too-small pool, regardless of what pool.max is actually
// // configured to. Now only one DB transaction for a given balance row
// // is ever in flight from this process; everything else queues
// // cheaply in memory instead of holding a DB connection hostage.
// //
// // Note: this protects a single running server instance. If this app
// // is ever scaled to multiple instances/replicas, the DB-level row
// // lock inside applyCashMovementLocked() remains the correctness
// // guarantee across instances - this queue is a performance layer on
// // top of it, not a replacement for it.
// const movementQueues = new Map<string, Promise<unknown>>();

// function serializeMovement<T>(key: string, fn: () => Promise<T>): Promise<T> {
//   const previous = movementQueues.get(key) ?? Promise.resolve();
//   const run = previous.then(fn, fn); // run fn regardless of the previous call's outcome
//   // Store a version that never rejects, so one failed movement never
//   // poisons the queue for the NEXT caller on the same key.
//   movementQueues.set(
//     key,
//     run.catch(() => undefined),
//   );
//   return run;
// }

// class CashDrawerService {
//   // ══════════════════════════════════════════════════════════════
//   // THE SINGLE CHOKE POINT. Every cash movement in the ENTIRE app -
//   // cash sales, expenses, transfers, manual adjustments, opening
//   // seeds - goes through this one function. No other code anywhere
//   // is allowed to touch cash_drawer_balances directly.
//   // ══════════════════════════════════════════════════════════════
//   async applyCashMovement(
//     params: ApplyMovementParams,
//   ): Promise<CashDrawerLedger> {
//     const key = `${params.tenantId}:${params.locationId}:${params.account}`;
//     return serializeMovement(key, () => this.applyCashMovementLocked(params));
//   }

//   private async applyCashMovementLocked(
//     params: ApplyMovementParams,
//   ): Promise<CashDrawerLedger> {
//     // FIXED - genuinely IST-aware now, not server-UTC.
//     const entryDate = params.entryDate ?? istTodayISO();

//     // Quick unlocked pre-check, outside the transaction - keeps the
//     // actual lock-holding transaction below as short as possible.
//     const dayCheck = await CashDrawerDay.findOne({
//       where: {
//         tenantId: params.tenantId,
//         locationId: params.locationId,
//         drawerDate: entryDate,
//       },
//     });
//     if (dayCheck && dayCheck.status === "closed") {
//       throw new BadRequestError(
//         `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
//       );
//     }

//     return sequelize.transaction((t: Transaction) =>
//       this.postMovement(params, t, entryDate),
//     );
//   }

//   // Same as applyCashMovement, but runs INSIDE a transaction the caller already
//   // opened - so a business row (e.g. a cash handover) and its ledger entry
//   // commit or roll back together. Used by the cash-handover flow only; the
//   // normal movement path above is unchanged. The DB row lock (FOR UPDATE) is
//   // what keeps concurrent movements safe, so the in-process queue is not needed.
//   async applyCashMovementInTx(
//     params: ApplyMovementParams,
//     t: Transaction,
//   ): Promise<CashDrawerLedger> {
//     const entryDate = params.entryDate ?? istTodayISO();
//     const dayCheck = await CashDrawerDay.findOne({
//       where: {
//         tenantId: params.tenantId,
//         locationId: params.locationId,
//         drawerDate: entryDate,
//       },
//       transaction: t,
//     });
//     if (dayCheck && dayCheck.status === "closed") {
//       throw new BadRequestError(
//         `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
//       );
//     }
//     return this.postMovement(params, t, entryDate);
//   }

//   private async postMovement(
//     params: ApplyMovementParams,
//     t: Transaction,
//     entryDate: string,
//   ): Promise<CashDrawerLedger> {
//     // Row-lock the balance record - this is what makes two
//     // simultaneous expenses/transfers safe. FOR UPDATE blocks any
//     // other transaction from reading this same row until this one
//     // commits or rolls back. Now serialized in-process too (above),
//     // so this lock is genuinely rarely contended in practice.
//     let balanceRow = await CashDrawerBalance.findOne({
//       where: {
//         tenantId: params.tenantId,
//         locationId: params.locationId,
//         account: params.account,
//       },
//       transaction: t,
//       lock: t.LOCK.UPDATE,
//     });

//     if (!balanceRow) {
//       // First-ever movement for this branch+account - genuinely
//       // only legitimate for an "opening" seed.
//       if (params.sourceType !== "opening") {
//         throw new BadRequestError(
//           "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
//         );
//       }
//       balanceRow = await CashDrawerBalance.create(
//         {
//           tenantId: params.tenantId,
//           locationId: params.locationId,
//           account: params.account,
//           currentBalance: "0.00",
//         } as any,
//         { transaction: t },
//       );
//     }

//     const currentBalance = parseFloat(balanceRow.currentBalance);
//     const newBalance = Number((currentBalance + params.amount).toFixed(2));

//     if (newBalance < 0 && !params.allowNegative) {
//       throw new BadRequestError(
//         `This would take the ${params.account === "main" ? "main cash" : "petty cash"} balance negative (currently ₹${currentBalance.toFixed(2)}, this would deduct ₹${Math.abs(params.amount).toFixed(2)}). Not allowed.`,
//       );
//     }

//     await balanceRow.update(
//       { currentBalance: newBalance.toFixed(2) },
//       { transaction: t },
//     );

//     return CashDrawerLedger.create(
//       {
//         tenantId: params.tenantId,
//         locationId: params.locationId,
//         entryDate,
//         account: params.account,
//         movementType: params.movementType,
//         amount: params.amount.toFixed(2),
//         balanceAfter: newBalance.toFixed(2),
//         sourceType: params.sourceType,
//         sourceId: params.sourceId ?? null,
//         performedBy: params.performedBy ?? null,
//         note: params.note ?? null,
//       } as any,
//       { transaction: t },
//     );
//   }

//   // Reverses every still-active ledger entry tied to a given source
//   // (an expense being edited/deleted, a wallet transaction being
//   // reversed, a booking payment's tender corrected away from cash)
//   // by inserting offsetting entries - never touches the original
//   // rows.
//   // FIXED (Phase B) - sourceType's union grew to include
//   // "direct_sale" and "booking_payment" (see below), but the
//   // reversalType ternary here used to be `sourceType ===
//   // "wallet_transaction" ? "cash_sale_reversal" : "expense_reversal"`
//   // - meaning a direct-sale or booking-payment reversal would have
//   // been mislabeled "expense_reversal" the moment either source type
//   // started calling this function. Now only a genuine "expense"
//   // reverses as "expense_reversal"; every sale-shaped origin
//   // (wallet_transaction, direct_sale, booking_payment) reverses as
//   // "cash_sale_reversal", which is what it actually is.
//   async reverseMovementsForSource(
//     sourceType:
//       | "wallet_transaction"
//       | "expense"
//       | "direct_sale"
//       | "booking_payment",
//     sourceId: string,
//     performedBy: string | null,
//     note: string,
//   ) {
//     const entries = await CashDrawerLedger.findAll({
//       where: { sourceType, sourceId },
//     });
//     const netByAccount: Record<string, number> = {};
//     for (const e of entries) {
//       netByAccount[e.account] =
//         (netByAccount[e.account] || 0) + parseFloat(e.amount);
//     }
//     for (const [account, net] of Object.entries(netByAccount)) {
//       if (Math.abs(net) < 0.005) continue;
//       const sample = entries.find((e) => e.account === account)!;
//       const reversalType: CashMovementType =
//         sourceType === "expense" ? "expense_reversal" : "cash_sale_reversal";
//       await this.applyCashMovement({
//         tenantId: sample.tenantId,
//         locationId: sample.locationId,
//         account: account as Account,
//         amount: -net,
//         movementType: reversalType,
//         sourceType,
//         sourceId,
//         performedBy,
//         note,
//         allowNegative: true,
//       });
//     }
//   }

//   // ══════════════════════════════════════════════════════════════
//   // Called from WalletTransaction's Sequelize hooks (see
//   // src/services/cashDrawerHooks.service.ts) - never called directly
//   // by any controller.
//   // ══════════════════════════════════════════════════════════════
//   // FIXED (Phase B) - a split-payment (paymentMode "MIXED") sale used
//   // to be silently skipped entirely (`tx.paymentMode !== "CASH"` was
//   // true for "MIXED" too), so the cash PORTION of a split sale never
//   // reached the drawer at all - confirmed by reading this check
//   // directly before fixing it. Now reads the actual CASH-tender split
//   // row(s) for this transaction and records exactly that amount, not
//   // the sale's full value. A sale paid entirely by card/UPI (no splits
//   // at all, paymentMode "CARD"/"UPI") still correctly records nothing,
//   // same as before.
//   async recordCashSaleFromTransaction(tx: {
//     id: string;
//     tenantId: string;
//     locationId: string;
//     type: string;
//     paymentMode: string | null;
//     finalAmount: string;
//     isReversed: boolean;
//     cashierId: string | null;
//   }) {
//     const isRevenueType = tx.type === "recharge" || tx.type === "reissue_fee";
//     if (!isRevenueType || tx.isReversed) return;

//     let cashAmount: number;
//     let note: string;
//     if (tx.paymentMode === "CASH") {
//       cashAmount = Number(tx.finalAmount);
//       note = `Cash ${tx.type}`;
//     } else if (tx.paymentMode === "MIXED") {
//       const cashSplits = await PaymentSplit.findAll({
//         where: {
//           transactionId: tx.id,
//           sourceType: "wallet_transaction",
//           paymentMode: "CASH",
//         },
//       });
//       cashAmount = cashSplits.reduce((s, r) => s + Number(r.amount), 0);
//       if (cashAmount <= 0) return; // split sale with no cash leg at all
//       note = `Cash ${tx.type} (split payment)`;
//     } else {
//       return; // CARD / UPI / null - no cash involved
//     }

//     const already = await CashDrawerLedger.findOne({
//       where: {
//         sourceType: "wallet_transaction",
//         sourceId: tx.id,
//         movementType: "cash_sale",
//       },
//     });
//     if (already) return;

//     try {
//       await this.applyCashMovement({
//         tenantId: tx.tenantId,
//         locationId: tx.locationId,
//         account: "main",
//         amount: cashAmount,
//         movementType: "cash_sale",
//         sourceType: "wallet_transaction",
//         sourceId: tx.id,
//         performedBy: tx.cashierId,
//         note,
//         allowNegative: true,
//       });
//     } catch (err) {
//       console.error("[CashDrawer] Failed to record cash sale:", err);
//     }
//   }

//   async reverseCashSaleForTransaction(
//     transactionId: string,
//     performedBy: string | null,
//   ) {
//     try {
//       await this.reverseMovementsForSource(
//         "wallet_transaction",
//         transactionId,
//         performedBy,
//         "Transaction reversed",
//       );
//     } catch (err) {
//       console.error("[CashDrawer] Failed to reverse cash sale:", err);
//     }
//   }

//   // ══════════════════════════════════════════════════════════════
//   // NEW (Phase B) - direct sales (a prize or inventory item sold for
//   // cash instead of tickets) used to never reach the drawer at all;
//   // there was no hook on DirectSale, period. Called from
//   // src/services/cashDrawerHooks.service.ts, same afterCommit-deferred
//   // pattern as recordCashSaleFromTransaction above. Same split-payment
//   // handling too - a MIXED direct sale only records its CASH leg.
//   // A direct sale cannot be voided or deleted. Its only later change is a
//   // payment-mode correction (directSale.service.ts editPaymentMode), which is
//   // reconciled by reconcileDirectSaleModeChange further below.
//   // ══════════════════════════════════════════════════════════════
//   async recordCashForDirectSale(sale: {
//     id: string;
//     tenantId: string;
//     locationId: string;
//     paymentMode: string;
//     totalAmount: string;
//     cashierId: string | null;
//   }) {
//     let cashAmount: number;
//     let note: string;
//     if (sale.paymentMode === "CASH") {
//       cashAmount = Number(sale.totalAmount);
//       note = "Cash direct sale";
//     } else if (sale.paymentMode === "MIXED") {
//       const cashSplits = await PaymentSplit.findAll({
//         where: {
//           transactionId: sale.id,
//           sourceType: "direct_sale",
//           paymentMode: "CASH",
//         },
//       });
//       cashAmount = cashSplits.reduce((s, r) => s + Number(r.amount), 0);
//       if (cashAmount <= 0) return;
//       note = "Cash direct sale (split payment)";
//     } else {
//       return;
//     }

//     const already = await CashDrawerLedger.findOne({
//       where: {
//         sourceType: "direct_sale",
//         sourceId: sale.id,
//         movementType: "cash_sale",
//       },
//     });
//     if (already) return;

//     try {
//       await this.applyCashMovement({
//         tenantId: sale.tenantId,
//         locationId: sale.locationId,
//         account: "main",
//         amount: cashAmount,
//         movementType: "cash_sale",
//         sourceType: "direct_sale",
//         sourceId: sale.id,
//         performedBy: sale.cashierId,
//         note,
//         allowNegative: true,
//       });
//     } catch (err) {
//       console.error("[CashDrawer] Failed to record direct sale cash:", err);
//     }
//   }

//   // ══════════════════════════════════════════════════════════════
//   // NEW (Phase B) - booking advance/payment collection (party
//   // bookings) used to never reach the drawer at all either; no hook
//   // existed on BookingPayment. Called from cashDrawerHooks.service.ts.
//   // No split-payment concept exists for booking payments today (one
//   // tender per BookingPayment row - 'cash' | 'card' | 'upi'), so this
//   // is simpler than the two above: the full amount or nothing.
//   // ══════════════════════════════════════════════════════════════
//   async recordCashForBookingPayment(payment: {
//     id: string;
//     tenantId: string;
//     locationId: string;
//     tender: string;
//     amount: string;
//     recordedBy: string;
//     guestName?: string | null; // NEW - shown in the drawer note
//   }) {
//     if (payment.tender !== "cash") return;

//     const already = await CashDrawerLedger.findOne({
//       where: {
//         sourceType: "booking_payment",
//         sourceId: payment.id,
//         movementType: "cash_sale",
//       },
//     });
//     if (already) return;

//     try {
//       await this.applyCashMovement({
//         tenantId: payment.tenantId,
//         locationId: payment.locationId,
//         account: "main",
//         amount: Number(payment.amount),
//         movementType: "cash_sale",
//         sourceType: "booking_payment",
//         sourceId: payment.id,
//         performedBy: payment.recordedBy,
//         // CHANGED - names the party so the ledger reads "Party advance - Meher".
//         note: payment.guestName
//           ? `Party advance / payment - ${payment.guestName}`.slice(0, 200)
//           : "Cash booking payment",
//         allowNegative: true,
//       });
//     } catch (err) {
//       console.error("[CashDrawer] Failed to record booking payment cash:", err);
//     }
//   }

//   // NEW (Phase B) - mirrors WalletTransaction's payment-mode-edit
//   // reconciliation (see cashDrawerHooks.service.ts's afterUpdate hook)
//   // for booking.service.ts's editPaymentTender(): a mistaken tender
//   // corrected after the fact (advance genuinely taken by UPI, typed
//   // in as cash in the rush) now actually moves money in or out of the
//   // drawer to match, instead of leaving a stale entry behind.
//   // A direct sale's payment mode was corrected. Keeps the cash drawer in
//   // step: CASH -> other takes the sale's cash back out, other -> CASH puts
//   // it in. Same shape as the booking-payment version below. Split
//   // ("MIXED") sales never reach this (they cannot be edited).
//   async reconcileDirectSaleModeChange(sale: {
//     id: string;
//     tenantId: string;
//     locationId: string;
//     totalAmount: string;
//     previousMode: string | undefined;
//     newMode: string;
//     performedBy: string | null;
//   }) {
//     try {
//       if (sale.previousMode === "CASH" && sale.newMode !== "CASH") {
//         await this.reverseMovementsForSource(
//           "direct_sale",
//           sale.id,
//           sale.performedBy,
//           "Direct sale payment mode corrected",
//         );
//       } else if (sale.previousMode !== "CASH" && sale.newMode === "CASH") {
//         await this.applyCashMovement({
//           tenantId: sale.tenantId,
//           locationId: sale.locationId,
//           account: "main",
//           amount: Number(sale.totalAmount),
//           movementType: "cash_sale",
//           sourceType: "direct_sale",
//           sourceId: sale.id,
//           performedBy: sale.performedBy,
//           note: "Cash direct sale (payment mode corrected)",
//           allowNegative: true,
//         });
//       }
//     } catch (err) {
//       console.error(
//         "[CashDrawer] Failed to reconcile direct sale mode change:",
//         err,
//       );
//     }
//   }

//   async reconcileBookingPaymentTenderChange(payment: {
//     id: string;
//     tenantId: string;
//     locationId: string;
//     amount: string;
//     previousTender: string | undefined;
//     newTender: string;
//     performedBy: string | null;
//   }) {
//     try {
//       if (payment.previousTender === "cash" && payment.newTender !== "cash") {
//         await this.reverseMovementsForSource(
//           "booking_payment",
//           payment.id,
//           payment.performedBy,
//           "Payment tender corrected",
//         );
//       } else if (
//         payment.previousTender !== "cash" &&
//         payment.newTender === "cash"
//       ) {
//         await this.applyCashMovement({
//           tenantId: payment.tenantId,
//           locationId: payment.locationId,
//           account: "main",
//           amount: Number(payment.amount),
//           movementType: "cash_sale",
//           sourceType: "booking_payment",
//           sourceId: payment.id,
//           performedBy: payment.performedBy,
//           note: "Cash booking payment (tender corrected)",
//           allowNegative: true,
//         });
//       }
//     } catch (err) {
//       console.error(
//         "[CashDrawer] Failed to reconcile booking payment tender change:",
//         err,
//       );
//     }
//   }

//   // ══════════════════════════════════════════════════════════════
//   // Public API - called from cashDrawer.controller.ts
//   // ══════════════════════════════════════════════════════════════

//   private assertCanAccess(creator: CreatorContext, locationId: string) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(locationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only manage your own branch's cash drawer",
//       );
//     }
//   }

//   async getBalances(creator: CreatorContext, locationId: string) {
//     this.assertCanAccess(creator, locationId);
//     const rows = await CashDrawerBalance.findAll({
//       where: { tenantId: creator.tenantId, locationId },
//     });
//     const main = rows.find((r) => r.account === "main");
//     const petty = rows.find((r) => r.account === "petty");
//     return {
//       initialized: rows.length > 0,
//       main: main ? Number(main.currentBalance) : 0,
//       petty: petty ? Number(petty.currentBalance) : 0,
//     };
//   }

//   async initializeDrawer(
//     creator: CreatorContext,
//     locationId: string,
//     openingMain: number,
//     openingPetty: number,
//   ) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError(
//         "Only a super admin can set up a branch's cash drawer",
//       );
//     }
//     const existing = await CashDrawerBalance.findOne({
//       where: { tenantId: creator.tenantId, locationId },
//     });
//     if (existing) {
//       throw new BadRequestError(
//         "This branch's cash drawer is already set up. Use an adjustment entry for corrections instead.",
//       );
//     }
//     if (openingMain < 0 || openingPetty < 0) {
//       throw new BadRequestError("Opening amounts can't be negative");
//     }

//     await this.applyCashMovement({
//       tenantId: creator.tenantId,
//       locationId,
//       account: "main",
//       amount: openingMain,
//       movementType: "opening_balance",
//       sourceType: "opening",
//       performedBy: creator.userId,
//       note: "Initial drawer setup",
//       allowNegative: true,
//     });
//     await this.applyCashMovement({
//       tenantId: creator.tenantId,
//       locationId,
//       account: "petty",
//       amount: openingPetty,
//       movementType: "opening_balance",
//       sourceType: "opening",
//       performedBy: creator.userId,
//       note: "Initial drawer setup",
//       allowNegative: true,
//     });

//     return this.getBalances(creator, locationId);
//   }

//   async transferToPetty(
//     creator: CreatorContext,
//     locationId: string,
//     amount: number,
//     note?: string,
//   ) {
//     this.assertCanAccess(creator, locationId);
//     if (amount <= 0)
//       throw new BadRequestError("Transfer amount must be positive");

//     await this.applyCashMovement({
//       tenantId: creator.tenantId,
//       locationId,
//       account: "main",
//       amount: -amount,
//       movementType: "transfer_out",
//       sourceType: "transfer",
//       performedBy: creator.userId,
//       note: note || "Transfer to petty cash",
//     });
//     await this.applyCashMovement({
//       tenantId: creator.tenantId,
//       locationId,
//       account: "petty",
//       amount,
//       movementType: "transfer_in",
//       sourceType: "transfer",
//       performedBy: creator.userId,
//       note: note || "Transfer from main cash",
//       allowNegative: true,
//     });
//     return this.getBalances(creator, locationId);
//   }

//   async manualAdjustment(
//     creator: CreatorContext,
//     locationId: string,
//     account: Account,
//     amount: number,
//     reason: string,
//   ) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError(
//         "Only a super admin can make a manual cash adjustment",
//       );
//     }
//     if (!reason || reason.trim().length < 5) {
//       throw new BadRequestError(
//         "A genuine reason (5+ characters) is required for a manual adjustment",
//       );
//     }
//     await this.applyCashMovement({
//       tenantId: creator.tenantId,
//       locationId,
//       account,
//       amount,
//       movementType: "manual_adjustment",
//       sourceType: "manual",
//       performedBy: creator.userId,
//       note: reason,
//       allowNegative: true,
//     });
//     return this.getBalances(creator, locationId);
//   }

//   // ══════════════════════════════════════════════════════════════
//   // Daily open/close/reconcile
//   // ══════════════════════════════════════════════════════════════

//   // FIXED - genuinely IST-aware "today" now (istTodayISO()), fixing
//   // both the page-load-right-after-midnight record-creation issue
//   // AND genuinely deriving the TRUE opening balance (current live
//   // balance minus everything that has genuinely happened today per
//   // the immutable ledger) instead of blindly snapshotting whatever
//   // the live balance happens to be at whatever moment this first
//   // runs that day.
//   async getOrOpenToday(creator: CreatorContext, locationId: string) {
//     this.assertCanAccess(creator, locationId);
//     const today = istTodayISO();

//     let day = await CashDrawerDay.findOne({
//       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
//     });
//     if (day) return day;

//     const balances = await this.getBalances(creator, locationId);
//     if (!balances.initialized) {
//       throw new BadRequestError(
//         "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
//       );
//     }

//     const todaysEntries = await CashDrawerLedger.findAll({
//       where: { tenantId: creator.tenantId, locationId, entryDate: today },
//     });
//     const todaysNet = (account: Account) =>
//       todaysEntries
//         .filter((e) => e.account === account)
//         .reduce((s, e) => s + parseFloat(e.amount), 0);

//     const trueOpeningMain = Number(
//       (balances.main - todaysNet("main")).toFixed(2),
//     );
//     const trueOpeningPetty = Number(
//       (balances.petty - todaysNet("petty")).toFixed(2),
//     );

//     day = await CashDrawerDay.create({
//       tenantId: creator.tenantId,
//       locationId,
//       drawerDate: today,
//       openingMain: trueOpeningMain.toFixed(2),
//       openingPetty: trueOpeningPetty.toFixed(2),
//     } as any);
//     return day;
//   }

//   async closeDay(
//     creator: CreatorContext,
//     locationId: string,
//     countedMain: number,
//     countedPetty: number,
//     varianceNote?: string,
//   ) {
//     this.assertCanAccess(creator, locationId);
//     const day = await this.getOrOpenToday(creator, locationId);
//     if (day.status === "closed") {
//       throw new BadRequestError("Today's drawer is already closed");
//     }

//     const balances = await this.getBalances(creator, locationId);
//     const varianceMain = Number((countedMain - balances.main).toFixed(2));
//     const variancePetty = Number((countedPetty - balances.petty).toFixed(2));
//     const hasVariance =
//       Math.abs(varianceMain) >= 0.01 || Math.abs(variancePetty) >= 0.01;

//     if (hasVariance && (!varianceNote || varianceNote.trim().length < 5)) {
//       throw new BadRequestError(
//         `There's a variance (Main: ₹${varianceMain}, Petty: ₹${variancePetty}) - a note explaining it is required before closing.`,
//       );
//     }

//     await day.update({
//       status: "closed",
//       systemClosingMain: balances.main.toFixed(2),
//       systemClosingPetty: balances.petty.toFixed(2),
//       countedMain: countedMain.toFixed(2),
//       countedPetty: countedPetty.toFixed(2),
//       varianceMain: varianceMain.toFixed(2),
//       variancePetty: variancePetty.toFixed(2),
//       varianceNote: varianceNote || null,
//       closedBy: creator.userId,
//       closedAt: new Date(),
//     });

//     return day;
//   }

//   // Unlocks today's drawer if it was closed by mistake or genuinely
//   // too early. Super-admin only, real reason mandatory - reopening is
//   // a meaningful audit event in its own right, exactly like closing
//   // is. FIXED - genuinely IST-aware "today" here too.
//   async reopenDay(creator: CreatorContext, locationId: string, reason: string) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError("Only a super admin can reopen a closed drawer");
//     }
//     if (!reason || reason.trim().length < 5) {
//       throw new BadRequestError(
//         "A genuine reason (5+ characters) is required to reopen a closed day",
//       );
//     }
//     this.assertCanAccess(creator, locationId);
//     const today = istTodayISO();

//     const day = await CashDrawerDay.findOne({
//       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
//     });
//     if (!day) {
//       throw new BadRequestError("No drawer record exists for today to reopen");
//     }
//     if (day.status !== "closed") {
//       throw new BadRequestError("Today's drawer isn't closed");
//     }

//     await day.update({
//       status: "open",
//       reopenedBy: creator.userId,
//       reopenedAt: new Date(),
//       reopenReason: reason.trim(),
//     });
//     return day;
//   }

//   // ══════════════════════════════════════════════════════════════
//   // Super-admin correction tool for a day's opening balance.
//   // Genuinely TWO modes:
//   //   - Auto (default): recalculates from the immutable ledger - the
//   //     same provably-correct logic getOrOpenToday() now uses, for
//   //     fixing a CashDrawerDay record created BEFORE that fix
//   //     shipped.
//   //   - Manual: when manualOpeningMain/manualOpeningPetty are BOTH
//   //     provided, those exact numbers are used instead - genuinely an
//   //     escape hatch for the rare case the ledger itself is missing
//   //     something (a movement that predates when tracking started)
//   //     and the auto-derived number still doesn't match physical
//   //     reality.
//   // Only works on an OPEN day - a closed day's numbers are a
//   // finalized audit record, so this stays blocked until reopenDay()
//   // is used first.
//   // ══════════════════════════════════════════════════════════════
//   async recalculateDayOpening(
//     creator: CreatorContext,
//     locationId: string,
//     date: string,
//     manualOpeningMain?: number,
//     manualOpeningPetty?: number,
//   ) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError(
//         "Only a super admin can correct a day's opening balance",
//       );
//     }
//     this.assertCanAccess(creator, locationId);

//     const day = await CashDrawerDay.findOne({
//       where: { tenantId: creator.tenantId, locationId, drawerDate: date },
//     });
//     if (!day) {
//       throw new BadRequestError(
//         `No drawer record exists for ${date} to correct`,
//       );
//     }
//     if (day.status === "closed") {
//       throw new BadRequestError(
//         `${date} is closed - reopen it first before correcting its opening balance`,
//       );
//     }

//     const isManual =
//       manualOpeningMain !== undefined && manualOpeningPetty !== undefined;

//     if (isManual) {
//       if (manualOpeningMain! < 0 || manualOpeningPetty! < 0) {
//         throw new BadRequestError("Opening amounts can't be negative");
//       }
//     }

//     let correctedOpeningMain: number;
//     let correctedOpeningPetty: number;

//     if (isManual) {
//       correctedOpeningMain = Number(manualOpeningMain!.toFixed(2));
//       correctedOpeningPetty = Number(manualOpeningPetty!.toFixed(2));
//     } else {
//       // Genuinely the same auto-derivation getOrOpenToday() uses:
//       // true opening = current live balance minus everything that's
//       // genuinely happened on this date per the ledger.
//       const balances = await this.getBalances(creator, locationId);
//       const daysEntries = await CashDrawerLedger.findAll({
//         where: { tenantId: creator.tenantId, locationId, entryDate: date },
//       });
//       const netOf = (account: Account) =>
//         daysEntries
//           .filter((e) => e.account === account)
//           .reduce((s, e) => s + parseFloat(e.amount), 0);

//       correctedOpeningMain = Number((balances.main - netOf("main")).toFixed(2));
//       correctedOpeningPetty = Number(
//         (balances.petty - netOf("petty")).toFixed(2),
//       );
//     }

//     const before = {
//       openingMain: Number(day.openingMain),
//       openingPetty: Number(day.openingPetty),
//     };

//     await day.update({
//       openingMain: correctedOpeningMain.toFixed(2),
//       openingPetty: correctedOpeningPetty.toFixed(2),
//     });

//     return {
//       date,
//       before,
//       after: {
//         openingMain: correctedOpeningMain,
//         openingPetty: correctedOpeningPetty,
//       },
//       isManual,
//       corrected: true,
//     };
//   }

//   // ══════════════════════════════════════════════════════════════
//   // Reports / listing
//   // ══════════════════════════════════════════════════════════════

//   // FIXED - genuinely IST-aware default date range now, so "today"
//   // in the ledger filters always matches the day the backend
//   // genuinely considers "today" everywhere else (the "Today" preset
//   // on the Cash Drawer page relies on this).
//   async listLedger(
//     creator: CreatorContext,
//     filters: {
//       locationId?: string;
//       account?: Account;
//       movementType?: CashMovementType;
//       startDate?: string;
//       endDate?: string;
//       page?: number;
//       pageSize?: number;
//       // NEW - purely a read-side filter on top of the existing ledger
//       // query. "gst"/"non_gst" only ever matches sourceType==="expense"
//       // rows whose Expense is tagged that way; "no_bill" matches
//       // expense rows with no receipt photo at all (checks receiptUrl,
//       // not billType - same "don't miscount an untagged-but-real
//       // receipt as no bill" rule as expenseReport.service.ts).
//       billType?: "gst" | "non_gst" | "no_bill";
//     },
//   ) {
//     const where: any = { tenantId: creator.tenantId };

//     if (creator.role !== "tenant_super_admin") {
//       where.locationId = { [Op.in]: creator.locationIds };
//     } else if (filters.locationId) {
//       where.locationId = filters.locationId;
//     }

//     if (filters.account) where.account = filters.account;
//     if (filters.movementType) where.movementType = filters.movementType;

//     // NEW - billType lives on the Expense row, not the ledger row
//     // itself (sourceId is how a ledger row points back at its
//     // Expense), so this is resolved as a separate, read-only lookup:
//     // find which Expense rows qualify, then restrict the ledger query
//     // to entries sourced from those expenses. Every other movement
//     // type (cash sales, transfers, etc.) is correctly excluded
//     // entirely whenever this filter is active - that's intended, since
//     // those have no bill concept.
//     if (
//       filters.billType === "gst" ||
//       filters.billType === "non_gst" ||
//       filters.billType === "no_bill"
//     ) {
//       const expenseWhere: any = { tenantId: creator.tenantId };
//       if (filters.billType === "no_bill") {
//         expenseWhere.receiptUrl = null;
//       } else {
//         expenseWhere.billType = filters.billType;
//       }
//       const matchingExpenses = await Expense.findAll({
//         where: expenseWhere,
//         attributes: ["id"],
//       });
//       const matchingIds = matchingExpenses.map((e) => e.id);
//       where.sourceType = "expense";
//       if (matchingIds.length === 0) {
//         // No expense qualifies at all - force a guaranteed-empty
//         // result the same safe way the rest of this codebase does,
//         // rather than relying on how the DB driver handles `IN ()`.
//         where.id = null;
//       } else {
//         where.sourceId = { [Op.in]: matchingIds };
//       }
//     }

//     const todayIso = istTodayISO();
//     const defaultStart = `${todayIso.slice(0, 7)}-01`;
//     where.entryDate = {
//       [Op.between]: [
//         filters.startDate || defaultStart,
//         filters.endDate || todayIso,
//       ],
//     };

//     const page = filters.page && filters.page > 0 ? filters.page : 1;
//     const pageSize =
//       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

//     const { rows, count } = await CashDrawerLedger.findAndCountAll({
//       where,
//       include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });

//     // NEW - every expense-sourced ledger row already carries the
//     // originating expense's id in sourceId (sourceType "expense") -
//     // this batch-fetches just that expense's receiptUrl so the ledger
//     // table/PDF can show a "view bill" link. Purely a read-side
//     // enrichment on the way out; does not change what's stored in the
//     // ledger or how a row got created.
//     const expenseIds = [
//       ...new Set(
//         rows
//           .filter((r) => r.sourceType === "expense" && r.sourceId)
//           .map((r) => r.sourceId as string),
//       ),
//     ];
//     const receiptByExpenseId = new Map<string, string | null>();
//     // NEW - same batched lookup, now also carries billType so the
//     // ledger table/PDF can show and filter by it; the existing
//     // receiptUrl path above is untouched.
//     const billTypeByExpenseId = new Map<string, "gst" | "non_gst" | null>();
//     if (expenseIds.length) {
//       const expenses = await Expense.findAll({
//         where: { id: expenseIds },
//         attributes: ["id", "receiptUrl", "billType"],
//       });
//       for (const exp of expenses) {
//         receiptByExpenseId.set(exp.id, exp.receiptUrl);
//         billTypeByExpenseId.set(exp.id, exp.billType);
//       }
//     }
//     const entries = rows.map((r) => ({
//       ...r.toJSON(),
//       receiptUrl:
//         r.sourceType === "expense"
//           ? (receiptByExpenseId.get(r.sourceId ?? "") ?? null)
//           : null,
//       // NEW
//       billType:
//         r.sourceType === "expense"
//           ? (billTypeByExpenseId.get(r.sourceId ?? "") ?? null)
//           : null,
//     }));

//     return {
//       entries,
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   // Trusts the frozen closeDay() snapshot only when the day is
//   // GENUINELY closed right now - otherwise reads the live balance,
//   // the exact same authoritative source getBalances() reads from, so
//   // this can never disagree with the live page. Also returns
//   // expenseEntries, an itemized list of today's expenses, for the
//   // Cash Drawer report PDF/email.
//   async getDailySummary(tenantId: string, locationId: string, date: string) {
//     const entries = await CashDrawerLedger.findAll({
//       where: { tenantId, locationId, entryDate: date },
//       include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
//       order: [["createdAt", "ASC"]],
//     });

//     const sumOf = (type: CashMovementType, account: Account) =>
//       entries
//         .filter((e) => e.movementType === type && e.account === account)
//         .reduce((s, e) => s + parseFloat(e.amount), 0);

//     const day = await CashDrawerDay.findOne({
//       where: { tenantId, locationId, drawerDate: date },
//     });

//     const isClosed = day?.status === "closed";

//     let closingMain: number | null = null;
//     let closingPetty: number | null = null;

//     if (
//       isClosed &&
//       day?.systemClosingMain != null &&
//       day?.systemClosingPetty != null
//     ) {
//       closingMain = Number(day.systemClosingMain);
//       closingPetty = Number(day.systemClosingPetty);
//     } else {
//       const liveBalances = await CashDrawerBalance.findAll({
//         where: { tenantId, locationId },
//       });
//       const main = liveBalances.find((b) => b.account === "main");
//       const petty = liveBalances.find((b) => b.account === "petty");
//       closingMain = main ? Number(main.currentBalance) : null;
//       closingPetty = petty ? Number(petty.currentBalance) : null;
//     }

//     const expenseLedgerRows = entries.filter(
//       (e) => e.movementType === "expense",
//     );

//     // NEW - same receiptUrl lookup as listLedger() above, scoped to
//     // just today's expense-sourced rows, so the "Today's Expenses"
//     // table in the Cash Drawer PDF/email can carry a "view bill" link
//     // too. Read-only; no movement/balance logic touched.
//     const todayExpenseIds = [
//       ...new Set(
//         expenseLedgerRows
//           .filter((e) => e.sourceType === "expense" && e.sourceId)
//           .map((e) => e.sourceId as string),
//       ),
//     ];
//     const todayReceiptByExpenseId = new Map<string, string | null>();
//     // NEW - same extension as listLedger() above, so the "Today's
//     // Expenses" table in the Cash Drawer PDF/email can also show a
//     // GST/Non-GST tag, not just the bill link.
//     const todayBillTypeByExpenseId = new Map<
//       string,
//       "gst" | "non_gst" | null
//     >();
//     if (todayExpenseIds.length) {
//       const todayExpenses = await Expense.findAll({
//         where: { id: todayExpenseIds },
//         attributes: ["id", "receiptUrl", "billType"],
//       });
//       for (const exp of todayExpenses) {
//         todayReceiptByExpenseId.set(exp.id, exp.receiptUrl);
//         todayBillTypeByExpenseId.set(exp.id, exp.billType);
//       }
//     }

//     const expenseEntries = expenseLedgerRows.map((e) => ({
//       time: e.createdAt,
//       account: e.account as Account,
//       amount: Math.abs(parseFloat(e.amount)),
//       note: e.note || "Expense",
//       performedByName: (e as any).performer?.name ?? "—",
//       receiptUrl:
//         e.sourceType === "expense"
//           ? (todayReceiptByExpenseId.get(e.sourceId ?? "") ?? null)
//           : null,
//       // NEW
//       billType:
//         e.sourceType === "expense"
//           ? (todayBillTypeByExpenseId.get(e.sourceId ?? "") ?? null)
//           : null,
//     }));

//     // NEW (Phase E) - "Cash Sales" used to be one lump number, with no
//     // way to tell a manager (or a super admin reading the PDF/email)
//     // whether today's cash came mostly from card recharges, direct
//     // sales, or party/booking payments - all three now feed the same
//     // drawer (Phase B), so breaking it down by sourceType is genuinely
//     // new information, not just restating the total. Reuses the exact
//     // same movementType pair (cash_sale + its reversal) the total
//     // itself is built from, just grouped one level finer - so the
//     // three source amounts always sum to EXACTLY cashSalesTotal,
//     // never a rounding-prone separate computation.
//     const cashSaleEntries = entries.filter(
//       (e) =>
//         e.account === "main" &&
//         (e.movementType === "cash_sale" ||
//           e.movementType === "cash_sale_reversal"),
//     );
//     const sourceLabel: Record<string, string> = {
//       wallet_transaction: "Card Recharges & Reissues",
//       direct_sale: "Direct Sales",
//       booking_payment: "Party / Booking Payments",
//     };
//     const bySourceMap = new Map<string, number>();
//     for (const e of cashSaleEntries) {
//       const key = e.sourceType;
//       bySourceMap.set(key, (bySourceMap.get(key) ?? 0) + parseFloat(e.amount));
//     }
//     const cashSalesBySource = [...bySourceMap.entries()]
//       .map(([sourceType, amount]) => ({
//         sourceType,
//         label: sourceLabel[sourceType] ?? sourceType,
//         amount,
//       }))
//       .filter((s) => Math.abs(s.amount) > 0.004)
//       .sort((a, b) => b.amount - a.amount);

//     return {
//       date,
//       openingMain: day ? Number(day.openingMain) : null,
//       openingPetty: day ? Number(day.openingPetty) : null,
//       cashSalesTotal:
//         sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
//       cashSalesBySource,
//       expensesFromMain: Math.abs(
//         sumOf("expense", "main") + sumOf("expense_reversal", "main"),
//       ),
//       expensesFromPetty: Math.abs(
//         sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
//       ),
//       transferredToPetty: sumOf("transfer_in", "petty"),
//       // Cash moved between branches (store-to-store handover). Sent = left this
//       // branch, Received = arrived here, Returned = a cancelled handover coming back.
//       handoverSent: Math.abs(sumOf("handover_out", "main")),
//       handoverReceived: sumOf("handover_in", "main"),
//       handoverReturned: sumOf("handover_cancel", "main"),
//       expenseEntries,
//       closingMain,
//       closingPetty,
//       isClosed,
//       varianceMain:
//         isClosed && day?.varianceMain != null ? Number(day.varianceMain) : null,
//       variancePetty:
//         isClosed && day?.variancePetty != null
//           ? Number(day.variancePetty)
//           : null,
//     };
//   }

//   // FIXED - genuinely IST-aware default range here too.
//   async getRangeReport(
//     creator: CreatorContext,
//     filters: { locationId?: string; startDate?: string; endDate?: string },
//   ) {
//     if (
//       filters.locationId &&
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(filters.locationId)
//     ) {
//       throw new ForbiddenError(
//         "You don't have access to this branch's cash drawer",
//       );
//     }

//     const where: any = { tenantId: creator.tenantId };
//     if (creator.role !== "tenant_super_admin") {
//       where.locationId = { [Op.in]: creator.locationIds };
//     } else if (filters.locationId) {
//       where.locationId = filters.locationId;
//     }

//     const todayIso = istTodayISO();
//     const defaultStart = `${todayIso.slice(0, 7)}-01`;
//     const startDate = filters.startDate || defaultStart;
//     const endDate = filters.endDate || todayIso;
//     where.entryDate = { [Op.between]: [startDate, endDate] };

//     const entries = await CashDrawerLedger.findAll({ where });

//     const sumOf = (type: CashMovementType, account: Account) =>
//       entries
//         .filter((e) => e.movementType === type && e.account === account)
//         .reduce((s, e) => s + parseFloat(e.amount), 0);

//     const dayWhere: any = {
//       tenantId: creator.tenantId,
//       drawerDate: { [Op.between]: [startDate, endDate] },
//     };
//     if (where.locationId) dayWhere.locationId = where.locationId;

//     const days = await CashDrawerDay.findAll({
//       where: dayWhere,
//       include: [
//         { model: User, as: "closer", attributes: ["id", "name"] },
//         { model: User, as: "reopener", attributes: ["id", "name"] },
//       ],
//       order: [["drawerDate", "ASC"]],
//     });

//     return {
//       startDate,
//       endDate,
//       summary: {
//         totalCashSales:
//           sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
//         totalExpensesFromMain: Math.abs(
//           sumOf("expense", "main") + sumOf("expense_reversal", "main"),
//         ),
//         totalExpensesFromPetty: Math.abs(
//           sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
//         ),
//         totalTransferredToPetty: sumOf("transfer_in", "petty"),
//         totalHandoverSent: Math.abs(sumOf("handover_out", "main")),
//         totalHandoverReceived: sumOf("handover_in", "main"),
//         totalHandoverReturned: sumOf("handover_cancel", "main"),
//         totalManualAdjustments:
//           sumOf("manual_adjustment", "main") +
//           sumOf("manual_adjustment", "petty"),
//         daysWithVariance: days.filter(
//           (d) =>
//             (d.varianceMain != null &&
//               Math.abs(Number(d.varianceMain)) >= 0.01) ||
//             (d.variancePetty != null &&
//               Math.abs(Number(d.variancePetty)) >= 0.01),
//         ).length,
//         // The direct count of "manager didn't check" days, so it
//         // surfaces at a glance instead of requiring a row-by-row scan
//         // of dailyBreakdown below.
//         daysNotClosed: days.filter((d) => d.status !== "closed").length,
//       },
//       dailyBreakdown: days.map((d) => ({
//         date: d.drawerDate,
//         openingMain: Number(d.openingMain),
//         openingPetty: Number(d.openingPetty),
//         closingMain:
//           d.systemClosingMain != null ? Number(d.systemClosingMain) : null,
//         closingPetty:
//           d.systemClosingPetty != null ? Number(d.systemClosingPetty) : null,
//         countedMain: d.countedMain != null ? Number(d.countedMain) : null,
//         countedPetty: d.countedPetty != null ? Number(d.countedPetty) : null,
//         varianceMain: d.varianceMain != null ? Number(d.varianceMain) : null,
//         variancePetty: d.variancePetty != null ? Number(d.variancePetty) : null,
//         varianceNote: d.varianceNote,
//         status: d.status,
//         closedByName: (d as any).closer?.name ?? null,
//         closedAt: d.closedAt,
//         reopenedByName: (d as any).reopener?.name ?? null,
//         reopenedAt: d.reopenedAt,
//         reopenReason: d.reopenReason,
//       })),
//     };
//   }
// }

// export default new CashDrawerService();

// // export default new CashDrawerService();

// import { Op, Transaction } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import CashDrawerBalance from "../db/models/cashDrawerBalance";
// import CashDrawerLedger, {
//   CashMovementType,
// } from "../db/models/cashDrawerLedger";
// import CashDrawerDay from "../db/models/cashDrawerDay";
// import User from "../db/models/user";
// import PaymentSplit from "../db/models/paymentSplit";
// // NEW - read-only lookup only (never written to from this file). Used
// // solely to attach the originating expense's receiptUrl onto
// // expense-sourced ledger rows in listLedger()/getDailySummary() below,
// // so the Cash Drawer page/PDF can show a "view bill" link. Does NOT
// // touch applyCashMovement/reverseMovementsForSource or any other
// // cash-movement write path.
// import Expense from "../db/models/expense";
// import { istTodayISO } from "../utils/date.util";
// import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";

// type Account = "main" | "petty";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// interface ApplyMovementParams {
//   tenantId: string;
//   locationId: string;
//   account: Account;
//   amount: number; // signed - positive=inflow, negative=outflow
//   movementType: CashMovementType;
//   // NEW (Phase B) - "direct_sale" and "booking_payment" join the
//   // existing five origins a cash movement can come from.
//   sourceType:
//     | "wallet_transaction"
//     | "expense"
//     | "transfer"
//     | "manual"
//     | "opening"
//     | "direct_sale"
//     | "booking_payment"
//     | "handover";
//   sourceId?: string | null;
//   performedBy?: string | null;
//   note?: string | null;
//   entryDate?: string; // defaults to today (IST)
//   allowNegative?: boolean;
// }

// // FIXED - the actual root cause behind Oct 4's post-midnight cash
// // movements silently landing in the "2026-10-03" bucket. new
// // Date().toISOString().slice(0, 10) genuinely computes today's date
// // in the SERVER's UTC clock, not IST - so between midnight and
// // 5:30am IST, every "today" computed this way was still YESTERDAY's
// // date.
// // FIXED (Phase D1) - istTodayISO used to be defined locally, right
// // here - now the shared src/utils/date.util.ts (imported above), the
// // same one eod.service.ts and every other file fixed in this pass
// // now uses too.

// // The actual fix for the "No connection to the server" incident.
// // Serializes cash movements per (tenant, location, account) in this
// // process's own memory. Several near-simultaneous cash recharges at
// // one branch were each opening their own DB transaction and piling
// // up waiting on the SAME row's lock (cash_drawer_balances has exactly
// // one row per branch+account) - many connections all "open but
// // blocked waiting for a lock" put the same pressure on the DB server
// // as a too-small pool, regardless of what pool.max is actually
// // configured to. Now only one DB transaction for a given balance row
// // is ever in flight from this process; everything else queues
// // cheaply in memory instead of holding a DB connection hostage.
// //
// // Note: this protects a single running server instance. If this app
// // is ever scaled to multiple instances/replicas, the DB-level row
// // lock inside applyCashMovementLocked() remains the correctness
// // guarantee across instances - this queue is a performance layer on
// // top of it, not a replacement for it.
// const movementQueues = new Map<string, Promise<unknown>>();

// function serializeMovement<T>(key: string, fn: () => Promise<T>): Promise<T> {
//   const previous = movementQueues.get(key) ?? Promise.resolve();
//   const run = previous.then(fn, fn); // run fn regardless of the previous call's outcome
//   // Store a version that never rejects, so one failed movement never
//   // poisons the queue for the NEXT caller on the same key.
//   movementQueues.set(
//     key,
//     run.catch(() => undefined),
//   );
//   return run;
// }

// class CashDrawerService {
//   // ══════════════════════════════════════════════════════════════
//   // THE SINGLE CHOKE POINT. Every cash movement in the ENTIRE app -
//   // cash sales, expenses, transfers, manual adjustments, opening
//   // seeds - goes through this one function. No other code anywhere
//   // is allowed to touch cash_drawer_balances directly.
//   // ══════════════════════════════════════════════════════════════
//   async applyCashMovement(
//     params: ApplyMovementParams,
//   ): Promise<CashDrawerLedger> {
//     const key = `${params.tenantId}:${params.locationId}:${params.account}`;
//     return serializeMovement(key, () => this.applyCashMovementLocked(params));
//   }

//   private async applyCashMovementLocked(
//     params: ApplyMovementParams,
//   ): Promise<CashDrawerLedger> {
//     // FIXED - genuinely IST-aware now, not server-UTC.
//     const entryDate = params.entryDate ?? istTodayISO();

//     // Quick unlocked pre-check, outside the transaction - keeps the
//     // actual lock-holding transaction below as short as possible.
//     const dayCheck = await CashDrawerDay.findOne({
//       where: {
//         tenantId: params.tenantId,
//         locationId: params.locationId,
//         drawerDate: entryDate,
//       },
//     });
//     if (dayCheck && dayCheck.status === "closed") {
//       throw new BadRequestError(
//         `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
//       );
//     }

//     return sequelize.transaction((t: Transaction) =>
//       this.postMovement(params, t, entryDate),
//     );
//   }

//   // Same as applyCashMovement, but runs INSIDE a transaction the caller already
//   // opened - so a business row (e.g. a cash handover) and its ledger entry
//   // commit or roll back together. Used by the cash-handover flow only; the
//   // normal movement path above is unchanged. The DB row lock (FOR UPDATE) is
//   // what keeps concurrent movements safe, so the in-process queue is not needed.
//   async applyCashMovementInTx(
//     params: ApplyMovementParams,
//     t: Transaction,
//   ): Promise<CashDrawerLedger> {
//     const entryDate = params.entryDate ?? istTodayISO();
//     const dayCheck = await CashDrawerDay.findOne({
//       where: {
//         tenantId: params.tenantId,
//         locationId: params.locationId,
//         drawerDate: entryDate,
//       },
//       transaction: t,
//     });
//     if (dayCheck && dayCheck.status === "closed") {
//       throw new BadRequestError(
//         `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
//       );
//     }
//     return this.postMovement(params, t, entryDate);
//   }

//   private async postMovement(
//     params: ApplyMovementParams,
//     t: Transaction,
//     entryDate: string,
//   ): Promise<CashDrawerLedger> {
//     // Row-lock the balance record - this is what makes two
//     // simultaneous expenses/transfers safe. FOR UPDATE blocks any
//     // other transaction from reading this same row until this one
//     // commits or rolls back. Now serialized in-process too (above),
//     // so this lock is genuinely rarely contended in practice.
//     let balanceRow = await CashDrawerBalance.findOne({
//       where: {
//         tenantId: params.tenantId,
//         locationId: params.locationId,
//         account: params.account,
//       },
//       transaction: t,
//       lock: t.LOCK.UPDATE,
//     });

//     if (!balanceRow) {
//       // First-ever movement for this branch+account - genuinely
//       // only legitimate for an "opening" seed.
//       if (params.sourceType !== "opening") {
//         throw new BadRequestError(
//           "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
//         );
//       }
//       balanceRow = await CashDrawerBalance.create(
//         {
//           tenantId: params.tenantId,
//           locationId: params.locationId,
//           account: params.account,
//           currentBalance: "0.00",
//         } as any,
//         { transaction: t },
//       );
//     }

//     const currentBalance = parseFloat(balanceRow.currentBalance);
//     const newBalance = Number((currentBalance + params.amount).toFixed(2));

//     if (newBalance < 0 && !params.allowNegative) {
//       throw new BadRequestError(
//         `This would take the ${params.account === "main" ? "main cash" : "petty cash"} balance negative (currently ₹${currentBalance.toFixed(2)}, this would deduct ₹${Math.abs(params.amount).toFixed(2)}). Not allowed.`,
//       );
//     }

//     await balanceRow.update(
//       { currentBalance: newBalance.toFixed(2) },
//       { transaction: t },
//     );

//     return CashDrawerLedger.create(
//       {
//         tenantId: params.tenantId,
//         locationId: params.locationId,
//         entryDate,
//         account: params.account,
//         movementType: params.movementType,
//         amount: params.amount.toFixed(2),
//         balanceAfter: newBalance.toFixed(2),
//         sourceType: params.sourceType,
//         sourceId: params.sourceId ?? null,
//         performedBy: params.performedBy ?? null,
//         note: params.note ?? null,
//       } as any,
//       { transaction: t },
//     );
//   }

//   // Reverses every still-active ledger entry tied to a given source
//   // (an expense being edited/deleted, a wallet transaction being
//   // reversed, a booking payment's tender corrected away from cash)
//   // by inserting offsetting entries - never touches the original
//   // rows.
//   // FIXED (Phase B) - sourceType's union grew to include
//   // "direct_sale" and "booking_payment" (see below), but the
//   // reversalType ternary here used to be `sourceType ===
//   // "wallet_transaction" ? "cash_sale_reversal" : "expense_reversal"`
//   // - meaning a direct-sale or booking-payment reversal would have
//   // been mislabeled "expense_reversal" the moment either source type
//   // started calling this function. Now only a genuine "expense"
//   // reverses as "expense_reversal"; every sale-shaped origin
//   // (wallet_transaction, direct_sale, booking_payment) reverses as
//   // "cash_sale_reversal", which is what it actually is.
//   async reverseMovementsForSource(
//     sourceType:
//       | "wallet_transaction"
//       | "expense"
//       | "direct_sale"
//       | "booking_payment",
//     sourceId: string,
//     performedBy: string | null,
//     note: string,
//   ) {
//     const entries = await CashDrawerLedger.findAll({
//       where: { sourceType, sourceId },
//     });
//     const netByAccount: Record<string, number> = {};
//     for (const e of entries) {
//       netByAccount[e.account] =
//         (netByAccount[e.account] || 0) + parseFloat(e.amount);
//     }
//     for (const [account, net] of Object.entries(netByAccount)) {
//       if (Math.abs(net) < 0.005) continue;
//       const sample = entries.find((e) => e.account === account)!;
//       const reversalType: CashMovementType =
//         sourceType === "expense" ? "expense_reversal" : "cash_sale_reversal";
//       await this.applyCashMovement({
//         tenantId: sample.tenantId,
//         locationId: sample.locationId,
//         account: account as Account,
//         amount: -net,
//         movementType: reversalType,
//         sourceType,
//         sourceId,
//         performedBy,
//         note,
//         allowNegative: true,
//       });
//     }
//   }

//   // ══════════════════════════════════════════════════════════════
//   // Called from WalletTransaction's Sequelize hooks (see
//   // src/services/cashDrawerHooks.service.ts) - never called directly
//   // by any controller.
//   // ══════════════════════════════════════════════════════════════
//   // FIXED (Phase B) - a split-payment (paymentMode "MIXED") sale used
//   // to be silently skipped entirely (`tx.paymentMode !== "CASH"` was
//   // true for "MIXED" too), so the cash PORTION of a split sale never
//   // reached the drawer at all - confirmed by reading this check
//   // directly before fixing it. Now reads the actual CASH-tender split
//   // row(s) for this transaction and records exactly that amount, not
//   // the sale's full value. A sale paid entirely by card/UPI (no splits
//   // at all, paymentMode "CARD"/"UPI") still correctly records nothing,
//   // same as before.
//   async recordCashSaleFromTransaction(tx: {
//     id: string;
//     tenantId: string;
//     locationId: string;
//     type: string;
//     paymentMode: string | null;
//     finalAmount: string;
//     isReversed: boolean;
//     cashierId: string | null;
//   }) {
//     const isRevenueType = tx.type === "recharge" || tx.type === "reissue_fee";
//     if (!isRevenueType || tx.isReversed) return;

//     let cashAmount: number;
//     let note: string;
//     if (tx.paymentMode === "CASH") {
//       cashAmount = Number(tx.finalAmount);
//       note = `Cash ${tx.type}`;
//     } else if (tx.paymentMode === "MIXED") {
//       const cashSplits = await PaymentSplit.findAll({
//         where: {
//           transactionId: tx.id,
//           sourceType: "wallet_transaction",
//           paymentMode: "CASH",
//         },
//       });
//       cashAmount = cashSplits.reduce((s, r) => s + Number(r.amount), 0);
//       if (cashAmount <= 0) return; // split sale with no cash leg at all
//       note = `Cash ${tx.type} (split payment)`;
//     } else {
//       return; // CARD / UPI / null - no cash involved
//     }

//     const already = await CashDrawerLedger.findOne({
//       where: {
//         sourceType: "wallet_transaction",
//         sourceId: tx.id,
//         movementType: "cash_sale",
//       },
//     });
//     if (already) return;

//     try {
//       await this.applyCashMovement({
//         tenantId: tx.tenantId,
//         locationId: tx.locationId,
//         account: "main",
//         amount: cashAmount,
//         movementType: "cash_sale",
//         sourceType: "wallet_transaction",
//         sourceId: tx.id,
//         performedBy: tx.cashierId,
//         note,
//         allowNegative: true,
//       });
//     } catch (err) {
//       console.error("[CashDrawer] Failed to record cash sale:", err);
//     }
//   }

//   async reverseCashSaleForTransaction(
//     transactionId: string,
//     performedBy: string | null,
//   ) {
//     try {
//       await this.reverseMovementsForSource(
//         "wallet_transaction",
//         transactionId,
//         performedBy,
//         "Transaction reversed",
//       );
//     } catch (err) {
//       console.error("[CashDrawer] Failed to reverse cash sale:", err);
//     }
//   }

//   // ══════════════════════════════════════════════════════════════
//   // NEW (Phase B) - direct sales (a prize or inventory item sold for
//   // cash instead of tickets) used to never reach the drawer at all;
//   // there was no hook on DirectSale, period. Called from
//   // src/services/cashDrawerHooks.service.ts, same afterCommit-deferred
//   // pattern as recordCashSaleFromTransaction above. Same split-payment
//   // handling too - a MIXED direct sale only records its CASH leg.
//   // directSale.service.ts has no void/reversal path today (confirmed
//   // directly - only createDirectSale and listDirectSales exist), so
//   // there is deliberately no reverseCashForDirectSale companion yet;
//   // add one together with that reversal feature when it exists.
//   // ══════════════════════════════════════════════════════════════
//   async recordCashForDirectSale(sale: {
//     id: string;
//     tenantId: string;
//     locationId: string;
//     paymentMode: string;
//     totalAmount: string;
//     cashierId: string | null;
//   }) {
//     let cashAmount: number;
//     let note: string;
//     if (sale.paymentMode === "CASH") {
//       cashAmount = Number(sale.totalAmount);
//       note = "Cash direct sale";
//     } else if (sale.paymentMode === "MIXED") {
//       const cashSplits = await PaymentSplit.findAll({
//         where: {
//           transactionId: sale.id,
//           sourceType: "direct_sale",
//           paymentMode: "CASH",
//         },
//       });
//       cashAmount = cashSplits.reduce((s, r) => s + Number(r.amount), 0);
//       if (cashAmount <= 0) return;
//       note = "Cash direct sale (split payment)";
//     } else {
//       return;
//     }

//     const already = await CashDrawerLedger.findOne({
//       where: {
//         sourceType: "direct_sale",
//         sourceId: sale.id,
//         movementType: "cash_sale",
//       },
//     });
//     if (already) return;

//     try {
//       await this.applyCashMovement({
//         tenantId: sale.tenantId,
//         locationId: sale.locationId,
//         account: "main",
//         amount: cashAmount,
//         movementType: "cash_sale",
//         sourceType: "direct_sale",
//         sourceId: sale.id,
//         performedBy: sale.cashierId,
//         note,
//         allowNegative: true,
//       });
//     } catch (err) {
//       console.error("[CashDrawer] Failed to record direct sale cash:", err);
//     }
//   }

//   // ══════════════════════════════════════════════════════════════
//   // NEW (Phase B) - booking advance/payment collection (party
//   // bookings) used to never reach the drawer at all either; no hook
//   // existed on BookingPayment. Called from cashDrawerHooks.service.ts.
//   // No split-payment concept exists for booking payments today (one
//   // tender per BookingPayment row - 'cash' | 'card' | 'upi'), so this
//   // is simpler than the two above: the full amount or nothing.
//   // ══════════════════════════════════════════════════════════════
//   async recordCashForBookingPayment(payment: {
//     id: string;
//     tenantId: string;
//     locationId: string;
//     tender: string;
//     amount: string;
//     recordedBy: string;
//     guestName?: string | null; // NEW - shown in the drawer note
//   }) {
//     if (payment.tender !== "cash") return;

//     const already = await CashDrawerLedger.findOne({
//       where: {
//         sourceType: "booking_payment",
//         sourceId: payment.id,
//         movementType: "cash_sale",
//       },
//     });
//     if (already) return;

//     try {
//       await this.applyCashMovement({
//         tenantId: payment.tenantId,
//         locationId: payment.locationId,
//         account: "main",
//         amount: Number(payment.amount),
//         movementType: "cash_sale",
//         sourceType: "booking_payment",
//         sourceId: payment.id,
//         performedBy: payment.recordedBy,
//         // CHANGED - names the party so the ledger reads "Party advance - Meher".
//         note: payment.guestName
//           ? `Party advance / payment - ${payment.guestName}`.slice(0, 200)
//           : "Cash booking payment",
//         allowNegative: true,
//       });
//     } catch (err) {
//       console.error("[CashDrawer] Failed to record booking payment cash:", err);
//     }
//   }

//   // NEW (Phase B) - mirrors WalletTransaction's payment-mode-edit
//   // reconciliation (see cashDrawerHooks.service.ts's afterUpdate hook)
//   // for booking.service.ts's editPaymentTender(): a mistaken tender
//   // corrected after the fact (advance genuinely taken by UPI, typed
//   // in as cash in the rush) now actually moves money in or out of the
//   // drawer to match, instead of leaving a stale entry behind.
//   async reconcileBookingPaymentTenderChange(payment: {
//     id: string;
//     tenantId: string;
//     locationId: string;
//     amount: string;
//     previousTender: string | undefined;
//     newTender: string;
//     performedBy: string | null;
//   }) {
//     try {
//       if (payment.previousTender === "cash" && payment.newTender !== "cash") {
//         await this.reverseMovementsForSource(
//           "booking_payment",
//           payment.id,
//           payment.performedBy,
//           "Payment tender corrected",
//         );
//       } else if (
//         payment.previousTender !== "cash" &&
//         payment.newTender === "cash"
//       ) {
//         await this.applyCashMovement({
//           tenantId: payment.tenantId,
//           locationId: payment.locationId,
//           account: "main",
//           amount: Number(payment.amount),
//           movementType: "cash_sale",
//           sourceType: "booking_payment",
//           sourceId: payment.id,
//           performedBy: payment.performedBy,
//           note: "Cash booking payment (tender corrected)",
//           allowNegative: true,
//         });
//       }
//     } catch (err) {
//       console.error(
//         "[CashDrawer] Failed to reconcile booking payment tender change:",
//         err,
//       );
//     }
//   }

//   // ══════════════════════════════════════════════════════════════
//   // Public API - called from cashDrawer.controller.ts
//   // ══════════════════════════════════════════════════════════════

//   private assertCanAccess(creator: CreatorContext, locationId: string) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(locationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only manage your own branch's cash drawer",
//       );
//     }
//   }

//   async getBalances(creator: CreatorContext, locationId: string) {
//     this.assertCanAccess(creator, locationId);
//     const rows = await CashDrawerBalance.findAll({
//       where: { tenantId: creator.tenantId, locationId },
//     });
//     const main = rows.find((r) => r.account === "main");
//     const petty = rows.find((r) => r.account === "petty");
//     return {
//       initialized: rows.length > 0,
//       main: main ? Number(main.currentBalance) : 0,
//       petty: petty ? Number(petty.currentBalance) : 0,
//     };
//   }

//   async initializeDrawer(
//     creator: CreatorContext,
//     locationId: string,
//     openingMain: number,
//     openingPetty: number,
//   ) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError(
//         "Only a super admin can set up a branch's cash drawer",
//       );
//     }
//     const existing = await CashDrawerBalance.findOne({
//       where: { tenantId: creator.tenantId, locationId },
//     });
//     if (existing) {
//       throw new BadRequestError(
//         "This branch's cash drawer is already set up. Use an adjustment entry for corrections instead.",
//       );
//     }
//     if (openingMain < 0 || openingPetty < 0) {
//       throw new BadRequestError("Opening amounts can't be negative");
//     }

//     await this.applyCashMovement({
//       tenantId: creator.tenantId,
//       locationId,
//       account: "main",
//       amount: openingMain,
//       movementType: "opening_balance",
//       sourceType: "opening",
//       performedBy: creator.userId,
//       note: "Initial drawer setup",
//       allowNegative: true,
//     });
//     await this.applyCashMovement({
//       tenantId: creator.tenantId,
//       locationId,
//       account: "petty",
//       amount: openingPetty,
//       movementType: "opening_balance",
//       sourceType: "opening",
//       performedBy: creator.userId,
//       note: "Initial drawer setup",
//       allowNegative: true,
//     });

//     return this.getBalances(creator, locationId);
//   }

//   async transferToPetty(
//     creator: CreatorContext,
//     locationId: string,
//     amount: number,
//     note?: string,
//   ) {
//     this.assertCanAccess(creator, locationId);
//     if (amount <= 0)
//       throw new BadRequestError("Transfer amount must be positive");

//     await this.applyCashMovement({
//       tenantId: creator.tenantId,
//       locationId,
//       account: "main",
//       amount: -amount,
//       movementType: "transfer_out",
//       sourceType: "transfer",
//       performedBy: creator.userId,
//       note: note || "Transfer to petty cash",
//     });
//     await this.applyCashMovement({
//       tenantId: creator.tenantId,
//       locationId,
//       account: "petty",
//       amount,
//       movementType: "transfer_in",
//       sourceType: "transfer",
//       performedBy: creator.userId,
//       note: note || "Transfer from main cash",
//       allowNegative: true,
//     });
//     return this.getBalances(creator, locationId);
//   }

//   async manualAdjustment(
//     creator: CreatorContext,
//     locationId: string,
//     account: Account,
//     amount: number,
//     reason: string,
//   ) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError(
//         "Only a super admin can make a manual cash adjustment",
//       );
//     }
//     if (!reason || reason.trim().length < 5) {
//       throw new BadRequestError(
//         "A genuine reason (5+ characters) is required for a manual adjustment",
//       );
//     }
//     await this.applyCashMovement({
//       tenantId: creator.tenantId,
//       locationId,
//       account,
//       amount,
//       movementType: "manual_adjustment",
//       sourceType: "manual",
//       performedBy: creator.userId,
//       note: reason,
//       allowNegative: true,
//     });
//     return this.getBalances(creator, locationId);
//   }

//   // ══════════════════════════════════════════════════════════════
//   // Daily open/close/reconcile
//   // ══════════════════════════════════════════════════════════════

//   // FIXED - genuinely IST-aware "today" now (istTodayISO()), fixing
//   // both the page-load-right-after-midnight record-creation issue
//   // AND genuinely deriving the TRUE opening balance (current live
//   // balance minus everything that has genuinely happened today per
//   // the immutable ledger) instead of blindly snapshotting whatever
//   // the live balance happens to be at whatever moment this first
//   // runs that day.
//   async getOrOpenToday(creator: CreatorContext, locationId: string) {
//     this.assertCanAccess(creator, locationId);
//     const today = istTodayISO();

//     let day = await CashDrawerDay.findOne({
//       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
//     });
//     if (day) return day;

//     const balances = await this.getBalances(creator, locationId);
//     if (!balances.initialized) {
//       throw new BadRequestError(
//         "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
//       );
//     }

//     const todaysEntries = await CashDrawerLedger.findAll({
//       where: { tenantId: creator.tenantId, locationId, entryDate: today },
//     });
//     const todaysNet = (account: Account) =>
//       todaysEntries
//         .filter((e) => e.account === account)
//         .reduce((s, e) => s + parseFloat(e.amount), 0);

//     const trueOpeningMain = Number(
//       (balances.main - todaysNet("main")).toFixed(2),
//     );
//     const trueOpeningPetty = Number(
//       (balances.petty - todaysNet("petty")).toFixed(2),
//     );

//     day = await CashDrawerDay.create({
//       tenantId: creator.tenantId,
//       locationId,
//       drawerDate: today,
//       openingMain: trueOpeningMain.toFixed(2),
//       openingPetty: trueOpeningPetty.toFixed(2),
//     } as any);
//     return day;
//   }

//   async closeDay(
//     creator: CreatorContext,
//     locationId: string,
//     countedMain: number,
//     countedPetty: number,
//     varianceNote?: string,
//   ) {
//     this.assertCanAccess(creator, locationId);
//     const day = await this.getOrOpenToday(creator, locationId);
//     if (day.status === "closed") {
//       throw new BadRequestError("Today's drawer is already closed");
//     }

//     const balances = await this.getBalances(creator, locationId);
//     const varianceMain = Number((countedMain - balances.main).toFixed(2));
//     const variancePetty = Number((countedPetty - balances.petty).toFixed(2));
//     const hasVariance =
//       Math.abs(varianceMain) >= 0.01 || Math.abs(variancePetty) >= 0.01;

//     if (hasVariance && (!varianceNote || varianceNote.trim().length < 5)) {
//       throw new BadRequestError(
//         `There's a variance (Main: ₹${varianceMain}, Petty: ₹${variancePetty}) - a note explaining it is required before closing.`,
//       );
//     }

//     await day.update({
//       status: "closed",
//       systemClosingMain: balances.main.toFixed(2),
//       systemClosingPetty: balances.petty.toFixed(2),
//       countedMain: countedMain.toFixed(2),
//       countedPetty: countedPetty.toFixed(2),
//       varianceMain: varianceMain.toFixed(2),
//       variancePetty: variancePetty.toFixed(2),
//       varianceNote: varianceNote || null,
//       closedBy: creator.userId,
//       closedAt: new Date(),
//     });

//     return day;
//   }

//   // Unlocks today's drawer if it was closed by mistake or genuinely
//   // too early. Super-admin only, real reason mandatory - reopening is
//   // a meaningful audit event in its own right, exactly like closing
//   // is. FIXED - genuinely IST-aware "today" here too.
//   async reopenDay(creator: CreatorContext, locationId: string, reason: string) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError("Only a super admin can reopen a closed drawer");
//     }
//     if (!reason || reason.trim().length < 5) {
//       throw new BadRequestError(
//         "A genuine reason (5+ characters) is required to reopen a closed day",
//       );
//     }
//     this.assertCanAccess(creator, locationId);
//     const today = istTodayISO();

//     const day = await CashDrawerDay.findOne({
//       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
//     });
//     if (!day) {
//       throw new BadRequestError("No drawer record exists for today to reopen");
//     }
//     if (day.status !== "closed") {
//       throw new BadRequestError("Today's drawer isn't closed");
//     }

//     await day.update({
//       status: "open",
//       reopenedBy: creator.userId,
//       reopenedAt: new Date(),
//       reopenReason: reason.trim(),
//     });
//     return day;
//   }

//   // ══════════════════════════════════════════════════════════════
//   // Super-admin correction tool for a day's opening balance.
//   // Genuinely TWO modes:
//   //   - Auto (default): recalculates from the immutable ledger - the
//   //     same provably-correct logic getOrOpenToday() now uses, for
//   //     fixing a CashDrawerDay record created BEFORE that fix
//   //     shipped.
//   //   - Manual: when manualOpeningMain/manualOpeningPetty are BOTH
//   //     provided, those exact numbers are used instead - genuinely an
//   //     escape hatch for the rare case the ledger itself is missing
//   //     something (a movement that predates when tracking started)
//   //     and the auto-derived number still doesn't match physical
//   //     reality.
//   // Only works on an OPEN day - a closed day's numbers are a
//   // finalized audit record, so this stays blocked until reopenDay()
//   // is used first.
//   // ══════════════════════════════════════════════════════════════
//   async recalculateDayOpening(
//     creator: CreatorContext,
//     locationId: string,
//     date: string,
//     manualOpeningMain?: number,
//     manualOpeningPetty?: number,
//   ) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError(
//         "Only a super admin can correct a day's opening balance",
//       );
//     }
//     this.assertCanAccess(creator, locationId);

//     const day = await CashDrawerDay.findOne({
//       where: { tenantId: creator.tenantId, locationId, drawerDate: date },
//     });
//     if (!day) {
//       throw new BadRequestError(
//         `No drawer record exists for ${date} to correct`,
//       );
//     }
//     if (day.status === "closed") {
//       throw new BadRequestError(
//         `${date} is closed - reopen it first before correcting its opening balance`,
//       );
//     }

//     const isManual =
//       manualOpeningMain !== undefined && manualOpeningPetty !== undefined;

//     if (isManual) {
//       if (manualOpeningMain! < 0 || manualOpeningPetty! < 0) {
//         throw new BadRequestError("Opening amounts can't be negative");
//       }
//     }

//     let correctedOpeningMain: number;
//     let correctedOpeningPetty: number;

//     if (isManual) {
//       correctedOpeningMain = Number(manualOpeningMain!.toFixed(2));
//       correctedOpeningPetty = Number(manualOpeningPetty!.toFixed(2));
//     } else {
//       // Genuinely the same auto-derivation getOrOpenToday() uses:
//       // true opening = current live balance minus everything that's
//       // genuinely happened on this date per the ledger.
//       const balances = await this.getBalances(creator, locationId);
//       const daysEntries = await CashDrawerLedger.findAll({
//         where: { tenantId: creator.tenantId, locationId, entryDate: date },
//       });
//       const netOf = (account: Account) =>
//         daysEntries
//           .filter((e) => e.account === account)
//           .reduce((s, e) => s + parseFloat(e.amount), 0);

//       correctedOpeningMain = Number((balances.main - netOf("main")).toFixed(2));
//       correctedOpeningPetty = Number(
//         (balances.petty - netOf("petty")).toFixed(2),
//       );
//     }

//     const before = {
//       openingMain: Number(day.openingMain),
//       openingPetty: Number(day.openingPetty),
//     };

//     await day.update({
//       openingMain: correctedOpeningMain.toFixed(2),
//       openingPetty: correctedOpeningPetty.toFixed(2),
//     });

//     return {
//       date,
//       before,
//       after: {
//         openingMain: correctedOpeningMain,
//         openingPetty: correctedOpeningPetty,
//       },
//       isManual,
//       corrected: true,
//     };
//   }

//   // ══════════════════════════════════════════════════════════════
//   // Reports / listing
//   // ══════════════════════════════════════════════════════════════

//   // FIXED - genuinely IST-aware default date range now, so "today"
//   // in the ledger filters always matches the day the backend
//   // genuinely considers "today" everywhere else (the "Today" preset
//   // on the Cash Drawer page relies on this).
//   async listLedger(
//     creator: CreatorContext,
//     filters: {
//       locationId?: string;
//       account?: Account;
//       movementType?: CashMovementType;
//       startDate?: string;
//       endDate?: string;
//       page?: number;
//       pageSize?: number;
//       // NEW - purely a read-side filter on top of the existing ledger
//       // query. "gst"/"non_gst" only ever matches sourceType==="expense"
//       // rows whose Expense is tagged that way; "no_bill" matches
//       // expense rows with no receipt photo at all (checks receiptUrl,
//       // not billType - same "don't miscount an untagged-but-real
//       // receipt as no bill" rule as expenseReport.service.ts).
//       billType?: "gst" | "non_gst" | "no_bill";
//     },
//   ) {
//     const where: any = { tenantId: creator.tenantId };

//     if (creator.role !== "tenant_super_admin") {
//       where.locationId = { [Op.in]: creator.locationIds };
//     } else if (filters.locationId) {
//       where.locationId = filters.locationId;
//     }

//     if (filters.account) where.account = filters.account;
//     if (filters.movementType) where.movementType = filters.movementType;

//     // NEW - billType lives on the Expense row, not the ledger row
//     // itself (sourceId is how a ledger row points back at its
//     // Expense), so this is resolved as a separate, read-only lookup:
//     // find which Expense rows qualify, then restrict the ledger query
//     // to entries sourced from those expenses. Every other movement
//     // type (cash sales, transfers, etc.) is correctly excluded
//     // entirely whenever this filter is active - that's intended, since
//     // those have no bill concept.
//     if (
//       filters.billType === "gst" ||
//       filters.billType === "non_gst" ||
//       filters.billType === "no_bill"
//     ) {
//       const expenseWhere: any = { tenantId: creator.tenantId };
//       if (filters.billType === "no_bill") {
//         expenseWhere.receiptUrl = null;
//       } else {
//         expenseWhere.billType = filters.billType;
//       }
//       const matchingExpenses = await Expense.findAll({
//         where: expenseWhere,
//         attributes: ["id"],
//       });
//       const matchingIds = matchingExpenses.map((e) => e.id);
//       where.sourceType = "expense";
//       if (matchingIds.length === 0) {
//         // No expense qualifies at all - force a guaranteed-empty
//         // result the same safe way the rest of this codebase does,
//         // rather than relying on how the DB driver handles `IN ()`.
//         where.id = null;
//       } else {
//         where.sourceId = { [Op.in]: matchingIds };
//       }
//     }

//     const todayIso = istTodayISO();
//     const defaultStart = `${todayIso.slice(0, 7)}-01`;
//     where.entryDate = {
//       [Op.between]: [
//         filters.startDate || defaultStart,
//         filters.endDate || todayIso,
//       ],
//     };

//     const page = filters.page && filters.page > 0 ? filters.page : 1;
//     const pageSize =
//       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

//     const { rows, count } = await CashDrawerLedger.findAndCountAll({
//       where,
//       include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });

//     // NEW - every expense-sourced ledger row already carries the
//     // originating expense's id in sourceId (sourceType "expense") -
//     // this batch-fetches just that expense's receiptUrl so the ledger
//     // table/PDF can show a "view bill" link. Purely a read-side
//     // enrichment on the way out; does not change what's stored in the
//     // ledger or how a row got created.
//     const expenseIds = [
//       ...new Set(
//         rows
//           .filter((r) => r.sourceType === "expense" && r.sourceId)
//           .map((r) => r.sourceId as string),
//       ),
//     ];
//     const receiptByExpenseId = new Map<string, string | null>();
//     // NEW - same batched lookup, now also carries billType so the
//     // ledger table/PDF can show and filter by it; the existing
//     // receiptUrl path above is untouched.
//     const billTypeByExpenseId = new Map<string, "gst" | "non_gst" | null>();
//     if (expenseIds.length) {
//       const expenses = await Expense.findAll({
//         where: { id: expenseIds },
//         attributes: ["id", "receiptUrl", "billType"],
//       });
//       for (const exp of expenses) {
//         receiptByExpenseId.set(exp.id, exp.receiptUrl);
//         billTypeByExpenseId.set(exp.id, exp.billType);
//       }
//     }
//     const entries = rows.map((r) => ({
//       ...r.toJSON(),
//       receiptUrl:
//         r.sourceType === "expense"
//           ? (receiptByExpenseId.get(r.sourceId ?? "") ?? null)
//           : null,
//       // NEW
//       billType:
//         r.sourceType === "expense"
//           ? (billTypeByExpenseId.get(r.sourceId ?? "") ?? null)
//           : null,
//     }));

//     return {
//       entries,
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   // Trusts the frozen closeDay() snapshot only when the day is
//   // GENUINELY closed right now - otherwise reads the live balance,
//   // the exact same authoritative source getBalances() reads from, so
//   // this can never disagree with the live page. Also returns
//   // expenseEntries, an itemized list of today's expenses, for the
//   // Cash Drawer report PDF/email.
//   async getDailySummary(tenantId: string, locationId: string, date: string) {
//     const entries = await CashDrawerLedger.findAll({
//       where: { tenantId, locationId, entryDate: date },
//       include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
//       order: [["createdAt", "ASC"]],
//     });

//     const sumOf = (type: CashMovementType, account: Account) =>
//       entries
//         .filter((e) => e.movementType === type && e.account === account)
//         .reduce((s, e) => s + parseFloat(e.amount), 0);

//     const day = await CashDrawerDay.findOne({
//       where: { tenantId, locationId, drawerDate: date },
//     });

//     const isClosed = day?.status === "closed";

//     let closingMain: number | null = null;
//     let closingPetty: number | null = null;

//     if (
//       isClosed &&
//       day?.systemClosingMain != null &&
//       day?.systemClosingPetty != null
//     ) {
//       closingMain = Number(day.systemClosingMain);
//       closingPetty = Number(day.systemClosingPetty);
//     } else {
//       const liveBalances = await CashDrawerBalance.findAll({
//         where: { tenantId, locationId },
//       });
//       const main = liveBalances.find((b) => b.account === "main");
//       const petty = liveBalances.find((b) => b.account === "petty");
//       closingMain = main ? Number(main.currentBalance) : null;
//       closingPetty = petty ? Number(petty.currentBalance) : null;
//     }

//     const expenseLedgerRows = entries.filter(
//       (e) => e.movementType === "expense",
//     );

//     // NEW - same receiptUrl lookup as listLedger() above, scoped to
//     // just today's expense-sourced rows, so the "Today's Expenses"
//     // table in the Cash Drawer PDF/email can carry a "view bill" link
//     // too. Read-only; no movement/balance logic touched.
//     const todayExpenseIds = [
//       ...new Set(
//         expenseLedgerRows
//           .filter((e) => e.sourceType === "expense" && e.sourceId)
//           .map((e) => e.sourceId as string),
//       ),
//     ];
//     const todayReceiptByExpenseId = new Map<string, string | null>();
//     // NEW - same extension as listLedger() above, so the "Today's
//     // Expenses" table in the Cash Drawer PDF/email can also show a
//     // GST/Non-GST tag, not just the bill link.
//     const todayBillTypeByExpenseId = new Map<
//       string,
//       "gst" | "non_gst" | null
//     >();
//     if (todayExpenseIds.length) {
//       const todayExpenses = await Expense.findAll({
//         where: { id: todayExpenseIds },
//         attributes: ["id", "receiptUrl", "billType"],
//       });
//       for (const exp of todayExpenses) {
//         todayReceiptByExpenseId.set(exp.id, exp.receiptUrl);
//         todayBillTypeByExpenseId.set(exp.id, exp.billType);
//       }
//     }

//     const expenseEntries = expenseLedgerRows.map((e) => ({
//       time: e.createdAt,
//       account: e.account as Account,
//       amount: Math.abs(parseFloat(e.amount)),
//       note: e.note || "Expense",
//       performedByName: (e as any).performer?.name ?? "—",
//       receiptUrl:
//         e.sourceType === "expense"
//           ? (todayReceiptByExpenseId.get(e.sourceId ?? "") ?? null)
//           : null,
//       // NEW
//       billType:
//         e.sourceType === "expense"
//           ? (todayBillTypeByExpenseId.get(e.sourceId ?? "") ?? null)
//           : null,
//     }));

//     // NEW (Phase E) - "Cash Sales" used to be one lump number, with no
//     // way to tell a manager (or a super admin reading the PDF/email)
//     // whether today's cash came mostly from card recharges, direct
//     // sales, or party/booking payments - all three now feed the same
//     // drawer (Phase B), so breaking it down by sourceType is genuinely
//     // new information, not just restating the total. Reuses the exact
//     // same movementType pair (cash_sale + its reversal) the total
//     // itself is built from, just grouped one level finer - so the
//     // three source amounts always sum to EXACTLY cashSalesTotal,
//     // never a rounding-prone separate computation.
//     const cashSaleEntries = entries.filter(
//       (e) =>
//         e.account === "main" &&
//         (e.movementType === "cash_sale" ||
//           e.movementType === "cash_sale_reversal"),
//     );
//     const sourceLabel: Record<string, string> = {
//       wallet_transaction: "Card Recharges & Reissues",
//       direct_sale: "Direct Sales",
//       booking_payment: "Party / Booking Payments",
//     };
//     const bySourceMap = new Map<string, number>();
//     for (const e of cashSaleEntries) {
//       const key = e.sourceType;
//       bySourceMap.set(key, (bySourceMap.get(key) ?? 0) + parseFloat(e.amount));
//     }
//     const cashSalesBySource = [...bySourceMap.entries()]
//       .map(([sourceType, amount]) => ({
//         sourceType,
//         label: sourceLabel[sourceType] ?? sourceType,
//         amount,
//       }))
//       .filter((s) => Math.abs(s.amount) > 0.004)
//       .sort((a, b) => b.amount - a.amount);

//     return {
//       date,
//       openingMain: day ? Number(day.openingMain) : null,
//       openingPetty: day ? Number(day.openingPetty) : null,
//       cashSalesTotal:
//         sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
//       cashSalesBySource,
//       expensesFromMain: Math.abs(
//         sumOf("expense", "main") + sumOf("expense_reversal", "main"),
//       ),
//       expensesFromPetty: Math.abs(
//         sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
//       ),
//       transferredToPetty: sumOf("transfer_in", "petty"),
//       // Cash moved between branches (store-to-store handover). Sent = left this
//       // branch, Received = arrived here, Returned = a cancelled handover coming back.
//       handoverSent: Math.abs(sumOf("handover_out", "main")),
//       handoverReceived: sumOf("handover_in", "main"),
//       handoverReturned: sumOf("handover_cancel", "main"),
//       expenseEntries,
//       closingMain,
//       closingPetty,
//       isClosed,
//       varianceMain:
//         isClosed && day?.varianceMain != null ? Number(day.varianceMain) : null,
//       variancePetty:
//         isClosed && day?.variancePetty != null
//           ? Number(day.variancePetty)
//           : null,
//     };
//   }

//   // FIXED - genuinely IST-aware default range here too.
//   async getRangeReport(
//     creator: CreatorContext,
//     filters: { locationId?: string; startDate?: string; endDate?: string },
//   ) {
//     if (
//       filters.locationId &&
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(filters.locationId)
//     ) {
//       throw new ForbiddenError(
//         "You don't have access to this branch's cash drawer",
//       );
//     }

//     const where: any = { tenantId: creator.tenantId };
//     if (creator.role !== "tenant_super_admin") {
//       where.locationId = { [Op.in]: creator.locationIds };
//     } else if (filters.locationId) {
//       where.locationId = filters.locationId;
//     }

//     const todayIso = istTodayISO();
//     const defaultStart = `${todayIso.slice(0, 7)}-01`;
//     const startDate = filters.startDate || defaultStart;
//     const endDate = filters.endDate || todayIso;
//     where.entryDate = { [Op.between]: [startDate, endDate] };

//     const entries = await CashDrawerLedger.findAll({ where });

//     const sumOf = (type: CashMovementType, account: Account) =>
//       entries
//         .filter((e) => e.movementType === type && e.account === account)
//         .reduce((s, e) => s + parseFloat(e.amount), 0);

//     const dayWhere: any = {
//       tenantId: creator.tenantId,
//       drawerDate: { [Op.between]: [startDate, endDate] },
//     };
//     if (where.locationId) dayWhere.locationId = where.locationId;

//     const days = await CashDrawerDay.findAll({
//       where: dayWhere,
//       include: [
//         { model: User, as: "closer", attributes: ["id", "name"] },
//         { model: User, as: "reopener", attributes: ["id", "name"] },
//       ],
//       order: [["drawerDate", "ASC"]],
//     });

//     return {
//       startDate,
//       endDate,
//       summary: {
//         totalCashSales:
//           sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
//         totalExpensesFromMain: Math.abs(
//           sumOf("expense", "main") + sumOf("expense_reversal", "main"),
//         ),
//         totalExpensesFromPetty: Math.abs(
//           sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
//         ),
//         totalTransferredToPetty: sumOf("transfer_in", "petty"),
//         totalHandoverSent: Math.abs(sumOf("handover_out", "main")),
//         totalHandoverReceived: sumOf("handover_in", "main"),
//         totalHandoverReturned: sumOf("handover_cancel", "main"),
//         totalManualAdjustments:
//           sumOf("manual_adjustment", "main") +
//           sumOf("manual_adjustment", "petty"),
//         daysWithVariance: days.filter(
//           (d) =>
//             (d.varianceMain != null &&
//               Math.abs(Number(d.varianceMain)) >= 0.01) ||
//             (d.variancePetty != null &&
//               Math.abs(Number(d.variancePetty)) >= 0.01),
//         ).length,
//         // The direct count of "manager didn't check" days, so it
//         // surfaces at a glance instead of requiring a row-by-row scan
//         // of dailyBreakdown below.
//         daysNotClosed: days.filter((d) => d.status !== "closed").length,
//       },
//       dailyBreakdown: days.map((d) => ({
//         date: d.drawerDate,
//         openingMain: Number(d.openingMain),
//         openingPetty: Number(d.openingPetty),
//         closingMain:
//           d.systemClosingMain != null ? Number(d.systemClosingMain) : null,
//         closingPetty:
//           d.systemClosingPetty != null ? Number(d.systemClosingPetty) : null,
//         countedMain: d.countedMain != null ? Number(d.countedMain) : null,
//         countedPetty: d.countedPetty != null ? Number(d.countedPetty) : null,
//         varianceMain: d.varianceMain != null ? Number(d.varianceMain) : null,
//         variancePetty: d.variancePetty != null ? Number(d.variancePetty) : null,
//         varianceNote: d.varianceNote,
//         status: d.status,
//         closedByName: (d as any).closer?.name ?? null,
//         closedAt: d.closedAt,
//         reopenedByName: (d as any).reopener?.name ?? null,
//         reopenedAt: d.reopenedAt,
//         reopenReason: d.reopenReason,
//       })),
//     };
//   }
// }

// export default new CashDrawerService();

// import { Op, Transaction } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import CashDrawerBalance from "../db/models/cashDrawerBalance";
// import CashDrawerLedger, {
//   CashMovementType,
// } from "../db/models/cashDrawerLedger";
// import CashDrawerDay from "../db/models/cashDrawerDay";
// import User from "../db/models/user";
// import PaymentSplit from "../db/models/paymentSplit";
// // NEW - read-only lookup only (never written to from this file). Used
// // solely to attach the originating expense's receiptUrl onto
// // expense-sourced ledger rows in listLedger()/getDailySummary() below,
// // so the Cash Drawer page/PDF can show a "view bill" link. Does NOT
// // touch applyCashMovement/reverseMovementsForSource or any other
// // cash-movement write path.
// import Expense from "../db/models/expense";
// import { istTodayISO } from "../utils/date.util";
// import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";

// type Account = "main" | "petty";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// interface ApplyMovementParams {
//   tenantId: string;
//   locationId: string;
//   account: Account;
//   amount: number; // signed - positive=inflow, negative=outflow
//   movementType: CashMovementType;
//   // NEW (Phase B) - "direct_sale" and "booking_payment" join the
//   // existing five origins a cash movement can come from.
//   sourceType:
//     | "wallet_transaction"
//     | "expense"
//     | "transfer"
//     | "manual"
//     | "opening"
//     | "direct_sale"
//     | "booking_payment"
//     | "handover";
//   sourceId?: string | null;
//   performedBy?: string | null;
//   note?: string | null;
//   entryDate?: string; // defaults to today (IST)
//   allowNegative?: boolean;
// }

// // FIXED - the actual root cause behind Oct 4's post-midnight cash
// // movements silently landing in the "2026-10-03" bucket. new
// // Date().toISOString().slice(0, 10) genuinely computes today's date
// // in the SERVER's UTC clock, not IST - so between midnight and
// // 5:30am IST, every "today" computed this way was still YESTERDAY's
// // date.
// // FIXED (Phase D1) - istTodayISO used to be defined locally, right
// // here - now the shared src/utils/date.util.ts (imported above), the
// // same one eod.service.ts and every other file fixed in this pass
// // now uses too.

// // The actual fix for the "No connection to the server" incident.
// // Serializes cash movements per (tenant, location, account) in this
// // process's own memory. Several near-simultaneous cash recharges at
// // one branch were each opening their own DB transaction and piling
// // up waiting on the SAME row's lock (cash_drawer_balances has exactly
// // one row per branch+account) - many connections all "open but
// // blocked waiting for a lock" put the same pressure on the DB server
// // as a too-small pool, regardless of what pool.max is actually
// // configured to. Now only one DB transaction for a given balance row
// // is ever in flight from this process; everything else queues
// // cheaply in memory instead of holding a DB connection hostage.
// //
// // Note: this protects a single running server instance. If this app
// // is ever scaled to multiple instances/replicas, the DB-level row
// // lock inside applyCashMovementLocked() remains the correctness
// // guarantee across instances - this queue is a performance layer on
// // top of it, not a replacement for it.
// const movementQueues = new Map<string, Promise<unknown>>();

// function serializeMovement<T>(key: string, fn: () => Promise<T>): Promise<T> {
//   const previous = movementQueues.get(key) ?? Promise.resolve();
//   const run = previous.then(fn, fn); // run fn regardless of the previous call's outcome
//   // Store a version that never rejects, so one failed movement never
//   // poisons the queue for the NEXT caller on the same key.
//   movementQueues.set(
//     key,
//     run.catch(() => undefined),
//   );
//   return run;
// }

// class CashDrawerService {
//   // ══════════════════════════════════════════════════════════════
//   // THE SINGLE CHOKE POINT. Every cash movement in the ENTIRE app -
//   // cash sales, expenses, transfers, manual adjustments, opening
//   // seeds - goes through this one function. No other code anywhere
//   // is allowed to touch cash_drawer_balances directly.
//   // ══════════════════════════════════════════════════════════════
//   async applyCashMovement(
//     params: ApplyMovementParams,
//   ): Promise<CashDrawerLedger> {
//     const key = `${params.tenantId}:${params.locationId}:${params.account}`;
//     return serializeMovement(key, () => this.applyCashMovementLocked(params));
//   }

//   private async applyCashMovementLocked(
//     params: ApplyMovementParams,
//   ): Promise<CashDrawerLedger> {
//     // FIXED - genuinely IST-aware now, not server-UTC.
//     const entryDate = params.entryDate ?? istTodayISO();

//     // Quick unlocked pre-check, outside the transaction - keeps the
//     // actual lock-holding transaction below as short as possible.
//     const dayCheck = await CashDrawerDay.findOne({
//       where: {
//         tenantId: params.tenantId,
//         locationId: params.locationId,
//         drawerDate: entryDate,
//       },
//     });
//     if (dayCheck && dayCheck.status === "closed") {
//       throw new BadRequestError(
//         `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
//       );
//     }

//     return sequelize.transaction((t: Transaction) =>
//       this.postMovement(params, t, entryDate),
//     );
//   }

//   // Same as applyCashMovement, but runs INSIDE a transaction the caller already
//   // opened - so a business row (e.g. a cash handover) and its ledger entry
//   // commit or roll back together. Used by the cash-handover flow only; the
//   // normal movement path above is unchanged. The DB row lock (FOR UPDATE) is
//   // what keeps concurrent movements safe, so the in-process queue is not needed.
//   async applyCashMovementInTx(
//     params: ApplyMovementParams,
//     t: Transaction,
//   ): Promise<CashDrawerLedger> {
//     const entryDate = params.entryDate ?? istTodayISO();
//     const dayCheck = await CashDrawerDay.findOne({
//       where: {
//         tenantId: params.tenantId,
//         locationId: params.locationId,
//         drawerDate: entryDate,
//       },
//       transaction: t,
//     });
//     if (dayCheck && dayCheck.status === "closed") {
//       throw new BadRequestError(
//         `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
//       );
//     }
//     return this.postMovement(params, t, entryDate);
//   }

//   private async postMovement(
//     params: ApplyMovementParams,
//     t: Transaction,
//     entryDate: string,
//   ): Promise<CashDrawerLedger> {
//     // Row-lock the balance record - this is what makes two
//     // simultaneous expenses/transfers safe. FOR UPDATE blocks any
//     // other transaction from reading this same row until this one
//     // commits or rolls back. Now serialized in-process too (above),
//     // so this lock is genuinely rarely contended in practice.
//     let balanceRow = await CashDrawerBalance.findOne({
//       where: {
//         tenantId: params.tenantId,
//         locationId: params.locationId,
//         account: params.account,
//       },
//       transaction: t,
//       lock: t.LOCK.UPDATE,
//     });

//     if (!balanceRow) {
//       // First-ever movement for this branch+account - genuinely
//       // only legitimate for an "opening" seed.
//       if (params.sourceType !== "opening") {
//         throw new BadRequestError(
//           "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
//         );
//       }
//       balanceRow = await CashDrawerBalance.create(
//         {
//           tenantId: params.tenantId,
//           locationId: params.locationId,
//           account: params.account,
//           currentBalance: "0.00",
//         } as any,
//         { transaction: t },
//       );
//     }

//     const currentBalance = parseFloat(balanceRow.currentBalance);
//     const newBalance = Number((currentBalance + params.amount).toFixed(2));

//     if (newBalance < 0 && !params.allowNegative) {
//       throw new BadRequestError(
//         `This would take the ${params.account === "main" ? "main cash" : "petty cash"} balance negative (currently ₹${currentBalance.toFixed(2)}, this would deduct ₹${Math.abs(params.amount).toFixed(2)}). Not allowed.`,
//       );
//     }

//     await balanceRow.update(
//       { currentBalance: newBalance.toFixed(2) },
//       { transaction: t },
//     );

//     return CashDrawerLedger.create(
//       {
//         tenantId: params.tenantId,
//         locationId: params.locationId,
//         entryDate,
//         account: params.account,
//         movementType: params.movementType,
//         amount: params.amount.toFixed(2),
//         balanceAfter: newBalance.toFixed(2),
//         sourceType: params.sourceType,
//         sourceId: params.sourceId ?? null,
//         performedBy: params.performedBy ?? null,
//         note: params.note ?? null,
//       } as any,
//       { transaction: t },
//     );
//   }

//   // Reverses every still-active ledger entry tied to a given source
//   // (an expense being edited/deleted, a wallet transaction being
//   // reversed, a booking payment's tender corrected away from cash)
//   // by inserting offsetting entries - never touches the original
//   // rows.
//   // FIXED (Phase B) - sourceType's union grew to include
//   // "direct_sale" and "booking_payment" (see below), but the
//   // reversalType ternary here used to be `sourceType ===
//   // "wallet_transaction" ? "cash_sale_reversal" : "expense_reversal"`
//   // - meaning a direct-sale or booking-payment reversal would have
//   // been mislabeled "expense_reversal" the moment either source type
//   // started calling this function. Now only a genuine "expense"
//   // reverses as "expense_reversal"; every sale-shaped origin
//   // (wallet_transaction, direct_sale, booking_payment) reverses as
//   // "cash_sale_reversal", which is what it actually is.
//   async reverseMovementsForSource(
//     sourceType:
//       | "wallet_transaction"
//       | "expense"
//       | "direct_sale"
//       | "booking_payment",
//     sourceId: string,
//     performedBy: string | null,
//     note: string,
//   ) {
//     const entries = await CashDrawerLedger.findAll({
//       where: { sourceType, sourceId },
//     });
//     const netByAccount: Record<string, number> = {};
//     for (const e of entries) {
//       netByAccount[e.account] =
//         (netByAccount[e.account] || 0) + parseFloat(e.amount);
//     }
//     for (const [account, net] of Object.entries(netByAccount)) {
//       if (Math.abs(net) < 0.005) continue;
//       const sample = entries.find((e) => e.account === account)!;
//       const reversalType: CashMovementType =
//         sourceType === "expense" ? "expense_reversal" : "cash_sale_reversal";
//       await this.applyCashMovement({
//         tenantId: sample.tenantId,
//         locationId: sample.locationId,
//         account: account as Account,
//         amount: -net,
//         movementType: reversalType,
//         sourceType,
//         sourceId,
//         performedBy,
//         note,
//         allowNegative: true,
//       });
//     }
//   }

//   // ══════════════════════════════════════════════════════════════
//   // Called from WalletTransaction's Sequelize hooks (see
//   // src/services/cashDrawerHooks.service.ts) - never called directly
//   // by any controller.
//   // ══════════════════════════════════════════════════════════════
//   // FIXED (Phase B) - a split-payment (paymentMode "MIXED") sale used
//   // to be silently skipped entirely (`tx.paymentMode !== "CASH"` was
//   // true for "MIXED" too), so the cash PORTION of a split sale never
//   // reached the drawer at all - confirmed by reading this check
//   // directly before fixing it. Now reads the actual CASH-tender split
//   // row(s) for this transaction and records exactly that amount, not
//   // the sale's full value. A sale paid entirely by card/UPI (no splits
//   // at all, paymentMode "CARD"/"UPI") still correctly records nothing,
//   // same as before.
//   async recordCashSaleFromTransaction(tx: {
//     id: string;
//     tenantId: string;
//     locationId: string;
//     type: string;
//     paymentMode: string | null;
//     finalAmount: string;
//     isReversed: boolean;
//     cashierId: string | null;
//   }) {
//     const isRevenueType = tx.type === "recharge" || tx.type === "reissue_fee";
//     if (!isRevenueType || tx.isReversed) return;

//     let cashAmount: number;
//     let note: string;
//     if (tx.paymentMode === "CASH") {
//       cashAmount = Number(tx.finalAmount);
//       note = `Cash ${tx.type}`;
//     } else if (tx.paymentMode === "MIXED") {
//       const cashSplits = await PaymentSplit.findAll({
//         where: {
//           transactionId: tx.id,
//           sourceType: "wallet_transaction",
//           paymentMode: "CASH",
//         },
//       });
//       cashAmount = cashSplits.reduce((s, r) => s + Number(r.amount), 0);
//       if (cashAmount <= 0) return; // split sale with no cash leg at all
//       note = `Cash ${tx.type} (split payment)`;
//     } else {
//       return; // CARD / UPI / null - no cash involved
//     }

//     const already = await CashDrawerLedger.findOne({
//       where: {
//         sourceType: "wallet_transaction",
//         sourceId: tx.id,
//         movementType: "cash_sale",
//       },
//     });
//     if (already) return;

//     try {
//       await this.applyCashMovement({
//         tenantId: tx.tenantId,
//         locationId: tx.locationId,
//         account: "main",
//         amount: cashAmount,
//         movementType: "cash_sale",
//         sourceType: "wallet_transaction",
//         sourceId: tx.id,
//         performedBy: tx.cashierId,
//         note,
//         allowNegative: true,
//       });
//     } catch (err) {
//       console.error("[CashDrawer] Failed to record cash sale:", err);
//     }
//   }

//   async reverseCashSaleForTransaction(
//     transactionId: string,
//     performedBy: string | null,
//   ) {
//     try {
//       await this.reverseMovementsForSource(
//         "wallet_transaction",
//         transactionId,
//         performedBy,
//         "Transaction reversed",
//       );
//     } catch (err) {
//       console.error("[CashDrawer] Failed to reverse cash sale:", err);
//     }
//   }

//   // ══════════════════════════════════════════════════════════════
//   // NEW (Phase B) - direct sales (a prize or inventory item sold for
//   // cash instead of tickets) used to never reach the drawer at all;
//   // there was no hook on DirectSale, period. Called from
//   // src/services/cashDrawerHooks.service.ts, same afterCommit-deferred
//   // pattern as recordCashSaleFromTransaction above. Same split-payment
//   // handling too - a MIXED direct sale only records its CASH leg.
//   // directSale.service.ts has no void/reversal path today (confirmed
//   // directly - only createDirectSale and listDirectSales exist), so
//   // there is deliberately no reverseCashForDirectSale companion yet;
//   // add one together with that reversal feature when it exists.
//   // ══════════════════════════════════════════════════════════════
//   async recordCashForDirectSale(sale: {
//     id: string;
//     tenantId: string;
//     locationId: string;
//     paymentMode: string;
//     totalAmount: string;
//     cashierId: string | null;
//   }) {
//     let cashAmount: number;
//     let note: string;
//     if (sale.paymentMode === "CASH") {
//       cashAmount = Number(sale.totalAmount);
//       note = "Cash direct sale";
//     } else if (sale.paymentMode === "MIXED") {
//       const cashSplits = await PaymentSplit.findAll({
//         where: {
//           transactionId: sale.id,
//           sourceType: "direct_sale",
//           paymentMode: "CASH",
//         },
//       });
//       cashAmount = cashSplits.reduce((s, r) => s + Number(r.amount), 0);
//       if (cashAmount <= 0) return;
//       note = "Cash direct sale (split payment)";
//     } else {
//       return;
//     }

//     const already = await CashDrawerLedger.findOne({
//       where: {
//         sourceType: "direct_sale",
//         sourceId: sale.id,
//         movementType: "cash_sale",
//       },
//     });
//     if (already) return;

//     try {
//       await this.applyCashMovement({
//         tenantId: sale.tenantId,
//         locationId: sale.locationId,
//         account: "main",
//         amount: cashAmount,
//         movementType: "cash_sale",
//         sourceType: "direct_sale",
//         sourceId: sale.id,
//         performedBy: sale.cashierId,
//         note,
//         allowNegative: true,
//       });
//     } catch (err) {
//       console.error("[CashDrawer] Failed to record direct sale cash:", err);
//     }
//   }

//   // ══════════════════════════════════════════════════════════════
//   // NEW (Phase B) - booking advance/payment collection (party
//   // bookings) used to never reach the drawer at all either; no hook
//   // existed on BookingPayment. Called from cashDrawerHooks.service.ts.
//   // No split-payment concept exists for booking payments today (one
//   // tender per BookingPayment row - 'cash' | 'card' | 'upi'), so this
//   // is simpler than the two above: the full amount or nothing.
//   // ══════════════════════════════════════════════════════════════
//   async recordCashForBookingPayment(payment: {
//     id: string;
//     tenantId: string;
//     locationId: string;
//     tender: string;
//     amount: string;
//     recordedBy: string;
//   }) {
//     if (payment.tender !== "cash") return;

//     const already = await CashDrawerLedger.findOne({
//       where: {
//         sourceType: "booking_payment",
//         sourceId: payment.id,
//         movementType: "cash_sale",
//       },
//     });
//     if (already) return;

//     try {
//       await this.applyCashMovement({
//         tenantId: payment.tenantId,
//         locationId: payment.locationId,
//         account: "main",
//         amount: Number(payment.amount),
//         movementType: "cash_sale",
//         sourceType: "booking_payment",
//         sourceId: payment.id,
//         performedBy: payment.recordedBy,
//         note: "Cash booking payment",
//         allowNegative: true,
//       });
//     } catch (err) {
//       console.error("[CashDrawer] Failed to record booking payment cash:", err);
//     }
//   }

//   // NEW (Phase B) - mirrors WalletTransaction's payment-mode-edit
//   // reconciliation (see cashDrawerHooks.service.ts's afterUpdate hook)
//   // for booking.service.ts's editPaymentTender(): a mistaken tender
//   // corrected after the fact (advance genuinely taken by UPI, typed
//   // in as cash in the rush) now actually moves money in or out of the
//   // drawer to match, instead of leaving a stale entry behind.
//   async reconcileBookingPaymentTenderChange(payment: {
//     id: string;
//     tenantId: string;
//     locationId: string;
//     amount: string;
//     previousTender: string | undefined;
//     newTender: string;
//     performedBy: string | null;
//   }) {
//     try {
//       if (payment.previousTender === "cash" && payment.newTender !== "cash") {
//         await this.reverseMovementsForSource(
//           "booking_payment",
//           payment.id,
//           payment.performedBy,
//           "Payment tender corrected",
//         );
//       } else if (
//         payment.previousTender !== "cash" &&
//         payment.newTender === "cash"
//       ) {
//         await this.applyCashMovement({
//           tenantId: payment.tenantId,
//           locationId: payment.locationId,
//           account: "main",
//           amount: Number(payment.amount),
//           movementType: "cash_sale",
//           sourceType: "booking_payment",
//           sourceId: payment.id,
//           performedBy: payment.performedBy,
//           note: "Cash booking payment (tender corrected)",
//           allowNegative: true,
//         });
//       }
//     } catch (err) {
//       console.error(
//         "[CashDrawer] Failed to reconcile booking payment tender change:",
//         err,
//       );
//     }
//   }

//   // ══════════════════════════════════════════════════════════════
//   // Public API - called from cashDrawer.controller.ts
//   // ══════════════════════════════════════════════════════════════

//   private assertCanAccess(creator: CreatorContext, locationId: string) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(locationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only manage your own branch's cash drawer",
//       );
//     }
//   }

//   async getBalances(creator: CreatorContext, locationId: string) {
//     this.assertCanAccess(creator, locationId);
//     const rows = await CashDrawerBalance.findAll({
//       where: { tenantId: creator.tenantId, locationId },
//     });
//     const main = rows.find((r) => r.account === "main");
//     const petty = rows.find((r) => r.account === "petty");
//     return {
//       initialized: rows.length > 0,
//       main: main ? Number(main.currentBalance) : 0,
//       petty: petty ? Number(petty.currentBalance) : 0,
//     };
//   }

//   async initializeDrawer(
//     creator: CreatorContext,
//     locationId: string,
//     openingMain: number,
//     openingPetty: number,
//   ) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError(
//         "Only a super admin can set up a branch's cash drawer",
//       );
//     }
//     const existing = await CashDrawerBalance.findOne({
//       where: { tenantId: creator.tenantId, locationId },
//     });
//     if (existing) {
//       throw new BadRequestError(
//         "This branch's cash drawer is already set up. Use an adjustment entry for corrections instead.",
//       );
//     }
//     if (openingMain < 0 || openingPetty < 0) {
//       throw new BadRequestError("Opening amounts can't be negative");
//     }

//     await this.applyCashMovement({
//       tenantId: creator.tenantId,
//       locationId,
//       account: "main",
//       amount: openingMain,
//       movementType: "opening_balance",
//       sourceType: "opening",
//       performedBy: creator.userId,
//       note: "Initial drawer setup",
//       allowNegative: true,
//     });
//     await this.applyCashMovement({
//       tenantId: creator.tenantId,
//       locationId,
//       account: "petty",
//       amount: openingPetty,
//       movementType: "opening_balance",
//       sourceType: "opening",
//       performedBy: creator.userId,
//       note: "Initial drawer setup",
//       allowNegative: true,
//     });

//     return this.getBalances(creator, locationId);
//   }

//   async transferToPetty(
//     creator: CreatorContext,
//     locationId: string,
//     amount: number,
//     note?: string,
//   ) {
//     this.assertCanAccess(creator, locationId);
//     if (amount <= 0)
//       throw new BadRequestError("Transfer amount must be positive");

//     await this.applyCashMovement({
//       tenantId: creator.tenantId,
//       locationId,
//       account: "main",
//       amount: -amount,
//       movementType: "transfer_out",
//       sourceType: "transfer",
//       performedBy: creator.userId,
//       note: note || "Transfer to petty cash",
//     });
//     await this.applyCashMovement({
//       tenantId: creator.tenantId,
//       locationId,
//       account: "petty",
//       amount,
//       movementType: "transfer_in",
//       sourceType: "transfer",
//       performedBy: creator.userId,
//       note: note || "Transfer from main cash",
//       allowNegative: true,
//     });
//     return this.getBalances(creator, locationId);
//   }

//   async manualAdjustment(
//     creator: CreatorContext,
//     locationId: string,
//     account: Account,
//     amount: number,
//     reason: string,
//   ) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError(
//         "Only a super admin can make a manual cash adjustment",
//       );
//     }
//     if (!reason || reason.trim().length < 5) {
//       throw new BadRequestError(
//         "A genuine reason (5+ characters) is required for a manual adjustment",
//       );
//     }
//     await this.applyCashMovement({
//       tenantId: creator.tenantId,
//       locationId,
//       account,
//       amount,
//       movementType: "manual_adjustment",
//       sourceType: "manual",
//       performedBy: creator.userId,
//       note: reason,
//       allowNegative: true,
//     });
//     return this.getBalances(creator, locationId);
//   }

//   // ══════════════════════════════════════════════════════════════
//   // Daily open/close/reconcile
//   // ══════════════════════════════════════════════════════════════

//   // FIXED - genuinely IST-aware "today" now (istTodayISO()), fixing
//   // both the page-load-right-after-midnight record-creation issue
//   // AND genuinely deriving the TRUE opening balance (current live
//   // balance minus everything that has genuinely happened today per
//   // the immutable ledger) instead of blindly snapshotting whatever
//   // the live balance happens to be at whatever moment this first
//   // runs that day.
//   async getOrOpenToday(creator: CreatorContext, locationId: string) {
//     this.assertCanAccess(creator, locationId);
//     const today = istTodayISO();

//     let day = await CashDrawerDay.findOne({
//       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
//     });
//     if (day) return day;

//     const balances = await this.getBalances(creator, locationId);
//     if (!balances.initialized) {
//       throw new BadRequestError(
//         "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
//       );
//     }

//     const todaysEntries = await CashDrawerLedger.findAll({
//       where: { tenantId: creator.tenantId, locationId, entryDate: today },
//     });
//     const todaysNet = (account: Account) =>
//       todaysEntries
//         .filter((e) => e.account === account)
//         .reduce((s, e) => s + parseFloat(e.amount), 0);

//     const trueOpeningMain = Number(
//       (balances.main - todaysNet("main")).toFixed(2),
//     );
//     const trueOpeningPetty = Number(
//       (balances.petty - todaysNet("petty")).toFixed(2),
//     );

//     day = await CashDrawerDay.create({
//       tenantId: creator.tenantId,
//       locationId,
//       drawerDate: today,
//       openingMain: trueOpeningMain.toFixed(2),
//       openingPetty: trueOpeningPetty.toFixed(2),
//     } as any);
//     return day;
//   }

//   async closeDay(
//     creator: CreatorContext,
//     locationId: string,
//     countedMain: number,
//     countedPetty: number,
//     varianceNote?: string,
//   ) {
//     this.assertCanAccess(creator, locationId);
//     const day = await this.getOrOpenToday(creator, locationId);
//     if (day.status === "closed") {
//       throw new BadRequestError("Today's drawer is already closed");
//     }

//     const balances = await this.getBalances(creator, locationId);
//     const varianceMain = Number((countedMain - balances.main).toFixed(2));
//     const variancePetty = Number((countedPetty - balances.petty).toFixed(2));
//     const hasVariance =
//       Math.abs(varianceMain) >= 0.01 || Math.abs(variancePetty) >= 0.01;

//     if (hasVariance && (!varianceNote || varianceNote.trim().length < 5)) {
//       throw new BadRequestError(
//         `There's a variance (Main: ₹${varianceMain}, Petty: ₹${variancePetty}) - a note explaining it is required before closing.`,
//       );
//     }

//     await day.update({
//       status: "closed",
//       systemClosingMain: balances.main.toFixed(2),
//       systemClosingPetty: balances.petty.toFixed(2),
//       countedMain: countedMain.toFixed(2),
//       countedPetty: countedPetty.toFixed(2),
//       varianceMain: varianceMain.toFixed(2),
//       variancePetty: variancePetty.toFixed(2),
//       varianceNote: varianceNote || null,
//       closedBy: creator.userId,
//       closedAt: new Date(),
//     });

//     return day;
//   }

//   // Unlocks today's drawer if it was closed by mistake or genuinely
//   // too early. Super-admin only, real reason mandatory - reopening is
//   // a meaningful audit event in its own right, exactly like closing
//   // is. FIXED - genuinely IST-aware "today" here too.
//   async reopenDay(creator: CreatorContext, locationId: string, reason: string) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError("Only a super admin can reopen a closed drawer");
//     }
//     if (!reason || reason.trim().length < 5) {
//       throw new BadRequestError(
//         "A genuine reason (5+ characters) is required to reopen a closed day",
//       );
//     }
//     this.assertCanAccess(creator, locationId);
//     const today = istTodayISO();

//     const day = await CashDrawerDay.findOne({
//       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
//     });
//     if (!day) {
//       throw new BadRequestError("No drawer record exists for today to reopen");
//     }
//     if (day.status !== "closed") {
//       throw new BadRequestError("Today's drawer isn't closed");
//     }

//     await day.update({
//       status: "open",
//       reopenedBy: creator.userId,
//       reopenedAt: new Date(),
//       reopenReason: reason.trim(),
//     });
//     return day;
//   }

//   // ══════════════════════════════════════════════════════════════
//   // Super-admin correction tool for a day's opening balance.
//   // Genuinely TWO modes:
//   //   - Auto (default): recalculates from the immutable ledger - the
//   //     same provably-correct logic getOrOpenToday() now uses, for
//   //     fixing a CashDrawerDay record created BEFORE that fix
//   //     shipped.
//   //   - Manual: when manualOpeningMain/manualOpeningPetty are BOTH
//   //     provided, those exact numbers are used instead - genuinely an
//   //     escape hatch for the rare case the ledger itself is missing
//   //     something (a movement that predates when tracking started)
//   //     and the auto-derived number still doesn't match physical
//   //     reality.
//   // Only works on an OPEN day - a closed day's numbers are a
//   // finalized audit record, so this stays blocked until reopenDay()
//   // is used first.
//   // ══════════════════════════════════════════════════════════════
//   async recalculateDayOpening(
//     creator: CreatorContext,
//     locationId: string,
//     date: string,
//     manualOpeningMain?: number,
//     manualOpeningPetty?: number,
//   ) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError(
//         "Only a super admin can correct a day's opening balance",
//       );
//     }
//     this.assertCanAccess(creator, locationId);

//     const day = await CashDrawerDay.findOne({
//       where: { tenantId: creator.tenantId, locationId, drawerDate: date },
//     });
//     if (!day) {
//       throw new BadRequestError(
//         `No drawer record exists for ${date} to correct`,
//       );
//     }
//     if (day.status === "closed") {
//       throw new BadRequestError(
//         `${date} is closed - reopen it first before correcting its opening balance`,
//       );
//     }

//     const isManual =
//       manualOpeningMain !== undefined && manualOpeningPetty !== undefined;

//     if (isManual) {
//       if (manualOpeningMain! < 0 || manualOpeningPetty! < 0) {
//         throw new BadRequestError("Opening amounts can't be negative");
//       }
//     }

//     let correctedOpeningMain: number;
//     let correctedOpeningPetty: number;

//     if (isManual) {
//       correctedOpeningMain = Number(manualOpeningMain!.toFixed(2));
//       correctedOpeningPetty = Number(manualOpeningPetty!.toFixed(2));
//     } else {
//       // Genuinely the same auto-derivation getOrOpenToday() uses:
//       // true opening = current live balance minus everything that's
//       // genuinely happened on this date per the ledger.
//       const balances = await this.getBalances(creator, locationId);
//       const daysEntries = await CashDrawerLedger.findAll({
//         where: { tenantId: creator.tenantId, locationId, entryDate: date },
//       });
//       const netOf = (account: Account) =>
//         daysEntries
//           .filter((e) => e.account === account)
//           .reduce((s, e) => s + parseFloat(e.amount), 0);

//       correctedOpeningMain = Number((balances.main - netOf("main")).toFixed(2));
//       correctedOpeningPetty = Number(
//         (balances.petty - netOf("petty")).toFixed(2),
//       );
//     }

//     const before = {
//       openingMain: Number(day.openingMain),
//       openingPetty: Number(day.openingPetty),
//     };

//     await day.update({
//       openingMain: correctedOpeningMain.toFixed(2),
//       openingPetty: correctedOpeningPetty.toFixed(2),
//     });

//     return {
//       date,
//       before,
//       after: {
//         openingMain: correctedOpeningMain,
//         openingPetty: correctedOpeningPetty,
//       },
//       isManual,
//       corrected: true,
//     };
//   }

//   // ══════════════════════════════════════════════════════════════
//   // Reports / listing
//   // ══════════════════════════════════════════════════════════════

//   // FIXED - genuinely IST-aware default date range now, so "today"
//   // in the ledger filters always matches the day the backend
//   // genuinely considers "today" everywhere else (the "Today" preset
//   // on the Cash Drawer page relies on this).
//   async listLedger(
//     creator: CreatorContext,
//     filters: {
//       locationId?: string;
//       account?: Account;
//       movementType?: CashMovementType;
//       startDate?: string;
//       endDate?: string;
//       page?: number;
//       pageSize?: number;
//       // NEW - purely a read-side filter on top of the existing ledger
//       // query. "gst"/"non_gst" only ever matches sourceType==="expense"
//       // rows whose Expense is tagged that way; "no_bill" matches
//       // expense rows with no receipt photo at all (checks receiptUrl,
//       // not billType - same "don't miscount an untagged-but-real
//       // receipt as no bill" rule as expenseReport.service.ts).
//       billType?: "gst" | "non_gst" | "no_bill";
//     },
//   ) {
//     const where: any = { tenantId: creator.tenantId };

//     if (creator.role !== "tenant_super_admin") {
//       where.locationId = { [Op.in]: creator.locationIds };
//     } else if (filters.locationId) {
//       where.locationId = filters.locationId;
//     }

//     if (filters.account) where.account = filters.account;
//     if (filters.movementType) where.movementType = filters.movementType;

//     // NEW - billType lives on the Expense row, not the ledger row
//     // itself (sourceId is how a ledger row points back at its
//     // Expense), so this is resolved as a separate, read-only lookup:
//     // find which Expense rows qualify, then restrict the ledger query
//     // to entries sourced from those expenses. Every other movement
//     // type (cash sales, transfers, etc.) is correctly excluded
//     // entirely whenever this filter is active - that's intended, since
//     // those have no bill concept.
//     if (
//       filters.billType === "gst" ||
//       filters.billType === "non_gst" ||
//       filters.billType === "no_bill"
//     ) {
//       const expenseWhere: any = { tenantId: creator.tenantId };
//       if (filters.billType === "no_bill") {
//         expenseWhere.receiptUrl = null;
//       } else {
//         expenseWhere.billType = filters.billType;
//       }
//       const matchingExpenses = await Expense.findAll({
//         where: expenseWhere,
//         attributes: ["id"],
//       });
//       const matchingIds = matchingExpenses.map((e) => e.id);
//       where.sourceType = "expense";
//       if (matchingIds.length === 0) {
//         // No expense qualifies at all - force a guaranteed-empty
//         // result the same safe way the rest of this codebase does,
//         // rather than relying on how the DB driver handles `IN ()`.
//         where.id = null;
//       } else {
//         where.sourceId = { [Op.in]: matchingIds };
//       }
//     }

//     const todayIso = istTodayISO();
//     const defaultStart = `${todayIso.slice(0, 7)}-01`;
//     where.entryDate = {
//       [Op.between]: [
//         filters.startDate || defaultStart,
//         filters.endDate || todayIso,
//       ],
//     };

//     const page = filters.page && filters.page > 0 ? filters.page : 1;
//     const pageSize =
//       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

//     const { rows, count } = await CashDrawerLedger.findAndCountAll({
//       where,
//       include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });

//     // NEW - every expense-sourced ledger row already carries the
//     // originating expense's id in sourceId (sourceType "expense") -
//     // this batch-fetches just that expense's receiptUrl so the ledger
//     // table/PDF can show a "view bill" link. Purely a read-side
//     // enrichment on the way out; does not change what's stored in the
//     // ledger or how a row got created.
//     const expenseIds = [
//       ...new Set(
//         rows
//           .filter((r) => r.sourceType === "expense" && r.sourceId)
//           .map((r) => r.sourceId as string),
//       ),
//     ];
//     const receiptByExpenseId = new Map<string, string | null>();
//     // NEW - same batched lookup, now also carries billType so the
//     // ledger table/PDF can show and filter by it; the existing
//     // receiptUrl path above is untouched.
//     const billTypeByExpenseId = new Map<string, "gst" | "non_gst" | null>();
//     if (expenseIds.length) {
//       const expenses = await Expense.findAll({
//         where: { id: expenseIds },
//         attributes: ["id", "receiptUrl", "billType"],
//       });
//       for (const exp of expenses) {
//         receiptByExpenseId.set(exp.id, exp.receiptUrl);
//         billTypeByExpenseId.set(exp.id, exp.billType);
//       }
//     }
//     const entries = rows.map((r) => ({
//       ...r.toJSON(),
//       receiptUrl:
//         r.sourceType === "expense"
//           ? (receiptByExpenseId.get(r.sourceId ?? "") ?? null)
//           : null,
//       // NEW
//       billType:
//         r.sourceType === "expense"
//           ? (billTypeByExpenseId.get(r.sourceId ?? "") ?? null)
//           : null,
//     }));

//     return {
//       entries,
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   // Trusts the frozen closeDay() snapshot only when the day is
//   // GENUINELY closed right now - otherwise reads the live balance,
//   // the exact same authoritative source getBalances() reads from, so
//   // this can never disagree with the live page. Also returns
//   // expenseEntries, an itemized list of today's expenses, for the
//   // Cash Drawer report PDF/email.
//   async getDailySummary(tenantId: string, locationId: string, date: string) {
//     const entries = await CashDrawerLedger.findAll({
//       where: { tenantId, locationId, entryDate: date },
//       include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
//       order: [["createdAt", "ASC"]],
//     });

//     const sumOf = (type: CashMovementType, account: Account) =>
//       entries
//         .filter((e) => e.movementType === type && e.account === account)
//         .reduce((s, e) => s + parseFloat(e.amount), 0);

//     const day = await CashDrawerDay.findOne({
//       where: { tenantId, locationId, drawerDate: date },
//     });

//     const isClosed = day?.status === "closed";

//     let closingMain: number | null = null;
//     let closingPetty: number | null = null;

//     if (
//       isClosed &&
//       day?.systemClosingMain != null &&
//       day?.systemClosingPetty != null
//     ) {
//       closingMain = Number(day.systemClosingMain);
//       closingPetty = Number(day.systemClosingPetty);
//     } else {
//       const liveBalances = await CashDrawerBalance.findAll({
//         where: { tenantId, locationId },
//       });
//       const main = liveBalances.find((b) => b.account === "main");
//       const petty = liveBalances.find((b) => b.account === "petty");
//       closingMain = main ? Number(main.currentBalance) : null;
//       closingPetty = petty ? Number(petty.currentBalance) : null;
//     }

//     const expenseLedgerRows = entries.filter(
//       (e) => e.movementType === "expense",
//     );

//     // NEW - same receiptUrl lookup as listLedger() above, scoped to
//     // just today's expense-sourced rows, so the "Today's Expenses"
//     // table in the Cash Drawer PDF/email can carry a "view bill" link
//     // too. Read-only; no movement/balance logic touched.
//     const todayExpenseIds = [
//       ...new Set(
//         expenseLedgerRows
//           .filter((e) => e.sourceType === "expense" && e.sourceId)
//           .map((e) => e.sourceId as string),
//       ),
//     ];
//     const todayReceiptByExpenseId = new Map<string, string | null>();
//     // NEW - same extension as listLedger() above, so the "Today's
//     // Expenses" table in the Cash Drawer PDF/email can also show a
//     // GST/Non-GST tag, not just the bill link.
//     const todayBillTypeByExpenseId = new Map<
//       string,
//       "gst" | "non_gst" | null
//     >();
//     if (todayExpenseIds.length) {
//       const todayExpenses = await Expense.findAll({
//         where: { id: todayExpenseIds },
//         attributes: ["id", "receiptUrl", "billType"],
//       });
//       for (const exp of todayExpenses) {
//         todayReceiptByExpenseId.set(exp.id, exp.receiptUrl);
//         todayBillTypeByExpenseId.set(exp.id, exp.billType);
//       }
//     }

//     const expenseEntries = expenseLedgerRows.map((e) => ({
//       time: e.createdAt,
//       account: e.account as Account,
//       amount: Math.abs(parseFloat(e.amount)),
//       note: e.note || "Expense",
//       performedByName: (e as any).performer?.name ?? "—",
//       receiptUrl:
//         e.sourceType === "expense"
//           ? (todayReceiptByExpenseId.get(e.sourceId ?? "") ?? null)
//           : null,
//       // NEW
//       billType:
//         e.sourceType === "expense"
//           ? (todayBillTypeByExpenseId.get(e.sourceId ?? "") ?? null)
//           : null,
//     }));

//     // NEW (Phase E) - "Cash Sales" used to be one lump number, with no
//     // way to tell a manager (or a super admin reading the PDF/email)
//     // whether today's cash came mostly from card recharges, direct
//     // sales, or party/booking payments - all three now feed the same
//     // drawer (Phase B), so breaking it down by sourceType is genuinely
//     // new information, not just restating the total. Reuses the exact
//     // same movementType pair (cash_sale + its reversal) the total
//     // itself is built from, just grouped one level finer - so the
//     // three source amounts always sum to EXACTLY cashSalesTotal,
//     // never a rounding-prone separate computation.
//     const cashSaleEntries = entries.filter(
//       (e) =>
//         e.account === "main" &&
//         (e.movementType === "cash_sale" ||
//           e.movementType === "cash_sale_reversal"),
//     );
//     const sourceLabel: Record<string, string> = {
//       wallet_transaction: "Card Recharges & Reissues",
//       direct_sale: "Direct Sales",
//       booking_payment: "Party / Booking Payments",
//     };
//     const bySourceMap = new Map<string, number>();
//     for (const e of cashSaleEntries) {
//       const key = e.sourceType;
//       bySourceMap.set(key, (bySourceMap.get(key) ?? 0) + parseFloat(e.amount));
//     }
//     const cashSalesBySource = [...bySourceMap.entries()]
//       .map(([sourceType, amount]) => ({
//         sourceType,
//         label: sourceLabel[sourceType] ?? sourceType,
//         amount,
//       }))
//       .filter((s) => Math.abs(s.amount) > 0.004)
//       .sort((a, b) => b.amount - a.amount);

//     return {
//       date,
//       openingMain: day ? Number(day.openingMain) : null,
//       openingPetty: day ? Number(day.openingPetty) : null,
//       cashSalesTotal:
//         sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
//       cashSalesBySource,
//       expensesFromMain: Math.abs(
//         sumOf("expense", "main") + sumOf("expense_reversal", "main"),
//       ),
//       expensesFromPetty: Math.abs(
//         sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
//       ),
//       transferredToPetty: sumOf("transfer_in", "petty"),
//       // Cash moved between branches (store-to-store handover). Sent = left this
//       // branch, Received = arrived here, Returned = a cancelled handover coming back.
//       handoverSent: Math.abs(sumOf("handover_out", "main")),
//       handoverReceived: sumOf("handover_in", "main"),
//       handoverReturned: sumOf("handover_cancel", "main"),
//       expenseEntries,
//       closingMain,
//       closingPetty,
//       isClosed,
//       varianceMain:
//         isClosed && day?.varianceMain != null ? Number(day.varianceMain) : null,
//       variancePetty:
//         isClosed && day?.variancePetty != null
//           ? Number(day.variancePetty)
//           : null,
//     };
//   }

//   // FIXED - genuinely IST-aware default range here too.
//   async getRangeReport(
//     creator: CreatorContext,
//     filters: { locationId?: string; startDate?: string; endDate?: string },
//   ) {
//     if (
//       filters.locationId &&
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(filters.locationId)
//     ) {
//       throw new ForbiddenError(
//         "You don't have access to this branch's cash drawer",
//       );
//     }

//     const where: any = { tenantId: creator.tenantId };
//     if (creator.role !== "tenant_super_admin") {
//       where.locationId = { [Op.in]: creator.locationIds };
//     } else if (filters.locationId) {
//       where.locationId = filters.locationId;
//     }

//     const todayIso = istTodayISO();
//     const defaultStart = `${todayIso.slice(0, 7)}-01`;
//     const startDate = filters.startDate || defaultStart;
//     const endDate = filters.endDate || todayIso;
//     where.entryDate = { [Op.between]: [startDate, endDate] };

//     const entries = await CashDrawerLedger.findAll({ where });

//     const sumOf = (type: CashMovementType, account: Account) =>
//       entries
//         .filter((e) => e.movementType === type && e.account === account)
//         .reduce((s, e) => s + parseFloat(e.amount), 0);

//     const dayWhere: any = {
//       tenantId: creator.tenantId,
//       drawerDate: { [Op.between]: [startDate, endDate] },
//     };
//     if (where.locationId) dayWhere.locationId = where.locationId;

//     const days = await CashDrawerDay.findAll({
//       where: dayWhere,
//       include: [
//         { model: User, as: "closer", attributes: ["id", "name"] },
//         { model: User, as: "reopener", attributes: ["id", "name"] },
//       ],
//       order: [["drawerDate", "ASC"]],
//     });

//     return {
//       startDate,
//       endDate,
//       summary: {
//         totalCashSales:
//           sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
//         totalExpensesFromMain: Math.abs(
//           sumOf("expense", "main") + sumOf("expense_reversal", "main"),
//         ),
//         totalExpensesFromPetty: Math.abs(
//           sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
//         ),
//         totalTransferredToPetty: sumOf("transfer_in", "petty"),
//         totalHandoverSent: Math.abs(sumOf("handover_out", "main")),
//         totalHandoverReceived: sumOf("handover_in", "main"),
//         totalHandoverReturned: sumOf("handover_cancel", "main"),
//         totalManualAdjustments:
//           sumOf("manual_adjustment", "main") +
//           sumOf("manual_adjustment", "petty"),
//         daysWithVariance: days.filter(
//           (d) =>
//             (d.varianceMain != null &&
//               Math.abs(Number(d.varianceMain)) >= 0.01) ||
//             (d.variancePetty != null &&
//               Math.abs(Number(d.variancePetty)) >= 0.01),
//         ).length,
//         // The direct count of "manager didn't check" days, so it
//         // surfaces at a glance instead of requiring a row-by-row scan
//         // of dailyBreakdown below.
//         daysNotClosed: days.filter((d) => d.status !== "closed").length,
//       },
//       dailyBreakdown: days.map((d) => ({
//         date: d.drawerDate,
//         openingMain: Number(d.openingMain),
//         openingPetty: Number(d.openingPetty),
//         closingMain:
//           d.systemClosingMain != null ? Number(d.systemClosingMain) : null,
//         closingPetty:
//           d.systemClosingPetty != null ? Number(d.systemClosingPetty) : null,
//         countedMain: d.countedMain != null ? Number(d.countedMain) : null,
//         countedPetty: d.countedPetty != null ? Number(d.countedPetty) : null,
//         varianceMain: d.varianceMain != null ? Number(d.varianceMain) : null,
//         variancePetty: d.variancePetty != null ? Number(d.variancePetty) : null,
//         varianceNote: d.varianceNote,
//         status: d.status,
//         closedByName: (d as any).closer?.name ?? null,
//         closedAt: d.closedAt,
//         reopenedByName: (d as any).reopener?.name ?? null,
//         reopenedAt: d.reopenedAt,
//         reopenReason: d.reopenReason,
//       })),
//     };
//   }
// }

// export default new CashDrawerService();

import { Op, Transaction } from "sequelize";
import sequelize from "../db/models/sequelize";
import CashDrawerBalance from "../db/models/cashDrawerBalance";
import CashDrawerLedger, {
  CashMovementType,
} from "../db/models/cashDrawerLedger";
import CashDrawerDay from "../db/models/cashDrawerDay";
import User from "../db/models/user";
import PaymentSplit from "../db/models/paymentSplit";
// NEW - read-only lookup only (never written to from this file). Used
// solely to attach the originating expense's receiptUrl onto
// expense-sourced ledger rows in listLedger()/getDailySummary() below,
// so the Cash Drawer page/PDF can show a "view bill" link. Does NOT
// touch applyCashMovement/reverseMovementsForSource or any other
// cash-movement write path.
import Expense from "../db/models/expense";
import { istTodayISO } from "../utils/date.util";
import permissionsService from "./permissions.service";
import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";

type Account = "main" | "petty";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

interface ApplyMovementParams {
  tenantId: string;
  locationId: string;
  account: Account;
  amount: number; // signed - positive=inflow, negative=outflow
  movementType: CashMovementType;
  // NEW (Phase B) - "direct_sale" and "booking_payment" join the
  // existing five origins a cash movement can come from.
  sourceType:
    | "wallet_transaction"
    | "expense"
    | "transfer"
    | "manual"
    | "opening"
    | "direct_sale"
    | "booking_payment"
    | "handover";
  sourceId?: string | null;
  performedBy?: string | null;
  note?: string | null;
  entryDate?: string; // defaults to today (IST)
  allowNegative?: boolean;
}

// FIXED - the actual root cause behind Oct 4's post-midnight cash
// movements silently landing in the "2026-10-03" bucket. new
// Date().toISOString().slice(0, 10) genuinely computes today's date
// in the SERVER's UTC clock, not IST - so between midnight and
// 5:30am IST, every "today" computed this way was still YESTERDAY's
// date.
// FIXED (Phase D1) - istTodayISO used to be defined locally, right
// here - now the shared src/utils/date.util.ts (imported above), the
// same one eod.service.ts and every other file fixed in this pass
// now uses too.

// The actual fix for the "No connection to the server" incident.
// Serializes cash movements per (tenant, location, account) in this
// process's own memory. Several near-simultaneous cash recharges at
// one branch were each opening their own DB transaction and piling
// up waiting on the SAME row's lock (cash_drawer_balances has exactly
// one row per branch+account) - many connections all "open but
// blocked waiting for a lock" put the same pressure on the DB server
// as a too-small pool, regardless of what pool.max is actually
// configured to. Now only one DB transaction for a given balance row
// is ever in flight from this process; everything else queues
// cheaply in memory instead of holding a DB connection hostage.
//
// Note: this protects a single running server instance. If this app
// is ever scaled to multiple instances/replicas, the DB-level row
// lock inside applyCashMovementLocked() remains the correctness
// guarantee across instances - this queue is a performance layer on
// top of it, not a replacement for it.
const movementQueues = new Map<string, Promise<unknown>>();

function serializeMovement<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const previous = movementQueues.get(key) ?? Promise.resolve();
  const run = previous.then(fn, fn); // run fn regardless of the previous call's outcome
  // Store a version that never rejects, so one failed movement never
  // poisons the queue for the NEXT caller on the same key.
  movementQueues.set(
    key,
    run.catch(() => undefined),
  );
  return run;
}

class CashDrawerService {
  // ══════════════════════════════════════════════════════════════
  // THE SINGLE CHOKE POINT. Every cash movement in the ENTIRE app -
  // cash sales, expenses, transfers, manual adjustments, opening
  // seeds - goes through this one function. No other code anywhere
  // is allowed to touch cash_drawer_balances directly.
  // ══════════════════════════════════════════════════════════════
  async applyCashMovement(
    params: ApplyMovementParams,
  ): Promise<CashDrawerLedger> {
    const key = `${params.tenantId}:${params.locationId}:${params.account}`;
    return serializeMovement(key, () => this.applyCashMovementLocked(params));
  }

  private async applyCashMovementLocked(
    params: ApplyMovementParams,
  ): Promise<CashDrawerLedger> {
    // FIXED - genuinely IST-aware now, not server-UTC.
    const entryDate = params.entryDate ?? istTodayISO();

    // Quick unlocked pre-check, outside the transaction - keeps the
    // actual lock-holding transaction below as short as possible.
    const dayCheck = await CashDrawerDay.findOne({
      where: {
        tenantId: params.tenantId,
        locationId: params.locationId,
        drawerDate: entryDate,
      },
    });
    if (dayCheck && dayCheck.status === "closed") {
      throw new BadRequestError(
        `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
      );
    }

    return sequelize.transaction((t: Transaction) =>
      this.postMovement(params, t, entryDate),
    );
  }

  // Same as applyCashMovement, but runs INSIDE a transaction the caller already
  // opened - so a business row (e.g. a cash handover) and its ledger entry
  // commit or roll back together. Used by the cash-handover flow only; the
  // normal movement path above is unchanged. The DB row lock (FOR UPDATE) is
  // what keeps concurrent movements safe, so the in-process queue is not needed.
  async applyCashMovementInTx(
    params: ApplyMovementParams,
    t: Transaction,
  ): Promise<CashDrawerLedger> {
    const entryDate = params.entryDate ?? istTodayISO();
    const dayCheck = await CashDrawerDay.findOne({
      where: {
        tenantId: params.tenantId,
        locationId: params.locationId,
        drawerDate: entryDate,
      },
      transaction: t,
    });
    if (dayCheck && dayCheck.status === "closed") {
      throw new BadRequestError(
        `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
      );
    }
    return this.postMovement(params, t, entryDate);
  }

  private async postMovement(
    params: ApplyMovementParams,
    t: Transaction,
    entryDate: string,
  ): Promise<CashDrawerLedger> {
    // Row-lock the balance record - this is what makes two
    // simultaneous expenses/transfers safe. FOR UPDATE blocks any
    // other transaction from reading this same row until this one
    // commits or rolls back. Now serialized in-process too (above),
    // so this lock is genuinely rarely contended in practice.
    let balanceRow = await CashDrawerBalance.findOne({
      where: {
        tenantId: params.tenantId,
        locationId: params.locationId,
        account: params.account,
      },
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (!balanceRow) {
      // First-ever movement for this branch+account - genuinely
      // only legitimate for an "opening" seed.
      if (params.sourceType !== "opening") {
        throw new BadRequestError(
          "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
        );
      }
      balanceRow = await CashDrawerBalance.create(
        {
          tenantId: params.tenantId,
          locationId: params.locationId,
          account: params.account,
          currentBalance: "0.00",
        } as any,
        { transaction: t },
      );
    }

    const currentBalance = parseFloat(balanceRow.currentBalance);
    const newBalance = Number((currentBalance + params.amount).toFixed(2));

    if (newBalance < 0 && !params.allowNegative) {
      throw new BadRequestError(
        `This would take the ${params.account === "main" ? "main cash" : "petty cash"} balance negative (currently ₹${currentBalance.toFixed(2)}, this would deduct ₹${Math.abs(params.amount).toFixed(2)}). Not allowed.`,
      );
    }

    await balanceRow.update(
      { currentBalance: newBalance.toFixed(2) },
      { transaction: t },
    );

    return CashDrawerLedger.create(
      {
        tenantId: params.tenantId,
        locationId: params.locationId,
        entryDate,
        account: params.account,
        movementType: params.movementType,
        amount: params.amount.toFixed(2),
        balanceAfter: newBalance.toFixed(2),
        sourceType: params.sourceType,
        sourceId: params.sourceId ?? null,
        performedBy: params.performedBy ?? null,
        note: params.note ?? null,
      } as any,
      { transaction: t },
    );
  }

  // Reverses every still-active ledger entry tied to a given source
  // (an expense being edited/deleted, a wallet transaction being
  // reversed, a booking payment's tender corrected away from cash)
  // by inserting offsetting entries - never touches the original
  // rows.
  // FIXED (Phase B) - sourceType's union grew to include
  // "direct_sale" and "booking_payment" (see below), but the
  // reversalType ternary here used to be `sourceType ===
  // "wallet_transaction" ? "cash_sale_reversal" : "expense_reversal"`
  // - meaning a direct-sale or booking-payment reversal would have
  // been mislabeled "expense_reversal" the moment either source type
  // started calling this function. Now only a genuine "expense"
  // reverses as "expense_reversal"; every sale-shaped origin
  // (wallet_transaction, direct_sale, booking_payment) reverses as
  // "cash_sale_reversal", which is what it actually is.
  async reverseMovementsForSource(
    sourceType:
      | "wallet_transaction"
      | "expense"
      | "direct_sale"
      | "booking_payment",
    sourceId: string,
    performedBy: string | null,
    note: string,
  ) {
    const entries = await CashDrawerLedger.findAll({
      where: { sourceType, sourceId },
    });
    const netByAccount: Record<string, number> = {};
    for (const e of entries) {
      netByAccount[e.account] =
        (netByAccount[e.account] || 0) + parseFloat(e.amount);
    }
    for (const [account, net] of Object.entries(netByAccount)) {
      if (Math.abs(net) < 0.005) continue;
      const sample = entries.find((e) => e.account === account)!;
      const reversalType: CashMovementType =
        sourceType === "expense" ? "expense_reversal" : "cash_sale_reversal";
      await this.applyCashMovement({
        tenantId: sample.tenantId,
        locationId: sample.locationId,
        account: account as Account,
        amount: -net,
        movementType: reversalType,
        sourceType,
        sourceId,
        performedBy,
        note,
        allowNegative: true,
      });
    }
  }

  // NEW (Phase 1) - same as reverseMovementsForSource, but posted INSIDE the
  // caller's transaction. If the drawer can't take it (day closed) this throws,
  // so the caller's whole change (cancel / void) rolls back and the books and
  // the drawer can never disagree. The plain version above is untouched.
  async reverseMovementsForSourceInTx(
    sourceType: "booking_payment",
    sourceId: string,
    performedBy: string | null,
    note: string,
    t: Transaction,
  ) {
    const entries = await CashDrawerLedger.findAll({
      where: { sourceType, sourceId },
      transaction: t,
    });
    const netByAccount: Record<string, number> = {};
    for (const e of entries) {
      netByAccount[e.account] =
        (netByAccount[e.account] || 0) + parseFloat(e.amount);
    }
    for (const [account, net] of Object.entries(netByAccount)) {
      if (Math.abs(net) < 0.005) continue;
      const sample = entries.find((e) => e.account === account)!;
      await this.applyCashMovementInTx(
        {
          tenantId: sample.tenantId,
          locationId: sample.locationId,
          account: account as Account,
          amount: -net,
          movementType: "cash_sale_reversal",
          sourceType,
          sourceId,
          performedBy,
          note,
          allowNegative: true,
        },
        t,
      );
    }
  }

  // ══════════════════════════════════════════════════════════════
  // Called from WalletTransaction's Sequelize hooks (see
  // src/services/cashDrawerHooks.service.ts) - never called directly
  // by any controller.
  // ══════════════════════════════════════════════════════════════
  // FIXED (Phase B) - a split-payment (paymentMode "MIXED") sale used
  // to be silently skipped entirely (`tx.paymentMode !== "CASH"` was
  // true for "MIXED" too), so the cash PORTION of a split sale never
  // reached the drawer at all - confirmed by reading this check
  // directly before fixing it. Now reads the actual CASH-tender split
  // row(s) for this transaction and records exactly that amount, not
  // the sale's full value. A sale paid entirely by card/UPI (no splits
  // at all, paymentMode "CARD"/"UPI") still correctly records nothing,
  // same as before.
  async recordCashSaleFromTransaction(tx: {
    id: string;
    tenantId: string;
    locationId: string;
    type: string;
    paymentMode: string | null;
    finalAmount: string;
    isReversed: boolean;
    cashierId: string | null;
  }) {
    const isRevenueType = tx.type === "recharge" || tx.type === "reissue_fee";
    if (!isRevenueType || tx.isReversed) return;

    let cashAmount: number;
    let note: string;
    if (tx.paymentMode === "CASH") {
      cashAmount = Number(tx.finalAmount);
      note = `Cash ${tx.type}`;
    } else if (tx.paymentMode === "MIXED") {
      const cashSplits = await PaymentSplit.findAll({
        where: {
          transactionId: tx.id,
          sourceType: "wallet_transaction",
          paymentMode: "CASH",
        },
      });
      cashAmount = cashSplits.reduce((s, r) => s + Number(r.amount), 0);
      if (cashAmount <= 0) return; // split sale with no cash leg at all
      note = `Cash ${tx.type} (split payment)`;
    } else {
      return; // CARD / UPI / null - no cash involved
    }

    const already = await CashDrawerLedger.findOne({
      where: {
        sourceType: "wallet_transaction",
        sourceId: tx.id,
        movementType: "cash_sale",
      },
    });
    if (already) return;

    try {
      await this.applyCashMovement({
        tenantId: tx.tenantId,
        locationId: tx.locationId,
        account: "main",
        amount: cashAmount,
        movementType: "cash_sale",
        sourceType: "wallet_transaction",
        sourceId: tx.id,
        performedBy: tx.cashierId,
        note,
        allowNegative: true,
      });
    } catch (err) {
      console.error("[CashDrawer] Failed to record cash sale:", err);
    }
  }

  async reverseCashSaleForTransaction(
    transactionId: string,
    performedBy: string | null,
  ) {
    try {
      await this.reverseMovementsForSource(
        "wallet_transaction",
        transactionId,
        performedBy,
        "Transaction reversed",
      );
    } catch (err) {
      console.error("[CashDrawer] Failed to reverse cash sale:", err);
    }
  }

  // ══════════════════════════════════════════════════════════════
  // NEW (Phase B) - direct sales (a prize or inventory item sold for
  // cash instead of tickets) used to never reach the drawer at all;
  // there was no hook on DirectSale, period. Called from
  // src/services/cashDrawerHooks.service.ts, same afterCommit-deferred
  // pattern as recordCashSaleFromTransaction above. Same split-payment
  // handling too - a MIXED direct sale only records its CASH leg.
  // A direct sale cannot be voided or deleted. Its only later change is a
  // payment-mode correction (directSale.service.ts editPaymentMode), which is
  // reconciled by reconcileDirectSaleModeChange further below.
  // ══════════════════════════════════════════════════════════════
  async recordCashForDirectSale(sale: {
    id: string;
    tenantId: string;
    locationId: string;
    paymentMode: string;
    totalAmount: string;
    cashierId: string | null;
  }) {
    let cashAmount: number;
    let note: string;
    if (sale.paymentMode === "CASH") {
      cashAmount = Number(sale.totalAmount);
      note = "Cash direct sale";
    } else if (sale.paymentMode === "MIXED") {
      const cashSplits = await PaymentSplit.findAll({
        where: {
          transactionId: sale.id,
          sourceType: "direct_sale",
          paymentMode: "CASH",
        },
      });
      cashAmount = cashSplits.reduce((s, r) => s + Number(r.amount), 0);
      if (cashAmount <= 0) return;
      note = "Cash direct sale (split payment)";
    } else {
      return;
    }

    const already = await CashDrawerLedger.findOne({
      where: {
        sourceType: "direct_sale",
        sourceId: sale.id,
        movementType: "cash_sale",
      },
    });
    if (already) return;

    try {
      await this.applyCashMovement({
        tenantId: sale.tenantId,
        locationId: sale.locationId,
        account: "main",
        amount: cashAmount,
        movementType: "cash_sale",
        sourceType: "direct_sale",
        sourceId: sale.id,
        performedBy: sale.cashierId,
        note,
        allowNegative: true,
      });
    } catch (err) {
      console.error("[CashDrawer] Failed to record direct sale cash:", err);
    }
  }

  // ══════════════════════════════════════════════════════════════
  // NEW (Phase B) - booking advance/payment collection (party
  // bookings) used to never reach the drawer at all either; no hook
  // existed on BookingPayment. Called from cashDrawerHooks.service.ts.
  // No split-payment concept exists for booking payments today (one
  // tender per BookingPayment row - 'cash' | 'card' | 'upi'), so this
  // is simpler than the two above: the full amount or nothing.
  // ══════════════════════════════════════════════════════════════
  async recordCashForBookingPayment(payment: {
    id: string;
    tenantId: string;
    locationId: string;
    tender: string;
    amount: string;
    recordedBy: string;
    guestName?: string | null; // NEW - shown in the drawer note
  }) {
    if (payment.tender !== "cash") return;

    const already = await CashDrawerLedger.findOne({
      where: {
        sourceType: "booking_payment",
        sourceId: payment.id,
        movementType: "cash_sale",
      },
    });
    if (already) return;

    try {
      await this.applyCashMovement({
        tenantId: payment.tenantId,
        locationId: payment.locationId,
        account: "main",
        amount: Number(payment.amount),
        movementType: "cash_sale",
        sourceType: "booking_payment",
        sourceId: payment.id,
        performedBy: payment.recordedBy,
        // CHANGED - names the party so the ledger reads "Party advance - Meher".
        note: payment.guestName
          ? `Party advance / payment - ${payment.guestName}`.slice(0, 200)
          : "Cash booking payment",
        allowNegative: true,
      });
    } catch (err) {
      console.error("[CashDrawer] Failed to record booking payment cash:", err);
    }
  }

  // NEW (Phase B) - mirrors WalletTransaction's payment-mode-edit
  // reconciliation (see cashDrawerHooks.service.ts's afterUpdate hook)
  // for booking.service.ts's editPaymentTender(): a mistaken tender
  // corrected after the fact (advance genuinely taken by UPI, typed
  // in as cash in the rush) now actually moves money in or out of the
  // drawer to match, instead of leaving a stale entry behind.
  // A direct sale's payment mode was corrected. Keeps the cash drawer in
  // step: CASH -> other takes the sale's cash back out, other -> CASH puts
  // it in. Same shape as the booking-payment version below. Split
  // ("MIXED") sales never reach this (they cannot be edited).
  async reconcileDirectSaleModeChange(sale: {
    id: string;
    tenantId: string;
    locationId: string;
    totalAmount: string;
    previousMode: string | undefined;
    newMode: string;
    performedBy: string | null;
  }) {
    try {
      if (sale.previousMode === "CASH" && sale.newMode !== "CASH") {
        await this.reverseMovementsForSource(
          "direct_sale",
          sale.id,
          sale.performedBy,
          "Direct sale payment mode corrected",
        );
      } else if (sale.previousMode !== "CASH" && sale.newMode === "CASH") {
        await this.applyCashMovement({
          tenantId: sale.tenantId,
          locationId: sale.locationId,
          account: "main",
          amount: Number(sale.totalAmount),
          movementType: "cash_sale",
          sourceType: "direct_sale",
          sourceId: sale.id,
          performedBy: sale.performedBy,
          note: "Cash direct sale (payment mode corrected)",
          allowNegative: true,
        });
      }
    } catch (err) {
      console.error(
        "[CashDrawer] Failed to reconcile direct sale mode change:",
        err,
      );
    }
  }

  async reconcileBookingPaymentTenderChange(payment: {
    id: string;
    tenantId: string;
    locationId: string;
    amount: string;
    previousTender: string | undefined;
    newTender: string;
    performedBy: string | null;
  }) {
    try {
      if (payment.previousTender === "cash" && payment.newTender !== "cash") {
        await this.reverseMovementsForSource(
          "booking_payment",
          payment.id,
          payment.performedBy,
          "Payment tender corrected",
        );
      } else if (
        payment.previousTender !== "cash" &&
        payment.newTender === "cash"
      ) {
        await this.applyCashMovement({
          tenantId: payment.tenantId,
          locationId: payment.locationId,
          account: "main",
          amount: Number(payment.amount),
          movementType: "cash_sale",
          sourceType: "booking_payment",
          sourceId: payment.id,
          performedBy: payment.performedBy,
          note: "Cash booking payment (tender corrected)",
          allowNegative: true,
        });
      }
    } catch (err) {
      console.error(
        "[CashDrawer] Failed to reconcile booking payment tender change:",
        err,
      );
    }
  }

  // ══════════════════════════════════════════════════════════════
  // Public API - called from cashDrawer.controller.ts
  // ══════════════════════════════════════════════════════════════

  private assertCanAccess(creator: CreatorContext, locationId: string) {
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(locationId)
    ) {
      throw new ForbiddenError(
        "You can only manage your own branch's cash drawer",
      );
    }
  }

  async getBalances(creator: CreatorContext, locationId: string) {
    this.assertCanAccess(creator, locationId);
    const rows = await CashDrawerBalance.findAll({
      where: { tenantId: creator.tenantId, locationId },
    });
    const main = rows.find((r) => r.account === "main");
    const petty = rows.find((r) => r.account === "petty");
    return {
      initialized: rows.length > 0,
      main: main ? Number(main.currentBalance) : 0,
      petty: petty ? Number(petty.currentBalance) : 0,
    };
  }

  async initializeDrawer(
    creator: CreatorContext,
    locationId: string,
    openingMain: number,
    openingPetty: number,
  ) {
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError(
        "Only a super admin can set up a branch's cash drawer",
      );
    }
    const existing = await CashDrawerBalance.findOne({
      where: { tenantId: creator.tenantId, locationId },
    });
    if (existing) {
      throw new BadRequestError(
        "This branch's cash drawer is already set up. Use an adjustment entry for corrections instead.",
      );
    }
    if (openingMain < 0 || openingPetty < 0) {
      throw new BadRequestError("Opening amounts can't be negative");
    }

    await this.applyCashMovement({
      tenantId: creator.tenantId,
      locationId,
      account: "main",
      amount: openingMain,
      movementType: "opening_balance",
      sourceType: "opening",
      performedBy: creator.userId,
      note: "Initial drawer setup",
      allowNegative: true,
    });
    await this.applyCashMovement({
      tenantId: creator.tenantId,
      locationId,
      account: "petty",
      amount: openingPetty,
      movementType: "opening_balance",
      sourceType: "opening",
      performedBy: creator.userId,
      note: "Initial drawer setup",
      allowNegative: true,
    });

    return this.getBalances(creator, locationId);
  }

  async transferToPetty(
    creator: CreatorContext,
    locationId: string,
    amount: number,
    note?: string,
  ) {
    this.assertCanAccess(creator, locationId);
    if (amount <= 0)
      throw new BadRequestError("Transfer amount must be positive");

    await this.applyCashMovement({
      tenantId: creator.tenantId,
      locationId,
      account: "main",
      amount: -amount,
      movementType: "transfer_out",
      sourceType: "transfer",
      performedBy: creator.userId,
      note: note || "Transfer to petty cash",
    });
    await this.applyCashMovement({
      tenantId: creator.tenantId,
      locationId,
      account: "petty",
      amount,
      movementType: "transfer_in",
      sourceType: "transfer",
      performedBy: creator.userId,
      note: note || "Transfer from main cash",
      allowNegative: true,
    });
    return this.getBalances(creator, locationId);
  }

  async manualAdjustment(
    creator: CreatorContext,
    locationId: string,
    account: Account,
    amount: number,
    reason: string,
  ) {
    // Super Admin: unchanged (can add or deduct at any branch).
    // Anyone else (e.g. an outdoor-branch Store Manager) may only ADD cash,
    // only at their own branch, and only when the Super Admin has given
    // them the "cash_drawer.add_cash" permission (role matrix or a
    // person-specific grant). Deductions stay Super-Admin-only.
    if (creator.role !== "tenant_super_admin") {
      const allowed = await permissionsService.can(
        creator.tenantId,
        creator.role,
        "cash_drawer.add_cash",
        creator.userId,
      );
      if (!allowed) {
        throw new ForbiddenError(
          "You don't have permission to add cash to the drawer. Ask the Super Admin.",
        );
      }
      this.assertCanAccess(creator, locationId);
      if (!(amount > 0)) {
        throw new ForbiddenError(
          "You can only ADD cash. Removing cash needs the Super Admin.",
        );
      }
    }
    if (!reason || reason.trim().length < 5) {
      throw new BadRequestError(
        "A genuine reason (5+ characters) is required for a manual adjustment",
      );
    }
    await this.applyCashMovement({
      tenantId: creator.tenantId,
      locationId,
      account,
      amount,
      movementType: "manual_adjustment",
      sourceType: "manual",
      performedBy: creator.userId,
      note: reason,
      allowNegative: true,
    });
    return this.getBalances(creator, locationId);
  }

  // ══════════════════════════════════════════════════════════════
  // Daily open/close/reconcile
  // ══════════════════════════════════════════════════════════════

  // FIXED - genuinely IST-aware "today" now (istTodayISO()), fixing
  // both the page-load-right-after-midnight record-creation issue
  // AND genuinely deriving the TRUE opening balance (current live
  // balance minus everything that has genuinely happened today per
  // the immutable ledger) instead of blindly snapshotting whatever
  // the live balance happens to be at whatever moment this first
  // runs that day.
  async getOrOpenToday(creator: CreatorContext, locationId: string) {
    this.assertCanAccess(creator, locationId);
    const today = istTodayISO();

    let day = await CashDrawerDay.findOne({
      where: { tenantId: creator.tenantId, locationId, drawerDate: today },
    });
    if (day) return day;

    const balances = await this.getBalances(creator, locationId);
    if (!balances.initialized) {
      throw new BadRequestError(
        "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
      );
    }

    const todaysEntries = await CashDrawerLedger.findAll({
      where: { tenantId: creator.tenantId, locationId, entryDate: today },
    });
    const todaysNet = (account: Account) =>
      todaysEntries
        .filter((e) => e.account === account)
        .reduce((s, e) => s + parseFloat(e.amount), 0);

    const trueOpeningMain = Number(
      (balances.main - todaysNet("main")).toFixed(2),
    );
    const trueOpeningPetty = Number(
      (balances.petty - todaysNet("petty")).toFixed(2),
    );

    day = await CashDrawerDay.create({
      tenantId: creator.tenantId,
      locationId,
      drawerDate: today,
      openingMain: trueOpeningMain.toFixed(2),
      openingPetty: trueOpeningPetty.toFixed(2),
    } as any);
    return day;
  }

  async closeDay(
    creator: CreatorContext,
    locationId: string,
    countedMain: number,
    countedPetty: number,
    varianceNote?: string,
  ) {
    this.assertCanAccess(creator, locationId);
    const day = await this.getOrOpenToday(creator, locationId);
    if (day.status === "closed") {
      throw new BadRequestError("Today's drawer is already closed");
    }

    const balances = await this.getBalances(creator, locationId);
    const varianceMain = Number((countedMain - balances.main).toFixed(2));
    const variancePetty = Number((countedPetty - balances.petty).toFixed(2));
    const hasVariance =
      Math.abs(varianceMain) >= 0.01 || Math.abs(variancePetty) >= 0.01;

    if (hasVariance && (!varianceNote || varianceNote.trim().length < 5)) {
      throw new BadRequestError(
        `There's a variance (Main: ₹${varianceMain}, Petty: ₹${variancePetty}) - a note explaining it is required before closing.`,
      );
    }

    await day.update({
      status: "closed",
      systemClosingMain: balances.main.toFixed(2),
      systemClosingPetty: balances.petty.toFixed(2),
      countedMain: countedMain.toFixed(2),
      countedPetty: countedPetty.toFixed(2),
      varianceMain: varianceMain.toFixed(2),
      variancePetty: variancePetty.toFixed(2),
      varianceNote: varianceNote || null,
      closedBy: creator.userId,
      closedAt: new Date(),
    });

    return day;
  }

  // Unlocks today's drawer if it was closed by mistake or genuinely
  // too early. Super-admin only, real reason mandatory - reopening is
  // a meaningful audit event in its own right, exactly like closing
  // is. FIXED - genuinely IST-aware "today" here too.
  async reopenDay(creator: CreatorContext, locationId: string, reason: string) {
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError("Only a super admin can reopen a closed drawer");
    }
    if (!reason || reason.trim().length < 5) {
      throw new BadRequestError(
        "A genuine reason (5+ characters) is required to reopen a closed day",
      );
    }
    this.assertCanAccess(creator, locationId);
    const today = istTodayISO();

    const day = await CashDrawerDay.findOne({
      where: { tenantId: creator.tenantId, locationId, drawerDate: today },
    });
    if (!day) {
      throw new BadRequestError("No drawer record exists for today to reopen");
    }
    if (day.status !== "closed") {
      throw new BadRequestError("Today's drawer isn't closed");
    }

    await day.update({
      status: "open",
      reopenedBy: creator.userId,
      reopenedAt: new Date(),
      reopenReason: reason.trim(),
    });
    return day;
  }

  // ══════════════════════════════════════════════════════════════
  // Super-admin correction tool for a day's opening balance.
  // Genuinely TWO modes:
  //   - Auto (default): recalculates from the immutable ledger - the
  //     same provably-correct logic getOrOpenToday() now uses, for
  //     fixing a CashDrawerDay record created BEFORE that fix
  //     shipped.
  //   - Manual: when manualOpeningMain/manualOpeningPetty are BOTH
  //     provided, those exact numbers are used instead - genuinely an
  //     escape hatch for the rare case the ledger itself is missing
  //     something (a movement that predates when tracking started)
  //     and the auto-derived number still doesn't match physical
  //     reality.
  // Only works on an OPEN day - a closed day's numbers are a
  // finalized audit record, so this stays blocked until reopenDay()
  // is used first.
  // ══════════════════════════════════════════════════════════════
  async recalculateDayOpening(
    creator: CreatorContext,
    locationId: string,
    date: string,
    manualOpeningMain?: number,
    manualOpeningPetty?: number,
  ) {
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError(
        "Only a super admin can correct a day's opening balance",
      );
    }
    this.assertCanAccess(creator, locationId);

    const day = await CashDrawerDay.findOne({
      where: { tenantId: creator.tenantId, locationId, drawerDate: date },
    });
    if (!day) {
      throw new BadRequestError(
        `No drawer record exists for ${date} to correct`,
      );
    }
    if (day.status === "closed") {
      throw new BadRequestError(
        `${date} is closed - reopen it first before correcting its opening balance`,
      );
    }

    const isManual =
      manualOpeningMain !== undefined && manualOpeningPetty !== undefined;

    if (isManual) {
      if (manualOpeningMain! < 0 || manualOpeningPetty! < 0) {
        throw new BadRequestError("Opening amounts can't be negative");
      }
    }

    let correctedOpeningMain: number;
    let correctedOpeningPetty: number;

    if (isManual) {
      correctedOpeningMain = Number(manualOpeningMain!.toFixed(2));
      correctedOpeningPetty = Number(manualOpeningPetty!.toFixed(2));
    } else {
      // Genuinely the same auto-derivation getOrOpenToday() uses:
      // true opening = current live balance minus everything that's
      // genuinely happened on this date per the ledger.
      const balances = await this.getBalances(creator, locationId);
      const daysEntries = await CashDrawerLedger.findAll({
        where: { tenantId: creator.tenantId, locationId, entryDate: date },
      });
      const netOf = (account: Account) =>
        daysEntries
          .filter((e) => e.account === account)
          .reduce((s, e) => s + parseFloat(e.amount), 0);

      correctedOpeningMain = Number((balances.main - netOf("main")).toFixed(2));
      correctedOpeningPetty = Number(
        (balances.petty - netOf("petty")).toFixed(2),
      );
    }

    const before = {
      openingMain: Number(day.openingMain),
      openingPetty: Number(day.openingPetty),
    };

    await day.update({
      openingMain: correctedOpeningMain.toFixed(2),
      openingPetty: correctedOpeningPetty.toFixed(2),
    });

    return {
      date,
      before,
      after: {
        openingMain: correctedOpeningMain,
        openingPetty: correctedOpeningPetty,
      },
      isManual,
      corrected: true,
    };
  }

  // ══════════════════════════════════════════════════════════════
  // Reports / listing
  // ══════════════════════════════════════════════════════════════

  // FIXED - genuinely IST-aware default date range now, so "today"
  // in the ledger filters always matches the day the backend
  // genuinely considers "today" everywhere else (the "Today" preset
  // on the Cash Drawer page relies on this).
  async listLedger(
    creator: CreatorContext,
    filters: {
      locationId?: string;
      account?: Account;
      movementType?: CashMovementType;
      startDate?: string;
      endDate?: string;
      page?: number;
      pageSize?: number;
      // NEW - purely a read-side filter on top of the existing ledger
      // query. "gst"/"non_gst" only ever matches sourceType==="expense"
      // rows whose Expense is tagged that way; "no_bill" matches
      // expense rows with no receipt photo at all (checks receiptUrl,
      // not billType - same "don't miscount an untagged-but-real
      // receipt as no bill" rule as expenseReport.service.ts).
      billType?: "gst" | "non_gst" | "no_bill";
    },
  ) {
    const where: any = { tenantId: creator.tenantId };

    if (creator.role !== "tenant_super_admin") {
      where.locationId = { [Op.in]: creator.locationIds };
    } else if (filters.locationId) {
      where.locationId = filters.locationId;
    }

    if (filters.account) where.account = filters.account;
    if (filters.movementType) where.movementType = filters.movementType;

    // NEW - billType lives on the Expense row, not the ledger row
    // itself (sourceId is how a ledger row points back at its
    // Expense), so this is resolved as a separate, read-only lookup:
    // find which Expense rows qualify, then restrict the ledger query
    // to entries sourced from those expenses. Every other movement
    // type (cash sales, transfers, etc.) is correctly excluded
    // entirely whenever this filter is active - that's intended, since
    // those have no bill concept.
    if (
      filters.billType === "gst" ||
      filters.billType === "non_gst" ||
      filters.billType === "no_bill"
    ) {
      const expenseWhere: any = { tenantId: creator.tenantId };
      if (filters.billType === "no_bill") {
        expenseWhere.receiptUrl = null;
      } else {
        expenseWhere.billType = filters.billType;
      }
      const matchingExpenses = await Expense.findAll({
        where: expenseWhere,
        attributes: ["id"],
      });
      const matchingIds = matchingExpenses.map((e) => e.id);
      where.sourceType = "expense";
      if (matchingIds.length === 0) {
        // No expense qualifies at all - force a guaranteed-empty
        // result the same safe way the rest of this codebase does,
        // rather than relying on how the DB driver handles `IN ()`.
        where.id = null;
      } else {
        where.sourceId = { [Op.in]: matchingIds };
      }
    }

    const todayIso = istTodayISO();
    const defaultStart = `${todayIso.slice(0, 7)}-01`;
    where.entryDate = {
      [Op.between]: [
        filters.startDate || defaultStart,
        filters.endDate || todayIso,
      ],
    };

    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const pageSize =
      filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

    const { rows, count } = await CashDrawerLedger.findAndCountAll({
      where,
      include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
      order: [["createdAt", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });

    // NEW - every expense-sourced ledger row already carries the
    // originating expense's id in sourceId (sourceType "expense") -
    // this batch-fetches just that expense's receiptUrl so the ledger
    // table/PDF can show a "view bill" link. Purely a read-side
    // enrichment on the way out; does not change what's stored in the
    // ledger or how a row got created.
    const expenseIds = [
      ...new Set(
        rows
          .filter((r) => r.sourceType === "expense" && r.sourceId)
          .map((r) => r.sourceId as string),
      ),
    ];
    const receiptByExpenseId = new Map<string, string | null>();
    // NEW - same batched lookup, now also carries billType so the
    // ledger table/PDF can show and filter by it; the existing
    // receiptUrl path above is untouched.
    const billTypeByExpenseId = new Map<string, "gst" | "non_gst" | null>();
    if (expenseIds.length) {
      const expenses = await Expense.findAll({
        where: { id: expenseIds },
        attributes: ["id", "receiptUrl", "billType"],
      });
      for (const exp of expenses) {
        receiptByExpenseId.set(exp.id, exp.receiptUrl);
        billTypeByExpenseId.set(exp.id, exp.billType);
      }
    }
    const entries = rows.map((r) => ({
      ...r.toJSON(),
      receiptUrl:
        r.sourceType === "expense"
          ? (receiptByExpenseId.get(r.sourceId ?? "") ?? null)
          : null,
      // NEW
      billType:
        r.sourceType === "expense"
          ? (billTypeByExpenseId.get(r.sourceId ?? "") ?? null)
          : null,
    }));

    return {
      entries,
      pagination: {
        page,
        pageSize,
        total: count,
        totalPages: Math.max(1, Math.ceil(count / pageSize)),
      },
    };
  }

  // Trusts the frozen closeDay() snapshot only when the day is
  // GENUINELY closed right now - otherwise reads the live balance,
  // the exact same authoritative source getBalances() reads from, so
  // this can never disagree with the live page. Also returns
  // expenseEntries, an itemized list of today's expenses, for the
  // Cash Drawer report PDF/email.
  async getDailySummary(tenantId: string, locationId: string, date: string) {
    const entries = await CashDrawerLedger.findAll({
      where: { tenantId, locationId, entryDate: date },
      include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
      order: [["createdAt", "ASC"]],
    });

    const sumOf = (type: CashMovementType, account: Account) =>
      entries
        .filter((e) => e.movementType === type && e.account === account)
        .reduce((s, e) => s + parseFloat(e.amount), 0);

    const day = await CashDrawerDay.findOne({
      where: { tenantId, locationId, drawerDate: date },
    });

    const isClosed = day?.status === "closed";

    let closingMain: number | null = null;
    let closingPetty: number | null = null;

    if (
      isClosed &&
      day?.systemClosingMain != null &&
      day?.systemClosingPetty != null
    ) {
      closingMain = Number(day.systemClosingMain);
      closingPetty = Number(day.systemClosingPetty);
    } else {
      const liveBalances = await CashDrawerBalance.findAll({
        where: { tenantId, locationId },
      });
      const main = liveBalances.find((b) => b.account === "main");
      const petty = liveBalances.find((b) => b.account === "petty");
      closingMain = main ? Number(main.currentBalance) : null;
      closingPetty = petty ? Number(petty.currentBalance) : null;
    }

    const expenseLedgerRows = entries.filter(
      (e) => e.movementType === "expense",
    );

    // NEW - same receiptUrl lookup as listLedger() above, scoped to
    // just today's expense-sourced rows, so the "Today's Expenses"
    // table in the Cash Drawer PDF/email can carry a "view bill" link
    // too. Read-only; no movement/balance logic touched.
    const todayExpenseIds = [
      ...new Set(
        expenseLedgerRows
          .filter((e) => e.sourceType === "expense" && e.sourceId)
          .map((e) => e.sourceId as string),
      ),
    ];
    const todayReceiptByExpenseId = new Map<string, string | null>();
    // NEW - same extension as listLedger() above, so the "Today's
    // Expenses" table in the Cash Drawer PDF/email can also show a
    // GST/Non-GST tag, not just the bill link.
    const todayBillTypeByExpenseId = new Map<
      string,
      "gst" | "non_gst" | null
    >();
    if (todayExpenseIds.length) {
      const todayExpenses = await Expense.findAll({
        where: { id: todayExpenseIds },
        attributes: ["id", "receiptUrl", "billType"],
      });
      for (const exp of todayExpenses) {
        todayReceiptByExpenseId.set(exp.id, exp.receiptUrl);
        todayBillTypeByExpenseId.set(exp.id, exp.billType);
      }
    }

    const expenseEntries = expenseLedgerRows.map((e) => ({
      time: e.createdAt,
      account: e.account as Account,
      amount: Math.abs(parseFloat(e.amount)),
      note: e.note || "Expense",
      performedByName: (e as any).performer?.name ?? "—",
      receiptUrl:
        e.sourceType === "expense"
          ? (todayReceiptByExpenseId.get(e.sourceId ?? "") ?? null)
          : null,
      // NEW
      billType:
        e.sourceType === "expense"
          ? (todayBillTypeByExpenseId.get(e.sourceId ?? "") ?? null)
          : null,
    }));

    // NEW (Phase E) - "Cash Sales" used to be one lump number, with no
    // way to tell a manager (or a super admin reading the PDF/email)
    // whether today's cash came mostly from card recharges, direct
    // sales, or party/booking payments - all three now feed the same
    // drawer (Phase B), so breaking it down by sourceType is genuinely
    // new information, not just restating the total. Reuses the exact
    // same movementType pair (cash_sale + its reversal) the total
    // itself is built from, just grouped one level finer - so the
    // three source amounts always sum to EXACTLY cashSalesTotal,
    // never a rounding-prone separate computation.
    const cashSaleEntries = entries.filter(
      (e) =>
        e.account === "main" &&
        (e.movementType === "cash_sale" ||
          e.movementType === "cash_sale_reversal"),
    );
    const sourceLabel: Record<string, string> = {
      wallet_transaction: "Card Recharges & Reissues",
      direct_sale: "Direct Sales",
      booking_payment: "Party / Booking Payments",
    };
    const bySourceMap = new Map<string, number>();
    for (const e of cashSaleEntries) {
      const key = e.sourceType;
      bySourceMap.set(key, (bySourceMap.get(key) ?? 0) + parseFloat(e.amount));
    }
    const cashSalesBySource = [...bySourceMap.entries()]
      .map(([sourceType, amount]) => ({
        sourceType,
        label: sourceLabel[sourceType] ?? sourceType,
        amount,
      }))
      .filter((s) => Math.abs(s.amount) > 0.004)
      .sort((a, b) => b.amount - a.amount);

    return {
      date,
      openingMain: day ? Number(day.openingMain) : null,
      openingPetty: day ? Number(day.openingPetty) : null,
      cashSalesTotal:
        sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
      cashSalesBySource,
      expensesFromMain: Math.abs(
        sumOf("expense", "main") + sumOf("expense_reversal", "main"),
      ),
      expensesFromPetty: Math.abs(
        sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
      ),
      transferredToPetty: sumOf("transfer_in", "petty"),
      // Cash moved between branches (store-to-store handover). Sent = left this
      // branch, Received = arrived here, Returned = a cancelled handover coming back.
      handoverSent: Math.abs(sumOf("handover_out", "main")),
      handoverReceived: sumOf("handover_in", "main"),
      handoverReturned: sumOf("handover_cancel", "main"),
      expenseEntries,
      closingMain,
      closingPetty,
      isClosed,
      varianceMain:
        isClosed && day?.varianceMain != null ? Number(day.varianceMain) : null,
      variancePetty:
        isClosed && day?.variancePetty != null
          ? Number(day.variancePetty)
          : null,
    };
  }

  // FIXED - genuinely IST-aware default range here too.
  async getRangeReport(
    creator: CreatorContext,
    filters: { locationId?: string; startDate?: string; endDate?: string },
  ) {
    if (
      filters.locationId &&
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(filters.locationId)
    ) {
      throw new ForbiddenError(
        "You don't have access to this branch's cash drawer",
      );
    }

    const where: any = { tenantId: creator.tenantId };
    if (creator.role !== "tenant_super_admin") {
      where.locationId = { [Op.in]: creator.locationIds };
    } else if (filters.locationId) {
      where.locationId = filters.locationId;
    }

    const todayIso = istTodayISO();
    const defaultStart = `${todayIso.slice(0, 7)}-01`;
    const startDate = filters.startDate || defaultStart;
    const endDate = filters.endDate || todayIso;
    where.entryDate = { [Op.between]: [startDate, endDate] };

    const entries = await CashDrawerLedger.findAll({ where });

    const sumOf = (type: CashMovementType, account: Account) =>
      entries
        .filter((e) => e.movementType === type && e.account === account)
        .reduce((s, e) => s + parseFloat(e.amount), 0);

    const dayWhere: any = {
      tenantId: creator.tenantId,
      drawerDate: { [Op.between]: [startDate, endDate] },
    };
    if (where.locationId) dayWhere.locationId = where.locationId;

    const days = await CashDrawerDay.findAll({
      where: dayWhere,
      include: [
        { model: User, as: "closer", attributes: ["id", "name"] },
        { model: User, as: "reopener", attributes: ["id", "name"] },
      ],
      order: [["drawerDate", "ASC"]],
    });

    return {
      startDate,
      endDate,
      summary: {
        totalCashSales:
          sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
        totalExpensesFromMain: Math.abs(
          sumOf("expense", "main") + sumOf("expense_reversal", "main"),
        ),
        totalExpensesFromPetty: Math.abs(
          sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
        ),
        totalTransferredToPetty: sumOf("transfer_in", "petty"),
        totalHandoverSent: Math.abs(sumOf("handover_out", "main")),
        totalHandoverReceived: sumOf("handover_in", "main"),
        totalHandoverReturned: sumOf("handover_cancel", "main"),
        totalManualAdjustments:
          sumOf("manual_adjustment", "main") +
          sumOf("manual_adjustment", "petty"),
        daysWithVariance: days.filter(
          (d) =>
            (d.varianceMain != null &&
              Math.abs(Number(d.varianceMain)) >= 0.01) ||
            (d.variancePetty != null &&
              Math.abs(Number(d.variancePetty)) >= 0.01),
        ).length,
        // The direct count of "manager didn't check" days, so it
        // surfaces at a glance instead of requiring a row-by-row scan
        // of dailyBreakdown below.
        daysNotClosed: days.filter((d) => d.status !== "closed").length,
      },
      dailyBreakdown: days.map((d) => ({
        date: d.drawerDate,
        openingMain: Number(d.openingMain),
        openingPetty: Number(d.openingPetty),
        closingMain:
          d.systemClosingMain != null ? Number(d.systemClosingMain) : null,
        closingPetty:
          d.systemClosingPetty != null ? Number(d.systemClosingPetty) : null,
        countedMain: d.countedMain != null ? Number(d.countedMain) : null,
        countedPetty: d.countedPetty != null ? Number(d.countedPetty) : null,
        varianceMain: d.varianceMain != null ? Number(d.varianceMain) : null,
        variancePetty: d.variancePetty != null ? Number(d.variancePetty) : null,
        varianceNote: d.varianceNote,
        status: d.status,
        closedByName: (d as any).closer?.name ?? null,
        closedAt: d.closedAt,
        reopenedByName: (d as any).reopener?.name ?? null,
        reopenedAt: d.reopenedAt,
        reopenReason: d.reopenReason,
      })),
    };
  }
}

export default new CashDrawerService();
